const request = require('supertest');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { app, connectTestDb, clearTestDb, closeTestDb } = require('./helpers');

beforeAll(connectTestDb);
afterEach(clearTestDb);
afterAll(closeTestDb);

const validUser = { name: 'Asha Patel', email: 'Asha@Example.com', password: 'secret123' };

describe('POST /api/auth/signup', () => {
  it('creates a user and returns a token and the public user', async () => {
    const res = await request(app).post('/api/auth/signup').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toEqual({
      id: expect.any(String),
      name: 'Asha Patel',
      email: 'asha@example.com', // stored lowercase
      createdAt: expect.any(String),
    });
    expect(res.body.user.password).toBeUndefined();
    expect(jwt.verify(res.body.token, process.env.JWT_SECRET).id).toBe(res.body.user.id);
  });

  it('stores a bcrypt hash, never the plain password', async () => {
    await request(app).post('/api/auth/signup').send(validUser);
    const user = await User.findOne({ email: 'asha@example.com' }).select('+password');

    expect(user.password).not.toBe(validUser.password);
    expect(user.password).toMatch(/^\$2[aby]\$/);
  });

  it('rejects a duplicate email with 409, ignoring case', async () => {
    await request(app).post('/api/auth/signup').send(validUser);
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ ...validUser, email: 'ASHA@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already exists/);
  });

  it.each([
    [{ ...validUser, name: '' }, 'name', 'Name is required'],
    [{ ...validUser, email: 'not-an-email' }, 'email', 'Please enter a valid email address'],
    [{ ...validUser, password: '123' }, 'password', 'Password must be at least 6 characters'],
  ])('returns 400 for invalid input (%#)', async (body, field, message) => {
    const res = await request(app).post('/api/auth/signup').send(body);

    expect(res.status).toBe(400);
    expect(res.body.errors[field]).toBe(message);
  });

  it('returns 400 when the body is empty', async () => {
    const res = await request(app).post('/api/auth/signup').send({});

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.errors)).toEqual(['name', 'email', 'password']);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/signup').send(validUser);
  });

  it('logs in with the right password (email is case-insensitive)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ASHA@EXAMPLE.COM', password: 'secret123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe('asha@example.com');
  });

  it('returns 401 for a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'wrong-password' });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('returns the same 401 for an unknown email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'secret123' });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('returns 400 when fields are missing', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'asha@example.com' });

    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me (JWT middleware)', () => {
  it('returns the user for a valid token', async () => {
    const { body } = await request(app).post('/api/auth/signup').send(validUser);
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${body.token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(body.user.id);
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
  });

  it('returns 401 for a tampered token', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer abc.def.ghi');

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/Invalid token/);
  });

  it('returns 401 for an expired token', async () => {
    const { body } = await request(app).post('/api/auth/signup').send(validUser);
    const expired = jwt.sign({ id: body.user.id }, process.env.JWT_SECRET, { expiresIn: -10 });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/expired/);
  });

  it('returns 401 when the user behind the token was deleted', async () => {
    const { body } = await request(app).post('/api/auth/signup').send(validUser);
    await User.deleteMany({});
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${body.token}`);

    expect(res.status).toBe(401);
  });
});
