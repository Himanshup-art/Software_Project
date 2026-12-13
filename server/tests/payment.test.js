import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/utils/prisma.js';
import { v4 as uuidv4 } from 'uuid';

describe('Payment & Idempotency API', () => {
  let userCookie = null;
  let testBooking = null;

  beforeAll(async () => {
    const userRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@tripmate.com', password: 'User@123' });
    userCookie = userRes.headers['set-cookie'];

    const testDestination = await prisma.destination.findFirst();
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 20);

    const bookingRes = await request(app)
      .post('/api/bookings')
      .set('Cookie', userCookie)
      .send({
        destinationId: testDestination.id,
        travelDate: futureDate.toISOString(),
        totalPrice: 35000,
        travelers: [{ name: 'Test User', age: 30, gender: 'Female' }],
      });
    testBooking = bookingRes.body;
  });

  it('should process payment and transition booking to CONFIRMED', async () => {
    const idempotencyKey = `idemp-${uuidv4()}`;

    const res = await request(app)
      .post('/api/payments')
      .set('Cookie', userCookie)
      .send({
        bookingId: testBooking.id,
        method: 'UPI',
        idempotencyKey,
        paymentDetails: { upiId: 'traveler@okhdfcbank' },
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.booking.status).toBe('CONFIRMED');
    expect(res.body.payment.transactionId).toBeDefined();
    expect(res.body.payment.idempotencyKey).toBe(idempotencyKey);
  });

  it('should return original payment record when same idempotency key is reused (no double charge)', async () => {
    // Look up the payment that was just created
    const existingPayment = await prisma.payment.findFirst({
      where: { bookingId: testBooking.id },
    });
    expect(existingPayment).not.toBeNull();

    const res = await request(app)
      .post('/api/payments')
      .set('Cookie', userCookie)
      .send({
        bookingId: testBooking.id,
        method: 'UPI',
        idempotencyKey: existingPayment.idempotencyKey,
        paymentDetails: { upiId: 'traveler@okhdfcbank' },
      });

    expect(res.status).toBe(200);
    expect(res.body.idempotent).toBe(true);
    expect(res.body.payment.id).toBe(existingPayment.id);
    expect(res.body.payment.transactionId).toBe(existingPayment.transactionId);
  });

  it('should reject payment if booking is already CONFIRMED', async () => {
    const newKey = `idemp-new-${uuidv4()}`;

    const res = await request(app)
      .post('/api/payments')
      .set('Cookie', userCookie)
      .send({
        bookingId: testBooking.id,
        method: 'CARD',
        idempotencyKey: newKey,
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/PENDING_PAYMENT/);
  });
});
