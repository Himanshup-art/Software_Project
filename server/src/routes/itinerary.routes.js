const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const {
  calculateBudget,
  generateItinerary,
  saveItinerary,
  getUserItineraries,
  getItineraryById,
  updateItinerary,
  deleteItinerary,
  downloadPdf,
} = require('../controllers/itinerary.controller');

// Public calculation & generation
router.post('/calculate-budget', calculateBudget);
router.post('/generate', generateItinerary);
router.get('/:id/pdf', downloadPdf);

// User-specific authenticated routes
router.use(requireAuth);
router.post('/', saveItinerary);
router.get('/', getUserItineraries);
router.get('/:id', getItineraryById);
router.put('/:id', updateItinerary);
router.delete('/:id', deleteItinerary);

module.exports = router;
