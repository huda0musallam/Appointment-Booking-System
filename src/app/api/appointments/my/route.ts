import { ok, route } from '@/lib/api';
import { requireUser } from '@/lib/auth/session';
import { listPatientAppointments } from '@/lib/server/appointments';

// GET /api/appointments/my — the signed-in patient's own appointments.
export const GET = route(async () => {
  const patient = await requireUser('PATIENT');
  return ok({ appointments: await listPatientAppointments(patient.id) });
});
