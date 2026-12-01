// Admin management of doctors. A doctor is a user account with role DOCTOR,
// a row in Doctor, and a weekly schedule in Availability.

import { db, type Orm } from '@/prisma/db';
import { apiErrors, isUniqueViolation } from '@/lib/api';
import { hashPassword } from '@/lib/auth/password';
import {
  AVAILABILITY_SLOT_MINUTES,
  type AvailabilityWindowInput,
  type CreateDoctorInput,
  type UpdateDoctorInput,
} from '@/lib/validation';
import { getDoctorForAdmin } from './catalog';

async function assertSpecializationExists(orm: Orm, specializationId: string): Promise<void> {
  const specialization = await orm.public.Specialization.select('id').first({
    id: specializationId,
  });
  if (!specialization) {
    throw apiErrors.validation({ specializationId: ['Specialization not found.'] });
  }
}

async function replaceAvailability(
  orm: Orm,
  doctorId: string,
  windows: AvailabilityWindowInput[],
): Promise<void> {
  await orm.public.Availability.where({ doctorId }).deleteAll();
  for (const window of windows) {
    await orm.public.Availability.create({
      doctorId,
      dayOfWeek: window.dayOfWeek,
      startTime: `${window.startTime}:00`,
      endTime: `${window.endTime}:00`,
      slotDurationMinutes: AVAILABILITY_SLOT_MINUTES,
    });
  }
}

export async function createDoctor(input: CreateDoctorInput) {
  const passwordHash = await hashPassword(input.password);

  let doctorId: string;
  try {
    doctorId = await db.transaction(async (tx) => {
      await assertSpecializationExists(tx.orm, input.specializationId);

      const user = await tx.orm.public.User.select('id').create({
        name: input.name,
        email: input.email,
        passwordHash,
        phone: input.phone ?? null,
        role: 'DOCTOR',
      });

      const doctor = await tx.orm.public.Doctor.select('id').create({
        userId: user.id,
        specializationId: input.specializationId,
        bio: input.bio ?? null,
        experienceYears: input.experienceYears,
        consultationFee: input.consultationFee.toFixed(2),
        isActive: input.isActive ?? true,
      });

      await replaceAvailability(tx.orm, doctor.id, input.availability ?? []);
      return doctor.id;
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw apiErrors.conflict('EMAIL_TAKEN', 'This email is already registered.');
    }
    throw error;
  }

  return getDoctorForAdmin(doctorId);
}

export async function updateDoctor(doctorId: string, input: UpdateDoctorInput) {
  await db.transaction(async (tx) => {
    const doctor = await tx.orm.public.Doctor.where({ id: doctorId }).forNoKeyUpdate().first();
    if (!doctor) throw apiErrors.notFound('Doctor not found.');

    if (input.specializationId !== undefined) {
      await assertSpecializationExists(tx.orm, input.specializationId);
    }

    const profileChanges = {
      ...(input.specializationId !== undefined && { specializationId: input.specializationId }),
      ...(input.bio !== undefined && { bio: input.bio }),
      ...(input.experienceYears !== undefined && { experienceYears: input.experienceYears }),
      ...(input.consultationFee !== undefined && {
        consultationFee: input.consultationFee.toFixed(2),
      }),
      ...(input.isActive !== undefined && { isActive: input.isActive }),
    };
    if (Object.keys(profileChanges).length > 0) {
      await tx.orm.public.Doctor.where({ id: doctorId }).update(profileChanges);
    }

    const accountChanges = {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.phone !== undefined && { phone: input.phone }),
    };
    if (Object.keys(accountChanges).length > 0) {
      await tx.orm.public.User.where({ id: doctor.userId }).update(accountChanges);
    }

    if (input.availability !== undefined) {
      await replaceAvailability(tx.orm, doctorId, input.availability);
    }
  });

  return getDoctorForAdmin(doctorId);
}

/**
 * "Removing" a doctor deactivates them instead of deleting the row: their
 * appointment history must stay intact, and an inactive doctor is hidden from
 * the catalog and can no longer be booked.
 */
export async function deactivateDoctor(doctorId: string) {
  const updated = await db.orm.public.Doctor.where({ id: doctorId })
    .select('id')
    .update({ isActive: false });
  if (!updated) throw apiErrors.notFound('Doctor not found.');
  return getDoctorForAdmin(doctorId);
}
