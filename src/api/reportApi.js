import axiosInstance from './axiosInstance';

// GET /api/admin/reports/summary -> ApiResponse<AdminDashboardStats>
export function getReportsSummary() {
  return axiosInstance.get('/admin/reports/summary');
}

// GET /api/admin/reports?query -> ApiResponse<ReportInfo[]>
// ReportInfo: { id, name, description, category }
export function listReports(query) {
  return axiosInstance.get('/admin/reports', { params: { query: query || undefined } });
}

// GET /api/admin/reports/users/export — binary xlsx
export function exportUsersExcel() {
  return axiosInstance.get('/admin/reports/users/export', { responseType: 'blob' });
}

// GET /api/admin/reports/users/export/pdf — binary pdf
export function exportUsersPdf() {
  return axiosInstance.get('/admin/reports/users/export/pdf', { responseType: 'blob' });
}
