import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from 'recharts';
import { PieChart as PieChartIcon } from 'lucide-react';
import { formatCurrency, formatNumber } from '../../utils/formatters';
import EmptyState from '../common/EmptyState';

const CHART_COLORS = [
  '#2563eb',
  '#0d9488',
  '#6366f1',
  '#f59e0b',
  '#ec4899',
  '#10b981',
  '#8b5cf6',
  '#f97316',
];

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-elevated px-3.5 py-2.5 text-xs">
      <p className="font-semibold text-slate-900 mb-1">{item.category}</p>
      <p className="text-slate-600">
        Products: <span className="font-semibold text-slate-900 tabular-nums">{formatNumber(item.productCount)}</span>
      </p>
      <p className="text-slate-600">
        Units: <span className="font-semibold text-slate-900 tabular-nums">{formatNumber(item.totalUnits)}</span>
      </p>
      <p className="text-slate-600">
        Value: <span className="font-semibold text-slate-900 tabular-nums">{formatCurrency(item.inventoryValue)}</span>
      </p>
    </div>
  );
};

const CategoryChart = ({ data = [] }) => {
  return (
    <div className="card p-5 flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Category Distribution</h2>
          <p className="text-xs text-slate-500 mt-0.5">Inventory value share by category</p>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <EmptyState
            icon={PieChartIcon}
            title="No category data yet"
            description="Add products to see how your inventory is distributed across categories."
          />
        </div>
      ) : (
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="productCount"
                nameKey="category"
                cx="50%"
                cy="45%"
                innerRadius={58}
                outerRadius={92}
                paddingAngle={2}
                strokeWidth={2}
                stroke="#ffffff"
              >
                {data.map((entry, idx) => (
                  <Cell
                    key={entry.category}
                    fill={CHART_COLORS[idx % CHART_COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend
                verticalAlign="bottom"
                iconType="circle"
                iconSize={8}
                formatter={(value) => (
                  <span className="text-xs text-slate-600">{value}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default CategoryChart;
