import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  AlertTriangle,
  Package,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { productAPI, stockAPI, extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../common/LoadingSpinner';
import StatusBadge from '../common/StatusBadge';
import EmptyState from '../common/EmptyState';
import { formatDateTime, formatNumber } from '../../utils/formatters';

const StockAdjustmentForm = ({ mode = 'in' }) => {
  const isStockIn = mode === 'in';
  const movementTypeLabel = isStockIn ? 'Stock In' : 'Stock Out';

  const [searchParams] = useSearchParams();
  const initialProductId = searchParams.get('productId') || '';

  const [products, setProducts] = useState([]);
  const [recentMovements, setRecentMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [productId, setProductId] = useState(initialProductId);
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const toast = useToast();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [productsRes, movementsRes] = await Promise.all([
        productAPI.getAll({ limit: 100, sortBy: 'name', order: 'asc' }),
        stockAPI.getMovements({ movementType: movementTypeLabel, limit: 8 }),
      ]);
      setProducts(productsRes.data.data || []);
      setRecentMovements(movementsRes.data.data || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load stock data.'));
    } finally {
      setLoading(false);
    }
  }, [movementTypeLabel, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (initialProductId) setProductId(initialProductId);
  }, [initialProductId]);

  const selectedProduct = products.find((p) => p._id === productId);
  const parsedQty = Number(quantity);
  const validQty =
    quantity !== '' && Number.isInteger(parsedQty) && parsedQty >= 1;
  const projectedStock =
    selectedProduct && validQty
      ? isStockIn
        ? selectedProduct.quantity + parsedQty
        : selectedProduct.quantity - parsedQty
      : null;

  const exceedsStock =
    !isStockIn && selectedProduct && validQty && parsedQty > selectedProduct.quantity;
  const willTriggerLowStock =
    !isStockIn &&
    selectedProduct &&
    projectedStock !== null &&
    projectedStock >= 0 &&
    projectedStock <= selectedProduct.reorderLevel;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!productId) {
      setError('Please select a product.');
      return;
    }

    if (!validQty) {
      setError('Quantity must be a positive whole number.');
      return;
    }

    if (exceedsStock) {
      setError(
        `Insufficient stock. Available quantity is ${selectedProduct.quantity}, cannot deduct ${parsedQty}.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = { productId, quantity: parsedQty, note: note.trim() };
      const res = isStockIn
        ? await stockAPI.stockIn(payload)
        : await stockAPI.stockOut(payload);

      toast.success(res.data.message || `${movementTypeLabel} recorded successfully.`);
      setQuantity('');
      setNote('');
      await loadData();
    } catch (err) {
      const message = extractErrorMessage(err, `Failed to record ${movementTypeLabel}.`);
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="card py-20">
        <LoadingSpinner size="lg" label="Loading inventory products..." />
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={Package}
          title="No products in your catalog"
          description="Create at least one product before recording stock additions or deductions."
          action={
            <Link to="/products/add" className="btn-primary">
              Add Your First Product
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Main Form */}
      <div className="lg:col-span-7">
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                isStockIn
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-rose-50 text-rose-600'
              }`}
            >
              {isStockIn ? (
                <ArrowDownToLine className="w-5 h-5" />
              ) : (
                <ArrowUpFromLine className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {isStockIn ? 'Record Stock Addition' : 'Record Stock Deduction'}
              </h2>
              <p className="text-xs text-slate-500">
                {isStockIn
                  ? 'Increase available quantity when new inventory arrives.'
                  : 'Decrease available quantity for sales, shipments, or damaged goods.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="productId" className="label-text">
                Select Product <span className="text-rose-500">*</span>
              </label>
              <select
                id="productId"
                value={productId}
                onChange={(e) => {
                  setProductId(e.target.value);
                  setError('');
                }}
                className="input-field"
              >
                <option value="">Choose a product...</option>
                {products.map((product) => (
                  <option key={product._id} value={product._id}>
                    {product.name} ({product.SKU}) — Available: {product.quantity}
                  </option>
                ))}
              </select>
            </div>

            {selectedProduct && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {selectedProduct.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    <span className="font-mono">{selectedProduct.SKU}</span>
                    {' · '}
                    {selectedProduct.category}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-wider text-slate-500 font-medium">
                      Current Stock
                    </p>
                    <p className="text-lg font-bold text-slate-900 tabular-nums">
                      {formatNumber(selectedProduct.quantity)}
                    </p>
                  </div>
                  <StatusBadge
                    quantity={selectedProduct.quantity}
                    reorderLevel={selectedProduct.reorderLevel}
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="quantity" className="label-text">
                {isStockIn ? 'Quantity Received' : 'Quantity Issued / Sold'}{' '}
                <span className="text-rose-500">*</span>
              </label>
              <input
                id="quantity"
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => {
                  setQuantity(e.target.value);
                  setError('');
                }}
                placeholder="Enter whole number of units"
                className={`input-field tabular-nums ${exceedsStock ? 'input-error' : ''}`}
              />
              {exceedsStock && (
                <p className="mt-1.5 text-xs text-rose-600 font-medium">
                  Requested quantity exceeds available stock ({selectedProduct.quantity} available).
                </p>
              )}
            </div>

            {selectedProduct && projectedStock !== null && !exceedsStock && (
              <div
                className={`p-3.5 rounded-xl border text-sm flex items-start gap-2.5 ${
                  willTriggerLowStock
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                {willTriggerLowStock ? (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                )}
                <div>
                  <p className="font-medium tabular-nums">
                    Updated stock: {selectedProduct.quantity} {isStockIn ? '+' : '-'} {parsedQty} ={' '}
                    <span className="font-bold">{projectedStock} units</span>
                  </p>
                  {willTriggerLowStock && (
                    <p className="text-xs mt-0.5">
                      {projectedStock === 0
                        ? 'This adjustment will mark the product as Out of Stock.'
                        : `This adjustment will drop stock to or below the reorder level (${selectedProduct.reorderLevel}).`}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div>
              <label htmlFor="note" className="label-text">
                Note <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <textarea
                id="note"
                rows={3}
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  isStockIn
                    ? 'e.g., Supplier PO #4521 delivery received'
                    : 'e.g., Retail counter sale / Order #884'
                }
                className="input-field resize-y"
              />
              <p className="mt-1 text-xs text-slate-400 text-right tabular-nums">
                {note.length} / 300
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting || exceedsStock}
              className={`w-full ${isStockIn ? 'btn-success' : 'btn-danger'}`}
            >
              {isStockIn ? (
                <ArrowDownToLine className="w-4 h-4" />
              ) : (
                <ArrowUpFromLine className="w-4 h-4" />
              )}
              {submitting
                ? `Recording ${movementTypeLabel}...`
                : `Confirm ${movementTypeLabel}`}
            </button>
          </form>
        </div>
      </div>

      {/* Recent Movements Side Panel */}
      <div className="lg:col-span-5">
        <div className="card">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Recent {movementTypeLabel} Entries
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Latest recorded adjustments</p>
            </div>
            <Link
              to={`/stock/history?movementType=${encodeURIComponent(movementTypeLabel)}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              History
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentMovements.length === 0 ? (
            <EmptyState
              icon={isStockIn ? ArrowDownToLine : ArrowUpFromLine}
              title={`No ${movementTypeLabel.toLowerCase()} yet`}
              description="Submitted adjustments will appear here immediately."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {recentMovements.map((move) => (
                <div key={move._id} className="px-5 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {move.productName}
                      </p>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">
                        {move.productSku}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`text-sm font-semibold tabular-nums ${
                          isStockIn ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {isStockIn ? '+' : '-'}
                        {formatNumber(move.quantity)}
                      </p>
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        {move.previousQuantity} → {move.updatedQuantity}
                      </p>
                    </div>
                  </div>
                  {move.note && (
                    <p className="text-xs text-slate-600 mt-1.5 bg-slate-50 px-2.5 py-1.5 rounded-md">
                      {move.note}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    {formatDateTime(move.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StockAdjustmentForm;
