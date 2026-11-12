const express = require('express');
const router = express.Router();
const {
  createPaymentOrder,
  verifyPayment,
  recordPaymentFailure
} = require('../controllers/paymentController');
const { authenticateToken } = require('../middleware/auth');

router.post('/create-order', authenticateToken, createPaymentOrder);
router.post('/verify', authenticateToken, verifyPayment);
router.post('/fail', authenticateToken, recordPaymentFailure);

module.exports = router;
