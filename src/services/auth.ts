export type LoginInput = {
  email: string;
  password: string;
};

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
};

export type PasswordResetRequest = {
  email: string;
};

export type PasswordResetInput = {
  token: string;
  password: string;
};

export class AuthServiceError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'AuthServiceError';
  }
}

async function post(path: string, body: object): Promise<void> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AuthServiceError('We could not reach the account service. Please try again.', 0);
  }

  if (response.ok) return;
  const payload: unknown = await response.json().catch(() => null);
  const message =
    typeof payload === 'object' && payload !== null && 'error' in payload
      ? (payload as { error?: { message?: string } }).error?.message
      : undefined;
  throw new AuthServiceError(
    message ?? 'The account service could not complete your request.',
    response.status,
  );
}

export function login(input: LoginInput): Promise<void> {
  return post('/api/auth/login', input);
}

export function register(input: RegisterInput): Promise<void> {
  return post('/api/auth/register', input);
}

export function requestPasswordReset(input: PasswordResetRequest): Promise<void> {
  return post('/api/auth/forgot-password', input);
}

export function resetPassword(input: PasswordResetInput): Promise<void> {
  return post('/api/auth/reset-password', input);
}
