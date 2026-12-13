import api from './axios';

export const createReview = (data) => api.post('/reviews', data);
export const updateReview = (id, data) => api.put(`/reviews/${id}`, data);
export const deleteReview = (id) => api.delete(`/reviews/${id}`);
export const toggleHideReview = (id, data) => api.put(`/reviews/${id}/hide`, data);
