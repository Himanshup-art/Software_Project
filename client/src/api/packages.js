import api from './axios';

export const getPackages = (params) => api.get('/packages', { params });
export const getPackageBySlug = (slug) => api.get(`/packages/${slug}`);
export const comparePackages = (packageIds) => api.post('/packages/compare', { packageIds });
export const customizePackage = (id, selectedOptions) => api.post(`/packages/${id}/customize`, { selectedOptions });
