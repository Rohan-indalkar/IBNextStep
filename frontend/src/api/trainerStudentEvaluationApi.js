import axiosInstance from './axiosInstance';

export function getRubric() {
  return axiosInstance.get('/trainer/student-evaluations/rubric');
}

export function getMetrics(studentId) {
  return axiosInstance.get(`/trainer/student-evaluations/metrics/${studentId}`);
}

export function getBatchOverview(batchId) {
  return axiosInstance.get(`/trainer/student-evaluations/batch/${batchId}`);
}

export function submitEvaluation(studentId, payload) {
  return axiosInstance.post(`/trainer/student-evaluations/${studentId}`, payload);
}

export function updateEvaluation(id, payload) {
  return axiosInstance.put(`/trainer/student-evaluations/${id}`, payload);
}

export function getCombined(studentId) {
  return axiosInstance.get(`/trainer/student-evaluations/combined/${studentId}`);
}

export function getStudentHistory(studentId) {
  return axiosInstance.get(`/trainer/student-evaluations/student/${studentId}`);
}

export function getEvaluation(id) {
  return axiosInstance.get(`/trainer/student-evaluations/${id}`);
}

export function exportEvaluationPdf(id) {
  return axiosInstance.get(`/trainer/student-evaluations/${id}/export/pdf`, { responseType: 'blob' });
}

export function exportEvaluationExcel(id) {
  return axiosInstance.get(`/trainer/student-evaluations/${id}/export/excel`, { responseType: 'blob' });
}
