const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const { processPayment, getPaymentHistory } = require('../controllers/payment.controller');

router.use(requireAuth);

router.post('/', processPayment);
router.get('/history', getPaymentHistory);

module.exports = router;
