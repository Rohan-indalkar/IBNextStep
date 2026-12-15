import axiosInstance from './axiosInstance';

// Every call maps 1:1 to CourseController.java.

// GET /api/admin/courses?name&page&size -> ApiResponse<PagedResponse<Course>>
export function searchCourses({ name, page = 0, size = 10 } = {}) {
  return axiosInstance.get('/admin/courses', {
    params: { name: name || undefined, page, size },
  });
}

// GET /api/admin/courses/{id} -> ApiResponse<Course>
export function getCourseById(id) {
  return axiosInstance.get(`/admin/courses/${id}`);
}

// POST /api/admin/courses  Body (CourseRequest): { name, description }
export function createCourse(payload) {
  return axiosInstance.post('/admin/courses', payload);
}

// PUT /api/admin/courses/{id}
export function updateCourse(id, payload) {
  return axiosInstance.put(`/admin/courses/${id}`, payload);
}

// PUT /api/admin/courses/{id}/skills  Body: { skillIds: [] }
export function assignSkillsToCourse(id, skillIds) {
  return axiosInstance.put(`/admin/courses/${id}/skills`, { skillIds });
}

// PATCH /api/admin/courses/{id}/deactivate
export function deactivateCourse(id) {
  return axiosInstance.patch(`/admin/courses/${id}/deactivate`);
}

// --- Skill catalog ---

// GET /api/admin/courses/skills -> ApiResponse<Skill[]>
export function listSkills() {
  return axiosInstance.get('/admin/courses/skills');
}

// POST /api/admin/courses/skills  Body (SkillRequest): { name, description }
export function createSkill(payload) {
  return axiosInstance.post('/admin/courses/skills', payload);
}

// PUT /api/admin/courses/skills/{id}
export function updateSkill(id, payload) {
  return axiosInstance.put(`/admin/courses/skills/${id}`, payload);
}
