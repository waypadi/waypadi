import { apiClient } from './client';
import { endpoints } from './endpoints';
import { ApiError } from './errors';
import {
  identifierToCredentials,
  normalizeEmail,
  userSchema,
  type LoginInput,
  type ProfileInput,
  type RegisterInput,
  type User,
} from './schemas/auth';
import type { RegistrationPolicy } from './types';

/**
 * The web client never receives tokens in the body: the API sets the
 * `wp_access`, `wp_refresh` and `wp_csrf` cookies instead.
 */
export type WebAuthResponse = {
  user: User;
  csrfToken?: string;
  accessTokenExpiresAt?: string;
  refreshTokenExpiresAt?: string;
};

export type RegistrationPending = {
  verificationRequired: true;
  code?: 'PHONE_VERIFICATION_REQUIRED' | 'EMAIL_VERIFICATION_REQUIRED';
  /** Machine-readable routing hint published by the API. */
  next?: 'verify-phone' | 'verify-email';
  channel: 'phone' | 'email';
  phone: string;
  email?: string;
  message: string;
  resendCooldownSeconds?: number;
  /** Present only while the API runs with OTP_DEV_MODE=true. */
  devCode?: string;
};

/**
 * True only when the API explicitly asks for a verification step. When both
 * platform switches are off the API returns a full session instead, and the
 * client must go straight to the signed-in area.
 */
export function isRegistrationPending(
  response: WebAuthResponse | RegistrationPending,
): response is RegistrationPending {
  return (
    'verificationRequired' in response &&
    response.verificationRequired === true
  );
}

export type OtpChannel = 'phone' | 'email';

/** Resend acknowledgement shared by the phone and email endpoints. */
export type RegistrationResendAck = {
  sent: boolean;
  channel: OtpChannel;
  phone?: string;
  email?: string;
  resendCooldownSeconds?: number;
  devCode?: string;
};

export type OtpChallenge = {
  challengeId: string;
  channel: OtpChannel;
  destination: string;
  purpose: string;
  expiresAt: string;
  /** Present only while the API runs with OTP_DEV_MODE=true. */
  devCode?: string;
};

export type OtpVerification = {
  verificationToken: string;
  expiresAt: string;
  purpose: string;
};

export type AuthSession = {
  id: string;
  clientType: 'web' | 'mobile';
  deviceId: string | null;
  deviceName: string | null;
  userAgent: string | null;
  ip: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string;
  current: boolean;
};

/** Cheap client-side check before asking the API "am I logged in?". */
export function hasSessionHint(): boolean {
  return apiClient.hasCsrfToken();
}

export async function login(
  input: LoginInput & { deviceId?: string; deviceName?: string },
): Promise<WebAuthResponse | RegistrationPending> {
  const { identifier, password } = input;
  return apiClient.post<WebAuthResponse | RegistrationPending>(
    endpoints.auth.login,
    {
      ...identifierToCredentials(identifier),
      password,
      clientType: 'web',
      ...(input.deviceId ? { deviceId: input.deviceId } : {}),
      ...(input.deviceName ? { deviceName: input.deviceName } : {}),
    },
  );
}

export async function register(
  input: RegisterInput,
): Promise<WebAuthResponse | RegistrationPending> {
  return apiClient.post<WebAuthResponse | RegistrationPending>(
    endpoints.auth.register,
    {
      phone: input.phone,
      password: input.password,
      ...(input.email ? { email: normalizeEmail(input.email) } : {}),
      ...(input.firstName ? { firstName: input.firstName } : {}),
      ...(input.lastName ? { lastName: input.lastName } : {}),
      clientType: 'web',
    },
  );
}

export async function getRegistrationPolicy(): Promise<RegistrationPolicy> {
  return apiClient.get<RegistrationPolicy>(endpoints.auth.registrationPolicy);
}

export async function verifyRegistration(input: {
  phone: string;
  code: string;
}): Promise<WebAuthResponse | RegistrationPending> {
  return apiClient.post<WebAuthResponse | RegistrationPending>(
    endpoints.auth.registerVerify,
    {
      phone: input.phone,
      code: input.code,
      clientType: 'web',
    },
  );
}

export async function resendRegistration(
  phone: string,
): Promise<RegistrationResendAck> {
  return apiClient.post<RegistrationResendAck>(
    endpoints.auth.registerResend,
    { phone },
  );
}

export async function verifyRegistrationEmail(input: {
  email: string;
  code: string;
}): Promise<WebAuthResponse> {
  return apiClient.post<WebAuthResponse>(endpoints.auth.registerEmailVerify, {
    email: normalizeEmail(input.email),
    code: input.code,
    clientType: 'web',
  });
}

export async function resendRegistrationEmail(
  email: string,
): Promise<RegistrationResendAck> {
  return apiClient.post<RegistrationResendAck>(
    endpoints.auth.registerEmailResend,
    { email: normalizeEmail(email) },
  );
}

export async function requestOtp(input: {
  phone?: string;
  email?: string;
  purpose: 'registration' | 'login' | 'password_reset';
}): Promise<OtpChallenge> {
  return apiClient.post<OtpChallenge>(endpoints.auth.otpRequest, input);
}

export async function verifyOtp(input: {
  challengeId: string;
  code: string;
}): Promise<OtpVerification> {
  return apiClient.post<OtpVerification>(endpoints.auth.otpVerify, input);
}

/** Starts the password-reset flow with either an email address or phone number. */
export async function requestPasswordReset(
  identifier: string,
): Promise<OtpChallenge> {
  return requestOtp({
    ...identifierToCredentials(identifier),
    purpose: 'password_reset',
  });
}

export async function resetPassword(input: {
  verificationToken: string;
  newPassword: string;
}): Promise<void> {
  await apiClient.post(endpoints.auth.resetPassword, input);
}

export async function refresh(): Promise<WebAuthResponse> {
  return apiClient.post<WebAuthResponse>(endpoints.auth.refresh, {
    clientType: 'web',
  });
}

export async function logout(): Promise<void> {
  try {
    await apiClient.post(endpoints.auth.logout);
  } finally {
    apiClient.clearCsrfToken();
  }
}

export async function logoutAll(): Promise<void> {
  try {
    await apiClient.post(endpoints.auth.logoutAll);
  } finally {
    apiClient.clearCsrfToken();
  }
}

export async function getSessions(): Promise<AuthSession[]> {
  return apiClient.get<AuthSession[]>(endpoints.auth.sessions);
}

export async function revokeSession(sessionId: string): Promise<void> {
  await apiClient.delete(endpoints.auth.revokeSession(sessionId));
}

export async function changePassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  await apiClient.post(endpoints.auth.changePassword, input);
}

export async function requestEmailVerification(): Promise<OtpChallenge> {
  return apiClient.post<OtpChallenge>(endpoints.auth.requestEmailVerification);
}

export async function confirmEmailVerification(input: {
  challengeId: string;
  code: string;
}): Promise<User> {
  const response = await apiClient.post<User>(
    endpoints.auth.confirmEmailVerification,
    input,
  );
  return userSchema.parse(response);
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const response = await apiClient.get<User>(endpoints.user.me);
    return userSchema.parse(response);
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      return null;
    }
    throw error;
  }
}

export async function getProfile(): Promise<User> {
  return userSchema.parse(await apiClient.get<User>(endpoints.user.profile));
}

export async function updateProfile(input: ProfileInput): Promise<User> {
  const response = await apiClient.patch<User>(endpoints.user.profile, {
    firstName: input.firstName,
    lastName: input.lastName,
    ...(input.email ? { email: normalizeEmail(input.email) } : {}),
  });
  return userSchema.parse(response);
}

export async function deleteMe(): Promise<void> {
  await apiClient.delete(endpoints.user.me);
}
