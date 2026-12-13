import api from './axios';

export const calculateBudget = (data) => api.post('/itineraries/calculate-budget', data);
export const generateItinerary = (data) => api.post('/itineraries/generate', data);
export const saveItinerary = (data) => api.post('/itineraries', data);
export const getUserItineraries = () => api.get('/itineraries');
export const getItineraryById = (id) => api.get(`/itineraries/${id}`);
export const updateItinerary = (id, data) => api.put(`/itineraries/${id}`, data);
export const deleteItinerary = (id) => api.delete(`/itineraries/${id}`);
export const downloadPdfUrl = (id) => `/api/itineraries/${id}/pdf`;
