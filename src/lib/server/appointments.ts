// Booking, cancelling, and listing appointments.

import { and } from '@prisma/orm-postgres/orm-client';
import { db } from '@/prisma/db';
import type { Models } from '@/prisma/contract';
import { SLOT_UNAVAILABLE_MESSAGE, apiErrors, isUniqueViolation } from '@/lib/api';
import {
  CANCELLATION_NOTICE_HOURS,
  canCancelAppointment,
  clinicDateOf,
  clinicTimeToUtc,
} from '@/lib/clinic';
import { generateSlots, listCandidateSlots } from '@/lib/slots';
import { loadDaySchedule } from './availability';
import { present } from './catalog';

export type AppointmentStatus = Models.public_Appointment['status'];

function slotUnavailable() {
  return apiErrors.conflict('SLOT_UNAVAILABLE', SLOT_UNAVAILABLE_MESSAGE);
}

/**
 * Books a slot for a patient.
 *
 * Double booking is prevented in two layers:
 * 1. Inside one transaction the doctor row and the patient row are locked, so
 *    concurrent bookings for the same doctor or the same patient run one after
 *    the other and each sees the bookings made before it.
 * 2. A partial unique index on (doctorId, startAt) for non-cancelled rows makes
 *    PostgreSQL itself reject a second active booking of the same slot.
 * Either way the loser gets 409 Conflict, and success is reported only after
 * the transaction has committed.
 */
export async function bookAppointment(input: {
  patientId: string;
  doctorId: string;
  startAt: Date;
}) {
  const { patientId, doctorId, startAt } = input;

  try {
    return await db.transaction(async (tx) => {
      // Lock order is always doctor, then patient, so two bookings cannot deadlock.
      // forNoKeyUpdate blocks other bookings without blocking foreign-key checks.
      const doctor = await tx.orm.public.Doctor.where({ id: doctorId }).forNoKeyUpdate().first();
      if (!doctor) throw apiErrors.notFound('Doctor not found.');
      if (!doctor.isActive) {
        throw apiErrors.conflict(
          'DOCTOR_UNAVAILABLE',
          'This doctor is not accepting bookings right now.',
        );
      }

      const patient = await tx.orm.public.User.where({ id: patientId }).forNoKeyUpdate().first();
      if (!patient || patient.role !== 'PATIENT') throw apiErrors.forbidden();

      const now = new Date();
      const schedule = await loadDaySchedule(tx.orm, doctorId, clinicDateOf(startAt));
      const sameStart = (slot: { startAt: Date }) => slot.startAt.getTime() === startAt.getTime();

      // Not a slot of this doctor's schedule at all (wrong time, lunch break, day off).
      if (!listCandidateSlots(schedule).some(sameStart)) {
        throw apiErrors.badRequest(
          'INVALID_SLOT',
          "The requested time is not one of this doctor's slots.",
        );
      }

      // A real slot, but already booked, in the past, or inside time off.
      const slot = generateSlots({ ...schedule, now }).find(sameStart);
      if (!slot) throw slotUnavailable();

      const overlapping = await tx.orm.public.Appointment.select('id')
        .where((appointment) =>
          and(
            appointment.patientId.eq(patientId),
            appointment.status.neq('CANCELLED'),
            appointment.startAt.lt(slot.endAt),
            appointment.endAt.gt(slot.startAt),
          ),
        )
        .first();
      if (overlapping) {
        throw apiErrors.conflict(
          'PATIENT_OVERLAP',
          'You already have an appointment that overlaps this time.',
        );
      }

      return tx.orm.public.Appointment.select(
        'id',
        'doctorId',
        'startAt',
        'endAt',
        'status',
        'createdAt',
      ).create({
        patientId,
        doctorId,
        startAt: slot.startAt,
        endAt: slot.endAt,
        status: 'BOOKED',
      });
    });
  } catch (error) {
    // The database's unique index caught a booking the checks above did not see.
    if (isUniqueViolation(error)) throw slotUnavailable();
    throw error;
  }
}

/** Cancels the patient's own appointment, enforcing the 12-hour rule on the server. */
export async function cancelAppointment(input: { appointmentId: string; patientId: string }) {
  return db.transaction(async (tx) => {
    const appointment = await tx.orm.public.Appointment.where({ id: input.appointmentId })
      .forUpdate()
      .first();

    // Another patient's appointment is reported as "not found" so its existence is not revealed.
    if (!appointment || appointment.patientId !== input.patientId) {
      throw apiErrors.notFound('Appointment not found.');
    }
    if (appointment.status === 'CANCELLED') {
      throw apiErrors.conflict('ALREADY_CANCELLED', 'This appointment is already cancelled.');
    }
    if (!canCancelAppointment(appointment, new Date())) {
      throw apiErrors.conflict(
        'CANCELLATION_NOT_ALLOWED',
        `Appointments can be cancelled only at least ${CANCELLATION_NOTICE_HOURS} hours before they start.`,
      );
    }

    const updated = await tx.orm.public.Appointment.where({ id: appointment.id })
      .select('id', 'doctorId', 'startAt', 'endAt', 'status', 'updatedAt')
      .update({ status: 'CANCELLED' });
    if (!updated) throw apiErrors.notFound('Appointment not found.');
    return updated;
  });
}

/** The patient's own appointments, newest first, each with a server-computed canCancel flag. */
export async function listPatientAppointments(patientId: string) {
  const rows = await db.orm.public.Appointment.select('id', 'startAt', 'endAt', 'status')
    .where({ patientId })
    .include('doctor', (doctor) =>
      doctor
        .select('id', 'consultationFee')
        .include('user', (user) => user.select('name'))
        .include('specialization', (specialization) => specialization.select('id', 'name')),
    )
    .orderBy((appointment) => appointment.startAt.desc())
    .all();

  const now = new Date();
  return rows.map((row) => {
    const doctor = present(row.doctor, 'Appointment.doctor');
    return {
      id: row.id,
      startAt: row.startAt,
      endAt: row.endAt,
      status: row.status,
      canCancel: canCancelAppointment(row, now),
      doctor: {
        id: doctor.id,
        name: present(doctor.user, 'Doctor.user').name,
        consultationFee: Number(doctor.consultationFee),
        specialization: present(doctor.specialization, 'Doctor.specialization'),
      },
    };
  });
}

/** Appointments of the doctor who owns the given user account, earliest first. */
export async function listDoctorAppointments(doctorUserId: string, date?: string) {
  const doctor = await db.orm.public.Doctor.select('id').where({ userId: doctorUserId }).first();
  if (!doctor) throw apiErrors.notFound('No doctor profile is linked to this account.');

  const appointments = db.orm.public.Appointment.select('id', 'startAt', 'endAt', 'status').include(
    'patient',
    (patient) => patient.select('id', 'name', 'phone'),
  );

  const filtered = date
    ? appointments.where((appointment) =>
        and(
          appointment.doctorId.eq(doctor.id),
          appointment.startAt.gte(clinicTimeToUtc(date, 0)),
          appointment.startAt.lt(clinicTimeToUtc(date, 24 * 60)),
        ),
      )
    : appointments.where({ doctorId: doctor.id });

  return filtered.orderBy((appointment) => appointment.startAt.asc()).all();
}

/** Every appointment, for the admin dashboard. Paginated, newest first. */
export async function listAllAppointments(filters: {
  status?: AppointmentStatus;
  limit: number;
  offset: number;
}) {
  const appointments = db.orm.public.Appointment.select('id', 'startAt', 'endAt', 'status')
    .include('patient', (patient) => patient.select('id', 'name', 'email', 'phone'))
    .include('doctor', (doctor) =>
      doctor
        .select('id')
        .include('user', (user) => user.select('name'))
        .include('specialization', (specialization) => specialization.select('id', 'name')),
    );

  const filtered = filters.status ? appointments.where({ status: filters.status }) : appointments;

  const rows = await filtered
    .orderBy((appointment) => appointment.startAt.desc())
    .limit(filters.limit)
    .offset(filters.offset)
    .all();

  return rows.map((row) => {
    const doctor = present(row.doctor, 'Appointment.doctor');
    return {
      id: row.id,
      startAt: row.startAt,
      endAt: row.endAt,
      status: row.status,
      patient: present(row.patient, 'Appointment.patient'),
      doctor: {
        id: doctor.id,
        name: present(doctor.user, 'Doctor.user').name,
        specialization: present(doctor.specialization, 'Doctor.specialization'),
      },
    };
  });
}
