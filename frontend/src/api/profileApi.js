import axiosInstance from './axiosInstance';

// Coalesce shell and profile requests. Drop the short-lived cache on identity changes and edits.
let snapshot;
export function clearProfileCache() {
  snapshot = undefined;
}
// GET /api/profile -> ApiResponse<UserResponse>
export function getMyProfile() {
  const token = localStorage.getItem('ibns_token');
  if (snapshot?.token === token && snapshot.until > Date.now()) return snapshot.promise;
  const promise = axiosInstance.get('/profile').catch((error) => {
    if (snapshot?.promise === promise) clearProfileCache();
    throw error;
  });
  snapshot = { token, until: Date.now() + 15000, promise };
  return promise;
}

// PUT /api/profile  Body (UpdateProfileRequest): { firstName, lastName }
export function updateMyProfile(payload) {
  clearProfileCache();
  return axiosInstance.put('/profile', payload).finally(clearProfileCache);
}

// POST /api/profile/change-password
// Body (ChangePasswordRequest): { currentPassword, newPassword }
export function changeMyPassword(payload) {
  return axiosInstance.post('/profile/change-password', payload);
}

export function setTwoFactor(enabled, currentPassword) {
  clearProfileCache();
  return axiosInstance.put('/profile/two-factor', { enabled, currentPassword }).finally(clearProfileCache);
}
