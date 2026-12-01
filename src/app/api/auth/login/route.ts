import { ok, readJson, route } from '@/lib/api';
import { startSession } from '@/lib/auth/session';
import { authenticate } from '@/lib/server/auth';
import { loginSchema } from '@/lib/validation';

// POST /api/auth/login — check the credentials and start a session.
export const POST = route(async (request) => {
  const { email, password } = await readJson(request, loginSchema);
  const { passwordHash, ...user } = await authenticate(email, password);
  await startSession({ id: user.id, passwordHash });
  return ok({ user });
});
