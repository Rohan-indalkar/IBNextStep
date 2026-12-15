import axiosInstance from './axiosInstance';

export function listQuizzes(page = 0, size = 20) {
  return axiosInstance.get('/trainer/quizzes', { params: { page, size } });
}

export function getQuiz(id) {
  return axiosInstance.get(`/trainer/quizzes/${id}`);
}

export function generateQuiz(payload) {
  return axiosInstance.post('/trainer/quizzes/generate', payload);
}

export function publishQuiz(id) {
  return axiosInstance.post(`/trainer/quizzes/${id}/publish`);
}

export function quizAnalytics(id) {
  return axiosInstance.get(`/trainer/quizzes/${id}/analytics`);
}
