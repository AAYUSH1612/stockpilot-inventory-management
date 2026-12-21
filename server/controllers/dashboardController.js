const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const { MOVEMENT_TYPES } = require('../utils/constants');

/**
 * GET /api/dashboard/stats
 * Aggregated inventory KPIs, low-stock highlights, and recent stock movements.
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [summaryAgg, lowStockProducts, recentMovements, totalMovements] =
      await Promise.all([
        Product.aggregate([
          { $match: { userId } },
          {
            $group: {
              _id: null,
              totalProducts: { $sum: 1 },
              totalUnits: { $sum: '$quantity' },
              totalInventoryValue: {
                $sum: { $multiply: ['$purchasePrice', '$quantity'] },
              },
              totalRetailValue: {
                $sum: { $multiply: ['$sellingPrice', '$quantity'] },
              },
              lowStockCount: {
                $sum: {
                  $cond: [{ $lte: ['$quantity', '$reorderLevel'] }, 1, 0],
                },
              },
              outOfStockCount: {
                $sum: {
                  $cond: [{ $eq: ['$quantity', 0] }, 1, 0],
                },
              },
            },
          },
        ]),
        Product.find({
          userId,
          $expr: { $lte: ['$quantity', '$reorderLevel'] },
        })
          .sort({ quantity: 1, name: 1 })
          .limit(6),
        StockMovement.find({ userId })
          .sort({ createdAt: -1 })
          .limit(8)
          .populate('productId', 'name SKU'),
        StockMovement.countDocuments({ userId }),
      ]);

    const summary = summaryAgg[0] || {
      totalProducts: 0,
      totalUnits: 0,
      totalInventoryValue: 0,
      totalRetailValue: 0,
      lowStockCount: 0,
      outOfStockCount: 0,
    };

    return res.status(200).json({
      success: true,
      data: {
        totalProducts: summary.totalProducts,
        totalUnits: summary.totalUnits,
        totalInventoryValue: Number(summary.totalInventoryValue.toFixed(2)),
        totalRetailValue: Number(summary.totalRetailValue.toFixed(2)),
        lowStockCount: summary.lowStockCount,
        outOfStockCount: summary.outOfStockCount,
        healthyStockCount: Math.max(0, summary.totalProducts - summary.lowStockCount),
        totalMovements,
        lowStockProducts,
        recentMovements,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/dashboard/movements
 * Daily stock-in vs stock-out series for dashboard chart.
 */
const getMovementSummary = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const rawDays = parseInt(req.query.days, 10) || 14;
    const days = Math.min(90, Math.max(7, rawDays));

    const startDate = new Date();
    startDate.setUTCHours(0, 0, 0, 0);
    startDate.setUTCDate(startDate.getUTCDate() - (days - 1));

    const aggregated = await StockMovement.aggregate([
      {
        $match: {
          userId,
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          stockIn: {
            $sum: {
              $cond: [
                { $eq: ['$movementType', MOVEMENT_TYPES.IN] },
                '$quantity',
                0,
              ],
            },
          },
          stockOut: {
            $sum: {
              $cond: [
                { $eq: ['$movementType', MOVEMENT_TYPES.OUT] },
                '$quantity',
                0,
              ],
            },
          },
          transactions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const lookup = new Map(aggregated.map((item) => [item._id, item]));
    const series = [];

    for (let i = 0; i < days; i += 1) {
      const current = new Date(startDate);
      current.setUTCDate(startDate.getUTCDate() + i);
      const isoDate = current.toISOString().slice(0, 10);
      const entry = lookup.get(isoDate);
      const stockIn = entry?.stockIn || 0;
      const stockOut = entry?.stockOut || 0;

      series.push({
        date: isoDate,
        label: current.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        }),
        stockIn,
        stockOut,
        netChange: stockIn - stockOut,
        transactions: entry?.transactions || 0,
      });
    }

    const totals = series.reduce(
      (acc, day) => ({
        stockIn: acc.stockIn + day.stockIn,
        stockOut: acc.stockOut + day.stockOut,
        transactions: acc.transactions + day.transactions,
      }),
      { stockIn: 0, stockOut: 0, transactions: 0 }
    );

    return res.status(200).json({
      success: true,
      data: {
        days,
        totals,
        series,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/dashboard/category-summary
 * Product count, unit total, and inventory value grouped by category.
 */
const getCategorySummary = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const categories = await Product.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: '$category',
          productCount: { $sum: 1 },
          totalUnits: { $sum: '$quantity' },
          inventoryValue: {
            $sum: { $multiply: ['$purchasePrice', '$quantity'] },
          },
          lowStockCount: {
            $sum: {
              $cond: [{ $lte: ['$quantity', '$reorderLevel'] }, 1, 0],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          category: '$_id',
          productCount: 1,
          totalUnits: 1,
          inventoryValue: { $round: ['$inventoryValue', 2] },
          lowStockCount: 1,
        },
      },
      { $sort: { inventoryValue: -1, productCount: -1 } },
    ]);

    return res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getDashboardStats,
  getMovementSummary,
  getCategorySummary,
};
