// Runs before every test file (see "jest.setupFiles" in package.json).
// Tests never read the real .env: they get a fixed secret and an in-memory database.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.CLIENT_URL = 'http://localhost:5173';
