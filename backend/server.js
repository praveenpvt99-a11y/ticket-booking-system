const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config();

const { testConnection } = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

// Route imports
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const venueRoutes = require('./routes/venueRoutes');
const seatRoutes = require('./routes/seatRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { startReservationCleanupCron } = require('./services/reservationCleanup');

const app = express();
const PORT = process.env.PORT || 5000;

// 1. Environment validation at startup
const validateEnvironment = () => {
  const required = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];
  const missing = required.filter(key => !process.env[key]);
  if (missing.length > 0) {
    console.warn(`[Security Warning] Missing recommended environment variables: ${missing.join(', ')}`);
    if (process.env.NODE_ENV === 'production') {
      throw new Error(`Production boot prevented: missing critical env vars: ${missing.join(', ')}`);
    }
  }
};
validateEnvironment();

// 2. HTTP Security Headers (Helmet)
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// 3. Rate Limiting Configurations
// General API rate limiter (1000 requests per 15 minutes)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this client. Please retry after 15 minutes.'
  }
});

// Strict rate limiter for authentication routes (login / register) - 50 attempts per 15 mins
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again after 15 minutes.'
  }
});

// Sensitive payment operations limiter - 60 requests per 15 mins
const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Payment request limit reached. Please wait a few minutes before retrying.'
  }
});

// Apply global API limiter
app.use('/api/', apiLimiter);

// 4. CORS configuration
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  process.env.CLIENT_URL
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // allow requests with no origin (like mobile apps, curl, postman)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV === 'development') {
      return callback(null, true);
    }
    return callback(new Error('Blocked by CORS policy'));
  },
  credentials: true
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Request logger for development
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[API] ${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
  });
  next();
});

// Root welcome & API status
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'online',
    name: 'TicketHub Booking System API',
    version: '3.0.0',
    phase: 'Phase 3 - Finalization, Security, Testing & Deployment Preparation',
    database: process.env.DB_NAME || 'ticket_booking',
    endpoints: {
      health: '/api/health',
      events: '/api/events',
      venues: '/api/venues',
      seats: '/api/seats',
      payments: '/api/payments',
      bookings: '/api/bookings',
      admin: '/api/admin',
      auth: '/api/auth'
    }
  });
});

// Health check endpoint with live database probe
app.get('/api/health', async (req, res) => {
  const dbReady = await testConnection();
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'healthy' : 'degraded',
    database: dbReady ? 'connected' : 'disconnected',
    project: 'TicketHub Booking System',
    version: '3.0.0',
    phase: 'Phase 3 - Production Ready',
    timestamp: new Date().toISOString()
  });
});

// API Routes with dedicated sub-limiters
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/venues', venueRoutes);
app.use('/api/seats', seatRoutes);
app.use('/api/payments', paymentLimiter, paymentRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);

// 404 handler for unmatched routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API route not found: ${req.method} ${req.originalUrl}`
  });
});

// Centralized error handling
app.use(errorHandler);

// Start server and verify DB connection
const startServer = async () => {
  const isDbReady = await testConnection();
  if (!isDbReady) {
    console.warn('[Warning] MySQL connection could not be established on boot. Server will still listen.');
  }

  app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`🚀 TicketHub Backend Server listening on http://localhost:${PORT}`);
    console.log(`📦 Connected to Database: ${process.env.DB_NAME || 'ticket_booking'}`);
    console.log(`🎯 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🛡️  Security: Helmet + Rate Limiting Active`);
    console.log(`=======================================================`);
    startReservationCleanupCron();
  });
};

if (require.main === module) {
  startServer();
}

module.exports = app;
