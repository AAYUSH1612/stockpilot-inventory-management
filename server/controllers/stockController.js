const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const AppError = require('../utils/AppError');
const { MOVEMENT_TYPES, escapeRegex, parsePagination } = require('../utils/constants');

/**
 * POST /api/stock/in
 * Atomically increases product stock and records a Stock In movement.
 */
const stockIn = async (req, res, next) => {
  try {
    const { productId, quantity, note = '' } = req.body;
    const qty = Number(quantity);

    const previousProduct = await Product.findOneAndUpdate(
      { _id: productId, userId: req.user._id },
      { $inc: { quantity: qty } },
      { new: false }
    );

    if (!previousProduct) {
      return next(new AppError('Product not found.', 404));
    }

    const updatedQuantity = previousProduct.quantity + qty;

    const movement = await StockMovement.create({
      userId: req.user._id,
      productId: previousProduct._id,
      productName: previousProduct.name,
      productSku: previousProduct.SKU,
      movementType: MOVEMENT_TYPES.IN,
      quantity: qty,
      previousQuantity: previousProduct.quantity,
      updatedQuantity,
      note: note.trim(),
    });

    const updatedProduct = await Product.findById(previousProduct._id);

    return res.status(201).json({
      success: true,
      message: `Added ${qty} unit${qty === 1 ? '' : 's'} to ${updatedProduct.name}.`,
      data: {
        product: updatedProduct,
        movement,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/stock/out
 * Atomically decreases product stock while guaranteeing stock never drops below zero.
 */
const stockOut = async (req, res, next) => {
  try {
    const { productId, quantity, note = '' } = req.body;
    const qty = Number(quantity);

    // Atomic conditional update prevents negative stock under concurrent requests
    const previousProduct = await Product.findOneAndUpdate(
      {
        _id: productId,
        userId: req.user._id,
        quantity: { $gte: qty },
      },
      { $inc: { quantity: -qty } },
      { new: false }
    );

    if (!previousProduct) {
      const existing = await Product.findOne({
        _id: productId,
        userId: req.user._id,
      });

      if (!existing) {
        return next(new AppError('Product not found.', 404));
      }

      return next(
        new AppError(
          `Insufficient stock for ${existing.name}. Available: ${existing.quantity}, requested: ${qty}.`,
          400
        )
      );
    }

    const updatedQuantity = previousProduct.quantity - qty;

    const movement = await StockMovement.create({
      userId: req.user._id,
      productId: previousProduct._id,
      productName: previousProduct.name,
      productSku: previousProduct.SKU,
      movementType: MOVEMENT_TYPES.OUT,
      quantity: qty,
      previousQuantity: previousProduct.quantity,
      updatedQuantity,
      note: note.trim(),
    });

    const updatedProduct = await Product.findById(previousProduct._id);

    return res.status(201).json({
      success: true,
      message: `Removed ${qty} unit${qty === 1 ? '' : 's'} from ${updatedProduct.name}.`,
      data: {
        product: updatedProduct,
        movement,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/stock/movements
 * Paginated movement history with search, movement type, product, and date range filters.
 */
const getMovements = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 15, 100);
    const { search, movementType, productId, startDate, endDate } = req.query;

    const filter = { userId: req.user._id };

    if (movementType && movementType !== 'all') {
      filter.movementType = movementType;
    }

    if (productId) {
      filter.productId = productId;
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        const start = new Date(startDate);
        start.setUTCHours(0, 0, 0, 0);
        filter.createdAt.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setUTCHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { productName: regex },
        { productSku: regex },
        { note: regex },
      ];
    }

    const [movements, total] = await Promise.all([
      StockMovement.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('productId', 'name SKU category quantity'),
      StockMovement.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: movements,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/stock/low-stock
 * Returns products whose available quantity is <= reorder level, distinguishing out-of-stock items.
 */
const getLowStockProducts = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 20, 100);
    const { search, status = 'all' } = req.query;

    const baseFilter = {
      userId: req.user._id,
      $expr: { $lte: ['$quantity', '$reorderLevel'] },
    };

    const filter = { ...baseFilter };

    if (status === 'out') {
      filter.quantity = 0;
    } else if (status === 'low') {
      filter.quantity = { $gt: 0 };
    }

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: regex }, { SKU: regex }, { category: regex }];
    }

    const [products, total, allAlertsCount, outOfStockCount] = await Promise.all([
      Product.find(filter).sort({ quantity: 1, name: 1 }).skip(skip).limit(limit),
      Product.countDocuments(filter),
      Product.countDocuments(baseFilter),
      Product.countDocuments({ userId: req.user._id, quantity: 0 }),
    ]);

    return res.status(200).json({
      success: true,
      data: products,
      summary: {
        totalAlerts: allAlertsCount,
        outOfStockCount,
        lowStockCount: Math.max(0, allAlertsCount - outOfStockCount),
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  stockIn,
  stockOut,
  getMovements,
  getLowStockProducts,
};
