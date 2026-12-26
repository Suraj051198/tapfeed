const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');

let mongo;

/** Starts a throwaway MongoDB in memory and connects Mongoose to it. */
async function connectTestDb() {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), {
    // Jest-only workaround: MongoDB driver 7.9 loads Node's `os` module with a
    // dynamic import(), which Jest's CommonJS sandbox doesn't support. The driver
    // then sends an empty handshake, MongoDB rejects it and connect() hangs.
    // Handing the driver `os` directly avoids the dynamic import.
    // Not needed in server.js (plain Node handles import() fine).
    runtimeAdapters: { os: require('os') },
  });
  // Build indexes (e.g. unique email) before the tests run.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

async function clearTestDb() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

async function closeTestDb() {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
}

/** Signs up a user through the API and returns { token, user }. */
async function createUser(overrides = {}) {
  const body = {
    name: 'Test User',
    email: `user${Math.random().toString(36).slice(2, 10)}@example.com`,
    password: 'secret123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/signup').send(body);
  if (res.status !== 201) {
    throw new Error(`Signup failed in test helper: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body;
}

module.exports = { app, connectTestDb, clearTestDb, closeTestDb, createUser };
