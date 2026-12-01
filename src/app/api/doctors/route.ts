import { ok, parseWith, route } from '@/lib/api';
import { listDoctors } from '@/lib/server/catalog';
import { doctorListQuerySchema } from '@/lib/validation';

// GET /api/doctors?specializationId=&q= — public list of active doctors.
export const GET = route(async (request) => {
  const params = request.nextUrl.searchParams;
  const filters = parseWith(doctorListQuerySchema, {
    specializationId: params.get('specializationId') ?? undefined,
    q: params.get('q') ?? undefined,
  });
  return ok({ doctors: await listDoctors(filters) });
});
