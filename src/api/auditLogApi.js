import axiosInstance from './axiosInstance';

// GET /api/admin/audit-logs?query&page&size -> ApiResponse<PagedResponse<AuditLog>>
// Backend AuditLog fields: id, userId, userEmail, role, action, details, ipAddress, timestamp
export function searchAuditLogs({ query, page = 0, size = 20 } = {}) {
  return axiosInstance.get('/admin/audit-logs', {
    params: { query: query || undefined, page, size },
  });
}
