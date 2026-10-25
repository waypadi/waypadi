import { apiClient } from './client';
import { endpoints } from './endpoints';
import { userSchema, type ForgotPasswordInput, type LoginInput, type ProfileInput, type RegisterInput, type User } from './schemas/auth';
import { ApiError } from './errors';

export type WebAuthResponse = {
  user: User;
  csrfToken?: string;
  accessTokenExpiresAt?: string;
  refreshTokenExpiresAt?: string;
};

export type MobileAuthResponse = {
  user: User;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt?: string;
  refreshTokenExpiresAt?: string;
};

export type AuthResponse = WebAuthResponse | MobileAuthResponse;

export type OtpChallengeResponse = {
  challengeId: string;
  message?: string;
};

export type OtpVerificationResponse = {
  verificationToken: string;
};

export async function requestOtp(input: {
  phone?: string;
  email?: string;
  purpose: 'registration' | 'login' | 'password_reset';
}): Promise<OtpChallengeResponse> {
  return apiClient.post<OtpChallengeResponse>(endpoints.auth.otpRequest, input);
}

export async function verifyOtp(input: { challengeId: string; code: string }): Promise<OtpVerificationResponse> {
  return apiClient.post<OtpVerificationResponse>(endpoints.auth.otpVerify, input);
}

export async function login(input: LoginInput & { clientType?: 'web' | 'mobile'; deviceId?: string; deviceName?: string }): Promise<AuthResponse | undefined> {
  return apiClient.post<AuthResponse>(endpoints.auth.login, input);
}

export async function register(
  input: Omit<RegisterInput, 'confirmPassword'> & {
    phone: string;
    verificationToken: string;
    clientType?: 'web' | 'mobile';
    deviceId?: string;
    deviceName?: string;
  },
): Promise<AuthResponse | undefined> {
  return apiClient.post<AuthResponse>(endpoints.auth.register, input);
}

export async function refresh(input: { refreshToken?: string; clientType?: 'web' | 'mobile' } = {}): Promise<AuthResponse> {
  return apiClient.post<AuthResponse>(endpoints.auth.refresh, input);
}

export async function logout(): Promise<void> {
  await apiClient.post(endpoints.auth.logout);
}

export async function logoutAll(): Promise<void> {
  await apiClient.post(endpoints.auth.logoutAll);
}

export async function getSessions() {
  return apiClient.get(endpoints.auth.sessions);
}

export async function revokeSession(sessionId: string): Promise<void> {
  await apiClient.delete(endpoints.auth.revokeSession(sessionId));
}

export async function changePassword(input: { currentPassword: string; newPassword: string }): Promise<void> {
  await apiClient.post(endpoints.auth.changePassword, input);
}

export async function resetPassword(input: { verificationToken: string; newPassword: string }): Promise<void> {
  await apiClient.post(endpoints.auth.resetPassword, input);
}

export async function requestEmailVerification() {
  return apiClient.post(endpoints.auth.requestEmailVerification);
}

export async function confirmEmailVerification(input: { challengeId: string; code: string }) {
  return apiClient.post(endpoints.auth.confirmEmailVerification, input);
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const res = await apiClient.get<{ user: User } | User>(endpoints.user.me);
    const user = res && typeof res === 'object' && 'user' in res ? res.user : res;
    return userSchema.parse(user);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return null;
    throw error;
  }
}

export async function forgotPassword(input: ForgotPasswordInput): Promise<OtpChallengeResponse> {
  const response = await requestOtp({ email: input.email, purpose: 'password_reset' });
  if (!response?.challengeId) {
    throw new ApiError('The password reset request did not return a verification challenge', 502, 'INVALID_AUTH_RESPONSE', response);
  }
  return response;
}

export async function getProfile(): Promise<User> {
  return apiClient.get<User>(endpoints.user.profile);
}

export async function updateProfile(input: ProfileInput): Promise<User> {
  const response = await apiClient.patch<User | { user: User }>(endpoints.user.profile, input);
  const user = response && typeof response === 'object' && 'user' in response ? response.user : response;
  return userSchema.parse(user);
}

export async function deleteMe(): Promise<void> {
  await apiClient.delete(endpoints.user.me);
}
