import axiosInstance from './axiosInstance';

// Login returns a session or a challenge with otpRequired set to true.
export function login({ email, password }) {
  return axiosInstance.post('/auth/login', { email, password });
}

export function verifyLoginOtp({ email, otp }) {
  // Backend: VerifyOtpRequest { email, otp } -> ApiResponse<AuthResponse>
  // AuthResponse: { token, role, email, mustChangePassword }
  return axiosInstance.post('/auth/verify-login-otp', { email, otp });
}

export function forgotPassword({ email }) {
  // Backend: ForgotPasswordRequest { email } -> ApiResponse<Void>
  return axiosInstance.post('/auth/forgot-password', { email });
}

export function resetPassword({ email, otp, newPassword }) {
  // Backend: ResetPasswordRequest { email, otp, newPassword } -> ApiResponse<Void>
  return axiosInstance.post('/auth/reset-password', { email, otp, newPassword });
}

export function logout() {
  // Backend: no request body, requires a valid Bearer token -> ApiResponse<Void>
  return axiosInstance.post('/auth/logout');
}
