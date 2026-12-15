import axiosInstance from './axiosInstance';

// GET /api/admin/evaluation-rubrics -> ApiResponse<EvaluationRubricConfigResponse[]>
export function getAllRubrics() {
  return axiosInstance.get('/admin/evaluation-rubrics');
}

// GET /api/admin/evaluation-rubrics/{trainerType} -> ApiResponse<EvaluationRubricConfigResponse>
export function getRubric(trainerType) {
  return axiosInstance.get(`/admin/evaluation-rubrics/${trainerType}`);
}

// PUT /api/admin/evaluation-rubrics/{trainerType}  Body: { skills: [] }
export function updateRubric(trainerType, skills) {
  return axiosInstance.put(`/admin/evaluation-rubrics/${trainerType}`, { skills });
}
