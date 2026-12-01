import { ok, readJson, route } from '@/lib/api';
import { requireUser } from '@/lib/auth/session';
import { createDoctor } from '@/lib/server/admin-doctors';
import { createDoctorSchema } from '@/lib/validation';

// POST /api/admin/doctors — create a doctor account, profile, and weekly schedule.
export const POST = route(async (request) => {
  await requireUser('ADMIN');
  const input = await readJson(request, createDoctorSchema);
  return ok({ doctor: await createDoctor(input) }, 201);
});
