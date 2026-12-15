import axiosInstance from './axiosInstance';

// GET /api/admin/placements/analytics -> ApiResponse<AdminPlacementDashboardResponse>
// Admin has zero placement-operation authority (no create/edit/publish) —
// this is intentionally read-only, matching the backend's own comment.
export function getPlacementAnalytics() {
  return axiosInstance.get('/admin/placements/analytics');
}

// GET /api/admin/placements/analytics/export/pdf — binary pdf
export function exportPlacementAnalyticsPdf() {
  return axiosInstance.get('/admin/placements/analytics/export/pdf', { responseType: 'blob' });
}

// GET /api/admin/placements/analytics/export/excel — binary xlsx
export function exportPlacementAnalyticsExcel() {
  return axiosInstance.get('/admin/placements/analytics/export/excel', { responseType: 'blob' });
}
