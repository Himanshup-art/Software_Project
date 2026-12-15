const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const {
  getPublicUpdates,
  getAssignedTrips,
  createLocalUpdate,
  deleteLocalUpdate,
} = require('../controllers/guide.controller');

router.get('/updates', getPublicUpdates);

router.use(requireAuth, requireRole('TOUR_GUIDE', 'ADMIN'));
router.get('/trips', getAssignedTrips);
router.post('/updates', createLocalUpdate);
router.delete('/updates/:id', deleteLocalUpdate);

module.exports = router;
