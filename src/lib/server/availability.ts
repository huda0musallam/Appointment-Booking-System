// Loads a doctor's schedule for one clinic date and turns it into slots.
// Both the availability endpoint and the booking transaction go through
// loadDaySchedule + the pure functions in lib/slots, so the rules are shared.

import { and } from '@prisma/orm-postgres/orm-client';
import type { Orm } from '@/prisma/db';
import { clinicDayOfWeek, clinicTimeToUtc } from '@/lib/clinic';
import { generateSlots, type Interval, type Slot, type WeeklyWindow } from '@/lib/slots';

export type DaySchedule = { date: string; windows: WeeklyWindow[]; busy: Interval[] };

/**
 * The weekly windows that apply on `date`, plus everything that blocks time on
 * that date: active (non-cancelled) appointments and the doctor's time off.
 * Pass `tx.orm` to read inside a transaction.
 */
export async function loadDaySchedule(
  orm: Orm,
  doctorId: string,
  date: string,
): Promise<DaySchedule> {
  const dayStart = clinicTimeToUtc(date, 0);
  const dayEnd = clinicTimeToUtc(date, 24 * 60);

  const windows = await orm.public.Availability.select(
    'dayOfWeek',
    'startTime',
    'endTime',
    'slotDurationMinutes',
  )
    .where({ doctorId, dayOfWeek: clinicDayOfWeek(date) })
    .all();

  const appointments = await orm.public.Appointment.select('startAt', 'endAt')
    .where((appointment) =>
      and(
        appointment.doctorId.eq(doctorId),
        appointment.status.neq('CANCELLED'),
        appointment.startAt.lt(dayEnd),
        appointment.endAt.gt(dayStart),
      ),
    )
    .all();

  const timeOff = await orm.public.DoctorTimeOff.select('startAt', 'endAt')
    .where((period) =>
      and(period.doctorId.eq(doctorId), period.startAt.lt(dayEnd), period.endAt.gt(dayStart)),
    )
    .all();

  return { date, windows, busy: [...appointments, ...timeOff] };
}

export async function getAvailableSlots(
  orm: Orm,
  doctorId: string,
  date: string,
  now: Date,
): Promise<Slot[]> {
  const schedule = await loadDaySchedule(orm, doctorId, date);
  return generateSlots({ ...schedule, now });
}
