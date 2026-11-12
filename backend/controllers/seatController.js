const { pool } = require('../config/db');
const { cleanupExpiredReservations } = require('../services/reservationCleanup');

// GET /api/seats/event/:eventId
const getSeatsByEvent = async (req, res, next) => {
  try {
    const { eventId } = req.params;

    // Sweep any expired reservations first so seat statuses are 100% current
    await cleanupExpiredReservations();

    // Verify event exists
    const [eventRows] = await pool.query(
      `SELECT e.event_id, e.title, e.event_date, e.start_time, e.end_time, e.event_type, 
              v.venue_name, v.city 
       FROM event e 
       JOIN venue v ON e.venue_id = v.venue_id 
       WHERE e.event_id = ?`,
      [eventId]
    );

    if (eventRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.'
      });
    }

    // Fetch all seats for this event
    const [seats] = await pool.query(`
      SELECT 
        event_seat_id,
        event_id,
        seat_number,
        seat_type,
        price,
        status
      FROM event_seat
      WHERE event_id = ?
      ORDER BY 
        SUBSTRING(seat_number, 1, 1) ASC, 
        CAST(SUBSTRING(seat_number, 2) AS UNSIGNED) ASC,
        seat_number ASC
    `, [eventId]);

    // Parse seats into rows for grid rendering (e.g. A, B, C...)
    const rowsMap = {};
    const tiersSummary = {
      VIP: { count: 0, available: 0, price: 0 },
      PREMIUM: { count: 0, available: 0, price: 0 },
      REGULAR: { count: 0, available: 0, price: 0 }
    };

    seats.forEach((seat) => {
      // Determine row letter (e.g., A from 'A1' or 'STAND-1' fallback)
      const match = seat.seat_number.match(/^([A-Za-z]+)(\d+)$/);
      const rowName = match ? match[1].toUpperCase() : (seat.seat_number.split('-')[0] || 'ROW');
      const colNum = match ? parseInt(match[2], 10) : parseInt(seat.seat_number.replace(/\D/g, ''), 10) || 1;

      if (!rowsMap[rowName]) {
        rowsMap[rowName] = {
          row: rowName,
          tier: seat.seat_type,
          price: parseFloat(seat.price),
          seats: []
        };
      }

      rowsMap[rowName].seats.push({
        event_seat_id: seat.event_seat_id,
        seat_number: seat.seat_number,
        col: colNum,
        seat_type: seat.seat_type,
        price: parseFloat(seat.price),
        status: seat.status // AVAILABLE, RESERVED, BOOKED
      });

      // Update tier summary
      const tier = seat.seat_type || 'REGULAR';
      if (!tiersSummary[tier]) {
        tiersSummary[tier] = { count: 0, available: 0, price: parseFloat(seat.price) };
      }
      tiersSummary[tier].count++;
      tiersSummary[tier].price = parseFloat(seat.price);
      if (seat.status === 'AVAILABLE') {
        tiersSummary[tier].available++;
      }
    });

    res.status(200).json({
      success: true,
      data: {
        event: eventRows[0],
        totalSeats: seats.length,
        availableSeats: seats.filter(s => s.status === 'AVAILABLE').length,
        tiers: tiersSummary,
        rows: Object.values(rowsMap)
      }
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/seats/reserve
// Atomically reserves up to 8 seats for 5 minutes using ACID transactions & row-level locking
const createReservation = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    const userId = req.user.user_id;
    const { eventId, seatIds } = req.body;

    if (!eventId) {
      return res.status(400).json({
        success: false,
        message: 'Event ID is required.'
      });
    }

    if (!Array.isArray(seatIds) || seatIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least one seat to reserve.'
      });
    }

    if (seatIds.length > 8) {
      return res.status(400).json({
        success: false,
        message: 'You can reserve a maximum of 8 seats per booking transaction.'
      });
    }

    // Sweep expired reservations before beginning transaction
    await cleanupExpiredReservations();

    // Begin InnoDB Transaction with Row-Level Exclusive Lock
    await connection.beginTransaction();

    // 1. Lock the selected seats for update
    const [selectedSeats] = await connection.query(`
      SELECT event_seat_id, event_id, seat_number, seat_type, price, status
      FROM event_seat
      WHERE event_seat_id IN (?) AND event_id = ?
      FOR UPDATE
    `, [seatIds, eventId]);

    // 2. Verify all requested seats exist and belong to the requested event
    if (selectedSeats.length !== seatIds.length) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'One or more selected seats are invalid or do not belong to this event.'
      });
    }

    // 3. Concurrency check: verify every seat is strictly AVAILABLE
    const unavailableSeats = selectedSeats.filter(seat => seat.status !== 'AVAILABLE');
    if (unavailableSeats.length > 0) {
      await connection.rollback();
      const unavailableNumbers = unavailableSeats.map(s => s.seat_number).join(', ');
      return res.status(409).json({
        success: false,
        message: `Seat(s) ${unavailableNumbers} are no longer available. Please choose other seats.`,
        unavailableSeatIds: unavailableSeats.map(s => s.event_seat_id)
      });
    }

    // 4. Calculate total amount
    const totalAmount = selectedSeats.reduce((acc, seat) => acc + parseFloat(seat.price), 0);

    // 5. Create RESERVATION record with atomic 5-minute MySQL expiry
    const [resResult] = await connection.query(`
      INSERT INTO reservation (user_id, event_id, reserved_at, expires_at, status)
      VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 5 MINUTE), 'ACTIVE')
    `, [userId, eventId]);

    const reservationId = resResult.insertId;

    // Fetch exact created timestamps from MySQL
    const [createdRows] = await connection.query(`
      SELECT expires_at, TIMESTAMPDIFF(SECOND, NOW(), expires_at) as seconds_remaining
      FROM reservation WHERE reservation_id = ?
    `, [reservationId]);
    const expiresAt = createdRows[0].expires_at;
    const expiresInSeconds = Math.max(0, createdRows[0].seconds_remaining);

    // 6. Insert bridge rows in RESERVATION_SEATS
    const resSeatValues = seatIds.map(id => [reservationId, id]);
    await connection.query(`
      INSERT INTO reservation_seats (reservation_id, event_seat_id)
      VALUES ?
    `, [resSeatValues]);

    // 7. Update EVENT_SEAT records status to 'RESERVED'
    await connection.query(`
      UPDATE event_seat
      SET status = 'RESERVED'
      WHERE event_seat_id IN (?)
    `, [seatIds]);

    // 8. Commit Transaction
    await connection.commit();

    console.log(`[Reservation] Created reservation #${reservationId} for user #${userId} locking ${seatIds.length} seat(s). Expires at: ${expiresAt}`);

    res.status(201).json({
      success: true,
      message: 'Seats reserved successfully for 5 minutes.',
      data: {
        reservationId,
        eventId: parseInt(eventId, 10),
        expiresAt,
        expiresInSeconds,
        totalAmount: parseFloat(totalAmount.toFixed(2)),
        seats: selectedSeats.map(s => ({
          event_seat_id: s.event_seat_id,
          seat_number: s.seat_number,
          seat_type: s.seat_type,
          price: parseFloat(s.price)
        }))
      }
    });

  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// GET /api/seats/reservation/:id
const getReservationStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.user_id;

    const [rows] = await pool.query(`
      SELECT 
        r.reservation_id,
        r.user_id,
        r.event_id,
        r.reserved_at,
        r.expires_at,
        r.status,
        TIMESTAMPDIFF(SECOND, NOW(), r.expires_at) as seconds_remaining,
        e.title as event_title,
        e.event_date,
        e.start_time,
        v.venue_name,
        v.city
      FROM reservation r
      JOIN event e ON r.event_id = e.event_id
      JOIN venue v ON e.venue_id = v.venue_id
      WHERE r.reservation_id = ?
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Reservation not found.'
      });
    }

    const reservation = rows[0];

    // Authorization check
    if (reservation.user_id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this reservation.'
      });
    }

    const secondsRemaining = Math.max(0, parseInt(reservation.seconds_remaining, 10) || 0);
    const isExpired = reservation.status === 'EXPIRED' || (reservation.status === 'ACTIVE' && secondsRemaining <= 0);

    // If active but expired, sweep it now
    if (reservation.status === 'ACTIVE' && isExpired) {
      await cleanupExpiredReservations();
      reservation.status = 'EXPIRED';
    }

    // Fetch seats
    const [seats] = await pool.query(`
      SELECT es.event_seat_id, es.seat_number, es.seat_type, es.price
      FROM reservation_seats rs
      JOIN event_seat es ON rs.event_seat_id = es.event_seat_id
      WHERE rs.reservation_id = ?
    `, [id]);

    const totalAmount = seats.reduce((acc, s) => acc + parseFloat(s.price), 0);

    res.status(200).json({
      success: true,
      data: {
        ...reservation,
        isExpired,
        expiresInSeconds: secondsRemaining,
        totalAmount: parseFloat(totalAmount.toFixed(2)),
        seats: seats.map(s => ({
          event_seat_id: s.event_seat_id,
          seat_number: s.seat_number,
          seat_type: s.seat_type,
          price: parseFloat(s.price)
        }))
      }
    });

  } catch (error) {
    next(error);
  }
};

// POST /api/seats/reservation/:id/cancel
const cancelReservation = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const { id } = req.params;
    const userId = req.user.user_id;

    await connection.beginTransaction();

    const [rows] = await connection.query(`
      SELECT reservation_id, user_id, status 
      FROM reservation 
      WHERE reservation_id = ?
      FOR UPDATE
    `, [id]);

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }

    const resRecord = rows[0];
    if (resRecord.user_id !== userId && req.user.role !== 'admin') {
      await connection.rollback();
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    if (resRecord.status === 'ACTIVE') {
      await connection.query(`UPDATE reservation SET status = 'CANCELLED' WHERE reservation_id = ?`, [id]);

      // Release seats back to AVAILABLE
      const [seatRows] = await connection.query(`
        SELECT event_seat_id FROM reservation_seats WHERE reservation_id = ?
      `, [id]);

      if (seatRows.length > 0) {
        const seatIds = seatRows.map(s => s.event_seat_id);
        await connection.query(`
          UPDATE event_seat 
          SET status = 'AVAILABLE' 
          WHERE event_seat_id IN (?) AND status = 'RESERVED'
        `, [seatIds]);
      }
    }

    await connection.commit();

    res.status(200).json({
      success: true,
      message: 'Reservation cancelled and seats released.'
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

module.exports = {
  getSeatsByEvent,
  createReservation,
  getReservationStatus,
  cancelReservation
};
