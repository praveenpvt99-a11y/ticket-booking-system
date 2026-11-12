const path = require('path');
const express = require('express');
const cors = require('cors');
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

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// CORS configuration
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

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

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
    version: '1.0.0',
    phase: 'Phase 1 - Foundation & Customer Experience',
    database: process.env.DB_NAME || 'ticket_booking',
    endpoints: {
      health: '/api/health',
      events: '/api/events',
      venues: '/api/venues',
      auth: '/api/auth'
    }
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    project: 'TicketHub Booking System',
    phase: 'Phase 1 - Foundation & Customer Experience',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/venues', venueRoutes);
app.use('/api/seats', seatRoutes);
app.use('/api/payments', paymentRoutes);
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
    console.log(`=======================================================`);
    startReservationCleanupCron();
  });
};

if (require.main === module) {
  startServer();
}

module.exports = app;
