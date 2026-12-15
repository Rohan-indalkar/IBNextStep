import axiosInstance from './axiosInstance';

// Every call maps 1:1 to DepartmentController.java.

// GET /api/admin/departments?name&page&size -> ApiResponse<PagedResponse<Department>>
export function searchDepartments({ name, page = 0, size = 10 } = {}) {
  return axiosInstance.get('/admin/departments', {
    params: { name: name || undefined, page, size },
  });
}

// GET /api/admin/departments/{id} -> ApiResponse<Department>
export function getDepartmentById(id) {
  return axiosInstance.get(`/admin/departments/${id}`);
}

// POST /api/admin/departments  Body (DepartmentRequest): { name, description }
export function createDepartment(payload) {
  return axiosInstance.post('/admin/departments', payload);
}

// PUT /api/admin/departments/{id}
export function updateDepartment(id, payload) {
  return axiosInstance.put(`/admin/departments/${id}`, payload);
}

// DELETE /api/admin/departments/{id}
export function deleteDepartment(id) {
  return axiosInstance.delete(`/admin/departments/${id}`);
}
