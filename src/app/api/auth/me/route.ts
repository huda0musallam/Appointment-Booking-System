import { ok, route } from '@/lib/api';
import { requireUser } from '@/lib/auth/session';

// GET /api/auth/me — the signed-in user, so the frontend can restore its state.
export const GET = route(async () => {
  const user = await requireUser();
  return ok({ user });
});
