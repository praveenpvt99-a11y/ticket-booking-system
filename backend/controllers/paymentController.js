const crypto = require('crypto');
const { pool } = require('../config/db');
const { cleanupExpiredReservations } = require('../services/reservationCleanup');
const { generateTicketToken, generateQRCodeDataUrl } = require('../services/ticketService');

// POST /api/payments/create-order
// Creates a pending booking and payment attempt (supports Razorpay test keys or dev simulator)
const createPaymentOrder = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    const userId = req.user.user_id;
    const { reservationId, paymentMethod = 'UPI', simulate = false } = req.body;

    if (!reservationId) {
      return res.status(400).json({
        success: false,
        message: 'Reservation ID is required.'
      });
    }

    // Sweep any expired reservations first
    await cleanupExpiredReservations();

    await connection.beginTransaction();

    // 1. Fetch reservation and verify ownership and active status
    const [resRows] = await connection.query(`
      SELECT r.reservation_id, r.user_id, r.event_id, r.expires_at, r.status,
             TIMESTAMPDIFF(SECOND, NOW(), r.expires_at) as seconds_remaining,
             e.title as event_title
      FROM reservation r
      JOIN event e ON r.event_id = e.event_id
      WHERE r.reservation_id = ?
      FOR UPDATE
    `, [reservationId]);

    if (resRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Reservation not found.'
      });
    }

    const reservation = resRows[0];

    if (reservation.user_id !== userId && req.user.role !== 'admin') {
      await connection.rollback();
      return res.status(403).json({
        success: false,
        message: 'Access denied to this reservation.'
      });
    }

    const secondsRemaining = parseInt(reservation.seconds_remaining, 10) || 0;
    if (reservation.status !== 'ACTIVE' || secondsRemaining <= 0) {
      await connection.rollback();
      return res.status(410).json({
        success: false,
        message: 'This reservation has expired. Please select your seats again.'
      });
    }

    // 2. Fetch seats and calculate total amount
    const [seatRows] = await connection.query(`
      SELECT es.event_seat_id, es.seat_number, es.seat_type, es.price
      FROM reservation_seats rs
      JOIN event_seat es ON rs.event_seat_id = es.event_seat_id
      WHERE rs.reservation_id = ?
    `, [reservationId]);

    if (seatRows.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'No seats associated with this reservation.'
      });
    }

    const seatTotal = seatRows.reduce((acc, s) => acc + parseFloat(s.price), 0);
    const convenienceFee = 50.00; // standard commercial convenience charge
    const totalAmount = parseFloat((seatTotal + convenienceFee).toFixed(2));

    // 3. Find or create PENDING BOOKING (1:0..1 constraint on reservation_id)
    const [existingBooking] = await connection.query(`
      SELECT booking_id, status FROM booking WHERE reservation_id = ?
    `, [reservationId]);

    let bookingId;

    if (existingBooking.length > 0) {
      if (existingBooking[0].status === 'CONFIRMED') {
        await connection.rollback();
        return res.status(409).json({
          success: false,
          message: 'This booking has already been confirmed.'
        });
      }
      bookingId = existingBooking[0].booking_id;
    } else {
      // Create permanent booking in PENDING state
      const [bookingResult] = await connection.query(`
        INSERT INTO booking (reservation_id, total_amount, status)
        VALUES (?, ?, 'PENDING')
      `, [reservationId, totalAmount]);
      bookingId = bookingResult.insertId;

      // Insert immutable snapshot prices into BOOKING_SEATS
      const bookingSeatValues = seatRows.map(s => [bookingId, s.event_seat_id, parseFloat(s.price)]);
      await connection.query(`
        INSERT INTO booking_seats (booking_id, event_seat_id, price)
        VALUES ?
      `, [bookingSeatValues]);
    }

    // 4. Initialize Gateway / Simulator Order
    const hasRazorpayConfig = !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
    let gatewayOrderId;
    let isSimulated = !hasRazorpayConfig || simulate;

    if (hasRazorpayConfig && !simulate) {
      try {
        // Native fetch to Razorpay Orders API
        const authHeader = 'Basic ' + Buffer.from(
          `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
        ).toString('base64');

        const rzpResponse = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': authHeader
          },
          body: JSON.stringify({
            amount: Math.round(totalAmount * 100), // paise
            currency: 'INR',
            receipt: `thb_${bookingId}_${Date.now().toString().slice(-4)}`,
            notes: {
              booking_id: bookingId,
              event: reservation.event_title
            }
          })
        });

        const rzpData = await rzpResponse.json();
        if (rzpData.id) {
          gatewayOrderId = rzpData.id;
        } else {
          console.warn('[Payment] Razorpay order creation failed, falling back to simulator:', rzpData);
          gatewayOrderId = `order_sim_${Date.now()}_${bookingId}`;
          isSimulated = true;
        }
      } catch (err) {
        console.warn('[Payment] Razorpay gateway unavailable, falling back to simulator:', err.message);
        gatewayOrderId = `order_sim_${Date.now()}_${bookingId}`;
        isSimulated = true;
      }
    } else {
      gatewayOrderId = `order_sim_${Date.now()}_${bookingId}`;
      isSimulated = true;
    }

    // 5. Normalize payment method enum for PAYMENT table ('UPI','CARD','NET_BANKING','CASH')
    let validMethod = 'CARD';
    const m = (paymentMethod || '').toUpperCase();
    if (m === 'UPI') validMethod = 'UPI';
    else if (m === 'NET_BANKING' || m === 'NETBANKING') validMethod = 'NET_BANKING';
    else if (m === 'CASH') validMethod = 'CASH';

    // 6. Record payment attempt in PAYMENT table (1:M payment retry support)
    const [paymentResult] = await connection.query(`
      INSERT INTO payment (booking_id, amount, payment_method, payment_status, transaction_reference, razorpay_order_id)
      VALUES (?, ?, ?, 'PENDING', ?, ?)
    `, [bookingId, totalAmount, validMethod, gatewayOrderId, gatewayOrderId]);

    const paymentId = paymentResult.insertId;

    await connection.commit();

    console.log(`[Payment] Created ${isSimulated ? 'Simulated' : 'Razorpay'} payment order #${paymentId} for booking #${bookingId}: ${gatewayOrderId}`);

    res.status(200).json({
      success: true,
      data: {
        bookingId,
        paymentId,
        orderId: gatewayOrderId,
        amount: totalAmount,
        currency: 'INR',
        isSimulated,
        keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_tickethub_simulator',
        eventTitle: reservation.event_title,
        seatsCount: seatRows.length,
        expiresAt: reservation.expires_at
      }
    });

  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// POST /api/payments/verify
// Verifies payment (Razorpay HMAC-SHA256 signature or simulator authorization) and confirms booking atomically
const verifyPayment = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    const userId = req.user.user_id;
    const {
      bookingId,
      paymentId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      isSimulated = false
    } = req.body;

    if (!bookingId || !paymentId) {
      return res.status(400).json({
        success: false,
        message: 'Booking ID and Payment ID are required.'
      });
    }

    await connection.beginTransaction();

    // 1. Lock the booking and verify user identity via RESERVATION
    const [bookingRows] = await connection.query(`
      SELECT b.booking_id, b.reservation_id, b.total_amount, b.status as booking_status,
             r.user_id, r.event_id, r.expires_at, r.status as reservation_status,
             TIMESTAMPDIFF(SECOND, NOW(), r.expires_at) as seconds_remaining,
             e.title as event_title, e.event_date, e.start_time,
             v.venue_name, v.city
      FROM booking b
      JOIN reservation r ON b.reservation_id = r.reservation_id
      JOIN event e ON r.event_id = e.event_id
      JOIN venue v ON e.venue_id = v.venue_id
      WHERE b.booking_id = ?
      FOR UPDATE
    `, [bookingId]);

    if (bookingRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Booking not found.'
      });
    }

    const booking = bookingRows[0];

    if (booking.user_id !== userId && req.user.role !== 'admin') {
      await connection.rollback();
      return res.status(403).json({
        success: false,
        message: 'Unauthorized access to this booking.'
      });
    }

    // 2. Idempotency Check: if already CONFIRMED, return existing tickets safely
    if (booking.booking_status === 'CONFIRMED') {
      await connection.commit();
      const [tickets] = await pool.query(`
        SELECT t.ticket_id, t.qr_code, t.ticket_status, es.seat_number, es.seat_type
        FROM ticket t
        JOIN event_seat es ON t.event_seat_id = es.event_seat_id
        WHERE t.booking_id = ?
      `, [bookingId]);

      return res.status(200).json({
        success: true,
        message: 'Booking was already confirmed.',
        data: {
          bookingId,
          status: 'CONFIRMED',
          event: {
            title: booking.event_title,
            date: booking.event_date,
            time: booking.start_time,
            venue: booking.venue_name,
            city: booking.city
          },
          totalAmount: parseFloat(booking.total_amount),
          tickets
        }
      });
    }

    // 3. Security Rule: Verify reservation has NOT expired
    const secondsRemaining = parseInt(booking.seconds_remaining, 10) || 0;

    if (booking.reservation_status === 'EXPIRED' || secondsRemaining <= 0) {
      // Mark payment as failed
      await connection.query(`
        UPDATE payment 
        SET payment_status = 'FAILED', transaction_reference = 'EXPIRED_RESERVATION'
        WHERE payment_id = ?
      `, [paymentId]);
      await connection.commit();

      return res.status(410).json({
        success: false,
        message: 'The 5-minute reservation hold expired before payment was verified. Seats have been released.'
      });
    }

    // 4. Verify Payment Integrity
    const hasRazorpayKeys = !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

    if (hasRazorpayKeys && !isSimulated && razorpayOrderId && razorpayPaymentId && razorpaySignature) {
      // Trusted Gateway HMAC SHA256 Verification
      const generatedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex');

      if (generatedSignature !== razorpaySignature) {
        await connection.query(`
          UPDATE payment SET payment_status = 'FAILED' WHERE payment_id = ?
        `, [paymentId]);
        await connection.commit();

        return res.status(400).json({
          success: false,
          message: 'Payment verification failed: invalid gateway signature.'
        });
      }
    } else {
      // Development Payment Simulator validation
      if (!razorpayPaymentId || !razorpayPaymentId.startsWith('pay_')) {
        await connection.query(`
          UPDATE payment SET payment_status = 'FAILED' WHERE payment_id = ?
        `, [paymentId]);
        await connection.commit();

        return res.status(400).json({
          success: false,
          message: 'Invalid simulated payment transaction ID.'
        });
      }
    }

    // 5. Atomic State Transitions:
    // a. Update PAYMENT status to SUCCESS
    const verifiedRef = razorpayPaymentId || `sim_${Date.now()}`;
    await connection.query(`
      UPDATE payment 
      SET payment_status = 'SUCCESS',
          transaction_reference = ?,
          razorpay_payment_id = ?,
          razorpay_signature = ?
      WHERE payment_id = ?
    `, [verifiedRef, razorpayPaymentId || null, razorpaySignature || null, paymentId]);

    // b. Update BOOKING status to CONFIRMED
    await connection.query(`
      UPDATE booking 
      SET status = 'CONFIRMED', booking_date = NOW()
      WHERE booking_id = ?
    `, [bookingId]);

    // c. Update RESERVATION status to CONVERTED
    await connection.query(`
      UPDATE reservation 
      SET status = 'CONVERTED' 
      WHERE reservation_id = ?
    `, [booking.reservation_id]);

    // d. Update EVENT_SEAT records status to BOOKED
    await connection.query(`
      UPDATE event_seat es
      JOIN booking_seats bs ON es.event_seat_id = bs.event_seat_id
      SET es.status = 'BOOKED'
      WHERE bs.booking_id = ?
    `, [bookingId]);

    // e. Create individual TICKET records for each booked seat
    const [bookedSeats] = await connection.query(`
      SELECT bs.event_seat_id, bs.price, es.seat_number, es.seat_type
      FROM booking_seats bs
      JOIN event_seat es ON bs.event_seat_id = es.event_seat_id
      WHERE bs.booking_id = ?
    `, [bookingId]);

    const createdTickets = [];

    for (const seat of bookedSeats) {
      const qrToken = generateTicketToken(bookingId, seat.event_seat_id);

      const [ticketResult] = await connection.query(`
        INSERT INTO ticket (booking_id, event_seat_id, qr_code, issue_date, ticket_status)
        VALUES (?, ?, ?, NOW(), 'VALID')
      `, [bookingId, seat.event_seat_id, qrToken]);

      const qrDataUrl = await generateQRCodeDataUrl(qrToken);

      createdTickets.push({
        ticket_id: ticketResult.insertId,
        seat_number: seat.seat_number,
        seat_type: seat.seat_type,
        price: parseFloat(seat.price),
        qr_code: qrToken,
        qr_code_image: qrDataUrl,
        ticket_status: 'VALID'
      });
    }

    await connection.commit();

    console.log(`[Payment] Verified payment #${paymentId}. Confirmed booking #${bookingId} with ${createdTickets.length} ticket(s).`);

    res.status(200).json({
      success: true,
      message: 'Payment verified and booking confirmed successfully!',
      data: {
        bookingId,
        bookingDate: new Date().toISOString(),
        status: 'CONFIRMED',
        payment: {
          paymentId,
          amount: parseFloat(booking.total_amount),
          status: 'SUCCESS',
          reference: verifiedRef
        },
        event: {
          title: booking.event_title,
          date: booking.event_date,
          time: booking.start_time,
          venue: booking.venue_name,
          city: booking.city
        },
        tickets: createdTickets
      }
    });

  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// POST /api/payments/fail
const recordPaymentFailure = async (req, res, next) => {
  try {
    const { paymentId, reason } = req.body;
    if (paymentId) {
      await pool.query(`
        UPDATE payment 
        SET payment_status = 'FAILED', transaction_reference = ?
        WHERE payment_id = ?
      `, [reason || 'USER_ABORTED', paymentId]);
    }
    res.status(200).json({ success: true, message: 'Payment marked as failed.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
  recordPaymentFailure
};
