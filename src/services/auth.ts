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

export class AuthServiceUnavailableError extends Error {
  constructor() {
    super('Authentication is not connected yet. No account or email action was performed.');
    this.name = 'AuthServiceUnavailableError';
  }
}

function notConnected(): never {
  throw new AuthServiceUnavailableError();
}

export async function login(input: LoginInput): Promise<void> {
  void input;
  notConnected();
}

export async function register(input: RegisterInput): Promise<void> {
  void input;
  notConnected();
}

export async function requestPasswordReset(input: PasswordResetRequest): Promise<void> {
  void input;
  notConnected();
}

export async function resetPassword(input: PasswordResetInput): Promise<void> {
  void input;
  notConnected();
}
