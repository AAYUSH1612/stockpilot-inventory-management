const express = require('express');
const {
  getDashboardStats,
  getMovementSummary,
  getCategorySummary,
} = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All dashboard endpoints require authentication
router.use(protect);

router.get('/stats', getDashboardStats);
router.get('/movements', getMovementSummary);
router.get('/category-summary', getCategorySummary);

module.exports = router;
