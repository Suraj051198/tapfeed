// Load .env before anything reads process.env (app.js reads CLIENT_URL).
require('dotenv').config({ quiet: true });

const mongoose = require('mongoose');
const app = require('./app');
const { isCloudinaryConfigured } = require('./config/cloudinary');

const PORT = process.env.PORT || 5000;

async function start() {
  const missing = ['MONGO_URI', 'JWT_SECRET'].filter((key) => !process.env[key]);
  if (missing.length > 0) {
    console.error(`Missing ${missing.join(', ')}. Copy .env.example to .env and fill it in.`);
    process.exit(1);
  }

  if (!isCloudinaryConfigured()) {
    console.warn(
      'Cloudinary keys are not set: text posts work, image uploads will return 503 until you add them to .env.'
    );
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`TapFeed API running on http://localhost:${PORT}`);
  });
}

start();
