const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const {
  getStats,
  createDestination,
  updateDestination,
  deleteDestination,
  createPackage,
  updatePackage,
  deletePackage,
  getAuditLogs,
  getAllReviews,
  getTourGuides,
  assignGuideToBooking,
} = require('../controllers/admin.controller');

// All admin routes require ADMIN role
router.use(requireAuth, requireRole('ADMIN'));

router.get('/stats', getStats);
router.get('/guides', getTourGuides);
router.put('/bookings/:id/assign-guide', assignGuideToBooking);

// Destinations
router.post('/destinations', createDestination);
router.put('/destinations/:id', updateDestination);
router.delete('/destinations/:id', deleteDestination);

// Packages
router.post('/packages', createPackage);
router.put('/packages/:id', updatePackage);
router.delete('/packages/:id', deletePackage);

// Audit logs & Reviews
router.get('/audit-log', getAuditLogs);
router.get('/reviews', getAllReviews);

module.exports = router;
