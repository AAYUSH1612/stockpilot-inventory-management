import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Layers,
  DollarSign,
  AlertTriangle,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { dashboardAPI, extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatNumber } from '../utils/formatters';
import StatCard from '../components/dashboard/StatCard';
import CategoryChart from '../components/dashboard/CategoryChart';
import MovementChart from '../components/dashboard/MovementChart';
import RecentMovementsCard from '../components/dashboard/RecentMovementsCard';
import LowStockAlertCard from '../components/dashboard/LowStockAlertCard';
import LoadingSpinner from '../components/common/LoadingSpinner';

const Dashboard = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [stats, setStats] = useState(null);
  const [categories, setCategories] = useState([]);
  const [movementData, setMovementData] = useState({ series: [], totals: {} });
  const [days, setDays] = useState(14);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(
    async (selectedDays = days, isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const [statsRes, catRes, movRes] = await Promise.all([
          dashboardAPI.getStats(),
          dashboardAPI.getCategorySummary(),
          dashboardAPI.getMovements({ days: selectedDays }),
        ]);

        setStats(statsRes.data.data);
        setCategories(catRes.data.data || []);
        setMovementData(movRes.data.data || { series: [], totals: {} });
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to load dashboard data.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [days, toast]
  );

  useEffect(() => {
    loadDashboard(days);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDaysChange = async (nextDays) => {
    setDays(nextDays);
    try {
      const res = await dashboardAPI.getMovements({ days: nextDays });
      setMovementData(res.data.data || { series: [], totals: {} });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update movement chart.'));
    }
  };

  if (loading) {
    return (
      <div className="py-24">
        <LoadingSpinner size="lg" label="Loading dashboard metrics..." />
      </div>
    );
  }

  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Welcome back, {firstName}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Here&apos;s what&apos;s happening across your store inventory right now.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadDashboard(days, true)}
            disabled={refreshing}
            className="btn-secondary"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link to="/products/add" className="btn-primary">
            <Plus className="w-4 h-4" />
            Add Product
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Products"
          value={formatNumber(stats?.totalProducts)}
          subtitle={`${formatNumber(stats?.healthyStockCount)} healthy SKUs`}
          icon={Package}
          accent="blue"
        />
        <StatCard
          title="Units in Stock"
          value={formatNumber(stats?.totalUnits)}
          subtitle={`${formatNumber(stats?.totalMovements)} recorded movements`}
          icon={Layers}
          accent="emerald"
        />
        <StatCard
          title="Inventory Value"
          value={formatCurrency(stats?.totalInventoryValue)}
          subtitle={`Retail value: ${formatCurrency(stats?.totalRetailValue)}`}
          icon={DollarSign}
          accent="slate"
        />
        <StatCard
          title="Low-Stock Items"
          value={formatNumber(stats?.lowStockCount)}
          subtitle={
            stats?.outOfStockCount > 0
              ? `${stats.outOfStockCount} completely out of stock`
              : 'No out-of-stock SKUs'
          }
          icon={AlertTriangle}
          accent={stats?.outOfStockCount > 0 ? 'rose' : 'amber'}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <MovementChart
            data={movementData.series}
            totals={movementData.totals}
            days={days}
            onDaysChange={handleDaysChange}
          />
        </div>
        <div className="lg:col-span-5">
          <CategoryChart data={categories} />
        </div>
      </div>

      {/* Lower Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <RecentMovementsCard movements={stats?.recentMovements || []} />
        </div>
        <div className="lg:col-span-5">
          <LowStockAlertCard products={stats?.lowStockProducts || []} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
