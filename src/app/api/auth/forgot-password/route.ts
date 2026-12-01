import { ok, readJson, route } from '@/lib/api';
import { deliverPasswordResetLink } from '@/lib/auth/reset-delivery';
import { createPasswordResetToken } from '@/lib/server/auth';
import { forgotPasswordSchema } from '@/lib/validation';

// POST /api/auth/forgot-password — request a reset link.
// The response is identical whether or not the email belongs to an account,
// so this endpoint cannot be used to discover who is registered.
export const POST = route(async (request) => {
  const { email } = await readJson(request, forgotPasswordSchema);

  const reset = await createPasswordResetToken(email);
  if (reset) await deliverPasswordResetLink(reset.email, reset.token);

  return ok({
    message: 'إذا كان البريد الإلكتروني مسجلاً لدينا فستصلك رسالة لاستعادة كلمة المرور',
  });
});
