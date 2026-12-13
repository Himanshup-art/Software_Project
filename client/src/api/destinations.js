import api from './axios';

export const getDestinations = (params) => api.get('/destinations', { params });
export const getDestinationBySlug = (slug) => api.get(`/destinations/${slug}`);
