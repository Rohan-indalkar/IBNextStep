import axiosInstance from './axiosInstance';

export function getStudentList(batchId, date) {
  return axiosInstance.get(`/trainer/attendance/batches/${batchId}/students`, { params: { date } });
}

export function searchStudent(batchId, date, query) {
  return axiosInstance.get(`/trainer/attendance/batches/${batchId}/students/search`, { params: { date, query } });
}

export function markAttendance(payload) {
  return axiosInstance.post('/trainer/attendance/mark', payload);
}

export function editAttendance(payload) {
  return axiosInstance.put('/trainer/attendance/edit', payload);
}

export function dailySummary(batchId, date) {
  return axiosInstance.get(`/trainer/attendance/batches/${batchId}/summary/daily`, { params: { date } });
}

export function monthlySummary(batchId, year, month) {
  return axiosInstance.get(`/trainer/attendance/batches/${batchId}/summary/monthly`, { params: { year, month } });
}
