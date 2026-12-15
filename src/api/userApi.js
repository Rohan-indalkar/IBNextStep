import axiosInstance from './axiosInstance';

// Every call maps 1:1 to UserController.java. One backend resource
// (/api/admin/users) backs Students, Trainers and HR — the frontend just
// filters by role. No separate student/trainer/company endpoints exist,
// so none are invented here.

// GET /api/admin/users?query&role&page&size -> ApiResponse<PagedResponse<UserResponse>>
export function searchUsers({ query, role, page = 0, size = 10 } = {}) {
  return axiosInstance.get('/admin/users', {
    params: {
      query: query || undefined,
      role: role || undefined,
      page,
      size,
    },
  });
}

// GET /api/admin/users/{id} -> ApiResponse<UserResponse>
export function getUserById(id) {
  return axiosInstance.get(`/admin/users/${id}`);
}

// POST /api/admin/users
// Body (CreateUserRequest): { firstName, lastName, email, role, trainerType, departmentId }
export function createUser(payload) {
  return axiosInstance.post('/admin/users', payload);
}

// PUT /api/admin/users/{id}
// Body (UpdateUserRequest): { firstName, lastName, trainerType, departmentId }
export function updateUser(id, payload) {
  return axiosInstance.put(`/admin/users/${id}`, payload);
}

// PATCH /api/admin/users/{id}/activate
export function activateUser(id) {
  return axiosInstance.patch(`/admin/users/${id}/activate`);
}

// PATCH /api/admin/users/{id}/deactivate
export function deactivateUser(id) {
  return axiosInstance.patch(`/admin/users/${id}/deactivate`);
}

// POST /api/admin/users/{id}/reset-password (no body; backend emails a temp password)
export function resetUserPassword(id) {
  return axiosInstance.post(`/admin/users/${id}/reset-password`);
}

// POST /api/admin/users/bulk-import (multipart file) -> ApiResponse<BulkImportResult>
export function bulkImportUsers(file) {
  const formData = new FormData();
  formData.append('file', file);
  return axiosInstance.post('/admin/users/bulk-import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}
