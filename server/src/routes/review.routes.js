const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const {
  createReview,
  updateReview,
  deleteReview,
  toggleHideReview,
} = require('../controllers/review.controller');

router.use(requireAuth);

router.post('/', createReview);
router.put('/:id', updateReview);
router.delete('/:id', deleteReview);
router.put('/:id/hide', requireRole('ADMIN'), toggleHideReview);

module.exports = router;
