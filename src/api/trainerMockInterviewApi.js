import axiosInstance from './axiosInstance';

export function searchMockInterviews(params = {}) {
  return axiosInstance.get('/trainer/mock-interviews', { params });
}

export function getMockInterview(id) {
  return axiosInstance.get(`/trainer/mock-interviews/${id}`);
}

export function createMockInterview(payload) {
  return axiosInstance.post('/trainer/mock-interviews', payload);
}

export function rescheduleMockInterview(id, payload) {
  return axiosInstance.put(`/trainer/mock-interviews/${id}/reschedule`, payload);
}

export function cancelMockInterview(id, payload) {
  return axiosInstance.patch(`/trainer/mock-interviews/${id}/cancel`, payload);
}

export function markMockInterviewConducted(id) {
  return axiosInstance.patch(`/trainer/mock-interviews/${id}/conducted`);
}

export function submitMockInterviewEvaluation(id, payload) {
  return axiosInstance.post(`/trainer/mock-interviews/${id}/evaluation`, payload);
}

export function publishMockInterview(id) {
  return axiosInstance.patch(`/trainer/mock-interviews/${id}/publish`);
}

export function getMockInterviewAnalytics(params = {}) {
  return axiosInstance.get('/trainer/mock-interviews/analytics', { params });
}
