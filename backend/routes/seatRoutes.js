const express = require('express');
const router = express.Router();
const {
  getSeatsByEvent,
  createReservation,
  getReservationStatus,
  cancelReservation
} = require('../controllers/seatController');
const { authenticateToken } = require('../middleware/auth');

// Public seat layout inspection
router.get('/event/:eventId', getSeatsByEvent);

// Customer reservation actions (authenticated)
router.post('/reserve', authenticateToken, createReservation);
router.get('/reservation/:id', authenticateToken, getReservationStatus);
router.post('/reservation/:id/cancel', authenticateToken, cancelReservation);

module.exports = router;
