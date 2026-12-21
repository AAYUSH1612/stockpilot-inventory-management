import { Link, useLocation } from 'react-router-dom';
import { Menu, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/formatters';

const PAGE_TITLES = [
  { match: /^\/dashboard/, title: 'Dashboard', subtitle: 'Live inventory snapshot & insights' },
  { match: /^\/products\/add/, title: 'Add Product', subtitle: 'Create a new SKU in your catalog' },
  { match: /^\/products\/[^/]+\/edit/, title: 'Edit Product', subtitle: 'Update product metadata & reorder threshold' },
  { match: /^\/products\/[^/]+$/, title: 'Product Details', subtitle: 'Specifications, valuation & movement log' },
  { match: /^\/products/, title: 'Products', subtitle: 'Search, filter, and manage your catalog' },
  { match: /^\/stock\/in/, title: 'Stock In', subtitle: 'Record incoming inventory & restocks' },
  { match: /^\/stock\/out/, title: 'Stock Out', subtitle: 'Record sales, issues, or stock deductions' },
  { match: /^\/stock\/history/, title: 'Movement History', subtitle: 'Complete audit log of stock changes' },
  { match: /^\/low-stock/, title: 'Low-Stock Alerts', subtitle: 'Items at or below reorder threshold' },
  { match: /^\/profile/, title: 'Account Settings', subtitle: 'Manage your profile and password' },
];

const Topbar = ({ onMenuClick }) => {
  const { pathname } = useLocation();
  const { user } = useAuth();

  const current = PAGE_TITLES.find((item) => item.match.test(pathname)) || {
    title: 'StockPilot',
    subtitle: 'Inventory Management System',
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-lg font-semibold text-slate-900 truncate leading-tight">
            {current.title}
          </h1>
          <p className="hidden sm:block text-xs text-slate-500 truncate">{current.subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Link
          to="/stock/in"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-xs font-semibold hover:bg-emerald-100 transition-colors"
        >
          <ArrowDownToLine className="w-3.5 h-3.5" />
          Stock In
        </Link>
        <Link
          to="/stock/out"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200/80 text-xs font-semibold hover:bg-rose-100 transition-colors"
        >
          <ArrowUpFromLine className="w-3.5 h-3.5" />
          Stock Out
        </Link>
        <Link
          to="/profile"
          className="ml-1 flex items-center gap-2.5 pl-2 sm:pl-3 sm:border-l border-slate-200 group"
          title="Account Settings"
        >
          <div className="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center text-xs font-semibold">
            {getInitials(user?.name)}
          </div>
          <span className="hidden md:block text-sm font-medium text-slate-700 group-hover:text-slate-900 max-w-[140px] truncate">
            {user?.name}
          </span>
        </Link>
      </div>
    </header>
  );
};

export default Topbar;
