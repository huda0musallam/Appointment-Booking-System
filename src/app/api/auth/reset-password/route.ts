import { ok, readJson, route } from '@/lib/api';
import { endSession } from '@/lib/auth/session';
import { resetPassword } from '@/lib/server/auth';
import { resetPasswordSchema } from '@/lib/validation';

// POST /api/auth/reset-password — verify the token and store the new password.
export const POST = route(async (request) => {
  const { token, password } = await readJson(request, resetPasswordSchema);
  await resetPassword(token, password);
  // Changing the password invalidates every existing session; drop this one too.
  await endSession();
  return ok({ message: 'Your password has been changed. You can sign in now.' });
});
