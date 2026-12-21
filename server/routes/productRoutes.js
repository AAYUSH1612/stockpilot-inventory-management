const express = require('express');
const {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const {
  productIdValidator,
  createProductValidator,
  updateProductValidator,
} = require('../validators/productValidators');

const router = express.Router();

// All product endpoints require authentication
router.use(protect);

router
  .route('/')
  .post(createProductValidator, handleValidation, createProduct)
  .get(getProducts);

router
  .route('/:id')
  .get(productIdValidator, handleValidation, getProductById)
  .put(updateProductValidator, handleValidation, updateProduct)
  .delete(productIdValidator, handleValidation, deleteProduct);

module.exports = router;
