// Signed, expiring tokens (HMAC-SHA256). Used for the session cookie and for
// password-reset links. A token is `<payload>.<signature>`, both base64url.
// The payload is readable by the holder but cannot be changed without the
// server secret, so never put secrets inside it.

import { createHmac, timingSafeEqual } from 'node:crypto';

export type TokenType = 'session' | 'reset';

export type TokenPayload = {
  typ: TokenType;
  /** User id. */
  sub: string;
  /** Fingerprint of the user's password hash at signing time. */
  pwd?: string;
  /** Expiry, seconds since the Unix epoch. */
  exp: number;
};

function sign(encodedPayload: string, secret: string): Buffer {
  return createHmac('sha256', secret).update(encodedPayload).digest();
}

export function signToken(
  payload: Omit<TokenPayload, 'exp'>,
  secret: string,
  ttlSeconds: number,
  now: Date = new Date(),
): string {
  const exp = Math.floor(now.getTime() / 1000) + ttlSeconds;
  const encodedPayload = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  return `${encodedPayload}.${sign(encodedPayload, secret).toString('base64url')}`;
}

/** Returns the payload of a valid, unexpired token, otherwise null. */
export function verifyToken(
  token: string,
  secret: string,
  now: Date = new Date(),
): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, encodedSignature] = parts;
  if (!encodedPayload || !encodedSignature) return null;

  const expected = sign(encodedPayload, secret);
  const actual = Buffer.from(encodedSignature, 'base64url');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (typeof payload !== 'object' || payload === null) return null;

  const { typ, sub, pwd, exp } = payload as Record<string, unknown>;
  if (typ !== 'session' && typ !== 'reset') return null;
  if (typeof sub !== 'string' || typeof exp !== 'number') return null;
  if (pwd !== undefined && typeof pwd !== 'string') return null;
  if (exp * 1000 <= now.getTime()) return null;

  return { typ, sub, pwd, exp };
}

/**
 * A short keyed digest of a password hash. Tokens carry it so that changing
 * the password invalidates every token issued before the change: that is what
 * makes a reset token single-use and signs out old sessions after a reset.
 */
export function passwordFingerprint(passwordHash: string, secret: string): string {
  return createHmac('sha256', secret)
    .update(`password-fingerprint:${passwordHash}`)
    .digest('base64url')
    .slice(0, 22);
}
