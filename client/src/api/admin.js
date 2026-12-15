import api from './axios';

export const getStats = () => api.get('/admin/stats');
export const createDestination = (data) => api.post('/admin/destinations', data);
export const updateDestination = (id, data) => api.put(`/admin/destinations/${id}`, data);
export const deleteDestination = (id) => api.delete(`/admin/destinations/${id}`);
export const createPackage = (data) => api.post('/admin/packages', data);
export const updatePackage = (id, data) => api.put(`/admin/packages/${id}`, data);
export const deletePackage = (id) => api.delete(`/admin/packages/${id}`);
export const updateBookingStatus = (id, status) => api.put(`/bookings/${id}/status`, { status });
export const getAuditLogs = (params) => api.get('/admin/audit-log', { params });
export const getAllReviews = () => api.get('/admin/reviews');
export const getTourGuides = () => api.get('/admin/guides');
export const assignGuideToBooking = (bookingId, guideId) =>
  api.put(`/admin/bookings/${bookingId}/assign-guide`, { guideId });
