const LoadingSpinner = ({ label = "", className = "py-16" }) => (
  <div className={`flex flex-col items-center justify-center gap-3 ${className}`} role="status" aria-live="polite">
    <div className="relative flex h-11 w-11 items-center justify-center">
      <div className="h-11 w-11 animate-spin rounded-full border-4 border-slate-200 border-t-[#041E42] border-r-[#FF9F0A]" />
    </div>
    {label && <p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p>}
  </div>
);

export default LoadingSpinner;
