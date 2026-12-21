import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { formatNumber } from '../../utils/formatters';
import EmptyState from '../common/EmptyState';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-elevated px-3.5 py-2.5 text-xs">
      <p className="font-semibold text-slate-900 mb-1.5">{label}</p>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4 text-slate-600">
          <span className="flex items-center gap-1.5">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}
          </span>
          <span className="font-semibold text-slate-900 tabular-nums">
            {formatNumber(entry.value)} units
          </span>
        </div>
      ))}
    </div>
  );
};

const MovementChart = ({ data = [], days, onDaysChange, totals }) => {
  const hasActivity = (totals?.stockIn || 0) > 0 || (totals?.stockOut || 0) > 0;

  return (
    <div className="card p-5 flex flex-col h-full">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Stock Movement Summary</h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            In: <span className="font-semibold text-emerald-700">+{formatNumber(totals?.stockIn)}</span>
            {' · '}
            Out: <span className="font-semibold text-rose-700">-{formatNumber(totals?.stockOut)}</span>
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          {[7, 14, 30].map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => onDaysChange(option)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                days === option
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {option}d
            </button>
          ))}
        </div>
      </div>

      {!hasActivity ? (
        <div className="flex-1 flex items-center justify-center">
          <EmptyState
            icon={BarChart3}
            title="No movements in this period"
            description="Record Stock In or Stock Out adjustments to track your daily inventory flow."
          />
        </div>
      ) : (
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={{ stroke: '#e2e8f0' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f1f5f9' }} />
              <Legend
                iconType="circle"
                iconSize={8}
                formatter={(value) => <span className="text-xs text-slate-600">{value}</span>}
              />
              <Bar
                dataKey="stockIn"
                name="Stock In"
                fill="#059669"
                radius={[4, 4, 0, 0]}
                maxBarSize={24}
              />
              <Bar
                dataKey="stockOut"
                name="Stock Out"
                fill="#e11d48"
                radius={[4, 4, 0, 0]}
                maxBarSize={24}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default MovementChart;
