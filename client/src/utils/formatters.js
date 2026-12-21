export const PRODUCT_CATEGORIES = [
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

export const formatCurrency = (value) => {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
};

export const formatNumber = (value) => {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-US').format(num);
};

export const formatDate = (dateValue) => {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (dateValue) => {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getStockStatusMeta = (quantity, reorderLevel) => {
  if (quantity === 0) {
    return {
      key: 'out_of_stock',
      label: 'Out of Stock',
      badgeClass: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
      dotClass: 'bg-rose-500',
    };
  }
  if (quantity <= reorderLevel) {
    return {
      key: 'low_stock',
      label: 'Low Stock',
      badgeClass: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20',
      dotClass: 'bg-amber-500',
    };
  }
  return {
    key: 'in_stock',
    label: 'In Stock',
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
    dotClass: 'bg-emerald-500',
  };
};

export const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};
