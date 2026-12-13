import api from './axios';

export const processPayment = (data) => api.post('/payments', data);
export const getPaymentHistory = () => api.get('/payments/history');
