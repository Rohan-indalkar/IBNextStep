import axiosInstance from './axiosInstance';

// Backend: AdminDashboardController — GET /api/admin/dashboard/stats
// -> ApiResponse<AdminDashboardStats>
// { totalStudents, totalTrainers, totalHr, activeBatches, totalCourses, activePlacementDrives }
export function getDashboardStats() {
  return axiosInstance.get('/admin/dashboard/stats');
}
