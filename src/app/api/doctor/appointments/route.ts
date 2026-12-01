import { ok, parseWith, route } from '@/lib/api';
import { requireUser } from '@/lib/auth/session';
import { listDoctorAppointments } from '@/lib/server/appointments';
import { doctorAppointmentsQuerySchema } from '@/lib/validation';

// GET /api/doctor/appointments?date=YYYY-MM-DD — the signed-in doctor's own appointments.
export const GET = route(async (request) => {
  const doctorUser = await requireUser('DOCTOR');
  const { date } = parseWith(doctorAppointmentsQuerySchema, {
    date: request.nextUrl.searchParams.get('date') ?? undefined,
  });
  return ok({ appointments: await listDoctorAppointments(doctorUser.id, date) });
});
