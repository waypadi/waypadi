import { apiClient } from './client';
import { endpoints } from './endpoints';
import type { ForgotPasswordInput, LoginInput, ProfileInput, RegisterInput, ResetPasswordInput, User } from './schemas/auth';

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

export async function requestOtp(input: {
  phone?: string;
  email?: string;
  purpose: 'registration' | 'login' | 'password_reset';
}) {
  return apiClient.post(endpoints.auth.otpRequest, input);
}

export async function verifyOtp(input: { challengeId: string; code: string }) {
  return apiClient.post(endpoints.auth.otpVerify, input);
}

export async function login(input: LoginInput & { clientType?: 'web' | 'mobile'; deviceId?: string; deviceName?: string }): Promise<AuthResponse> {
  return apiClient.post<AuthResponse>(endpoints.auth.login, input);
}

export async function register(
  input: RegisterInput &
    Partial<{
      verificationToken: string;
      clientType: 'web' | 'mobile';
      deviceId: string;
      deviceName: string;
    }>,
): Promise<AuthResponse> {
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
    if (res && typeof res === 'object' && 'user' in res && (res as any).user) {
      return (res as any).user;
    }
    return res as User;
  } catch {
    return null;
  }
}

export async function forgotPassword(input: ForgotPasswordInput): Promise<{ message: string }> {
  // Backend uses password/reset with verification token flow; keep for compatibility if used
  return apiClient.post<{ message: string }>(endpoints.auth.resetPassword, input as any);
}

export async function getProfile(): Promise<User> {
  return apiClient.get<User>(endpoints.user.profile);
}

export async function updateProfile(input: ProfileInput): Promise<User> {
  return apiClient.patch<User>(endpoints.user.profile, input);
}

export async function deleteMe(): Promise<void> {
  await apiClient.delete(endpoints.user.me);
}
