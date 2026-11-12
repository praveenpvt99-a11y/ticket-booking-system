const express = require('express');
const router = express.Router();
const {
  getAllEvents,
  getEventById,
  getTrendingEvents,
  getCategories,
  getCities
} = require('../controllers/eventController');

router.get('/', getAllEvents);
router.get('/meta/trending', getTrendingEvents);
router.get('/meta/categories', getCategories);
router.get('/meta/cities', getCities);
router.get('/:id', getEventById);

module.exports = router;
