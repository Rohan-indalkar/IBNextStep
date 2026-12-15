import api from './axiosInstance';
export const list = (params = {}) => api.get('/student/assignments', { params });
export const getAssignment = (id) => api.get('/student/assignments/' + encodeURIComponent(id));
export const submitAssignment = (id, form, config = {}) =>
  api.post('/student/assignments/' + encodeURIComponent(id) + '/submit', form, config);
