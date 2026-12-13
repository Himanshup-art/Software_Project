const prisma = require('../utils/prisma');
const { createAuditLog } = require('../utils/auditLog');

/**
 * Helper to update destination rating & review count
 */
async function recalculateDestinationRating(destinationId) {
  if (!destinationId) return;
  const reviews = await prisma.review.findMany({
    where: { destinationId: Number(destinationId), isHidden: false },
    select: { rating: true },
  });

  const count = reviews.length;
  const avg = count > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / count : 0;
  const roundedAvg = Math.round(avg * 10) / 10;

  await prisma.destination.update({
    where: { id: Number(destinationId) },
    data: {
      rating: roundedAvg,
      reviewCount: count,
    },
  });
}

/**
 * Create Review
 * Rule: Only owner of a COMPLETED booking, one review per booking
 */
const createReview = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { bookingId, rating, comment } = req.body;

    const numRating = Number(rating);
    if (!numRating || numRating < 1 || numRating > 5) {
      return res.status(400).json({ error: 'Rating must be an integer between 1 and 5' });
    }

    if (!comment || !comment.trim()) {
      return res.status(400).json({ error: 'Review comment is required' });
    }

    // Verify booking
    const booking = await prisma.booking.findUnique({
      where: { id: Number(bookingId) },
      include: { destination: true, package: true },
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.userId !== userId) {
      return res.status(403).json({ error: 'Only the booking owner can review this trip' });
    }

    if (booking.status !== 'COMPLETED') {
      return res.status(400).json({
        error: `Only COMPLETED trips can be reviewed. Current booking status is '${booking.status}'.`,
      });
    }

    // Check if review already exists for this booking
    const existing = await prisma.review.findUnique({
      where: { bookingId: booking.id },
    });

    if (existing) {
      return res.status(400).json({ error: 'You have already submitted a review for this booking' });
    }

    const review = await prisma.review.create({
      data: {
        userId,
        bookingId: booking.id,
        destinationId: booking.destinationId,
        packageId: booking.packageId,
        rating: Math.floor(numRating),
        comment: comment.trim(),
      },
      include: {
        user: { select: { id: true, name: true, avatar: true } },
      },
    });

    // Update destination average rating
    await recalculateDestinationRating(booking.destinationId);

    await createAuditLog(userId, 'CREATE_REVIEW', 'Review', review.id, {
      bookingId: booking.id,
      rating: review.rating,
    }, req.ip);

    res.status(201).json(review);
  } catch (err) {
    next(err);
  }
};

/**
 * Edit Own Review
 */
const updateReview = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { rating, comment } = req.body;

    const review = await prisma.review.findUnique({
      where: { id: Number(id) },
    });

    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }

    if (review.userId !== userId && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Not authorized to edit this review' });
    }

    const data = {};
    if (rating) {
      const numRating = Number(rating);
      if (numRating < 1 || numRating > 5) {
        return res.status(400).json({ error: 'Rating must be between 1 and 5' });
      }
      data.rating = Math.floor(numRating);
    }
    if (comment !== undefined) {
      if (!comment.trim()) return res.status(400).json({ error: 'Comment cannot be empty' });
      data.comment = comment.trim();
    }

    const updated = await prisma.review.update({
      where: { id: Number(id) },
      data,
      include: {
        user: { select: { id: true, name: true, avatar: true } },
      },
    });

    await recalculateDestinationRating(review.destinationId);

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

/**
 * Delete Own Review
 */
const deleteReview = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const review = await prisma.review.findUnique({
      where: { id: Number(id) },
    });

    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }

    if (review.userId !== userId && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Not authorized to delete this review' });
    }

    await prisma.review.delete({
      where: { id: Number(id) },
    });

    await recalculateDestinationRating(review.destinationId);

    res.json({ message: 'Review deleted successfully' });
  } catch (err) {
    next(err);
  }
};

/**
 * Admin: Hide or Restore review with reason
 */
const toggleHideReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isHidden, reason } = req.body;
    const userId = req.user.id;

    const review = await prisma.review.findUnique({
      where: { id: Number(id) },
    });

    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }

    const updated = await prisma.review.update({
      where: { id: Number(id) },
      data: {
        isHidden: Boolean(isHidden),
        hideReason: isHidden ? reason || 'Hidden by administrator' : null,
      },
    });

    await recalculateDestinationRating(review.destinationId);

    await createAuditLog(userId, isHidden ? 'HIDE_REVIEW' : 'RESTORE_REVIEW', 'Review', review.id, {
      reason,
      isHidden,
    }, req.ip);

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createReview,
  updateReview,
  deleteReview,
  toggleHideReview,
};
