const MOVEMENT_TYPES = Object.freeze({
  IN: 'Stock In',
  OUT: 'Stock Out',
});

const DEFAULT_CATEGORIES = [
  'Electronics',
  'Apparel',
  'Home & Kitchen',
  'Beauty & Personal Care',
  'Grocery & Pantry',
  'Office Supplies',
  'Sports & Outdoors',
  'Hardware & Tools',
  'Accessories',
  'Other',
];

/**
 * Escape user-provided input before constructing a RegExp.
 */
const escapeRegex = (value = '') =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Safely compute positive pagination parameters.
 */
const parsePagination = (query, defaultLimit = 10, maxLimit = 100) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const rawLimit = parseInt(query.limit, 10) || defaultLimit;
  const limit = Math.min(maxLimit, Math.max(1, rawLimit));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

module.exports = {
  MOVEMENT_TYPES,
  DEFAULT_CATEGORIES,
  escapeRegex,
  parsePagination,
};
