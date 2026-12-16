import axiosInstance from './axiosInstance';

// GET /api/profile -> ApiResponse<UserResponse>
export function getMyProfile() {
  return axiosInstance.get('/profile');
}

// PUT /api/profile  Body (UpdateProfileRequest): { firstName, lastName }
export function updateMyProfile(payload) {
  return axiosInstance.put('/profile', payload);
}

// POST /api/profile/change-password
// Body (ChangePasswordRequest): { currentPassword, newPassword }
export function changeMyPassword(payload) {
  return axiosInstance.post('/profile/change-password', payload);
}

export function setTwoFactor(enabled, currentPassword) {
  return axiosInstance.put('/profile/two-factor', { enabled, currentPassword });
}
