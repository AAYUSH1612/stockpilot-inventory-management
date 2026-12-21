import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  XCircle,
  CheckCircle2,
  Search,
  ArrowDownToLine,
} from 'lucide-react';
import { stockAPI, extractErrorMessage } from '../services/api';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../context/ToastContext';
import { formatNumber } from '../utils/formatters';
import StatCard from '../components/dashboard/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import Pagination from '../components/common/Pagination';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

const LowStock = () => {
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [summary, setSummary] = useState({
    totalAlerts: 0,
    outOfStockCount: 0,
    lowStockCount: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadLowStock = useCallback(async () => {
    setLoading(true);
    try {
      const res = await stockAPI.getLowStock({
        page,
        limit: 20,
        status: statusFilter,
        search: debouncedSearch || undefined,
      });
      setProducts(res.data.data || []);
      if (res.data.summary) setSummary(res.data.summary);
      if (res.data.pagination) setPagination(res.data.pagination);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load low-stock alerts.'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, debouncedSearch, toast]);

  useEffect(() => {
    loadLowStock();
  }, [loadLowStock]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, debouncedSearch]);

  const tabs = [
    { id: 'all', label: `All Alerts (${summary.totalAlerts})` },
    { id: 'out', label: `Out of Stock (${summary.outOfStockCount})` },
    { id: 'low', label: `Low Stock (${summary.lowStockCount})` },
  ];

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Total Stock Alerts"
          value={formatNumber(summary.totalAlerts)}
          subtitle="Products at or below reorder level"
          icon={AlertTriangle}
          accent="amber"
        />
        <StatCard
          title="Out of Stock"
          value={formatNumber(summary.outOfStockCount)}
          subtitle="Zero units currently available"
          icon={XCircle}
          accent="rose"
        />
        <StatCard
          title="Low Stock (Active)"
          value={formatNumber(summary.lowStockCount)}
          subtitle="Remaining units need replenishment"
          icon={ArrowDownToLine}
          accent="blue"
        />
      </div>

      {/* Tabs + Search */}
      <div className="card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors tabular-nums ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter alerts by name or SKU..."
            className="input-field pl-10"
          />
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="py-20">
            <LoadingSpinner size="lg" label="Checking stock thresholds..." />
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title={
              statusFilter === 'all' && !search
                ? 'Everything is well-stocked!'
                : 'No alerts match this filter'
            }
            description={
              statusFilter === 'all' && !search
                ? 'Every product in your catalog is currently above its minimum reorder threshold.'
                : 'Try switching alert tabs or clearing your search query.'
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
                    <th className="px-4 py-3.5 text-right">Available</th>
                    <th className="px-4 py-3.5 text-right">Reorder Level</th>
                    <th className="px-4 py-3.5 text-right">Shortfall</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {products.map((product) => {
                    const shortfall = Math.max(0, product.reorderLevel - product.quantity);
                    const isOut = product.quantity === 0;
                    return (
                      <tr
                        key={product._id}
                        className={`transition-colors ${
                          isOut ? 'bg-rose-50/25 hover:bg-rose-50/50' : 'hover:bg-slate-50/80'
                        }`}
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
                        <td
                          className={`px-4 py-3.5 text-right font-bold tabular-nums whitespace-nowrap ${
                            isOut ? 'text-rose-700' : 'text-amber-700'
                          }`}
                        >
                          {formatNumber(product.quantity)}
                        </td>
                        <td className="px-4 py-3.5 text-right text-slate-600 tabular-nums whitespace-nowrap">
                          {formatNumber(product.reorderLevel)}
                        </td>
                        <td className="px-4 py-3.5 text-right text-slate-700 tabular-nums whitespace-nowrap">
                          {shortfall > 0 ? `+${shortfall} needed` : 'At threshold'}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <StatusBadge
                            quantity={product.quantity}
                            reorderLevel={product.reorderLevel}
                          />
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <Link
                            to={`/stock/in?productId=${product._id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors"
                          >
                            <ArrowDownToLine className="w-3.5 h-3.5" />
                            Restock
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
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
    </div>
  );
};

export default LowStock;
