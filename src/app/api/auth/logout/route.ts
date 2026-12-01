import { ok, route } from '@/lib/api';
import { endSession } from '@/lib/auth/session';

// POST /api/auth/logout — remove the session cookie.
export const POST = route(async () => {
  await endSession();
  return ok({ loggedOut: true });
});
