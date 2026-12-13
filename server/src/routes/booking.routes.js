const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const {
  createBooking,
  getBookings,
  getBookingById,
  cancelBooking,
  updateBookingStatus,
} = require('../controllers/booking.controller');

router.use(requireAuth);

router.post('/', createBooking);
router.get('/', getBookings);
router.get('/:id', getBookingById);
router.put('/:id/cancel', cancelBooking);
router.put('/:id/status', requireRole('ADMIN'), updateBookingStatus);

module.exports = router;
