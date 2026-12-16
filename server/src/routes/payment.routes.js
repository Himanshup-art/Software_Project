const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const {
  processPayment,
  getPaymentHistory,
  getPaymentConfig,
  createRazorpayOrder,
  verifyRazorpayPayment,
} = require('../controllers/payment.controller');

router.use(requireAuth);

router.get('/config', getPaymentConfig);
router.post('/razorpay/order', createRazorpayOrder);
router.post('/razorpay/verify', verifyRazorpayPayment);
router.post('/', processPayment);
router.get('/history', getPaymentHistory);

module.exports = router;
