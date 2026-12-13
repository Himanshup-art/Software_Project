import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/utils/prisma.js';

describe('Booking & State Machine API', () => {
  let userCookie = null;
  let adminCookie = null;
  let testDestination = null;
  let testBooking = null;

  beforeAll(async () => {
    // Login as traveler
    const userRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@tripmate.com', password: 'User@123' });
    userCookie = userRes.headers['set-cookie'];

    // Login as admin
    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@tripmate.com', password: 'Admin@123' });
    adminCookie = adminRes.headers['set-cookie'];

    testDestination = await prisma.destination.findFirst();
  });

  it('should reject booking with past travel date', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Cookie', userCookie)
      .send({
        destinationId: testDestination.id,
        travelDate: '2020-01-01',
        totalPrice: 25000,
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/future/i);
  });

  it('should create booking in PENDING_PAYMENT state and lock price', async () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 15);

    const res = await request(app)
      .post('/api/bookings')
      .set('Cookie', userCookie)
      .send({
        destinationId: testDestination.id,
        travelType: 'SOLO',
        travelDate: futureDate.toISOString(),
        travelerCount: 1,
        totalPrice: 42000,
        travelers: [{ name: 'Solo Traveler', age: 29, gender: 'Male' }],
      });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('PENDING_PAYMENT');
    expect(res.body.bookingRef).toMatch(/^TM-/);
    expect(res.body.lockedPrice).toBe(42000);
    testBooking = res.body;
  });

  it('should reject invalid state transitions', async () => {
    // Attempting to move from PENDING_PAYMENT directly to COMPLETED (must be CONFIRMED first)
    const res = await request(app)
      .put(`/api/bookings/${testBooking.id}/status`)
      .set('Cookie', adminCookie)
      .send({ status: 'COMPLETED' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/invalid status transition/i);
  });

  it('should allow valid transition from PENDING_PAYMENT to CANCELLED with reason', async () => {
    const res = await request(app)
      .put(`/api/bookings/${testBooking.id}/cancel`)
      .set('Cookie', userCookie)
      .send({ reason: 'Change of schedule plans' });

    expect(res.status).toBe(200);
    expect(res.body.booking.status).toBe('CANCELLED');
    expect(res.body.booking.cancellationReason).toBe('Change of schedule plans');
  });

  it('should reject further transitions once CANCELLED', async () => {
    const res = await request(app)
      .put(`/api/bookings/${testBooking.id}/status`)
      .set('Cookie', adminCookie)
      .send({ status: 'CONFIRMED' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/invalid status transition/i);
  });
});
