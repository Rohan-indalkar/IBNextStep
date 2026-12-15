import axiosInstance from './axiosInstance';

export function searchMaterials(params = {}) {
  return axiosInstance.get('/trainer/study-materials', { params });
}

export function getMaterial(id) {
  return axiosInstance.get(`/trainer/study-materials/${id}`);
}

export function uploadMaterial(formData) {
  return axiosInstance.post('/trainer/study-materials', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
}

export function updateMaterial(id, formData) {
  return axiosInstance.put(`/trainer/study-materials/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
}

export function deleteMaterial(id) {
  return axiosInstance.delete(`/trainer/study-materials/${id}`);
}

export function downloadFile(id, fileId) {
  return axiosInstance.get(`/trainer/study-materials/${id}/files/${fileId}/download`, { responseType: 'blob' });
}
