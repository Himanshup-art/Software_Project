const prisma = require('../utils/prisma');
const { getPaymentGateway } = require('../services/paymentGateway');
const { createAuditLog } = require('../utils/auditLog');

/**
 * Process Payment with Idempotency Key
 */
const processPayment = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      bookingId,
      method = 'UPI',
      idempotencyKey,
      paymentDetails = {},
    } = req.body;

    if (!bookingId) {
      return res.status(400).json({ error: 'Booking ID is required' });
    }

    if (!idempotencyKey || typeof idempotencyKey !== 'string') {
      return res.status(400).json({ error: 'A unique idempotencyKey is required' });
    }

    // 1. Idempotency Check: Return existing payment if duplicate key presented
    const existingPayment = await prisma.payment.findUnique({
      where: { idempotencyKey },
      include: { booking: true },
    });

    if (existingPayment) {
      return res.status(200).json({
        idempotent: true,
        message: 'Returning existing payment for this idempotency key',
        payment: existingPayment,
        booking: existingPayment.booking,
      });
    }

    // 2. Fetch and validate booking
    const booking = await prisma.booking.findUnique({
      where: { id: Number(bookingId) },
      include: { destination: true },
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.userId !== userId && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Not authorized for this booking' });
    }

    if (booking.status !== 'PENDING_PAYMENT') {
      return res.status(400).json({
        error: `Cannot pay for booking with status '${booking.status}'. Only PENDING_PAYMENT bookings accept payments.`,
      });
    }

    // Never store raw card data: sanitize paymentDetails
    const sanitizedDetails = { ...paymentDetails };
    if (sanitizedDetails.cardNumber) {
      const last4 = sanitizedDetails.cardNumber.slice(-4);
      sanitizedDetails.cardNumber = `•••• •••• •••• ${last4}`;
    }
    delete sanitizedDetails.cvv;

    // 3. Process payment through gateway interface
    const gateway = getPaymentGateway();
    const gatewayResult = await gateway.processPayment({
      amount: booking.lockedPrice,
      method,
      paymentDetails,
      bookingId: booking.id,
      idempotencyKey,
    });

    // 4. Save payment record
    const payment = await prisma.payment.create({
      data: {
        bookingId: booking.id,
        amount: booking.lockedPrice,
        method,
        status: gatewayResult.status,
        transactionId: gatewayResult.transactionId,
        idempotencyKey,
        gatewayResponse: {
          ...gatewayResult.gatewayResponse,
          details: sanitizedDetails,
        },
      },
    });

    // 5. State update based on result
    if (gatewayResult.success) {
      // Transition booking from PENDING_PAYMENT -> CONFIRMED
      const updatedBooking = await prisma.booking.update({
        where: { id: booking.id },
        data: {
          status: 'CONFIRMED',
          statusHistory: {
            create: {
              fromStatus: 'PENDING_PAYMENT',
              toStatus: 'CONFIRMED',
              changedBy: userId,
            },
          },
        },
        include: { destination: true },
      });

      // Send confirmation notification
      await prisma.notification.create({
        data: {
          userId,
          type: 'PAYMENT_SUCCESS',
          title: `Payment Successful! Booking Confirmed: ${booking.bookingRef}`,
          message: `Your payment of ₹${booking.lockedPrice.toLocaleString('en-IN')} via ${method} was successful. Transaction ID: ${payment.transactionId}. Have an unforgettable journey!`,
          referenceId: String(booking.id),
        },
      });

      // Audit log
      await createAuditLog(userId, 'PAYMENT_SUCCESS', 'Payment', payment.id, {
        bookingId: booking.id,
        bookingRef: booking.bookingRef,
        amount: booking.lockedPrice,
        transactionId: payment.transactionId,
      }, req.ip);

      return res.status(200).json({
        success: true,
        message: 'Payment verified and booking confirmed',
        payment,
        booking: updatedBooking,
      });
    } else {
      // Payment failed: booking remains in PENDING_PAYMENT to allow retry
      await prisma.notification.create({
        data: {
          userId,
          type: 'PAYMENT_FAILED',
          title: `Payment Failed for Booking ${booking.bookingRef}`,
          message: gatewayResult.error || 'Payment could not be completed. You can try again using a different payment method.',
          referenceId: String(booking.id),
        },
      });

      await createAuditLog(userId, 'PAYMENT_FAILED', 'Payment', payment.id, {
        bookingId: booking.id,
        reason: gatewayResult.error,
      }, req.ip);

      return res.status(402).json({
        success: false,
        error: gatewayResult.error || 'Payment failed',
        payment,
        booking,
      });
    }
  } catch (err) {
    next(err);
  }
};

/**
 * Get user payment history
 */
const getPaymentHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const payments = await prisma.payment.findMany({
      where: {
        booking: {
          userId,
        },
      },
      include: {
        booking: {
          include: {
            destination: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(payments);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  processPayment,
  getPaymentHistory,
};
