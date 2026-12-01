import { ok, parseWith, readJson, route } from '@/lib/api';
import { requireUser } from '@/lib/auth/session';
import { deactivateDoctor, updateDoctor } from '@/lib/server/admin-doctors';
import { idSchema, updateDoctorSchema } from '@/lib/validation';

type Context = RouteContext<'/api/admin/doctors/[id]'>;

// PATCH /api/admin/doctors/:id — update a doctor's profile, account name/phone, or schedule.
export const PATCH = route(async (request, context: Context) => {
  await requireUser('ADMIN');
  const { id } = await context.params;
  const input = await readJson(request, updateDoctorSchema);
  return ok({ doctor: await updateDoctor(parseWith(idSchema, id), input) });
});

// DELETE /api/admin/doctors/:id — deactivate a doctor (history is kept).
export const DELETE = route(async (_request, context: Context) => {
  await requireUser('ADMIN');
  const { id } = await context.params;
  return ok({ doctor: await deactivateDoctor(parseWith(idSchema, id)) });
});
