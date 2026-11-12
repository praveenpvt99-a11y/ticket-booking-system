const { pool } = require('../config/db');
const { generateQRCodeDataUrl } = require('../services/ticketService');

// GET /api/bookings/my-bookings
const getMyBookings = async (req, res, next) => {
  try {
    const userId = req.user.user_id;

    // Fetch all bookings for this user via RESERVATION
    const [bookings] = await pool.query(`
      SELECT 
        b.booking_id,
        b.reservation_id,
        b.booking_date,
        b.total_amount,
        b.status as booking_status,
        e.event_id,
        e.title as event_title,
        e.description,
        e.event_date,
        e.start_time,
        e.end_time,
        e.event_type,
        e.image_url,
        v.venue_name,
        v.city,
        v.address as venue_address,
        p.payment_id,
        p.payment_method,
        p.payment_status,
        p.transaction_reference
      FROM booking b
      JOIN reservation r ON b.reservation_id = r.reservation_id
      JOIN event e ON r.event_id = e.event_id
      JOIN venue v ON e.venue_id = v.venue_id
      LEFT JOIN payment p ON b.booking_id = p.booking_id AND p.payment_status = 'SUCCESS'
      WHERE r.user_id = ?
      ORDER BY b.booking_date DESC
    `, [userId]);

    const now = new Date();
    const formatted = [];

    for (const b of bookings) {
      // Fetch seats for this booking
      const [seats] = await pool.query(`
        SELECT bs.event_seat_id, bs.price, es.seat_number, es.seat_type
        FROM booking_seats bs
        JOIN event_seat es ON bs.event_seat_id = es.event_seat_id
        WHERE bs.booking_id = ?
      `, [b.booking_id]);

      // Fetch tickets for this booking
      const [tickets] = await pool.query(`
        SELECT t.ticket_id, t.event_seat_id, t.qr_code, t.issue_date, t.ticket_status,
               es.seat_number, es.seat_type
        FROM ticket t
        JOIN event_seat es ON t.event_seat_id = es.event_seat_id
        WHERE t.booking_id = ?
      `, [b.booking_id]);

      // Attach QR code image data
      const ticketsWithQR = await Promise.all(
        tickets.map(async (t) => ({
          ...t,
          qr_code_image: await generateQRCodeDataUrl(t.qr_code)
        }))
      );

      const eventDate = new Date(`${b.event_date}T${b.start_time || '00:00:00'}`);
      const isPast = eventDate < now;

      formatted.push({
        ...b,
        total_amount: parseFloat(b.total_amount),
        isPast,
        seats,
        tickets: ticketsWithQR
      });
    }

    const upcoming = formatted.filter(b => b.booking_status === 'CONFIRMED' && !b.isPast);
    const past = formatted.filter(b => b.booking_status === 'CONFIRMED' && b.isPast);
    const cancelled = formatted.filter(b => b.booking_status === 'CANCELLED');

    res.status(200).json({
      success: true,
      data: {
        all: formatted,
        upcoming,
        past,
        cancelled,
        counts: {
          upcoming: upcoming.length,
          past: past.length,
          cancelled: cancelled.length
        }
      }
    });

  } catch (error) {
    next(error);
  }
};

// GET /api/bookings/:id
const getBookingById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.user_id;

    const [rows] = await pool.query(`
      SELECT 
        b.booking_id,
        b.reservation_id,
        b.booking_date,
        b.total_amount,
        b.status as booking_status,
        r.user_id,
        u.name as customer_name,
        u.email as customer_email,
        u.phone as customer_phone,
        e.event_id,
        e.title as event_title,
        e.description,
        e.event_date,
        e.start_time,
        e.end_time,
        e.event_type,
        e.image_url,
        v.venue_name,
        v.city,
        v.address as venue_address,
        p.payment_id,
        p.payment_method,
        p.payment_status,
        p.transaction_reference
      FROM booking b
      JOIN reservation r ON b.reservation_id = r.reservation_id
      JOIN user u ON r.user_id = u.user_id
      JOIN event e ON r.event_id = e.event_id
      JOIN venue v ON e.venue_id = v.venue_id
      LEFT JOIN payment p ON b.booking_id = p.booking_id AND p.payment_status = 'SUCCESS'
      WHERE b.booking_id = ?
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    const booking = rows[0];

    if (booking.user_id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    // Fetch seats & tickets
    const [seats] = await pool.query(`
      SELECT bs.event_seat_id, bs.price, es.seat_number, es.seat_type
      FROM booking_seats bs
      JOIN event_seat es ON bs.event_seat_id = es.event_seat_id
      WHERE bs.booking_id = ?
    `, [id]);

    const [tickets] = await pool.query(`
      SELECT t.ticket_id, t.event_seat_id, t.qr_code, t.issue_date, t.ticket_status,
             es.seat_number, es.seat_type
      FROM ticket t
      JOIN event_seat es ON t.event_seat_id = es.event_seat_id
      WHERE t.booking_id = ?
    `, [id]);

    const ticketsWithQR = await Promise.all(
      tickets.map(async (t) => ({
        ...t,
        qr_code_image: await generateQRCodeDataUrl(t.qr_code)
      }))
    );

    res.status(200).json({
      success: true,
      data: {
        ...booking,
        total_amount: parseFloat(booking.total_amount),
        seats,
        tickets: ticketsWithQR
      }
    });

  } catch (error) {
    next(error);
  }
};

// POST /api/bookings/:id/cancel
// Enforces cancellation policy and releases seats back into database
const cancelBooking = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    const { id } = req.params;
    const userId = req.user.user_id;

    await connection.beginTransaction();

    const [rows] = await connection.query(`
      SELECT 
        b.booking_id,
        b.reservation_id,
        b.total_amount,
        b.status as booking_status,
        r.user_id,
        e.event_date,
        e.start_time
      FROM booking b
      JOIN reservation r ON b.reservation_id = r.reservation_id
      JOIN event e ON r.event_id = e.event_id
      WHERE b.booking_id = ?
      FOR UPDATE
    `, [id]);

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    const booking = rows[0];

    if (booking.user_id !== userId && req.user.role !== 'admin') {
      await connection.rollback();
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    if (booking.booking_status !== 'CONFIRMED') {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: `Only confirmed bookings can be cancelled. Current status is ${booking.booking_status}.`
      });
    }

    // Policy check: Event date must not be in the past
    const eventTime = new Date(`${booking.event_date}T${booking.start_time || '00:00:00'}`);
    if (eventTime < new Date()) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Past events cannot be cancelled.'
      });
    }

    // 1. Update Booking status to CANCELLED
    await connection.query(`
      UPDATE booking SET status = 'CANCELLED' WHERE booking_id = ?
    `, [id]);

    // 2. Update Payment status to REFUNDED
    await connection.query(`
      UPDATE payment SET payment_status = 'REFUNDED' WHERE booking_id = ?
    `, [id]);

    // 3. Update Tickets to CANCELLED
    await connection.query(`
      UPDATE ticket SET ticket_status = 'CANCELLED' WHERE booking_id = ?
    `, [id]);

    // 4. Update Reservation to CANCELLED
    await connection.query(`
      UPDATE reservation SET status = 'CANCELLED' WHERE reservation_id = ?
    `, [booking.reservation_id]);

    // 5. Release seats back to AVAILABLE so other customers can book them!
    const [seatRows] = await connection.query(`
      SELECT event_seat_id FROM booking_seats WHERE booking_id = ?
    `, [id]);

    if (seatRows.length > 0) {
      const seatIds = seatRows.map(s => s.event_seat_id);
      await connection.query(`
        UPDATE event_seat 
        SET status = 'AVAILABLE' 
        WHERE event_seat_id IN (?)
      `, [seatIds]);
    }

    await connection.commit();

    console.log(`[Booking] Cancelled booking #${id} and released ${seatRows.length} seat(s) back to AVAILABLE.`);

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully. Seats have been released and refund initiated.'
    });

  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// GET /api/tickets/verify/:qrCode
// Verification scanner endpoint for gate entry
const verifyTicketQR = async (req, res, next) => {
  try {
    const { qrCode } = req.params;
    const { markUsed = false } = req.query;

    const [rows] = await pool.query(`
      SELECT 
        t.ticket_id,
        t.qr_code,
        t.ticket_status,
        t.issue_date,
        b.booking_id,
        b.status as booking_status,
        u.name as attendee_name,
        u.email as attendee_email,
        e.title as event_title,
        e.event_date,
        e.start_time,
        v.venue_name,
        v.city,
        es.seat_number,
        es.seat_type
      FROM ticket t
      JOIN booking b ON t.booking_id = b.booking_id
      JOIN reservation r ON b.reservation_id = r.reservation_id
      JOIN user u ON r.user_id = u.user_id
      JOIN event e ON r.event_id = e.event_id
      JOIN venue v ON e.venue_id = v.venue_id
      JOIN event_seat es ON t.event_seat_id = es.event_seat_id
      WHERE t.qr_code = ?
    `, [qrCode]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        valid: false,
        message: 'Invalid Ticket QR: Code does not exist in TicketHub system.'
      });
    }

    const ticket = rows[0];

    const isValid = ticket.ticket_status === 'VALID' && ticket.booking_status === 'CONFIRMED';

    // Optionally mark as USED upon entry
    if (isValid && (markUsed === 'true' || markUsed === true)) {
      await pool.query(`
        UPDATE ticket SET ticket_status = 'USED' WHERE ticket_id = ?
      `, [ticket.ticket_id]);
      ticket.ticket_status = 'USED';
    }

    res.status(200).json({
      success: true,
      valid: isValid,
      status: ticket.ticket_status,
      ticket: {
        ticketId: ticket.ticket_id,
        bookingId: ticket.booking_id,
        attendeeName: ticket.attendee_name,
        attendeeEmail: ticket.attendee_email,
        eventTitle: ticket.event_title,
        eventDate: ticket.event_date,
        startTime: ticket.start_time,
        venue: ticket.venue_name,
        city: ticket.city,
        seatNumber: ticket.seat_number,
        seatType: ticket.seat_type,
        ticketStatus: ticket.ticket_status
      }
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyBookings,
  getBookingById,
  cancelBooking,
  verifyTicketQR
};
