import { ok, readJson, route } from '@/lib/api';
import { requireUser } from '@/lib/auth/session';
import { bookAppointment } from '@/lib/server/appointments';
import { createAppointmentSchema } from '@/lib/validation';

// POST /api/appointments — book a slot for the signed-in patient.
export const POST = route(async (request) => {
  const patient = await requireUser('PATIENT');
  const { doctorId, startAt } = await readJson(request, createAppointmentSchema);

  // The patient always comes from the session, never from the request body.
  const appointment = await bookAppointment({ patientId: patient.id, doctorId, startAt });
  return ok({ appointment }, 201);
});
