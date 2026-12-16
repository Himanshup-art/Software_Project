import api from './axios';

export const getPaymentConfig = () => api.get('/payments/config');
export const createRazorpayOrder = (bookingId) => api.post('/payments/razorpay/order', { bookingId });
export const verifyRazorpayPayment = (data) => api.post('/payments/razorpay/verify', data);
export const processPayment = (data) => api.post('/payments', data);
export const getPaymentHistory = () => api.get('/payments/history');
