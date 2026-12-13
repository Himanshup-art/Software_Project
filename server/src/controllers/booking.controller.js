const prisma = require('../utils/prisma');
const { generateBookingRef } = require('../utils/bookingRef');
const { createAuditLog } = require('../utils/auditLog');

// Valid state machine transitions
const VALID_TRANSITIONS = {
  DRAFT: ['PENDING_PAYMENT', 'CANCELLED'],
  PENDING_PAYMENT: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

const isValidTransition = (fromStatus, toStatus) => {
  const allowed = VALID_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
};

/**
 * Create a new booking
 */
const createBooking = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      packageId,
      itineraryId,
      destinationId,
      travelType = 'SOLO',
      travelDate,
      returnDate,
      travelerCount = 1,
      roomType = 'Standard Room',
      totalPrice,
      travelers = [],
    } = req.body;

    // Reject past travel date
    const parsedTravelDate = new Date(travelDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (isNaN(parsedTravelDate.getTime()) || parsedTravelDate < today) {
      return res.status(400).json({ error: 'Travel date must be in the future' });
    }

    const parsedReturnDate = returnDate ? new Date(returnDate) : new Date(parsedTravelDate.getTime() + 3 * 24 * 60 * 60 * 1000);
    if (parsedReturnDate < parsedTravelDate) {
      return res.status(400).json({ error: 'Return date cannot be before travel date' });
    }

    const numTravelers = Math.max(1, Number(travelerCount) || 1);
    const numPrice = Number(totalPrice);
    if (isNaN(numPrice) || numPrice <= 0) {
      return res.status(400).json({ error: 'Total price must be a valid positive amount' });
    }

    // Resolve destination ID if not directly provided
    let finalDestinationId = destinationId ? Number(destinationId) : null;
    if (!finalDestinationId && packageId) {
      const pkg = await prisma.package.findUnique({ where: { id: Number(packageId) } });
      if (pkg) finalDestinationId = pkg.destinationId;
    } else if (!finalDestinationId && itineraryId) {
      const itin = await prisma.itinerary.findUnique({ where: { id: Number(itineraryId) } });
      if (itin) finalDestinationId = itin.destinationId;
    }

    if (!finalDestinationId) {
      const defaultDest = await prisma.destination.findFirst({ where: { isActive: true } });
      finalDestinationId = defaultDest ? defaultDest.id : 1;
    }

    const bookingRef = generateBookingRef();
    const lockedPrice = numPrice; // Price locked at booking time!

    // Create booking in PENDING_PAYMENT state
    const booking = await prisma.booking.create({
      data: {
        bookingRef,
        userId,
        packageId: packageId ? Number(packageId) : null,
        itineraryId: itineraryId ? Number(itineraryId) : null,
        destinationId: finalDestinationId,
        travelType,
        status: 'PENDING_PAYMENT',
        travelDate: parsedTravelDate,
        returnDate: parsedReturnDate,
        travelerCount: numTravelers,
        roomType,
        totalPrice: numPrice,
        lockedPrice, // Locked price guarantee
        travelers: {
          create: (travelers.length > 0 ? travelers : [{ name: req.user.name, age: 30, gender: 'Other' }]).map((t) => ({
            name: t.name || req.user.name,
            age: Number(t.age) || 28,
            gender: t.gender || 'Other',
            idType: t.idType || 'Passport',
            idNumber: t.idNumber || '',
          })),
        },
        statusHistory: {
          create: {
            fromStatus: 'DRAFT',
            toStatus: 'PENDING_PAYMENT',
            changedBy: userId,
          },
        },
      },
      include: {
        travelers: true,
        destination: true,
        package: true,
        itinerary: true,
      },
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId,
        type: 'BOOKING_INITIATED',
        title: `Booking Initiated: ${booking.bookingRef}`,
        message: `Your booking for ${booking.destination?.name} is waiting for payment confirmation. Amount: ₹${booking.lockedPrice.toLocaleString('en-IN')}.`,
        referenceId: String(booking.id),
      },
    });

    // Audit log
    await createAuditLog(userId, 'CREATE_BOOKING', 'Booking', booking.id, {
      bookingRef: booking.bookingRef,
      price: lockedPrice,
    }, req.ip);

    res.status(201).json(booking);
  } catch (err) {
    next(err);
  }
};

/**
 * Get User's bookings (or all if admin)
 */
const getBookings = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { status, timeframe } = req.query; // timeframe: 'upcoming' | 'past'

    const where = {};
    if (req.user.role !== 'ADMIN') {
      where.userId = userId;
    }

    if (status && status !== 'ALL') {
      where.status = status;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (timeframe === 'upcoming') {
      where.travelDate = { gte: today };
    } else if (timeframe === 'past') {
      where.travelDate = { lt: today };
    }

    const bookings = await prisma.booking.findMany({
      where,
      include: {
        destination: true,
        package: true,
        itinerary: true,
        travelers: true,
        payments: true,
        review: true,
        statusHistory: {
          orderBy: { changedAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(bookings);
  } catch (err) {
    next(err);
  }
};

/**
 * Get single booking by ID
 */
const getBookingById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const booking = await prisma.booking.findUnique({
      where: { id: Number(id) },
      include: {
        destination: true,
        package: {
          include: {
            components: true,
          },
        },
        itinerary: {
          include: {
            days: true,
          },
        },
        travelers: true,
        payments: true,
        review: true,
        statusHistory: {
          orderBy: { changedAt: 'asc' },
        },
      },
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.userId !== userId && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Not authorized to view this booking' });
    }

    res.json(booking);
  } catch (err) {
    next(err);
  }
};

/**
 * Cancel a booking with reason
 * Validates state transition!
 */
const cancelBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({ error: 'A cancellation reason is required' });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: Number(id) },
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.userId !== userId && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Not authorized to cancel this booking' });
    }

    // State machine check
    if (!isValidTransition(booking.status, 'CANCELLED')) {
      return res.status(400).json({
        error: `Cannot cancel booking in status '${booking.status}'. Only PENDING_PAYMENT or CONFIRMED bookings can be cancelled.`,
      });
    }

    const updatedBooking = await prisma.booking.update({
      where: { id: Number(id) },
      data: {
        status: 'CANCELLED',
        cancellationReason: reason.trim(),
        statusHistory: {
          create: {
            fromStatus: booking.status,
            toStatus: 'CANCELLED',
            changedBy: userId,
          },
        },
      },
      include: {
        destination: true,
      },
    });

    // Notify user
    await prisma.notification.create({
      data: {
        userId: booking.userId,
        type: 'BOOKING_CANCELLED',
        title: `Booking Cancelled: ${booking.bookingRef}`,
        message: `Your booking for ${updatedBooking.destination?.name} has been cancelled. Reason: ${reason}.`,
        referenceId: String(booking.id),
      },
    });

    // Audit log
    await createAuditLog(userId, 'CANCEL_BOOKING', 'Booking', booking.id, {
      bookingRef: booking.bookingRef,
      reason,
      previousStatus: booking.status,
    }, req.ip);

    res.json({
      message: 'Booking cancelled successfully',
      booking: updatedBooking,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Admin: Update booking status (with state machine validation)
 */
const updateBookingStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.user.id;

    const booking = await prisma.booking.findUnique({
      where: { id: Number(id) },
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (!isValidTransition(booking.status, status)) {
      return res.status(400).json({
        error: `Invalid status transition from '${booking.status}' to '${status}'.`,
      });
    }

    const updated = await prisma.booking.update({
      where: { id: Number(id) },
      data: {
        status,
        statusHistory: {
          create: {
            fromStatus: booking.status,
            toStatus: status,
            changedBy: userId,
          },
        },
      },
      include: {
        destination: true,
      },
    });

    await prisma.notification.create({
      data: {
        userId: booking.userId,
        type: `BOOKING_STATUS_${status}`,
        title: `Booking Status Updated: ${status}`,
        message: `Your booking ${booking.bookingRef} status has been updated to ${status}.`,
        referenceId: String(booking.id),
      },
    });

    await createAuditLog(userId, 'UPDATE_BOOKING_STATUS', 'Booking', booking.id, {
      fromStatus: booking.status,
      toStatus: status,
    }, req.ip);

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createBooking,
  getBookings,
  getBookingById,
  cancelBooking,
  updateBookingStatus,
  isValidTransition,
};
