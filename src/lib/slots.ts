// Slot generation. This is the single source of truth for which appointment
// slots exist: the availability endpoint and the booking endpoint both call it,
// so they can never disagree about the rules.

import { LUNCH_BREAK, clinicDayOfWeek, clinicTimeToUtc } from './clinic.ts';

/** One row of a doctor's repeating weekly schedule (clinic local times). */
export type WeeklyWindow = {
  /** 0 = Sunday ... 6 = Saturday. */
  dayOfWeek: number;
  /** "HH:MM" or "HH:MM:SS", clinic local time. */
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
};

export type Interval = { startAt: Date; endAt: Date };
export type Slot = Interval;

const TIME_PATTERN = /^(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/;

function minutesAfterMidnight(time: string): number {
  const match = TIME_PATTERN.exec(time);
  if (!match) throw new RangeError(`Invalid time of day: ${time}`);
  return Number(match[1]) * 60 + Number(match[2]);
}

/** Two half-open intervals [start, end) overlap. Touching ends do not count. */
export function intervalsOverlap(a: Interval, b: Interval): boolean {
  return a.startAt.getTime() < b.endAt.getTime() && b.startAt.getTime() < a.endAt.getTime();
}

/**
 * Every slot the weekly schedule defines for a clinic date, skipping the lunch
 * break. Bookings and the current time are not considered here.
 */
export function listCandidateSlots(input: { date: string; windows: WeeklyWindow[] }): Slot[] {
  const dayOfWeek = clinicDayOfWeek(input.date);
  const byStart = new Map<number, Slot>();

  for (const window of input.windows) {
    if (window.dayOfWeek !== dayOfWeek) continue;

    const windowEnd = minutesAfterMidnight(window.endTime);
    const step = window.slotDurationMinutes;
    if (!Number.isInteger(step) || step <= 0) continue;

    for (
      let start = minutesAfterMidnight(window.startTime);
      start + step <= windowEnd;
      start += step
    ) {
      const end = start + step;
      const overlapsLunch = start < LUNCH_BREAK.endMinutes && LUNCH_BREAK.startMinutes < end;
      if (overlapsLunch) continue;

      const startAt = clinicTimeToUtc(input.date, start);
      byStart.set(startAt.getTime(), { startAt, endAt: clinicTimeToUtc(input.date, end) });
    }
  }

  return [...byStart.values()].sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
}

/**
 * The slots a patient can actually book on a clinic date: candidate slots that
 * start in the future and do not overlap any busy interval (an active
 * appointment or the doctor's time off).
 */
export function generateSlots(input: {
  date: string;
  windows: WeeklyWindow[];
  busy: Interval[];
  now: Date;
}): Slot[] {
  return listCandidateSlots(input).filter(
    (slot) =>
      slot.startAt.getTime() > input.now.getTime() &&
      !input.busy.some((interval) => intervalsOverlap(slot, interval)),
  );
}
