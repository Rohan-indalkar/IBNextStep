import axiosInstance from './axiosInstance';

export function listAssessments(page = 0, size = 20) {
  return axiosInstance.get('/trainer/assessments', { params: { page, size } });
}

export function getAssessment(id) {
  return axiosInstance.get(`/trainer/assessments/${id}`);
}

export function createAssessment(payload) {
  return axiosInstance.post('/trainer/assessments', payload);
}

export function updateAssessment(id, payload) {
  return axiosInstance.put(`/trainer/assessments/${id}`, payload);
}

export function deleteAssessment(id) {
  return axiosInstance.delete(`/trainer/assessments/${id}`);
}

export function publishAssessment(id) {
  return axiosInstance.post(`/trainer/assessments/${id}/publish`);
}

export function analytics(id) {
  return axiosInstance.get(`/trainer/assessments/${id}/analytics`);
}
