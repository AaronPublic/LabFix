// Friendly message shown when a list has no items.
// bordered={false} when it already sits inside a card.
export default function EmptyState({ title, message, action, bordered = true }) {
  return (
    <div className={`flex flex-col items-center px-6 py-12 text-center ${bordered ? "rounded-xl border border-dashed border-slate-300 bg-white" : ""}`}>
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
          <path d="M9 12h6M9 16h4M7 3h7l5 5v12a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1z" />
        </svg>
      </div>
      <h3 className="font-semibold text-slate-900">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-sm text-slate-600">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
