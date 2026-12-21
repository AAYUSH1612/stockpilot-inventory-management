const { body, param } = require('express-validator');

const productIdValidator = [
  param('id').isMongoId().withMessage('Invalid product ID format.'),
];

const createProductValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Product name is required.')
    .isLength({ max: 120 })
    .withMessage('Product name cannot exceed 120 characters.'),
  body('SKU')
    .trim()
    .notEmpty()
    .withMessage('SKU is required.')
    .isLength({ max: 40 })
    .withMessage('SKU cannot exceed 40 characters.')
    .matches(/^[A-Za-z0-9\-_]+$/)
    .withMessage('SKU may only contain letters, numbers, hyphens, and underscores.')
    .toUpperCase(),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required.')
    .isLength({ max: 60 })
    .withMessage('Category cannot exceed 60 characters.'),
  body('description')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters.'),
  body('purchasePrice')
    .notEmpty()
    .withMessage('Purchase price is required.')
    .isFloat({ min: 0 })
    .withMessage('Purchase price must be a non-negative number.')
    .toFloat(),
  body('sellingPrice')
    .notEmpty()
    .withMessage('Selling price is required.')
    .isFloat({ min: 0 })
    .withMessage('Selling price must be a non-negative number.')
    .toFloat(),
  body('quantity')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Initial quantity must be a non-negative whole number.')
    .toInt(),
  body('reorderLevel')
    .notEmpty()
    .withMessage('Reorder level is required.')
    .isInt({ min: 0 })
    .withMessage('Reorder level must be a non-negative whole number.')
    .toInt(),
];

const updateProductValidator = [
  ...productIdValidator,
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Product name cannot be empty.')
    .isLength({ max: 120 })
    .withMessage('Product name cannot exceed 120 characters.'),
  body('SKU')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('SKU cannot be empty.')
    .isLength({ max: 40 })
    .withMessage('SKU cannot exceed 40 characters.')
    .matches(/^[A-Za-z0-9\-_]+$/)
    .withMessage('SKU may only contain letters, numbers, hyphens, and underscores.')
    .toUpperCase(),
  body('category')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Category cannot be empty.')
    .isLength({ max: 60 })
    .withMessage('Category cannot exceed 60 characters.'),
  body('description')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters.'),
  body('purchasePrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Purchase price must be a non-negative number.')
    .toFloat(),
  body('sellingPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Selling price must be a non-negative number.')
    .toFloat(),
  body('reorderLevel')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Reorder level must be a non-negative whole number.')
    .toInt(),
];

module.exports = {
  productIdValidator,
  createProductValidator,
  updateProductValidator,
};
