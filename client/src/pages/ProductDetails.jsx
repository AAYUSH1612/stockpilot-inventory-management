import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  ArrowDownToLine,
  ArrowUpFromLine,
  AlertCircle,
  History,
} from 'lucide-react';
import { productAPI, stockAPI, extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDateTime, formatNumber } from '../utils/formatters';
import StatusBadge from '../components/common/StatusBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ConfirmDialog from '../components/common/ConfirmDialog';

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [product, setProduct] = useState(null);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prodRes, moveRes] = await Promise.all([
        productAPI.getById(id),
        stockAPI.getMovements({ productId: id, limit: 20 }),
      ]);
      setProduct(prodRes.data.data);
      setMovements(moveRes.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load product details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await productAPI.remove(id);
      toast.success(`"${product.name}" deleted successfully.`);
      navigate('/products');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete product.'));
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24">
        <LoadingSpinner size="lg" label="Loading product details..." />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="card max-w-xl mx-auto">
        <EmptyState
          icon={AlertCircle}
          title="Product not available"
          description={error || 'The requested product could not be found.'}
          action={
            <Link to="/products" className="btn-primary">
              Back to Products
            </Link>
          }
        />
      </div>
    );
  }

  const unitMargin = product.sellingPrice - product.purchasePrice;
  const marginPct =
    product.sellingPrice > 0 ? (unitMargin / product.sellingPrice) * 100 : 0;
  const stockCostValue = product.purchasePrice * product.quantity;
  const stockRetailValue = product.sellingPrice * product.quantity;

  const progressRatio =
    product.reorderLevel > 0
      ? Math.min(100, (product.quantity / (product.reorderLevel * 2)) * 100)
      : 100;
  const barColor =
    product.quantity === 0
      ? 'bg-rose-500'
      : product.quantity <= product.reorderLevel
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Products
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/stock/in?productId=${product._id}`} className="btn-success">
            <ArrowDownToLine className="w-4 h-4" />
            Stock In
          </Link>
          <Link to={`/stock/out?productId=${product._id}`} className="btn-danger">
            <ArrowUpFromLine className="w-4 h-4" />
            Stock Out
          </Link>
          <Link to={`/products/${product._id}/edit`} className="btn-secondary">
            <Pencil className="w-4 h-4" />
            Edit
          </Link>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="btn-secondary text-rose-600 hover:text-rose-700 hover:bg-rose-50 hover:border-rose-200"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
        </div>
      </div>

      {/* Overview Header Card */}
      <div className="card p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-xs font-semibold">
                {product.SKU}
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-brand-50 text-brand-700 text-xs font-medium">
                {product.category}
              </span>
              <StatusBadge
                quantity={product.quantity}
                reorderLevel={product.reorderLevel}
              />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              {product.name}
            </h2>
            {product.description ? (
              <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
                {product.description}
              </p>
            ) : (
              <p className="text-sm text-slate-400 italic">No description provided.</p>
            )}
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-5 py-4 min-w-[200px] shrink-0">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Available Stock
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-bold text-slate-900 tabular-nums">
                {formatNumber(product.quantity)}
              </span>
              <span className="text-xs text-slate-500">units</span>
            </div>
            <div className="mt-3 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${barColor}`}
                style={{ width: `${Math.max(product.quantity > 0 ? 4 : 0, progressRatio)}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
              Reorder threshold: {formatNumber(product.reorderLevel)} units
            </p>
          </div>
        </div>

        {/* Financial & Metadata Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 pt-6">
          <div>
            <p className="text-xs text-slate-500">Purchase Price</p>
            <p className="text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
              {formatCurrency(product.purchasePrice)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Selling Price</p>
            <p className="text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
              {formatCurrency(product.sellingPrice)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Unit Margin</p>
            <p
              className={`text-lg font-semibold tabular-nums mt-0.5 ${
                unitMargin >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {formatCurrency(unitMargin)}{' '}
              <span className="text-xs font-medium text-slate-500">
                ({marginPct.toFixed(1)}%)
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Stock Value (Cost / Retail)</p>
            <p className="text-base font-semibold text-slate-900 tabular-nums mt-0.5">
              {formatCurrency(stockCostValue)}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              Retail: {formatCurrency(stockRetailValue)}
            </p>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap gap-x-8 gap-y-2 text-xs text-slate-500">
          <span>Created: {formatDateTime(product.createdAt)}</span>
          <span>Last updated: {formatDateTime(product.updatedAt)}</span>
        </div>
      </div>

      {/* Product Movement History */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Product Stock History</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Recent additions and deductions recorded for {product.SKU}
            </p>
          </div>
        </div>

        {movements.length === 0 ? (
          <EmptyState
            icon={History}
            title="No stock movements yet"
            description="Record a Stock In or Stock Out entry to start tracking changes for this item."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/80 text-sm">
              <thead className="bg-slate-50/80 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Type</th>
                  <th className="px-4 py-3 text-right">Change</th>
                  <th className="px-4 py-3 text-right">Previous</th>
                  <th className="px-4 py-3 text-right">Updated</th>
                  <th className="px-4 py-3">Note</th>
                  <th className="px-6 py-3">Date &amp; Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movements.map((move) => {
                  const isIn = move.movementType === 'Stock In';
                  return (
                    <tr key={move._id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            isIn
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20'
                              : 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20'
                          }`}
                        >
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
                      <td className="px-4 py-3.5 text-slate-600 max-w-xs truncate">
                        {move.note || <span className="text-slate-400">—</span>}
                      </td>
                      <td className="px-6 py-3.5 text-slate-500 text-xs whitespace-nowrap">
                        {formatDateTime(move.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        title="Delete Product"
        message={`Are you sure you want to delete "${product.name}" (${product.SKU})? Historical movement records will be preserved for auditing.`}
        confirmLabel="Delete Product"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => !deleting && setConfirmOpen(false)}
      />
    </div>
  );
};

export default ProductDetails;
