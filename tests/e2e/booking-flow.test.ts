// End-to-end acceptance checks. They call the real HTTP API of a running server
// and use the real database, then delete every row they created.
//
// Prerequisites: `npm run db:seed` has been run and the app is running
// (`npm run dev`). Run with: npm run test:e2e
// Set E2E_BASE_URL to test a server that is not on http://localhost:3000.

import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { authSecret } from '../../src/lib/auth/secret.ts';
import { passwordFingerprint, signToken } from '../../src/lib/auth/tokens.ts';
import { clinicDateOf } from '../../src/lib/clinic.ts';
import { db } from '../../src/prisma/db.ts';

const BASE_URL = process.env['E2E_BASE_URL'] ?? 'http://localhost:3000';
const RUN_ID = `${Date.now()}`;
const PASSWORD = 'E2e-password-123';
const SLOT_TAKEN_MESSAGE = 'This appointment is no longer available. Please choose another time.';
const HOUR_MS = 60 * 60 * 1000;

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- loose JSON in tests

/** A tiny HTTP client that keeps its own session cookie, like one browser. */
class Client {
  private cookie = '';

  async call(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<{ status: number; body: Json }> {
    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(this.cookie ? { cookie: this.cookie } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    for (const setCookie of response.headers.getSetCookie()) {
      const [pair] = setCookie.split(';');
      if (pair.startsWith('session=')) this.cookie = pair === 'session=' ? '' : pair;
    }

    const text = await response.text();
    return { status: response.status, body: text ? (JSON.parse(text) as Json) : {} };
  }

  get = (path: string) => this.call('GET', path);
  post = (path: string, body?: unknown) => this.call('POST', path, body);
  patch = (path: string, body?: unknown) => this.call('PATCH', path, body);
  delete = (path: string) => this.call('DELETE', path);
}

const emailFor = (label: string) => `e2e-${label}-${RUN_ID}@clinic.example`;

const guest = new Client();
const admin = new Client();
const patientA = new Client();
const patientB = new Client();
const doctorOneClient = new Client();

const state = {
  specializationId: '',
  doctorOneId: '',
  doctorTwoId: '',
  patientAId: '',
  patientBId: '',
  farDate: '',
  farSlots: [] as { startAt: string; endAt: string }[],
  firstAppointmentId: '',
  doctorTwoAppointmentId: '',
};

// Open every day, all day, so a slot always exists both far ahead and within 12 hours.
const ALL_WEEK = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
  dayOfWeek,
  startTime: '00:00',
  endTime: '23:40',
}));

async function slotsOn(doctorId: string, date: string) {
  const response = await guest.get(`/api/doctors/${doctorId}/availability?date=${date}`);
  assert.equal(response.status, 200);
  return response.body.data.slots as { startAt: string; endAt: string }[];
}

before(async () => {
  const seedPassword = process.env['SEED_PASSWORD'];
  assert.ok(seedPassword, 'SEED_PASSWORD must be set in .env (run npm run db:seed first)');

  const login = await admin.post('/api/auth/login', {
    email: 'admin@clinic.example',
    password: seedPassword,
  });
  assert.equal(login.status, 200, 'the seeded admin must be able to sign in');

  const specializations = await guest.get('/api/specializations');
  state.specializationId = specializations.body.data.specializations[0].id;

  for (const label of ['doctor-one', 'doctor-two'] as const) {
    const created = await admin.post('/api/admin/doctors', {
      name: `E2E ${label}`,
      email: emailFor(label),
      password: PASSWORD,
      specializationId: state.specializationId,
      bio: 'Automated test account',
      experienceYears: 3,
      consultationFee: 100,
      availability: ALL_WEEK,
    });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    if (label === 'doctor-one') state.doctorOneId = created.body.data.doctor.id;
    else state.doctorTwoId = created.body.data.doctor.id;
  }

  // A date three days ahead: every slot on it is more than 12 hours away.
  state.farDate = clinicDateOf(new Date(Date.now() + 72 * HOUR_MS));
});

after(async () => {
  const doctorIds = [state.doctorOneId, state.doctorTwoId].filter(Boolean);
  const emails = ['doctor-one', 'doctor-two', 'patient-a', 'patient-b'].map(emailFor);
  try {
    if (doctorIds.length > 0) {
      await db.orm.public.Appointment.where((a) => a.doctorId.in(doctorIds)).deleteAll();
      await db.orm.public.Doctor.where((d) => d.id.in(doctorIds)).deleteAll();
    }
    await db.orm.public.User.where((u) => u.email.in(emails)).deleteAll();
  } finally {
    await db.close();
  }
});

test('a new patient can register, sign out, and sign in again', async () => {
  const registered = await patientA.post('/api/auth/register', {
    name: 'E2E Patient A',
    email: emailFor('patient-a'),
    password: PASSWORD,
    phone: '+966500000001',
  });
  assert.equal(registered.status, 201, JSON.stringify(registered.body));
  assert.equal(registered.body.data.user.role, 'PATIENT');
  assert.equal('passwordHash' in registered.body.data.user, false);
  state.patientAId = registered.body.data.user.id;

  assert.equal((await patientA.get('/api/auth/me')).status, 200);
  assert.equal((await patientA.post('/api/auth/logout')).status, 200);
  assert.equal((await patientA.get('/api/auth/me')).status, 401);

  const wrong = await patientA.post('/api/auth/login', {
    email: emailFor('patient-a'),
    password: 'not-the-password',
  });
  assert.equal(wrong.status, 401);

  const login = await patientA.post('/api/auth/login', {
    email: emailFor('patient-a'),
    password: PASSWORD,
  });
  assert.equal(login.status, 200);
  assert.equal((await patientA.get('/api/auth/me')).body.data.user.email, emailFor('patient-a'));

  const second = await patientB.post('/api/auth/register', {
    name: 'E2E Patient B',
    email: emailFor('patient-b'),
    password: PASSWORD,
  });
  assert.equal(second.status, 201);
  state.patientBId = second.body.data.user.id;
});

test('registering an email that is already used is rejected with 409', async () => {
  const duplicate = await guest.post('/api/auth/register', {
    name: 'Duplicate',
    email: emailFor('patient-a'),
    password: PASSWORD,
  });
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.error.code, 'EMAIL_TAKEN');
});

test('invalid registration data is rejected with field errors', async () => {
  const invalid = await guest.post('/api/auth/register', {
    name: 'x',
    email: 'not-an-email',
    password: '123',
  });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error.code, 'VALIDATION_ERROR');
  assert.deepEqual(Object.keys(invalid.body.error.fields).sort(), ['email', 'name', 'password']);
});

test('a patient can browse specializations, doctors, and doctor details', async () => {
  const specializations = await patientA.get('/api/specializations');
  assert.equal(specializations.status, 200);
  assert.ok(specializations.body.data.specializations.length >= 1);

  const doctors = await patientA.get(`/api/doctors?specializationId=${state.specializationId}`);
  assert.equal(doctors.status, 200);
  const listed = doctors.body.data.doctors as Json[];
  assert.ok(listed.some((doctor) => doctor.id === state.doctorOneId));
  assert.ok(listed.every((doctor) => doctor.specialization.id === state.specializationId));
  assert.ok(listed.every((doctor) => !('email' in doctor) && !('passwordHash' in doctor)));

  const details = await patientA.get(`/api/doctors/${state.doctorOneId}`);
  assert.equal(details.status, 200);
  assert.equal(details.body.data.doctor.consultationFee, 100);
});

test('available slots are 20 minutes long and none falls in the lunch break', async () => {
  state.farSlots = await slotsOn(state.doctorOneId, state.farDate);
  assert.ok(state.farSlots.length > 0);

  for (const slot of state.farSlots) {
    const start = new Date(slot.startAt);
    const end = new Date(slot.endAt);
    assert.equal(end.getTime() - start.getTime(), 20 * 60 * 1000);

    // 13:00-14:00 at the clinic (UTC+3) is 10:00-11:00 UTC.
    const startMinutesUtc = start.getUTCHours() * 60 + start.getUTCMinutes();
    const overlapsLunch = startMinutesUtc < 11 * 60 && startMinutesUtc + 20 > 10 * 60;
    assert.equal(overlapsLunch, false, `slot ${slot.startAt} overlaps the lunch break`);
  }
});

test('a guest cannot create a booking (401)', async () => {
  const response = await guest.post('/api/appointments', {
    doctorId: state.doctorOneId,
    startAt: state.farSlots[0].startAt,
  });
  assert.equal(response.status, 401);
});

test('a patient books an available slot and it is no longer offered', async () => {
  const slot = state.farSlots[0];
  const booked = await patientA.post('/api/appointments', {
    doctorId: state.doctorOneId,
    startAt: slot.startAt,
  });
  assert.equal(booked.status, 201, JSON.stringify(booked.body));
  assert.equal(booked.body.data.appointment.status, 'BOOKED');
  state.firstAppointmentId = booked.body.data.appointment.id;

  const remaining = await slotsOn(state.doctorOneId, state.farDate);
  assert.equal(
    remaining.some((candidate) => candidate.startAt === slot.startAt),
    false,
  );
});

test('two simultaneous requests for one slot: exactly one succeeds, the other gets 409', async () => {
  const slot = state.farSlots[1];
  const body = { doctorId: state.doctorOneId, startAt: slot.startAt };

  const [first, second] = await Promise.all([
    patientA.post('/api/appointments', body),
    patientB.post('/api/appointments', body),
  ]);

  assert.deepEqual([first.status, second.status].sort(), [201, 409]);
  const loser = first.status === 409 ? first : second;
  assert.equal(loser.body.error.code, 'SLOT_UNAVAILABLE');
  assert.equal(loser.body.error.message, SLOT_TAKEN_MESSAGE);
});

test('a burst of ten simultaneous requests for one slot produces a single booking', async () => {
  const slot = state.farSlots[2];
  const body = { doctorId: state.doctorOneId, startAt: slot.startAt };

  const responses = await Promise.all(
    Array.from({ length: 10 }, (_, index) =>
      (index % 2 === 0 ? patientA : patientB).post('/api/appointments', body),
    ),
  );

  const statuses = responses.map((response) => response.status);
  assert.equal(statuses.filter((status) => status === 201).length, 1, statuses.join(','));
  assert.equal(statuses.filter((status) => status === 409).length, 9, statuses.join(','));
});

test('a patient cannot book a slot that overlaps their own appointment with another doctor', async () => {
  // Patient A already holds farSlots[0] with doctor one.
  const response = await patientA.post('/api/appointments', {
    doctorId: state.doctorTwoId,
    startAt: state.farSlots[0].startAt,
  });
  assert.equal(response.status, 409);
  assert.equal(response.body.error.code, 'PATIENT_OVERLAP');
});

test('a time that is not one of the doctor’s slots is rejected', async () => {
  const lunch = await patientA.post('/api/appointments', {
    doctorId: state.doctorOneId,
    startAt: `${state.farDate}T13:00:00+03:00`,
  });
  assert.equal(lunch.status, 400);
  assert.equal(lunch.body.error.code, 'INVALID_SLOT');

  const misaligned = await patientA.post('/api/appointments', {
    doctorId: state.doctorOneId,
    startAt: `${state.farDate}T09:07:00+03:00`,
  });
  assert.equal(misaligned.status, 400);
});

test('a slot in the past is rejected', async () => {
  const yesterday = clinicDateOf(new Date(Date.now() - 24 * HOUR_MS));
  const response = await patientA.post('/api/appointments', {
    doctorId: state.doctorOneId,
    startAt: `${yesterday}T09:00:00+03:00`,
  });
  assert.equal(response.status, 409);
});

test('a patientId sent by the client is ignored; the booking belongs to the session user', async () => {
  const slot = state.farSlots[3];
  const booked = await patientB.post('/api/appointments', {
    doctorId: state.doctorTwoId,
    startAt: slot.startAt,
    patientId: state.patientAId,
  });
  assert.equal(booked.status, 201, JSON.stringify(booked.body));
  state.doctorTwoAppointmentId = booked.body.data.appointment.id;

  const mineB = (await patientB.get('/api/appointments/my')).body.data.appointments as Json[];
  const mineA = (await patientA.get('/api/appointments/my')).body.data.appointments as Json[];
  assert.ok(mineB.some((appointment) => appointment.id === state.doctorTwoAppointmentId));
  assert.equal(
    mineA.some((appointment) => appointment.id === state.doctorTwoAppointmentId),
    false,
  );
});

test('a patient cannot cancel another patient’s appointment', async () => {
  const response = await patientB.patch(`/api/appointments/${state.firstAppointmentId}/cancel`);
  assert.equal(response.status, 404);
});

test('cancelling with more than 12 hours left succeeds and frees the slot', async () => {
  const cancelled = await patientA.patch(`/api/appointments/${state.firstAppointmentId}/cancel`);
  assert.equal(cancelled.status, 200, JSON.stringify(cancelled.body));
  assert.equal(cancelled.body.data.appointment.status, 'CANCELLED');

  const slots = await slotsOn(state.doctorOneId, state.farDate);
  assert.ok(slots.some((slot) => slot.startAt === state.farSlots[0].startAt));

  const again = await patientA.patch(`/api/appointments/${state.firstAppointmentId}/cancel`);
  assert.equal(again.status, 409);
  assert.equal(again.body.error.code, 'ALREADY_CANCELLED');
});

test('a cancelled slot can be booked again', async () => {
  const rebooked = await patientB.post('/api/appointments', {
    doctorId: state.doctorOneId,
    startAt: state.farSlots[0].startAt,
  });
  assert.equal(rebooked.status, 201, JSON.stringify(rebooked.body));
});

test('cancelling inside the 12-hour window is rejected by the server', async (t) => {
  const now = Date.now();
  const dates = [clinicDateOf(new Date(now)), clinicDateOf(new Date(now + 24 * HOUR_MS))];
  const upcoming = (
    await Promise.all(dates.map((date) => slotsOn(state.doctorTwoId, date)))
  ).flat();
  const soon = upcoming.find((slot) => new Date(slot.startAt).getTime() - now < 11 * HOUR_MS);
  if (!soon) {
    t.skip('no free slot within the next 11 hours');
    return;
  }

  const booked = await patientA.post('/api/appointments', {
    doctorId: state.doctorTwoId,
    startAt: soon.startAt,
  });
  assert.equal(booked.status, 201, JSON.stringify(booked.body));
  const appointmentId = booked.body.data.appointment.id as string;

  const cancelled = await patientA.patch(`/api/appointments/${appointmentId}/cancel`);
  assert.equal(cancelled.status, 409);
  assert.equal(cancelled.body.error.code, 'CANCELLATION_NOT_ALLOWED');

  const mine = (await patientA.get('/api/appointments/my')).body.data.appointments as Json[];
  const listed = mine.find((appointment) => appointment.id === appointmentId);
  assert.equal(listed?.status, 'BOOKED');
  assert.equal(listed?.canCancel, false);
});

test('the patient dashboard lists the patient’s own booked and cancelled appointments', async () => {
  const response = await patientA.get('/api/appointments/my');
  assert.equal(response.status, 200);
  const appointments = response.body.data.appointments as Json[];

  const statuses = new Set(appointments.map((appointment) => appointment.status));
  assert.ok(statuses.has('BOOKED'));
  assert.ok(statuses.has('CANCELLED'));

  for (const appointment of appointments) {
    assert.ok(appointment.doctor.name);
    assert.ok(appointment.doctor.specialization.name);
    assert.equal(typeof appointment.canCancel, 'boolean');
  }
});

test('a patient is refused on admin and doctor endpoints (403) and a guest gets 401', async () => {
  assert.equal((await patientA.get('/api/admin/appointments')).status, 403);
  assert.equal((await patientA.get('/api/doctor/appointments')).status, 403);
  assert.equal(
    (await patientA.patch(`/api/admin/doctors/${state.doctorOneId}`, { experienceYears: 9 }))
      .status,
    403,
  );
  assert.equal((await patientA.delete(`/api/admin/doctors/${state.doctorOneId}`)).status, 403);

  assert.equal((await guest.get('/api/admin/appointments')).status, 401);
  assert.equal((await guest.get('/api/doctor/appointments')).status, 401);
  assert.equal((await guest.get('/api/appointments/my')).status, 401);
});

test('a doctor or an admin cannot book as a patient (403)', async () => {
  const response = await admin.post('/api/appointments', {
    doctorId: state.doctorOneId,
    startAt: state.farSlots[5].startAt,
  });
  assert.equal(response.status, 403);
});

test('a doctor sees their own appointments and not another doctor’s', async () => {
  const login = await doctorOneClient.post('/api/auth/login', {
    email: emailFor('doctor-one'),
    password: PASSWORD,
  });
  assert.equal(login.status, 200);
  assert.equal(login.body.data.user.role, 'DOCTOR');

  const response = await doctorOneClient.get('/api/doctor/appointments');
  assert.equal(response.status, 200);
  const appointments = response.body.data.appointments as Json[];

  assert.ok(appointments.length >= 3);
  assert.ok(appointments.some((appointment) => appointment.id === state.firstAppointmentId));
  assert.equal(
    appointments.some((appointment) => appointment.id === state.doctorTwoAppointmentId),
    false,
  );
  assert.ok(appointments.every((appointment) => appointment.patient.name));
  assert.ok(appointments.every((appointment) => !('email' in appointment.patient)));

  const onDate = await doctorOneClient.get(`/api/doctor/appointments?date=${state.farDate}`);
  assert.equal(onDate.status, 200);
  assert.ok(onDate.body.data.appointments.length >= 3);
});

test('an admin sees appointments of every doctor', async () => {
  const response = await admin.get('/api/admin/appointments?limit=200');
  assert.equal(response.status, 200);
  const ids = (response.body.data.appointments as Json[]).map((appointment) => appointment.id);
  assert.ok(ids.includes(state.firstAppointmentId));
  assert.ok(ids.includes(state.doctorTwoAppointmentId));

  const cancelledOnly = await admin.get('/api/admin/appointments?status=CANCELLED&limit=200');
  assert.ok(
    (cancelledOnly.body.data.appointments as Json[]).every(
      (appointment) => appointment.status === 'CANCELLED',
    ),
  );
});

test('a password reset link works once and signs out old sessions', async () => {
  const email = emailFor('patient-b');

  const unknown = await guest.post('/api/auth/forgot-password', { email: emailFor('nobody') });
  const known = await guest.post('/api/auth/forgot-password', { email });
  assert.equal(unknown.status, 200);
  assert.equal(known.status, 200);
  assert.deepEqual(
    unknown.body,
    known.body,
    'the response must not reveal whether the email exists',
  );

  const bad = await guest.post('/api/auth/reset-password', {
    token: 'not-a-token',
    password: 'Another-password-1',
  });
  assert.equal(bad.status, 400);

  // The link is never returned by the API, so build the same token the server
  // would email, from the secret and the stored hash.
  const user = await db.orm.public.User.select('id', 'passwordHash').where({ email }).first();
  assert.ok(user);
  const secret = authSecret();
  const token = signToken(
    { typ: 'reset', sub: user.id, pwd: passwordFingerprint(user.passwordHash, secret) },
    secret,
    600,
  );

  const newPassword = 'Brand-new-password-9';
  const reset = await guest.post('/api/auth/reset-password', { token, password: newPassword });
  assert.equal(reset.status, 200, JSON.stringify(reset.body));

  assert.equal((await patientB.get('/api/auth/me')).status, 401, 'old session must be invalid');

  const reused = await guest.post('/api/auth/reset-password', {
    token,
    password: 'Third-pass-123',
  });
  assert.equal(reused.status, 400, 'a reset token must work only once');

  const oldLogin = await guest.post('/api/auth/login', { email, password: PASSWORD });
  assert.equal(oldLogin.status, 401);
  const newLogin = await patientB.post('/api/auth/login', { email, password: newPassword });
  assert.equal(newLogin.status, 200);
});

test('an admin can update a doctor, and a deactivated doctor can no longer be booked', async () => {
  const updated = await admin.patch(`/api/admin/doctors/${state.doctorTwoId}`, {
    consultationFee: 175.5,
    experienceYears: 4,
  });
  assert.equal(updated.status, 200, JSON.stringify(updated.body));
  assert.equal(updated.body.data.doctor.consultationFee, 175.5);
  assert.equal(updated.body.data.doctor.experienceYears, 4);

  const removed = await admin.delete(`/api/admin/doctors/${state.doctorTwoId}`);
  assert.equal(removed.status, 200);
  assert.equal(removed.body.data.doctor.isActive, false);

  const doctors = (await guest.get('/api/doctors')).body.data.doctors as Json[];
  assert.equal(
    doctors.some((doctor) => doctor.id === state.doctorTwoId),
    false,
  );
  assert.equal((await guest.get(`/api/doctors/${state.doctorTwoId}`)).status, 404);

  const booking = await patientA.post('/api/appointments', {
    doctorId: state.doctorTwoId,
    startAt: state.farSlots[6].startAt,
  });
  assert.equal(booking.status, 409);
  assert.equal(booking.body.error.code, 'DOCTOR_UNAVAILABLE');
});

test('malformed ids, dates, and JSON are rejected with 400', async () => {
  assert.equal((await guest.get('/api/doctors/not-a-uuid')).status, 400);
  assert.equal(
    (await guest.get(`/api/doctors/${state.doctorOneId}/availability?date=2026-02-30`)).status,
    400,
  );
  assert.equal((await guest.get(`/api/doctors/${state.doctorOneId}/availability`)).status, 400);

  const response = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{not json',
  });
  assert.equal(response.status, 400);
});
