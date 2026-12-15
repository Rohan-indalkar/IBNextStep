import axiosInstance from './axiosInstance';

// POST /api/admin/notifications
// Body (ComposeNotificationRequest): { title, message, audience } — audience
// is a Role enum value (ADMIN/HR/TRAINER/STUDENT) or omitted for "All".
export function composeNotification(payload) {
  return axiosInstance.post('/admin/notifications', payload);
}

// GET /api/notifications/me?page&size -> ApiResponse<PagedResponse<Notification>>
// The admin's own inbox — same endpoint every role uses.
export function getMyNotifications({ page = 0, size = 20 } = {}) {
  return axiosInstance.get('/notifications/me', { params: { page, size } });
}

// PATCH /api/notifications/{id}/read
export function markNotificationRead(id) {
  return axiosInstance.patch(`/notifications/${id}/read`);
}
