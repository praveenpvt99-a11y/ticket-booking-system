const { pool } = require('../config/db');

// GET /api/venues
const getAllVenues = async (req, res, next) => {
  try {
    const { city } = req.query;
    let sql = `
      SELECT 
        v.venue_id,
        v.venue_name,
        v.address,
        v.city,
        v.capacity,
        COUNT(e.event_id) as event_count
      FROM venue v
      LEFT JOIN event e ON v.venue_id = e.venue_id AND e.status = 'UPCOMING'
    `;
    const params = [];

    if (city && city.trim() && city.toUpperCase() !== 'ALL') {
      sql += ' WHERE v.city = ?';
      params.push(city.trim());
    }

    sql += ' GROUP BY v.venue_id ORDER BY v.venue_name ASC';

    const [rows] = await pool.query(sql, params);

    res.status(200).json({
      success: true,
      data: rows
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/venues/:id
const getVenueById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [venueRows] = await pool.query(
      'SELECT venue_id, venue_name, address, city, capacity FROM venue WHERE venue_id = ?',
      [id]
    );

    if (venueRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Venue not found.'
      });
    }

    const [events] = await pool.query(`
      SELECT event_id, title, event_date, start_time, end_time, event_type, status, image_url
      FROM event
      WHERE venue_id = ? AND status != 'CANCELLED'
      ORDER BY event_date ASC
    `, [id]);

    res.status(200).json({
      success: true,
      data: {
        ...venueRows[0],
        events
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllVenues,
  getVenueById
};
