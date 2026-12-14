const VARIANT_STYLES = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  error: 'border-red-200 bg-red-50 text-red-900',
  info: 'border-slate-200 bg-slate-50 text-slate-800',
};

export default function StatusBanner({ variant = 'info', title, message, onDismiss, action }) {
  if (!message && !title) return null;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex flex-col justify-between gap-3 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center ${
        VARIANT_STYLES[variant] || VARIANT_STYLES.info
      }`}
    >
      <div>
        {title && <p className="font-semibold">{title}</p>}
        {message && <p className={title ? 'mt-0.5 opacity-90' : 'font-medium'}>{message}</p>}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {action}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg px-2.5 py-1 text-xs font-semibold hover:bg-black/5"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
