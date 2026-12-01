import { ok, parseWith, route } from '@/lib/api';
import { requireUser } from '@/lib/auth/session';
import { listAllAppointments } from '@/lib/server/appointments';
import { adminAppointmentsQuerySchema } from '@/lib/validation';

// GET /api/admin/appointments?status=&limit=&offset= — every appointment, for admins.
export const GET = route(async (request) => {
  await requireUser('ADMIN');
  const params = request.nextUrl.searchParams;
  const filters = parseWith(adminAppointmentsQuerySchema, {
    status: params.get('status') ?? undefined,
    limit: params.get('limit') ?? undefined,
    offset: params.get('offset') ?? undefined,
  });
  return ok({ appointments: await listAllAppointments(filters), ...filters });
});
