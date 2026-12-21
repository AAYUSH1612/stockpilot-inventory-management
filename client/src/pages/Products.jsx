import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  ArrowDownToLine,
  ArrowUpFromLine,
  Package,
  RotateCcw,
} from 'lucide-react';
import { productAPI, extractErrorMessage } from '../services/api';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatNumber } from '../utils/formatters';
import StatusBadge from '../components/common/StatusBadge';
import Pagination from '../components/common/Pagination';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ConfirmDialog from '../components/common/ConfirmDialog';

const Products = () => {
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [category, setCategory] = useState('all');
  const [stockStatus, setStockStatus] = useState('all');
  const [sortOption, setSortOption] = useState('createdAt:desc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const [sortBy, order] = sortOption.split(':');
    try {
      const res = await productAPI.getAll({
        page,
        limit: 10,
        search: debouncedSearch || undefined,
        category: category !== 'all' ? category : undefined,
        stockStatus: stockStatus !== 'all' ? stockStatus : undefined,
        sortBy,
        order,
      });

      setProducts(res.data.data || []);
      setCategories(res.data.categories || []);
      if (res.data.pagination) setPagination(res.data.pagination);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load products.'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, category, stockStatus, sortOption, toast]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, category, stockStatus, sortOption]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await productAPI.remove(deleteTarget._id);
      toast.success(`"${deleteTarget.name}" has been deleted.`);
      setDeleteTarget(null);
      await fetchProducts();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete product.'));
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters =
    search.trim() !== '' || category !== 'all' || stockStatus !== 'all';

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setStockStatus('all');
    setSortOption('createdAt:desc');
    setPage(1);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-600 tabular-nums">
            <span className="font-semibold text-slate-900">{pagination.total}</span>{' '}
            product{pagination.total === 1 ? '' : 's'} matching current view
          </p>
        </div>
        <Link to="/products/add" className="btn-primary self-start sm:self-auto">
          <Plus className="w-4 h-4" />
          Add Product
        </Link>
      </div>

      {/* Filters Card */}
      <div className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product name or SKU..."
              className="input-field pl-10"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input-field"
              aria-label="Filter by category"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={stockStatus}
              onChange={(e) => setStockStatus(e.target.value)}
              className="input-field"
              aria-label="Filter by stock status"
            >
              <option value="all">All Stock Levels</option>
              <option value="in">In Stock</option>
              <option value="low">Low Stock</option>
              <option value="out">Out of Stock</option>
            </select>
          </div>

          <div className="md:col-span-3 flex gap-2">
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              className="input-field flex-1"
              aria-label="Sort products"
            >
              <option value="createdAt:desc">Newest First</option>
              <option value="name:asc">Name (A → Z)</option>
              <option value="name:desc">Name (Z → A)</option>
              <option value="quantity:asc">Quantity (Low → High)</option>
              <option value="quantity:desc">Quantity (High → Low)</option>
              <option value="sellingPrice:asc">Price (Low → High)</option>
              <option value="sellingPrice:desc">Price (High → Low)</option>
            </select>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="btn-secondary px-3"
                title="Reset filters"
                aria-label="Reset filters"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="py-20">
            <LoadingSpinner size="lg" label="Loading products..." />
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={Package}
            title={hasFilters ? 'No matching products' : 'Your catalog is empty'}
            description={
              hasFilters
                ? 'Try adjusting your search query or filters.'
                : 'Start building your inventory by adding your first product.'
            }
            action={
              hasFilters ? (
                <button type="button" onClick={resetFilters} className="btn-secondary">
                  Clear Filters
                </button>
              ) : (
                <Link to="/products/add" className="btn-primary">
                  <Plus className="w-4 h-4" />
                  Add First Product
                </Link>
              )
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200/80 text-sm">
                <thead className="bg-slate-50/80 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Product</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5 text-right">Purchase</th>
                    <th className="px-4 py-3.5 text-right">Selling</th>
                    <th className="px-4 py-3.5 text-right">Qty</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {products.map((product) => (
                    <tr
                      key={product._id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/products/${product._id}`}
                          className="font-semibold text-slate-900 hover:text-brand-600 block max-w-[240px] truncate"
                        >
                          {product.name}
                        </Link>
                        <span className="text-xs font-mono text-slate-500">
                          {product.SKU}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                        {product.category}
                      </td>
                      <td className="px-4 py-3.5 text-right text-slate-600 tabular-nums whitespace-nowrap">
                        {formatCurrency(product.purchasePrice)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(product.sellingPrice)}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-slate-900">
                          {formatNumber(product.quantity)}
                        </span>
                        <span className="text-xs text-slate-400 block">
                          min {product.reorderLevel}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StatusBadge
                          quantity={product.quantity}
                          reorderLevel={product.reorderLevel}
                        />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            to={`/stock/in?productId=${product._id}`}
                            className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 transition-colors"
                            title="Stock In"
                          >
                            <ArrowDownToLine className="w-4 h-4" />
                          </Link>
                          <Link
                            to={`/stock/out?productId=${product._id}`}
                            className="p-1.5 rounded-lg text-rose-700 hover:bg-rose-50 transition-colors"
                            title="Stock Out"
                          >
                            <ArrowUpFromLine className="w-4 h-4" />
                          </Link>
                          <Link
                            to={`/products/${product._id}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <Link
                            to={`/products/${product._id}/edit`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                            title="Edit Product"
                          >
                            <Pencil className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(product)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Delete Product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={pagination.limit}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Product"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}" (${deleteTarget.SKU})? Historical stock movements will remain in your audit log.`
            : ''
        }
        confirmLabel="Delete Product"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
};

export default Products;
