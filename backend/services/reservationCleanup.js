const { pool } = require('../config/db');

/**
 * Sweeps the database for expired reservations and releases their seats back to 'AVAILABLE'.
 * Run before seat fetches, before new reservations, and periodically.
 */
const cleanupExpiredReservations = async () => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Find all active reservations that have passed their expires_at
    const [expiredRes] = await connection.query(`
      SELECT reservation_id 
      FROM reservation 
      WHERE status = 'ACTIVE' AND expires_at < NOW()
      FOR UPDATE
    `);

    if (expiredRes.length > 0) {
      const expiredIds = expiredRes.map(r => r.reservation_id);

      // 2. Mark reservations as EXPIRED
      await connection.query(`
        UPDATE reservation 
        SET status = 'EXPIRED' 
        WHERE reservation_id IN (?)
      `, [expiredIds]);

      // 3. Find all seat IDs linked to these expired reservations
      const [seatRows] = await connection.query(`
        SELECT DISTINCT event_seat_id 
        FROM reservation_seats 
        WHERE reservation_id IN (?)
      `, [expiredIds]);

      if (seatRows.length > 0) {
        const seatIds = seatRows.map(s => s.event_seat_id);

        // 4. Set seat status back to AVAILABLE ONLY if not part of another ACTIVE reservation or CONFIRMED booking
        await connection.query(`
          UPDATE event_seat es
          SET es.status = 'AVAILABLE'
          WHERE es.event_seat_id IN (?)
            AND es.status = 'RESERVED'
            AND es.event_seat_id NOT IN (
              SELECT rs.event_seat_id
              FROM reservation_seats rs
              JOIN reservation r ON rs.reservation_id = r.reservation_id
              WHERE r.status = 'ACTIVE'
            )
            AND es.event_seat_id NOT IN (
              SELECT bs.event_seat_id
              FROM booking_seats bs
              JOIN booking b ON bs.booking_id = b.booking_id
              WHERE b.status = 'CONFIRMED'
            )
        `, [seatIds]);

        console.log(`[ReservationCleanup] Expired ${expiredIds.length} reservation(s) and released up to ${seatIds.length} seat(s).`);
      }
    }

    await connection.commit();
    return expiredRes.length;
  } catch (error) {
    await connection.rollback();
    console.error('[ReservationCleanup] Error during cleanup:', error.message);
    return 0;
  } finally {
    connection.release();
  }
};

// Start background interval to clean up every 30 seconds
const startReservationCleanupCron = () => {
  setInterval(cleanupExpiredReservations, 30000);
  console.log('[ReservationCleanup] Background cleanup timer started (runs every 30s)');
};

module.exports = {
  cleanupExpiredReservations,
  startReservationCleanupCron
};
