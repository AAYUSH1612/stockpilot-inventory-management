const LoadingSpinner = ({ size = 'md', label = '', className = '' }) => {
  const sizeClass = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-[3px]',
    lg: 'w-11 h-11 border-[3px]',
  }[size];

  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <div
        className={`${sizeClass} rounded-full border-slate-200 border-t-brand-600 animate-spin`}
        role="status"
        aria-label={label || 'Loading'}
      />
      {label && <p className="text-sm text-slate-500 font-medium">{label}</p>}
    </div>
  );
};

export default LoadingSpinner;
