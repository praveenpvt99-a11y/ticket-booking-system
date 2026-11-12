const express = require('express');
const router = express.Router();
const {
  getMyBookings,
  getBookingById,
  cancelBooking,
  verifyTicketQR
} = require('../controllers/bookingController');
const { authenticateToken } = require('../middleware/auth');

// Customer bookings
router.get('/my-bookings', authenticateToken, getMyBookings);
router.get('/:id', authenticateToken, getBookingById);
router.post('/:id/cancel', authenticateToken, cancelBooking);

// Gate entry QR verification (public or staff scanner)
router.get('/tickets/verify/:qrCode', verifyTicketQR);

module.exports = router;
