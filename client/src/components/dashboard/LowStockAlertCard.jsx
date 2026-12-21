import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, ArrowDownToLine } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import EmptyState from '../common/EmptyState';

const LowStockAlertCard = ({ products = [] }) => {
  return (
    <div className="card flex flex-col">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-500" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">Low-Stock Alerts</h2>
            <p className="text-xs text-slate-500 mt-0.5">Products needing restock attention</p>
          </div>
        </div>
        <Link
          to="/low-stock"
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
        >
          View all
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {products.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="All inventory levels look healthy"
          description="No products are currently at or below their minimum reorder level."
        />
      ) : (
        <div className="divide-y divide-slate-100">
          {products.map((product) => (
            <div
              key={product._id}
              className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
            >
              <div className="min-w-0">
                <Link
                  to={`/products/${product._id}`}
                  className="text-sm font-medium text-slate-900 hover:text-brand-600 truncate block"
                >
                  {product.name}
                </Link>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  <span className="font-mono">{product.SKU}</span>
                  {' · '}
                  Qty <span className="font-semibold text-slate-700">{product.quantity}</span>
                  {' / '}Reorder {product.reorderLevel}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusBadge
                  quantity={product.quantity}
                  reorderLevel={product.reorderLevel}
                />
                <Link
                  to={`/stock/in?productId=${product._id}`}
                  className="p-1.5 rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/70 transition-colors"
                  title="Restock product"
                >
                  <ArrowDownToLine className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default LowStockAlertCard;
