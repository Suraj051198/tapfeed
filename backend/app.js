const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// CLIENT_URL can hold one origin or a comma-separated list
// (e.g. "http://localhost:5173,https://tapfeed.vercel.app").
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);

// Must come last: 404 for unknown routes, then the JSON error handler.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
