const express = require('express');
const {
  stockIn,
  stockOut,
  getMovements,
  getLowStockProducts,
} = require('../controllers/stockController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const {
  stockAdjustmentValidator,
  stockMovementsQueryValidator,
} = require('../validators/stockValidators');

const router = express.Router();

// All stock endpoints require authentication
router.use(protect);

router.post('/in', stockAdjustmentValidator, handleValidation, stockIn);
router.post('/out', stockAdjustmentValidator, handleValidation, stockOut);
router.get('/movements', stockMovementsQueryValidator, handleValidation, getMovements);
router.get('/low-stock', getLowStockProducts);

module.exports = router;
