import { ok, parseWith, route } from '@/lib/api';
import { getDoctor } from '@/lib/server/catalog';
import { idSchema } from '@/lib/validation';

// GET /api/doctors/:id — public details of one active doctor.
export const GET = route(async (_request, context: RouteContext<'/api/doctors/[id]'>) => {
  const { id } = await context.params;
  return ok({ doctor: await getDoctor(parseWith(idSchema, id)) });
});
