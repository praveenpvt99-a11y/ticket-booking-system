const { pool } = require('../config/db');

// Helper to normalize category param
const normalizeCategory = (cat) => {
  if (!cat) return null;
  const c = cat.toUpperCase().trim();
  if (c === 'MOVIES' || c === 'MOVIE') return 'MOVIE';
  if (c === 'CONCERTS' || c === 'CONCERT') return 'CONCERT';
  if (c === 'SPORTS' || c === 'SPORT') return 'SPORTS';
  if (c === 'COLLEGE FESTS' || c === 'COLLEGE' || c === 'COLLEGE_EVENT') return 'COLLEGE_EVENT';
  return c;
};

// Default fallback image by category
const getDefaultImage = (eventType) => {
  switch (eventType) {
    case 'CONCERT':
      return '/images/events/concert.jpg';
    case 'MOVIE':
      return '/images/events/movie.jpg';
    case 'SPORTS':
      return '/images/events/sports.jpg';
    case 'COLLEGE_EVENT':
    case 'COLLEGE':
      return '/images/events/collegefest.jpg';
    default:
      return '/images/events/concert.jpg';
  }
};

// GET /api/events
const getAllEvents = async (req, res, next) => {
  try {
    const {
      search,
      category,
      city,
      from_date,
      to_date,
      sort = 'date_asc',
      page = 1,
      limit = 12
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(50, parseInt(limit, 10) || 12));
    const offset = (pageNum - 1) * limitNum;

    let whereClauses = ["e.status != 'CANCELLED'"];
    let queryParams = [];

    // Search query
    if (search && search.trim()) {
      whereClauses.push('(e.title LIKE ? OR e.description LIKE ? OR v.venue_name LIKE ? OR v.city LIKE ?)');
      const term = `%${search.trim()}%`;
      queryParams.push(term, term, term, term);
    }

    // Category filter
    const normalizedCat = normalizeCategory(category);
    if (normalizedCat && normalizedCat !== 'ALL') {
      whereClauses.push('(e.event_type = ? OR (e.event_type = "COLLEGE" AND ? = "COLLEGE_EVENT"))');
      queryParams.push(normalizedCat, normalizedCat);
    }

    // City filter
    if (city && city.trim() && city.toUpperCase() !== 'ALL') {
      whereClauses.push('v.city = ?');
      queryParams.push(city.trim());
    }

    // Date filters
    if (from_date) {
      whereClauses.push('e.event_date >= ?');
      queryParams.push(from_date);
    }
    if (to_date) {
      whereClauses.push('e.event_date <= ?');
      queryParams.push(to_date);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    // Sorting
    let orderBySql = 'ORDER BY e.event_date ASC, e.start_time ASC';
    switch (sort) {
      case 'date_desc':
        orderBySql = 'ORDER BY e.event_date DESC';
        break;
      case 'price_asc':
        orderBySql = 'ORDER BY min_price ASC';
        break;
      case 'price_desc':
        orderBySql = 'ORDER BY min_price DESC';
        break;
      case 'title_asc':
        orderBySql = 'ORDER BY e.title ASC';
        break;
      case 'popular':
        orderBySql = 'ORDER BY available_seats ASC, e.event_date ASC';
        break;
      case 'date_asc':
      default:
        orderBySql = 'ORDER BY e.event_date ASC, e.start_time ASC';
        break;
    }

    // Count total matching
    const countSql = `
      SELECT COUNT(DISTINCT e.event_id) as total
      FROM event e
      JOIN venue v ON e.venue_id = v.venue_id
      ${whereSql}
    `;
    const [countRows] = await pool.query(countSql, queryParams);
    const total = countRows[0].total;

    // Fetch paginated events with starting price and seat availability
    const sql = `
      SELECT 
        e.event_id,
        e.venue_id,
        e.title,
        e.description,
        e.event_date,
        e.start_time,
        e.end_time,
        e.event_type,
        e.status,
        e.image_url,
        v.venue_name,
        v.address as venue_address,
        v.city,
        v.capacity as venue_capacity,
        COALESCE(MIN(es.price), 0) AS min_price,
        COALESCE(SUM(CASE WHEN es.status = 'AVAILABLE' THEN 1 ELSE 0 END), 0) AS available_seats,
        COALESCE(COUNT(es.event_seat_id), 0) AS total_seats
      FROM event e
      JOIN venue v ON e.venue_id = v.venue_id
      LEFT JOIN event_seat es ON e.event_id = es.event_id
      ${whereSql}
      GROUP BY e.event_id, v.venue_id
      ${orderBySql}
      LIMIT ? OFFSET ?
    `;

    const [events] = await pool.query(sql, [...queryParams, limitNum, offset]);

    // Format events
    const formattedEvents = events.map(ev => ({
      ...ev,
      min_price: parseFloat(ev.min_price),
      available_seats: parseInt(ev.available_seats, 10),
      total_seats: parseInt(ev.total_seats, 10),
      image_url: ev.image_url || getDefaultImage(ev.event_type)
    }));

    res.status(200).json({
      success: true,
      data: formattedEvents,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/:id
const getEventById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const sql = `
      SELECT 
        e.event_id,
        e.venue_id,
        e.title,
        e.description,
        e.event_date,
        e.start_time,
        e.end_time,
        e.event_type,
        e.status,
        e.image_url,
        v.venue_name,
        v.address as venue_address,
        v.city,
        v.capacity as venue_capacity,
        COALESCE(MIN(es.price), 0) AS min_price,
        COALESCE(SUM(CASE WHEN es.status = 'AVAILABLE' THEN 1 ELSE 0 END), 0) AS available_seats,
        COALESCE(COUNT(es.event_seat_id), 0) AS total_seats
      FROM event e
      JOIN venue v ON e.venue_id = v.venue_id
      LEFT JOIN event_seat es ON e.event_id = es.event_id
      WHERE e.event_id = ?
      GROUP BY e.event_id, v.venue_id
    `;

    const [rows] = await pool.query(sql, [id]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.'
      });
    }

    const event = rows[0];

    // Fetch seat tiers for this event
    const [tierRows] = await pool.query(`
      SELECT 
        seat_type,
        MIN(price) as price,
        COUNT(event_seat_id) as total_seats,
        SUM(CASE WHEN status = 'AVAILABLE' THEN 1 ELSE 0 END) as available_seats
      FROM event_seat
      WHERE event_id = ?
      GROUP BY seat_type
      ORDER BY price ASC
    `, [id]);

    const formattedEvent = {
      ...event,
      min_price: parseFloat(event.min_price),
      available_seats: parseInt(event.available_seats, 10),
      total_seats: parseInt(event.total_seats, 10),
      image_url: event.image_url || getDefaultImage(event.event_type),
      seat_tiers: tierRows.map(tier => ({
        seat_type: tier.seat_type,
        price: parseFloat(tier.price),
        total_seats: parseInt(tier.total_seats, 10),
        available_seats: parseInt(tier.available_seats, 10)
      }))
    };

    res.status(200).json({
      success: true,
      data: formattedEvent
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/meta/trending
const getTrendingEvents = async (req, res, next) => {
  try {
    const sql = `
      SELECT 
        e.event_id,
        e.venue_id,
        e.title,
        e.description,
        e.event_date,
        e.start_time,
        e.end_time,
        e.event_type,
        e.status,
        e.image_url,
        v.venue_name,
        v.city,
        COALESCE(MIN(es.price), 0) AS min_price,
        COALESCE(SUM(CASE WHEN es.status = 'AVAILABLE' THEN 1 ELSE 0 END), 0) AS available_seats
      FROM event e
      JOIN venue v ON e.venue_id = v.venue_id
      LEFT JOIN event_seat es ON e.event_id = es.event_id
      WHERE e.status = 'UPCOMING'
      GROUP BY e.event_id, v.venue_id
      ORDER BY e.event_date ASC
      LIMIT 6
    `;

    const [events] = await pool.query(sql);

    const formatted = events.map(ev => ({
      ...ev,
      min_price: parseFloat(ev.min_price),
      available_seats: parseInt(ev.available_seats, 10),
      image_url: ev.image_url || getDefaultImage(ev.event_type)
    }));

    res.status(200).json({
      success: true,
      data: formatted
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/meta/categories
const getCategories = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        CASE 
          WHEN event_type = 'COLLEGE' THEN 'COLLEGE_EVENT'
          ELSE event_type 
        END as category,
        COUNT(event_id) as count
      FROM event
      WHERE status != 'CANCELLED'
      GROUP BY category
      ORDER BY count DESC
    `);

    res.status(200).json({
      success: true,
      data: rows
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/meta/cities
const getCities = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT DISTINCT city, COUNT(e.event_id) as event_count
      FROM venue v
      LEFT JOIN event e ON v.venue_id = e.venue_id AND e.status != 'CANCELLED'
      GROUP BY city
      ORDER BY city ASC
    `);

    res.status(200).json({
      success: true,
      data: rows
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllEvents,
  getEventById,
  getTrendingEvents,
  getCategories,
  getCities
};
