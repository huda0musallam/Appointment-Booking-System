import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generateSlots, listCandidateSlots, type WeeklyWindow } from './slots.ts';

// 2026-12-02 is a Wednesday (dayOfWeek 3). The clinic is UTC+3.
const DATE = '2026-12-02';
const LONG_BEFORE = new Date('2026-11-01T00:00:00.000Z');

function window(startTime: string, endTime: string, dayOfWeek = 3): WeeklyWindow {
  return { dayOfWeek, startTime, endTime, slotDurationMinutes: 20 };
}

function startsOf(slots: { startAt: Date }[]): string[] {
  return slots.map((slot) => slot.startAt.toISOString());
}

test('a one-hour window yields three consecutive 20-minute slots', () => {
  const slots = generateSlots({
    date: DATE,
    windows: [window('09:00:00', '10:00:00')],
    busy: [],
    now: LONG_BEFORE,
  });

  assert.deepEqual(startsOf(slots), [
    '2026-12-02T06:00:00.000Z',
    '2026-12-02T06:20:00.000Z',
    '2026-12-02T06:40:00.000Z',
  ]);
  for (const slot of slots) {
    assert.equal(slot.endAt.getTime() - slot.startAt.getTime(), 20 * 60 * 1000);
  }
});

test('a slot that does not fit entirely inside the window is not offered', () => {
  const slots = generateSlots({
    date: DATE,
    windows: [window('09:00:00', '09:50:00')],
    busy: [],
    now: LONG_BEFORE,
  });

  assert.deepEqual(startsOf(slots), ['2026-12-02T06:00:00.000Z', '2026-12-02T06:20:00.000Z']);
});

test('no slot is offered during the 13:00-14:00 lunch break', () => {
  const slots = generateSlots({
    date: DATE,
    windows: [window('12:00:00', '15:00:00')],
    busy: [],
    now: LONG_BEFORE,
  });

  assert.deepEqual(startsOf(slots), [
    '2026-12-02T09:00:00.000Z', // 12:00
    '2026-12-02T09:20:00.000Z', // 12:20
    '2026-12-02T09:40:00.000Z', // 12:40
    '2026-12-02T11:00:00.000Z', // 14:00
    '2026-12-02T11:20:00.000Z', // 14:20
    '2026-12-02T11:40:00.000Z', // 14:40
  ]);
});

test('a slot that only partly overlaps the lunch break is not offered', () => {
  const slots = generateSlots({
    date: DATE,
    windows: [window('12:50:00', '13:30:00')], // 12:50-13:10 and 13:10-13:30
    busy: [],
    now: LONG_BEFORE,
  });

  assert.deepEqual(slots, []);
});

test('a window for another weekday yields no slots', () => {
  const slots = generateSlots({
    date: DATE,
    windows: [window('09:00:00', '10:00:00', 4)],
    busy: [],
    now: LONG_BEFORE,
  });

  assert.deepEqual(slots, []);
});

test('slots that have already started are not offered', () => {
  const slots = generateSlots({
    date: DATE,
    windows: [window('09:00:00', '10:00:00')],
    busy: [],
    now: new Date('2026-12-02T06:20:00.000Z'), // 09:20 at the clinic
  });

  assert.deepEqual(startsOf(slots), ['2026-12-02T06:40:00.000Z']);
});

test('a slot covered by a busy interval is not offered', () => {
  const slots = generateSlots({
    date: DATE,
    windows: [window('09:00:00', '10:00:00')],
    busy: [
      {
        startAt: new Date('2026-12-02T06:20:00.000Z'),
        endAt: new Date('2026-12-02T06:40:00.000Z'),
      },
    ],
    now: LONG_BEFORE,
  });

  assert.deepEqual(startsOf(slots), ['2026-12-02T06:00:00.000Z', '2026-12-02T06:40:00.000Z']);
});

test('a busy interval removes every slot it partly overlaps', () => {
  const slots = generateSlots({
    date: DATE,
    windows: [window('09:00:00', '10:00:00')],
    busy: [
      {
        startAt: new Date('2026-12-02T06:30:00.000Z'),
        endAt: new Date('2026-12-02T06:50:00.000Z'),
      },
    ],
    now: LONG_BEFORE,
  });

  assert.deepEqual(startsOf(slots), ['2026-12-02T06:00:00.000Z']);
});

test('a busy interval that ends exactly when a slot starts does not remove it', () => {
  const slots = generateSlots({
    date: DATE,
    windows: [window('09:00:00', '09:40:00')],
    busy: [
      {
        startAt: new Date('2026-12-02T05:40:00.000Z'),
        endAt: new Date('2026-12-02T06:00:00.000Z'),
      },
    ],
    now: LONG_BEFORE,
  });

  assert.deepEqual(startsOf(slots), ['2026-12-02T06:00:00.000Z', '2026-12-02T06:20:00.000Z']);
});

test('slots from several windows on the same day come back in time order', () => {
  const slots = generateSlots({
    date: DATE,
    windows: [window('16:00:00', '16:20:00'), window('09:00:00', '09:20:00')],
    busy: [],
    now: LONG_BEFORE,
  });

  assert.deepEqual(startsOf(slots), ['2026-12-02T06:00:00.000Z', '2026-12-02T13:00:00.000Z']);
});

test('candidate slots ignore bookings and the current time but still skip lunch', () => {
  const candidates = listCandidateSlots({
    date: DATE,
    windows: [window('12:40:00', '14:20:00')],
  });

  assert.deepEqual(startsOf(candidates), ['2026-12-02T09:40:00.000Z', '2026-12-02T11:00:00.000Z']);
});
