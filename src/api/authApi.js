import axiosInstance from './axiosInstance';

// Every call here maps 1:1 to AuthController.java — no invented endpoints.
// Note the real login flow is two steps, not one: POST /login only sends
// an OTP to the user's email; POST /verify-login-otp is what actually
// returns the JWT (AuthResponse). There is no /register endpoint in the
// backend, so no register call exists here on purpose.

export function login({ email, password }) {
  // Backend: LoginRequest { email, password } -> ApiResponse<Void>
  // (message: "OTP sent to your registered email...")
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
