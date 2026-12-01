export type AuthUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: 'PATIENT' | 'DOCTOR' | 'ADMIN';
};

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

type ApiErrorBody = { error?: { message?: string } };
type ApiEnvelope<T> = { data: T };

function getErrorMessage(payload: unknown): string | undefined {
  if (typeof payload !== 'object' || payload === null || !('error' in payload)) return undefined;
  return (payload as ApiErrorBody).error?.message;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json', ...init?.headers },
    });
  } catch {
    throw new AuthServiceError('We could not reach the account service. Please try again.', 0);
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new AuthServiceError(
      getErrorMessage(payload) ?? 'The account service could not complete your request.',
      response.status,
    );
  }
  if (typeof payload !== 'object' || payload === null || !('data' in payload)) {
    throw new AuthServiceError('The account service returned an unexpected response.', 502);
  }
  return (payload as ApiEnvelope<T>).data;
}

export function getDashboardPath(role: AuthUser['role']): string {
  switch (role) {
    case 'DOCTOR':
      return '/doctor/dashboard';
    case 'ADMIN':
      return '/admin/dashboard';
    default:
      return '/patient/appointments';
  }
}

function notifyAuthChanged(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('cura:auth-changed'));
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const result = await request<{ user: AuthUser }>('/api/auth/me');
    return result.user;
  } catch (error) {
    if (error instanceof AuthServiceError && error.status === 401) return null;
    throw error;
  }
}

export async function login(input: LoginInput): Promise<AuthUser> {
  const result = await request<{ user: AuthUser }>('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  notifyAuthChanged();
  return result.user;
}

export async function register(input: RegisterInput): Promise<AuthUser> {
  const result = await request<{ user: AuthUser }>('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  notifyAuthChanged();
  return result.user;
}

export async function logout(): Promise<void> {
  await request<{ loggedOut: boolean }>('/api/auth/logout', { method: 'POST' });
  notifyAuthChanged();
}

export async function requestPasswordReset(input: PasswordResetRequest): Promise<void> {
  await request<{ message: string }>('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}

export async function resetPassword(input: PasswordResetInput): Promise<void> {
  await request<{ message: string }>('/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}
