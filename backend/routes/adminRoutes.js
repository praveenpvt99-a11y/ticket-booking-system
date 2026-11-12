const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getAdminEvents,
  createEvent,
  updateEvent,
  cancelEvent,
  getAllBookings,
  getAllPayments,
  getAllUsers,
  createVenue,
  updateVenue
} = require('../controllers/adminController');
const { authenticateToken } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/adminAuth');

// All admin routes require valid token AND role = 'admin'
router.use(authenticateToken, requireAdmin);

router.get('/stats', getDashboardStats);

// Events management
router.get('/events', getAdminEvents);
router.post('/events', createEvent);
router.put('/events/:id', updateEvent);
router.delete('/events/:id', cancelEvent);

// Venues management
router.post('/venues', createVenue);
router.put('/venues/:id', updateVenue);

// Bookings & Payments & Users
router.get('/bookings', getAllBookings);
router.get('/payments', getAllPayments);
router.get('/users', getAllUsers);

module.exports = router;
