import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, RotateCcw, History, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { stockAPI, extractErrorMessage } from '../services/api';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../context/ToastContext';
import { formatDateTime, formatNumber } from '../utils/formatters';
import Pagination from '../components/common/Pagination';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

const StockHistory = () => {
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [movements, setMovements] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [movementType, setMovementType] = useState(
    searchParams.get('movementType') || 'all'
  );
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const fetchMovements = useCallback(async () => {
    setLoading(true);
    try {
      const res = await stockAPI.getMovements({
        page,
        limit: 15,
        search: debouncedSearch || undefined,
        movementType: movementType !== 'all' ? movementType : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setMovements(res.data.data || []);
      if (res.data.pagination) setPagination(res.data.pagination);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load stock movement history.'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, movementType, startDate, endDate, toast]);

  useEffect(() => {
    fetchMovements();
  }, [fetchMovements]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, movementType, startDate, endDate]);

  const hasFilters =
    search.trim() !== '' || movementType !== 'all' || startDate !== '' || endDate !== '';

  const resetFilters = () => {
    setSearch('');
    setMovementType('all');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-slate-600 tabular-nums">
          <span className="font-semibold text-slate-900">{pagination.total}</span>{' '}
          recorded movement{pagination.total === 1 ? '' : 's'}
        </p>
        <div className="flex items-center gap-2">
          <Link to="/stock/in" className="btn-success">
            <ArrowDownToLine className="w-4 h-4" />
            Stock In
          </Link>
          <Link to="/stock/out" className="btn-danger">
            <ArrowUpFromLine className="w-4 h-4" />
            Stock Out
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product, SKU, or note..."
              className="input-field pl-10"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={movementType}
              onChange={(e) => setMovementType(e.target.value)}
              className="input-field"
              aria-label="Filter by movement type"
            >
              <option value="all">All Types</option>
              <option value="Stock In">Stock In</option>
              <option value="Stock Out">Stock Out</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input-field"
              aria-label="Start date"
            />
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
              className="input-field"
              aria-label="End date"
            />
          </div>

          <div className="md:col-span-2 flex justify-end">
            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasFilters}
              className="btn-secondary w-full"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="py-20">
            <LoadingSpinner size="lg" label="Loading stock movements..." />
          </div>
        ) : movements.length === 0 ? (
          <EmptyState
            icon={History}
            title={hasFilters ? 'No matching movements' : 'No movement history yet'}
            description={
              hasFilters
                ? 'Try widening the date range or clearing your search filters.'
                : 'Stock In and Stock Out transactions will appear here automatically.'
            }
            action={
              hasFilters && (
                <button type="button" onClick={resetFilters} className="btn-secondary">
                  Clear Filters
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200/80 text-sm">
                <thead className="bg-slate-50/80 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Product &amp; SKU</th>
                    <th className="px-4 py-3.5">Movement Type</th>
                    <th className="px-4 py-3.5 text-right">Qty Changed</th>
                    <th className="px-4 py-3.5 text-right">Previous</th>
                    <th className="px-4 py-3.5 text-right">Updated</th>
                    <th className="px-4 py-3.5">Note</th>
                    <th className="px-5 py-3.5">Date &amp; Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {movements.map((move) => {
                    const isIn = move.movementType === 'Stock In';
                    const productExists = Boolean(move.productId?._id);

                    return (
                      <tr key={move._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          {productExists ? (
                            <Link
                              to={`/products/${move.productId._id}`}
                              className="font-semibold text-slate-900 hover:text-brand-600 block max-w-[230px] truncate"
                            >
                              {move.productName}
                            </Link>
                          ) : (
                            <span className="font-medium text-slate-700 block max-w-[230px] truncate">
                              {move.productName}{' '}
                              <span className="text-[11px] text-slate-400">(deleted)</span>
                            </span>
                          )}
                          <span className="text-xs font-mono text-slate-500">
                            {move.productSku}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              isIn
                                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20'
                                : 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20'
                            }`}
                          >
                            {isIn ? (
                              <ArrowDownToLine className="w-3 h-3" />
                            ) : (
                              <ArrowUpFromLine className="w-3 h-3" />
                            )}
                            {move.movementType}
                          </span>
                        </td>
                        <td
                          className={`px-4 py-3.5 text-right font-semibold tabular-nums whitespace-nowrap ${
                            isIn ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {isIn ? '+' : '-'}
                          {formatNumber(move.quantity)}
                        </td>
                        <td className="px-4 py-3.5 text-right text-slate-600 tabular-nums whitespace-nowrap">
                          {formatNumber(move.previousQuantity)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatNumber(move.updatedQuantity)}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 max-w-[260px] truncate">
                          {move.note || <span className="text-slate-400">—</span>}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                          {formatDateTime(move.createdAt)}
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

export default StockHistory;
