const MINIMUM_LENGTH = 32;

/**
 * The server secret that signs session and password-reset tokens.
 * Fails loudly (naming the variable, never its value) when it is not set.
 */
export function authSecret(): string {
  const secret = process.env['AUTH_SECRET'];
  if (!secret || secret.length < MINIMUM_LENGTH) {
    throw new Error(
      `AUTH_SECRET is missing or shorter than ${MINIMUM_LENGTH} characters. Set it in .env.`,
    );
  }
  return secret;
}
