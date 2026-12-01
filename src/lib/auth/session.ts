// Server-side sessions. The session lives in an httpOnly cookie holding a
// signed token; JavaScript in the browser cannot read it. Every request reloads
// the user from the database, so a deleted account or a changed role or
// password takes effect immediately.

import { cookies } from 'next/headers';
import { db } from '@/prisma/db';
import type { Models } from '@/prisma/contract';
import { apiErrors } from '@/lib/api';
import { authSecret } from './secret.ts';
import { passwordFingerprint, signToken, verifyToken } from './tokens.ts';

export type UserRole = Models.public_User['role'];

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
};

const SESSION_COOKIE = 'session';
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

export async function startSession(user: { id: string; passwordHash: string }): Promise<void> {
  const secret = authSecret();
  const token = signToken(
    { typ: 'session', sub: user.id, pwd: passwordFingerprint(user.passwordHash, secret) },
    secret,
    SESSION_TTL_SECONDS,
  );

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env['NODE_ENV'] === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

/** The signed-in user, or null when there is no valid session. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const secret = authSecret();
  const payload = verifyToken(token, secret);
  if (!payload || payload.typ !== 'session') return null;

  const user = await db.orm.public.User.select(
    'id',
    'name',
    'email',
    'phone',
    'role',
    'passwordHash',
  ).first({ id: payload.sub });
  if (!user) return null;
  if (payload.pwd !== passwordFingerprint(user.passwordHash, secret)) return null;

  return { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role };
}

/**
 * Requires a signed-in user, optionally with one of the given roles.
 * Throws 401 when there is no session and 403 when the role is not allowed.
 */
export async function requireUser(...allowedRoles: UserRole[]): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw apiErrors.unauthorized();
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) throw apiErrors.forbidden();
  return user;
}
