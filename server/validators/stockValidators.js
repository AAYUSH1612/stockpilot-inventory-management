const { body, query } = require('express-validator');
const { MOVEMENT_TYPES } = require('../utils/constants');

const stockAdjustmentValidator = [
  body('productId')
    .notEmpty()
    .withMessage('Product selection is required.')
    .isMongoId()
    .withMessage('Invalid product ID format.'),
  body('quantity')
    .notEmpty()
    .withMessage('Quantity is required.')
    .isInt({ min: 1 })
    .withMessage('Quantity must be a positive whole number.')
    .toInt(),
  body('note')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 300 })
    .withMessage('Note cannot exceed 300 characters.'),
];

const stockMovementsQueryValidator = [
  query('movementType')
    .optional()
    .isIn(['', MOVEMENT_TYPES.IN, MOVEMENT_TYPES.OUT, 'all'])
    .withMessage('Invalid movement type filter.'),
  query('productId')
    .optional()
    .isMongoId()
    .withMessage('Invalid product ID filter.'),
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Invalid start date format.'),
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('Invalid end date format.'),
];

module.exports = {
  stockAdjustmentValidator,
  stockMovementsQueryValidator,
};
