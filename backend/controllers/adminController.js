const { pool } = require('../config/db');

// GET /api/admin/stats
// Comprehensive metrics for the Admin Dashboard (Screen 8 in mockup)
const getDashboardStats = async (req, res, next) => {
  try {
    // 1. Total bookings & total revenue
    const [bookingStats] = await pool.query(`
      SELECT 
        COUNT(booking_id) as total_bookings,
        COALESCE(SUM(CASE WHEN status = 'CONFIRMED' THEN total_amount ELSE 0 END), 0) as total_revenue,
        SUM(CASE WHEN status = 'CONFIRMED' THEN 1 ELSE 0 END) as confirmed_bookings,
        SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) as pending_bookings,
        SUM(CASE WHEN status = 'CANCELLED' THEN 1 ELSE 0 END) as cancelled_bookings
      FROM booking
    `);

    // 2. Active events count
    const [eventStats] = await pool.query(`
      SELECT 
        COUNT(event_id) as total_events,
        SUM(CASE WHEN status = 'UPCOMING' THEN 1 ELSE 0 END) as active_events
      FROM event
    `);

    // 3. Total customers
    const [userStats] = await pool.query(`
      SELECT COUNT(user_id) as total_users FROM user WHERE role = 'customer'
    `);

    // 4. Bookings by Category Breakdown
    const [categoryBreakdown] = await pool.query(`
      SELECT 
        CASE 
          WHEN e.event_type = 'COLLEGE' THEN 'COLLEGE_EVENT'
          ELSE e.event_type 
        END as category,
        COUNT(b.booking_id) as booking_count,
        COALESCE(SUM(b.total_amount), 0) as category_revenue
      FROM event e
      LEFT JOIN reservation r ON e.event_id = r.event_id
      LEFT JOIN booking b ON r.reservation_id = b.reservation_id AND b.status = 'CONFIRMED'
      GROUP BY category
      ORDER BY booking_count DESC
    `);

    // 5. Recent 10 bookings
    const [recentBookings] = await pool.query(`
      SELECT 
        b.booking_id,
        b.booking_date,
        b.total_amount,
        b.status as booking_status,
        u.name as customer_name,
        u.email as customer_email,
        e.title as event_title,
        e.event_type,
        v.venue_name,
        v.city
      FROM booking b
      JOIN reservation r ON b.reservation_id = r.reservation_id
      JOIN user u ON r.user_id = u.user_id
      JOIN event e ON r.event_id = e.event_id
      JOIN venue v ON e.venue_id = v.venue_id
      ORDER BY b.booking_date DESC
      LIMIT 10
    `);

    // 6. Monthly / Timeline revenue overview (simulated or real grouped by date)
    const [revenueTimeline] = await pool.query(`
      SELECT 
        DATE_FORMAT(booking_date, '%Y-%m-%d') as date,
        SUM(total_amount) as revenue,
        COUNT(booking_id) as count
      FROM booking
      WHERE status = 'CONFIRMED'
      GROUP BY DATE_FORMAT(booking_date, '%Y-%m-%d')
      ORDER BY date ASC
      LIMIT 14
    `);

    res.status(200).json({
      success: true,
      data: {
        metrics: {
          totalBookings: parseInt(bookingStats[0].total_bookings, 10) || 0,
          confirmedBookings: parseInt(bookingStats[0].confirmed_bookings, 10) || 0,
          pendingBookings: parseInt(bookingStats[0].pending_bookings, 10) || 0,
          cancelledBookings: parseInt(bookingStats[0].cancelled_bookings, 10) || 0,
          totalRevenue: parseFloat(bookingStats[0].total_revenue) || 0,
          activeEvents: parseInt(eventStats[0].active_events, 10) || 0,
          totalEvents: parseInt(eventStats[0].total_events, 10) || 0,
          totalUsers: parseInt(userStats[0].total_users, 10) || 0
        },
        categoryBreakdown,
        recentBookings,
        revenueTimeline
      }
    });

  } catch (error) {
    next(error);
  }
};

// GET /api/admin/events
// Detailed event list with capacity and seat statistics
const getAdminEvents = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        e.event_id,
        e.title,
        e.description,
        e.event_date,
        e.start_time,
        e.end_time,
        e.event_type,
        e.status,
        e.image_url,
        e.venue_id,
        v.venue_name,
        v.city,
        v.capacity as venue_capacity,
        COUNT(es.event_seat_id) as total_seats,
        SUM(CASE WHEN es.status = 'AVAILABLE' THEN 1 ELSE 0 END) as available_seats,
        SUM(CASE WHEN es.status = 'BOOKED' THEN 1 ELSE 0 END) as booked_seats,
        SUM(CASE WHEN es.status = 'RESERVED' THEN 1 ELSE 0 END) as reserved_seats,
        COALESCE(MIN(es.price), 0) as min_price
      FROM event e
      JOIN venue v ON e.venue_id = v.venue_id
      LEFT JOIN event_seat es ON e.event_id = es.event_id
      GROUP BY e.event_id
      ORDER BY e.event_date DESC
    `);

    res.status(200).json({
      success: true,
      data: rows
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/admin/events
// Create new event and auto-generate seat layout
const createEvent = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    const {
      venue_id,
      title,
      description,
      event_date,
      start_time,
      end_time,
      event_type,
      image_url,
      vip_price = 1500,
      premium_price = 999,
      regular_price = 499
    } = req.body;

    if (!venue_id || !title || !event_date || !start_time || !end_time || !event_type) {
      return res.status(400).json({
        success: false,
        message: 'Venue, title, date, start time, end time, and category are required.'
      });
    }

    await connection.beginTransaction();

    // 1. Insert event
    const [eventResult] = await connection.query(`
      INSERT INTO event (venue_id, title, description, event_date, start_time, end_time, event_type, status, image_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'UPCOMING', ?)
    `, [venue_id, title, description || '', event_date, start_time, end_time, event_type, image_url || null]);

    const newEventId = eventResult.insertId;

    // 2. Generate standard 7x8 (56 seats) layout: A,B=VIP, C,D=PREM, E,F,G=REG
    const seatsToInsert = [];
    const rowsConfig = [
      { row: 'A', type: 'VIP', price: vip_price },
      { row: 'B', type: 'VIP', price: vip_price },
      { row: 'C', type: 'PREMIUM', price: premium_price },
      { row: 'D', type: 'PREMIUM', price: premium_price },
      { row: 'E', type: 'REGULAR', price: regular_price },
      { row: 'F', type: 'REGULAR', price: regular_price },
      { row: 'G', type: 'REGULAR', price: regular_price },
    ];

    for (const r of rowsConfig) {
      for (let col = 1; col <= 8; col++) {
        seatsToInsert.push([newEventId, `${r.row}${col}`, r.type, r.price, 'AVAILABLE']);
      }
    }

    await connection.query(`
      INSERT INTO event_seat (event_id, seat_number, seat_type, price, status)
      VALUES ?
    `, [seatsToInsert]);

    await connection.commit();

    console.log(`[Admin] Created event #${newEventId} "${title}" with 56 generated seats.`);

    res.status(201).json({
      success: true,
      message: 'Event and seat matrix created successfully.',
      data: { eventId: newEventId }
    });

  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// PUT /api/admin/events/:id
const updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      venue_id,
      title,
      description,
      event_date,
      start_time,
      end_time,
      event_type,
      status,
      image_url
    } = req.body;

    await pool.query(`
      UPDATE event
      SET venue_id = COALESCE(?, venue_id),
          title = COALESCE(?, title),
          description = COALESCE(?, description),
          event_date = COALESCE(?, event_date),
          start_time = COALESCE(?, start_time),
          end_time = COALESCE(?, end_time),
          event_type = COALESCE(?, event_type),
          status = COALESCE(?, status),
          image_url = COALESCE(?, image_url)
      WHERE event_id = ?
    `, [venue_id, title, description, event_date, start_time, end_time, event_type, status, image_url, id]);

    res.status(200).json({
      success: true,
      message: 'Event updated successfully.'
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/admin/events/:id
const cancelEvent = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Set status to CANCELLED (preserving historical bookings)
    await pool.query(`
      UPDATE event SET status = 'CANCELLED' WHERE event_id = ?
    `, [id]);

    res.status(200).json({
      success: true,
      message: 'Event marked as CANCELLED.'
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/bookings
const getAllBookings = async (req, res, next) => {
  try {
    const { search, status, eventId } = req.query;

    let sql = `
      SELECT 
        b.booking_id,
        b.booking_date,
        b.total_amount,
        b.status as booking_status,
        u.user_id,
        u.name as customer_name,
        u.email as customer_email,
        u.phone as customer_phone,
        e.event_id,
        e.title as event_title,
        e.event_date,
        v.venue_name,
        v.city,
        p.payment_id,
        p.payment_method,
        p.payment_status,
        p.transaction_reference,
        COUNT(t.ticket_id) as ticket_count
      FROM booking b
      JOIN reservation r ON b.reservation_id = r.reservation_id
      JOIN user u ON r.user_id = u.user_id
      JOIN event e ON r.event_id = e.event_id
      JOIN venue v ON e.venue_id = v.venue_id
      LEFT JOIN payment p ON b.booking_id = p.booking_id AND p.payment_status = 'SUCCESS'
      LEFT JOIN ticket t ON b.booking_id = t.booking_id
    `;

    const whereClauses = [];
    const params = [];

    if (search && search.trim()) {
      whereClauses.push('(b.booking_id = ? OR u.name LIKE ? OR u.email LIKE ? OR e.title LIKE ?)');
      const term = `%${search.trim()}%`;
      params.push(search.trim(), term, term, term);
    }

    if (status && status !== 'ALL') {
      whereClauses.push('b.status = ?');
      params.push(status);
    }

    if (eventId) {
      whereClauses.push('e.event_id = ?');
      params.push(eventId);
    }

    if (whereClauses.length > 0) {
      sql += ' WHERE ' + whereClauses.join(' AND ');
    }

    sql += ' GROUP BY b.booking_id ORDER BY b.booking_date DESC LIMIT 100';

    const [rows] = await pool.query(sql, params);

    res.status(200).json({
      success: true,
      data: rows
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/payments
const getAllPayments = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        p.payment_id,
        p.booking_id,
        p.amount,
        p.payment_method,
        p.payment_status,
        p.transaction_date,
        p.transaction_reference,
        p.razorpay_order_id,
        p.razorpay_payment_id,
        u.name as customer_name,
        u.email as customer_email,
        e.title as event_title
      FROM payment p
      JOIN booking b ON p.booking_id = b.booking_id
      JOIN reservation r ON b.reservation_id = r.reservation_id
      JOIN user u ON r.user_id = u.user_id
      JOIN event e ON r.event_id = e.event_id
      ORDER BY p.transaction_date DESC
      LIMIT 100
    `);

    res.status(200).json({
      success: true,
      data: rows
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/users
const getAllUsers = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        u.user_id,
        u.name,
        u.email,
        u.phone,
        u.role,
        u.created_at,
        COUNT(b.booking_id) as total_bookings,
        COALESCE(SUM(CASE WHEN b.status = 'CONFIRMED' THEN b.total_amount ELSE 0 END), 0) as total_spent
      FROM user u
      LEFT JOIN reservation r ON u.user_id = r.user_id
      LEFT JOIN booking b ON r.reservation_id = b.reservation_id
      GROUP BY u.user_id
      ORDER BY u.created_at DESC
    `);

    res.status(200).json({
      success: true,
      data: rows
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/admin/venues
const createVenue = async (req, res, next) => {
  try {
    const { venue_name, address, city, capacity } = req.body;
    if (!venue_name || !address || !city || !capacity) {
      return res.status(400).json({ success: false, message: 'All venue fields are required.' });
    }

    const [result] = await pool.query(`
      INSERT INTO venue (venue_name, address, city, capacity)
      VALUES (?, ?, ?, ?)
    `, [venue_name.trim(), address.trim(), city.trim(), parseInt(capacity, 10)]);

    res.status(201).json({
      success: true,
      message: 'Venue created successfully.',
      data: { venue_id: result.insertId }
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/venues/:id
const updateVenue = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { venue_name, address, city, capacity } = req.body;

    await pool.query(`
      UPDATE venue
      SET venue_name = COALESCE(?, venue_name),
          address = COALESCE(?, address),
          city = COALESCE(?, city),
          capacity = COALESCE(?, capacity)
      WHERE venue_id = ?
    `, [venue_name, address, city, capacity, id]);

    res.status(200).json({
      success: true,
      message: 'Venue updated successfully.'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};
