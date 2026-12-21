import { Link } from 'react-router-dom';
import { ArrowDownToLine, ArrowUpFromLine, ArrowRight, History } from 'lucide-react';
import { formatDateTime, formatNumber } from '../../utils/formatters';
import EmptyState from '../common/EmptyState';

const RecentMovementsCard = ({ movements = [] }) => {
  return (
    <div className="card flex flex-col">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Recent Stock Movements</h2>
          <p className="text-xs text-slate-500 mt-0.5">Latest inventory additions & deductions</p>
        </div>
        <Link
          to="/stock/history"
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
        >
          View all
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {movements.length === 0 ? (
        <EmptyState
          icon={History}
          title="No movements recorded"
          description="Your recent Stock In and Stock Out activity will appear here."
        />
      ) : (
        <div className="divide-y divide-slate-100">
          {movements.map((move) => {
            const isIn = move.movementType === 'Stock In';
            return (
              <div
                key={move._id}
                className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      isIn
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'bg-rose-50 text-rose-600'
                    }`}
                  >
                    {isIn ? (
                      <ArrowDownToLine className="w-4 h-4" />
                    ) : (
                      <ArrowUpFromLine className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {move.productName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      <span className="font-mono">{move.productSku}</span>
                      {' · '}
                      {formatDateTime(move.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p
                    className={`text-sm font-semibold tabular-nums ${
                      isIn ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {isIn ? '+' : '-'}
                    {formatNumber(move.quantity)}
                  </p>
                  <p className="text-xs text-slate-400 tabular-nums">
                    {move.previousQuantity} → {move.updatedQuantity}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default RecentMovementsCard;
