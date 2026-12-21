const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const AppError = require('../utils/AppError');
const { MOVEMENT_TYPES, escapeRegex, parsePagination } = require('../utils/constants');

const ALLOWED_SORT_FIELDS = {
  name: 'name',
  quantity: 'quantity',
  purchasePrice: 'purchasePrice',
  sellingPrice: 'sellingPrice',
  price: 'sellingPrice',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
};

/**
 * POST /api/products
 */
const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      SKU,
      category,
      description = '',
      purchasePrice,
      sellingPrice,
      quantity = 0,
      reorderLevel,
    } = req.body;

    const normalizedSku = SKU.trim().toUpperCase();

    const duplicate = await Product.findOne({
      userId: req.user._id,
      SKU: normalizedSku,
    });
    if (duplicate) {
      return next(
        new AppError(`A product with SKU "${normalizedSku}" already exists in your inventory.`, 409)
      );
    }

    const product = await Product.create({
      userId: req.user._id,
      name,
      SKU: normalizedSku,
      category,
      description,
      purchasePrice,
      sellingPrice,
      quantity,
      reorderLevel,
    });

    // Record initial opening stock in movement history for full auditability
    if (quantity > 0) {
      await StockMovement.create({
        userId: req.user._id,
        productId: product._id,
        productName: product.name,
        productSku: product.SKU,
        movementType: MOVEMENT_TYPES.IN,
        quantity,
        previousQuantity: 0,
        updatedQuantity: quantity,
        note: 'Initial stock on product creation',
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      data: product,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/products
 * Supports pagination, search (name/SKU), category filter, stockStatus filter, and sorting.
 */
const getProducts = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 10, 100);
    const { search, category, stockStatus, sortBy = 'createdAt', order = 'desc' } = req.query;

    const filter = { userId: req.user._id };

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: regex }, { SKU: regex }];
    }

    if (category && category !== 'all') {
      filter.category = category.trim();
    }

    if (stockStatus === 'out') {
      filter.quantity = 0;
    } else if (stockStatus === 'low') {
      filter.quantity = { $gt: 0 };
      filter.$expr = { $lte: ['$quantity', '$reorderLevel'] };
    } else if (stockStatus === 'alert') {
      filter.$expr = { $lte: ['$quantity', '$reorderLevel'] };
    } else if (stockStatus === 'in') {
      filter.$expr = { $gt: ['$quantity', '$reorderLevel'] };
    }

    const sortField = ALLOWED_SORT_FIELDS[sortBy] || 'createdAt';
    const sortDirection = order === 'asc' ? 1 : -1;
    const sort = { [sortField]: sortDirection };

    const [products, total, categories] = await Promise.all([
      Product.find(filter).sort(sort).skip(skip).limit(limit),
      Product.countDocuments(filter),
      Product.distinct('category', { userId: req.user._id }),
    ]);

    return res.status(200).json({
      success: true,
      data: products,
      categories: categories.sort((a, b) => a.localeCompare(b)),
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
 * GET /api/products/:id
 */
const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!product) {
      return next(new AppError('Product not found.', 404));
    }

    return res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/products/:id
 * Intentionally forbids direct modification of stock quantity.
 * Stock changes must be recorded via /api/stock/in or /api/stock/out.
 */
const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!product) {
      return next(new AppError('Product not found.', 404));
    }

    if (
      req.body.quantity !== undefined &&
      Number(req.body.quantity) !== product.quantity
    ) {
      return next(
        new AppError(
          'Stock quantity cannot be modified directly. Use Stock In or Stock Out to record changes.',
          400
        )
      );
    }

    const allowedFields = [
      'name',
      'SKU',
      'category',
      'description',
      'purchasePrice',
      'sellingPrice',
      'reorderLevel',
    ];

    if (req.body.SKU !== undefined) {
      const normalizedSku = req.body.SKU.trim().toUpperCase();
      if (normalizedSku !== product.SKU) {
        const duplicate = await Product.findOne({
          userId: req.user._id,
          SKU: normalizedSku,
          _id: { $ne: product._id },
        });
        if (duplicate) {
          return next(
            new AppError(
              `A product with SKU "${normalizedSku}" already exists in your inventory.`,
              409
            )
          );
        }
      }
      req.body.SKU = normalizedSku;
    }

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    });

    await product.save();

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      data: product,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/products/:id
 * Removes the product while preserving StockMovement audit records via snapshot fields.
 */
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!product) {
      return next(new AppError('Product not found.', 404));
    }

    return res.status(200).json({
      success: true,
      message: 'Product deleted successfully.',
      data: { _id: product._id },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};
