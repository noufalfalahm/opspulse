export type UserRole = 'admin' | 'viewer';

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginValidationErrors {
  email?: string;
  password?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateLoginCredentials = (
  credentials: LoginCredentials,
): LoginValidationErrors => {
  const errors: LoginValidationErrors = {};
  const email = credentials.email.trim();

  if (!email) {
    errors.email = 'Alamat email wajib diisi.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Masukkan format alamat email yang valid.';
  }

  if (!credentials.password) {
    errors.password = 'Kata sandi wajib diisi.';
  } else if (credentials.password.length < 6) {
    errors.password = 'Kata sandi minimal 6 karakter.';
  }

  return errors;
};

export const hasLoginErrors = (errors: LoginValidationErrors): boolean =>
  Boolean(errors.email || errors.password);

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  viewer: 'Viewer',
};
