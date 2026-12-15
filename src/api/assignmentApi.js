import axiosInstance from './axiosInstance';

export function dashboard(params = {}) {
  return axiosInstance.get('/trainer/assignments', { params });
}

export function getAssignment(id) {
  return axiosInstance.get(`/trainer/assignments/${id}`);
}

export function createAssignment(formData) {
  return axiosInstance.post('/trainer/assignments', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
}

export function updateAssignment(id, formData) {
  return axiosInstance.put(`/trainer/assignments/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
}

export function deleteAssignment(id) {
  return axiosInstance.delete(`/trainer/assignments/${id}`);
}

export function submissions(id) {
  return axiosInstance.get(`/trainer/assignments/${id}/submissions`);
}

export function submissionDetail(id, studentId) {
  return axiosInstance.get(`/trainer/assignments/${id}/submissions/${studentId}`);
}

export function gradeSubmission(id, studentId, payload) {
  return axiosInstance.post(`/trainer/assignments/${id}/submissions/${studentId}/feedback`, payload);
}
