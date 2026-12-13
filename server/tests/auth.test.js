import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// Helper to extract cookie from response
const extractCookie = (res) => {
  const cookies = res.headers['set-cookie'];
  if (!cookies) return null;
  const cookieArr = Array.isArray(cookies) ? cookies : [cookies];
  return cookieArr.find((c) => c.startsWith('token='));
};

describe('Auth API', () => {
  beforeAll(async () => {
    // Clean up test users
    await prisma.user.deleteMany({
      where: {
        email: { in: ['test@tripmate.com', 'admin-test@tripmate.com'] },
      },
    });

    // Create an admin user for role tests
    const hashedPassword = await bcrypt.hash('Admin@123', 12);
    await prisma.user.create({
      data: {
        email: 'admin-test@tripmate.com',
        password: hashedPassword,
        name: 'Test Admin',
        role: 'ADMIN',
      },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: {
        email: { in: ['test@tripmate.com', 'admin-test@tripmate.com'] },
      },
    });
    await prisma.$disconnect();
  });

  // ── Register ──────────────────────────────────────────────────────────
  it('should register a new user successfully', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'test@tripmate.com',
      password: 'Test@123',
      name: 'Test User',
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe('test@tripmate.com');
    expect(res.body.user.name).toBe('Test User');
    expect(res.body.user.role).toBe('TRAVELER');
    expect(extractCookie(res)).toBeTruthy();
  });

  it('should reject duplicate email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'test@tripmate.com',
      password: 'Test@456',
      name: 'Duplicate User',
    });

    expect(res.status).toBe(409);
    expect(res.body.error).toBeDefined();
  });

  // ── Login ─────────────────────────────────────────────────────────────
  it('should login with correct credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'test@tripmate.com',
      password: 'Test@123',
    });

    expect(res.status).toBe(200);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe('test@tripmate.com');
    expect(extractCookie(res)).toBeTruthy();
  });

  it('should reject wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'test@tripmate.com',
      password: 'WrongPassword',
    });

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });

  // ── Get Me ────────────────────────────────────────────────────────────
  it('should access /me with valid token', async () => {
    // First login to get the cookie
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'test@tripmate.com',
      password: 'Test@123',
    });

    const cookie = extractCookie(loginRes);
    expect(cookie).toBeTruthy();

    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [cookie]);

    expect(res.status).toBe(200);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe('test@tripmate.com');
    // Password should not be returned
    expect(res.body.user.password).toBeUndefined();
  });

  it('should reject /me without token', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });

  // ── Admin Role Access ─────────────────────────────────────────────────
  it('should verify admin user has ADMIN role', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'admin-test@tripmate.com',
      password: 'Admin@123',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.role).toBe('ADMIN');

    const cookie = extractCookie(loginRes);
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [cookie]);

    expect(meRes.status).toBe(200);
    expect(meRes.body.user.role).toBe('ADMIN');
  });
});
