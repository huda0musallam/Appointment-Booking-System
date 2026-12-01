import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  canCancelAppointment,
  clinicDateOf,
  clinicDayOfWeek,
  clinicTimeToUtc,
  isValidClinicDate,
} from './clinic.ts';

test('clinicTimeToUtc converts clinic wall-clock time to a UTC instant', () => {
  // Asia/Riyadh is UTC+3, so 09:00 at the clinic is 06:00 UTC.
  assert.equal(clinicTimeToUtc('2026-12-02', 9 * 60).toISOString(), '2026-12-02T06:00:00.000Z');
});

test('clinicTimeToUtc crosses into the previous UTC day for early clinic hours', () => {
  assert.equal(clinicTimeToUtc('2026-12-02', 60).toISOString(), '2026-12-01T22:00:00.000Z');
});

test('clinicDateOf returns the clinic calendar date of an instant', () => {
  // 21:30 UTC on 1 December is already 00:30 on 2 December at the clinic.
  assert.equal(clinicDateOf(new Date('2026-12-01T21:30:00.000Z')), '2026-12-02');
});

test('clinicDayOfWeek uses 0 for Sunday through 6 for Saturday', () => {
  assert.equal(clinicDayOfWeek('2026-12-02'), 3); // Wednesday
  assert.equal(clinicDayOfWeek('2026-12-06'), 0); // Sunday
});

test('isValidClinicDate accepts real calendar dates only', () => {
  assert.equal(isValidClinicDate('2026-12-02'), true);
  assert.equal(isValidClinicDate('2026-02-30'), false);
  assert.equal(isValidClinicDate('2026-2-3'), false);
  assert.equal(isValidClinicDate('not-a-date'), false);
});

test('a booked appointment exactly 12 hours away can be cancelled', () => {
  const now = new Date('2026-12-01T10:00:00.000Z');
  const startAt = new Date('2026-12-01T22:00:00.000Z');
  assert.equal(canCancelAppointment({ status: 'BOOKED', startAt }, now), true);
});

test('a booked appointment less than 12 hours away cannot be cancelled', () => {
  const now = new Date('2026-12-01T10:00:01.000Z');
  const startAt = new Date('2026-12-01T22:00:00.000Z');
  assert.equal(canCancelAppointment({ status: 'BOOKED', startAt }, now), false);
});

test('an appointment that is not BOOKED cannot be cancelled', () => {
  const now = new Date('2026-12-01T10:00:00.000Z');
  const startAt = new Date('2026-12-05T10:00:00.000Z');
  assert.equal(canCancelAppointment({ status: 'CANCELLED', startAt }, now), false);
  assert.equal(canCancelAppointment({ status: 'COMPLETED', startAt }, now), false);
});
