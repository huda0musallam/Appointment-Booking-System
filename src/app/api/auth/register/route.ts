import { ok, readJson, route } from '@/lib/api';
import { startSession } from '@/lib/auth/session';
import { registerPatient } from '@/lib/server/auth';
import { registerSchema } from '@/lib/validation';

// POST /api/auth/register — create a patient account and sign it in.
export const POST = route(async (request) => {
  const input = await readJson(request, registerSchema);
  const { passwordHash, ...user } = await registerPatient(input);
  await startSession({ id: user.id, passwordHash });
  return ok({ user }, 201);
});
