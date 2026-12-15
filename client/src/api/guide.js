import api from './axios';

export const getPublicGuideUpdates = (params) => api.get('/guide/updates', { params });
export const getAssignedTrips = () => api.get('/guide/trips');
export const postLocalUpdate = (data) => api.post('/guide/updates', data);
export const deleteLocalUpdate = (id) => api.delete(`/guide/updates/${id}`);
