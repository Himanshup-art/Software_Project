import api from './axios';

export const getSavedItems = (params) => api.get('/saved-items', { params });
export const toggleSavedItem = (data) => api.post('/saved-items', data);
export const removeSavedItem = (id) => api.delete(`/saved-items/${id}`);
