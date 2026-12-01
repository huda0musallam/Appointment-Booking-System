// Delivery of the password-reset link.
//
// The project has no email provider yet (email is outside the MVP scope), so
// this is the single place to plug one in. Until then:
// - in development the link is written to the server console so the flow can
//   be exercised end to end;
// - in production nothing is sent and the link is never logged.
// The link is never returned in an API response.

export async function deliverPasswordResetLink(email: string, token: string): Promise<void> {
  const baseUrl = process.env['NEXT_PUBLIC_APP_URL'] ?? 'http://localhost:3000';
  const link = `${baseUrl}/reset-password?token=${encodeURIComponent(token)}`;

  if (process.env['NODE_ENV'] === 'production') {
    console.warn('[auth] Password reset requested, but no email provider is configured.');
    return;
  }

  console.info(`[auth] Password reset link for ${email} (development only): ${link}`);
}
