// Account operations: register, sign in, and the password-reset flow.

import { db } from '@/prisma/db';
import { ApiError, apiErrors, isUniqueViolation } from '@/lib/api';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { authSecret } from '@/lib/auth/secret';
import { passwordFingerprint, signToken, verifyToken } from '@/lib/auth/tokens';
import type { SessionUser } from '@/lib/auth/session';

const RESET_TOKEN_TTL_SECONDS = 30 * 60;

// Verified against when the email is unknown, so a sign-in attempt takes about
// as long whether or not the account exists.
const DUMMY_HASH =
  'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

type AccountWithHash = SessionUser & { passwordHash: string };

function emailTaken(): ApiError {
  return apiErrors.conflict('EMAIL_TAKEN', 'This email is already registered.');
}

/** Creates a PATIENT account. Public registration can never create another role. */
export async function registerPatient(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<AccountWithHash> {
  const passwordHash = await hashPassword(input.password);

  try {
    const user = await db.orm.public.User.select(
      'id',
      'name',
      'email',
      'phone',
      'role',
      'passwordHash',
    ).create({
      name: input.name,
      email: input.email,
      passwordHash,
      phone: input.phone ?? null,
      role: 'PATIENT',
    });
    return user;
  } catch (error) {
    if (isUniqueViolation(error)) throw emailTaken();
    throw error;
  }
}

/** Returns the account for a correct email and password; otherwise throws 401. */
export async function authenticate(email: string, password: string): Promise<AccountWithHash> {
  const user = await db.orm.public.User.select(
    'id',
    'name',
    'email',
    'phone',
    'role',
    'passwordHash',
  )
    .where({ email })
    .first();

  const passwordMatches = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !passwordMatches) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.');
  }
  return user;
}

/**
 * Builds a password-reset token for an email, or null when no account uses it.
 * The token expires after 30 minutes and stops working as soon as the password
 * changes, so it can be used only once.
 */
export async function createPasswordResetToken(
  email: string,
): Promise<{ token: string; email: string } | null> {
  const user = await db.orm.public.User.select('id', 'email', 'passwordHash')
    .where({ email })
    .first();
  if (!user) return null;

  const secret = authSecret();
  const token = signToken(
    { typ: 'reset', sub: user.id, pwd: passwordFingerprint(user.passwordHash, secret) },
    secret,
    RESET_TOKEN_TTL_SECONDS,
  );
  return { token, email: user.email };
}

/** Verifies a reset token and stores the new password hash. */
export async function resetPassword(token: string, newPassword: string): Promise<void> {
  const invalid = () =>
    apiErrors.badRequest(
      'INVALID_RESET_TOKEN',
      'This password reset link is invalid or has expired.',
    );

  const secret = authSecret();
  const payload = verifyToken(token, secret);
  if (!payload || payload.typ !== 'reset') throw invalid();

  const newHash = await hashPassword(newPassword);

  await db.transaction(async (tx) => {
    // Lock the row so two requests with the same token cannot both succeed.
    const user = await tx.orm.public.User.where({ id: payload.sub }).forNoKeyUpdate().first();
    if (!user || payload.pwd !== passwordFingerprint(user.passwordHash, secret)) throw invalid();

    await tx.orm.public.User.where({ id: user.id }).update({ passwordHash: newHash });
  });
}
