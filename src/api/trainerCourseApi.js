import axiosInstance from './axiosInstance';

export function listCourses() {
  return axiosInstance.get('/trainer/courses');
}
