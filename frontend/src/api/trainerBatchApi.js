import axiosInstance from './axiosInstance';

export function myBatches() {
  return axiosInstance.get('/trainer/batches/mine');
}

export function stats() {
  return axiosInstance.get('/trainer/batches/stats');
}
