import axiosInstance from './axiosInstance';

// Every call maps 1:1 to BatchController.java.

// GET /api/admin/batches?name&page&size -> ApiResponse<PagedResponse<Batch>>
export function searchBatches({ name, page = 0, size = 10 } = {}) {
  return axiosInstance.get('/admin/batches', {
    params: { name: name || undefined, page, size },
  });
}

// GET /api/admin/batches/{id} -> ApiResponse<Batch>
export function getBatchById(id) {
  return axiosInstance.get(`/admin/batches/${id}`);
}

// POST /api/admin/batches
// Body (BatchRequest): { name, courseId, startDate, endDate }
export function createBatch(payload) {
  return axiosInstance.post('/admin/batches', payload);
}

// PUT /api/admin/batches/{id}
export function updateBatch(id, payload) {
  return axiosInstance.put(`/admin/batches/${id}`, payload);
}

// PATCH /api/admin/batches/{id}/deactivate
export function deactivateBatch(id) {
  return axiosInstance.patch(`/admin/batches/${id}/deactivate`);
}

// PUT /api/admin/batches/{id}/technical-trainer  Body: { trainerId }
export function assignTechnicalTrainer(id, trainerId) {
  return axiosInstance.put(`/admin/batches/${id}/technical-trainer`, { trainerId });
}

// PUT /api/admin/batches/{id}/soft-skill-trainer  Body: { trainerId }
export function assignSoftSkillTrainer(id, trainerId) {
  return axiosInstance.put(`/admin/batches/${id}/soft-skill-trainer`, { trainerId });
}

// PUT /api/admin/batches/{id}/technical-trainer/change  Body: { trainerId }
export function changeTechnicalTrainer(id, trainerId) {
  return axiosInstance.put(`/admin/batches/${id}/technical-trainer/change`, { trainerId });
}

// PUT /api/admin/batches/{id}/soft-skill-trainer/change  Body: { trainerId }
export function changeSoftSkillTrainer(id, trainerId) {
  return axiosInstance.put(`/admin/batches/${id}/soft-skill-trainer/change`, { trainerId });
}

// GET /api/admin/batches/{id}/timetable -> ApiResponse<TimetableEntry[]>
export function getBatchTimetable(id) {
  return axiosInstance.get(`/admin/batches/${id}/timetable`);
}

// POST /api/admin/batches/{id}/timetable  Body: { date, topic, trainerId }
export function addTimetableEntry(id, payload) {
  return axiosInstance.post(`/admin/batches/${id}/timetable`, payload);
}

// PUT /api/admin/batches/{id}/students  Body: { studentIds: [] }
export function assignStudentsToBatch(id, studentIds) {
  return axiosInstance.put(`/admin/batches/${id}/students`, { studentIds });
}

// DELETE /api/admin/batches/{id}/students/{studentId}
export function removeStudentFromBatch(id, studentId) {
  return axiosInstance.delete(`/admin/batches/${id}/students/${studentId}`);
}

// POST /api/admin/batches/{id}/students/bulk-import (multipart) -> ApiResponse<BulkImportResult>
export function bulkImportBatchStudents(id, file) {
  const formData = new FormData();
  formData.append('file', file);
  return axiosInstance.post(`/admin/batches/${id}/students/bulk-import`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}
