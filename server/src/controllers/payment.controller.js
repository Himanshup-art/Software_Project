const prisma = require('../utils/prisma');
const { getPaymentGateway, RazorpayPaymentGateway } = require('../services/paymentGateway');
const { createAuditLog } = require('../utils/auditLog');
const { USE_RAZORPAY, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = require('../config');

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

/**
 * Return payment gateway configuration (safe public keyId only)
 */
const getPaymentConfig = (req, res) => {
  const razorpayReady = Boolean(USE_RAZORPAY && RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);
  res.json({
    useRazorpay: razorpayReady,
    keyId: razorpayReady ? RAZORPAY_KEY_ID : null,
    mode: razorpayReady ? 'razorpay' : 'mock',
  });
};

/**
 * Create Razorpay Order for a PENDING_PAYMENT booking
 */
const createRazorpayOrder = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { bookingId } = req.body;

    if (!bookingId) {
      return res.status(400).json({ error: 'bookingId is required' });
    }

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
      return res.status(400).json({ error: `Booking status is '${booking.status}', expected PENDING_PAYMENT` });
    }

    const razorpay = new RazorpayPaymentGateway();
    const order = await razorpay.createOrder({
      amountInINR: booking.lockedPrice,
      receipt: booking.bookingRef,
    });

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: RAZORPAY_KEY_ID,
      bookingRef: booking.bookingRef,
      destinationName: booking.destination?.name || 'TripMate Booking',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Verify Razorpay Checkout signature & confirm booking
 */
const verifyRazorpayPayment = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      bookingId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      idempotencyKey,
      method = 'UPI',
    } = req.body;

    if (!bookingId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Missing Razorpay verification parameters' });
    }

    const finalIdempKey = idempotencyKey || `rzp_${razorpay_payment_id}`;
    const existingPayment = await prisma.payment.findUnique({
      where: { idempotencyKey: finalIdempKey },
      include: { booking: true },
    });
    if (existingPayment) {
      return res.status(200).json({
        success: true,
        idempotent: true,
        payment: existingPayment,
        booking: existingPayment.booking,
      });
    }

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

    const razorpay = new RazorpayPaymentGateway();
    const isValid = razorpay.verifySignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!isValid) {
      await createAuditLog(userId, 'RAZORPAY_SIGNATURE_INVALID', 'Booking', booking.id, {
        razorpay_order_id,
        razorpay_payment_id,
      }, req.ip);
      return res.status(400).json({ error: 'Invalid Razorpay payment signature' });
    }

    const safeMethod = ['UPI', 'CARD', 'NET_BANKING'].includes(method) ? method : 'UPI';

    const payment = await prisma.payment.create({
      data: {
        bookingId: booking.id,
        amount: booking.lockedPrice,
        method: safeMethod,
        status: 'SUCCESS',
        transactionId: razorpay_payment_id,
        idempotencyKey: finalIdempKey,
        gatewayResponse: {
          gateway: 'razorpay',
          orderId: razorpay_order_id,
          paymentId: razorpay_payment_id,
          verified: true,
        },
      },
    });

    const updatedBooking = await prisma.booking.update({
      where: { id: booking.id },
      data: {
        status: 'CONFIRMED',
        statusHistory: {
          create: {
            fromStatus: booking.status,
            toStatus: 'CONFIRMED',
            changedBy: userId,
          },
        },
      },
      include: { destination: true },
    });

    await prisma.notification.create({
      data: {
        userId,
        type: 'PAYMENT_SUCCESS',
        title: `Payment Successful! Booking Confirmed: ${booking.bookingRef}`,
        message: `Your Razorpay payment of ₹${booking.lockedPrice.toLocaleString('en-IN')} was verified. Transaction ID: ${payment.transactionId}.`,
        referenceId: String(booking.id),
      },
    });

    await createAuditLog(userId, 'PAYMENT_SUCCESS', 'Payment', payment.id, {
      gateway: 'razorpay',
      bookingId: booking.id,
      bookingRef: booking.bookingRef,
      amount: booking.lockedPrice,
      transactionId: payment.transactionId,
    }, req.ip);

    res.json({
      success: true,
      message: 'Razorpay payment verified and booking confirmed',
      payment,
      booking: updatedBooking,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  processPayment,
  getPaymentHistory,
  getPaymentConfig,
  createRazorpayOrder,
  verifyRazorpayPayment,
};
