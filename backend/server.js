const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { config, isAiConfigured } = require('./config/env');
const { testConnection } = require('./config/db');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const codingRoutes = require('./routes/codingRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
app.set('trust proxy', 1);

// Security & Middleware
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / server-to-server requests (no Origin header)
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/+$/, '');
      if (config.frontendUrls.includes(cleanOrigin) || cleanOrigin.endsWith('.vercel.app')) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// Health Endpoint
app.get('/api/health', async (_req, res) => {
  let dbConnected = false;
  try {
    await testConnection();
    dbConnected = true;
  } catch {
    dbConnected = false;
  }

  return res.json({
    status: dbConnected ? 'ok' : 'degraded',
    database: dbConnected ? 'connected' : 'disconnected',
    ai: {
      provider: config.ai.provider,
      configured: isAiConfigured(),
    },
    timestamp: new Date().toISOString(),
  });
});

// REST API Routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/coding', codingRoutes);
app.use('/api/admin', adminRoutes);

// Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start Server
async function startServer() {
  if (!config.jwt.secret) {
    console.warn('[WARN] JWT_SECRET is not set in backend/.env!');
  }

  try {
    await testConnection();
    console.log(`[DB] Connected to MySQL database "${config.db.database}" at ${config.db.host}:${config.db.port}`);
  } catch (err) {
    console.warn(
      `[DB] Warning: Could not connect to MySQL (${err.message}). Make sure XAMPP/MySQL is running and database/schema.sql is imported.`
    );
  }

  if (!isAiConfigured()) {
    console.warn(
      `[AI] Warning: ${config.ai.provider.toUpperCase()} API key is not configured in backend/.env. Set it before starting an interview.`
    );
  }

  app.listen(config.port, () => {
    console.log(`[SERVER] IntervIQ AI API running on http://localhost:${config.port}`);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = app;
