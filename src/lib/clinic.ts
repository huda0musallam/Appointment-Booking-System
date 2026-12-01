// Clinic-wide rules and clinic-local time helpers.
//
// Date-times are stored in UTC. Everything a user sees (schedules, the lunch
// break, "which day is it") is expressed in the clinic's local time zone, so
// the conversion lives here in one place.

/** IANA time zone of the clinic. Team decision: Asia/Riyadh (UTC+3, no DST). */
export const CLINIC_TIME_ZONE = 'Asia/Riyadh';

/** Every appointment slot is 20 minutes long. */
export const SLOT_DURATION_MINUTES = 20;

/** No slot may overlap the lunch break (clinic local time, minutes after midnight). */
export const LUNCH_BREAK = { startMinutes: 13 * 60, endMinutes: 14 * 60 } as const;

/** A patient may cancel only when at least this many hours remain. */
export const CANCELLATION_NOTICE_HOURS = 12;

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const clinicClock = new Intl.DateTimeFormat('en-CA', {
  timeZone: CLINIC_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

type ClockParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

function clinicClockParts(instant: Date): ClockParts {
  const parts: Record<string, number> = {};
  for (const part of clinicClock.formatToParts(instant)) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value);
  }
  return parts as ClockParts;
}

/** Milliseconds the clinic's wall clock is ahead of UTC at the given instant. */
function clinicOffsetMs(instant: Date): number {
  const clock = clinicClockParts(instant);
  const wallAsUtc = Date.UTC(
    clock.year,
    clock.month - 1,
    clock.day,
    clock.hour,
    clock.minute,
    clock.second,
  );
  const instantSeconds = Math.floor(instant.getTime() / 1000) * 1000;
  return wallAsUtc - instantSeconds;
}

function parseDate(date: string): { year: number; month: number; day: number } {
  const match = DATE_PATTERN.exec(date);
  if (!match) throw new RangeError(`Invalid date: ${date}`);
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

/** True for a real calendar date written as YYYY-MM-DD. */
export function isValidClinicDate(date: string): boolean {
  const match = DATE_PATTERN.exec(date);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

/** The UTC instant of a clinic-local wall-clock time on a clinic calendar date. */
export function clinicTimeToUtc(date: string, minutesAfterMidnight: number): Date {
  const { year, month, day } = parseDate(date);
  const wallAsUtc = Date.UTC(year, month - 1, day, 0, minutesAfterMidnight);
  // Two passes so a zone with daylight saving still resolves correctly near a
  // transition; for a fixed-offset zone both passes give the same answer.
  const firstGuess = wallAsUtc - clinicOffsetMs(new Date(wallAsUtc));
  return new Date(wallAsUtc - clinicOffsetMs(new Date(firstGuess)));
}

/** The clinic calendar date (YYYY-MM-DD) that an instant falls on. */
export function clinicDateOf(instant: Date): string {
  const clock = clinicClockParts(instant);
  const pad = (value: number, length: number) => String(value).padStart(length, '0');
  return `${pad(clock.year, 4)}-${pad(clock.month, 2)}-${pad(clock.day, 2)}`;
}

/** Day of week of a clinic calendar date: 0 = Sunday ... 6 = Saturday. */
export function clinicDayOfWeek(date: string): number {
  const { year, month, day } = parseDate(date);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

/**
 * Cancellation rule: only a BOOKED appointment, and only while at least
 * CANCELLATION_NOTICE_HOURS remain before it starts.
 */
export function canCancelAppointment(
  appointment: { status: string; startAt: Date },
  now: Date,
): boolean {
  if (appointment.status !== 'BOOKED') return false;
  return appointment.startAt.getTime() - now.getTime() >= CANCELLATION_NOTICE_HOURS * HOUR_MS;
}
