import { getStockStatusMeta } from '../../utils/formatters';

const StatusBadge = ({ quantity, reorderLevel }) => {
  const meta = getStockStatusMeta(quantity, reorderLevel);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${meta.badgeClass}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  );
};

export default StatusBadge;
