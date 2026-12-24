process.env.JWT_SECRET = 'test-only-secret'; // server/.env is not used

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');
const User = require('../models/User');
const { signToken } = require('../utils/jwt');
const { startTestDB, clearTestDB, stopTestDB } = require('./helpers/db');

beforeAll(startTestDB, 120000);
afterEach(clearTestDB);
afterAll(stopTestDB);

const student = { name: 'Asha', email: 'asha@example.com', password: 'password123' };

const register = (body = student) => request(app).post('/api/auth/register').send(body);
const login = (body) => request(app).post('/api/auth/login').send(body);
const me = (token) => request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

describe('POST /api/auth/register', () => {
  test('creates a student and returns no password', async () => {
    const res = await register();

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Asha', email: student.email, role: 'student' });
    expect(res.body.user).not.toHaveProperty('password');
  });

  test('ignores a role sent by the client', async () => {
    const res = await register({ ...student, role: 'manager' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('student');
    expect((await User.findOne({ email: student.email })).role).toBe('student');
  });

  test('stores a hash, not the password', async () => {
    await register();
    const saved = await User.findOne({ email: student.email }).select('+password');

    expect(saved.password).not.toBe(student.password);
    expect(saved.password).toMatch(/^\$2[aby]\$10\$/);
  });

  test('refuses the same email twice, ignoring capital letters', async () => {
    await register();
    const res = await register({ ...student, email: 'ASHA@example.com' });

    expect(res.status).toBe(400);
    expect(await User.countDocuments()).toBe(1);
  });

  test.each([
    ['name', { name: '  ' }],
    ['email', { email: 'not-an-email' }],
    ['password', { password: 'short' }],
    ['password', { password: 'x'.repeat(73) }],
  ])('returns 400 for a bad %s', async (field, change) => {
    const res = await register({ ...student, ...change });

    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.field)).toContain(field);
  });

  test('returns 400 when there is no body', async () => {
    const res = await request(app).post('/api/auth/register');
    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => register());

  test('returns a token and the user without a password', async () => {
    const res = await login({ email: 'ASHA@example.com', password: student.password });

    expect(res.status).toBe(200);
    expect(jwt.verify(res.body.token, process.env.JWT_SECRET).role).toBe('student');
    expect(res.body.user).not.toHaveProperty('password');
  });

  test('gives the same answer for a wrong password and an unknown email', async () => {
    const wrongPassword = await login({ email: student.email, password: 'wrong-password' });
    const unknownEmail = await login({ email: 'nobody@example.com', password: 'password123' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  test('refuses an object in place of the email', async () => {
    const res = await login({ email: { $ne: null }, password: student.password });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me', () => {
  test('returns the logged-in user without a password', async () => {
    await register();
    const { body } = await login(student);
    const res = await me(body.token);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(student.email);
    expect(res.body.user).not.toHaveProperty('password');
  });

  test('returns 401 without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('returns 401 for a token signed with another secret', async () => {
    const forged = jwt.sign({ sub: 'abc', role: 'manager' }, 'another-secret');
    expect((await me(forged)).status).toBe(401);
  });

  test('returns 401 when the account was deleted', async () => {
    const res = await register();
    const token = signToken({ id: res.body.user._id, role: 'student' });
    await User.deleteMany({});

    expect((await me(token)).status).toBe(401);
  });
});
