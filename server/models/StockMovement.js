const mongoose = require('mongoose');
const { MOVEMENT_TYPES } = require('../utils/constants');

const stockMovementSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product reference is required'],
      index: true,
    },
    // Snapshot fields preserve audit readability even if a product is later renamed or deleted
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    productSku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    movementType: {
      type: String,
      enum: {
        values: [MOVEMENT_TYPES.IN, MOVEMENT_TYPES.OUT],
        message: 'Movement type must be "Stock In" or "Stock Out"',
      },
      required: [true, 'Movement type is required'],
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
      validate: {
        validator: Number.isInteger,
        message: 'Quantity must be a whole number',
      },
    },
    previousQuantity: {
      type: Number,
      required: [true, 'Previous quantity is required'],
      min: [0, 'Previous quantity cannot be negative'],
    },
    updatedQuantity: {
      type: Number,
      required: [true, 'Updated quantity is required'],
      min: [0, 'Updated quantity cannot be negative'],
    },
    note: {
      type: String,
      trim: true,
      maxlength: [300, 'Note cannot exceed 300 characters'],
      default: '',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

stockMovementSchema.index({ userId: 1, createdAt: -1 });
stockMovementSchema.index({ userId: 1, movementType: 1, createdAt: -1 });
stockMovementSchema.index({ userId: 1, productId: 1, createdAt: -1 });

module.exports = mongoose.model('StockMovement', stockMovementSchema);
