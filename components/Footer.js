// Minimal glass footer: name, what it is, and where to get help.
// compact: one centered line (used next to the login form).
export default function Footer({ compact = false, className = "px-4 sm:px-6" }) {
  if (compact) {
    return (
      <footer className={`pb-4 ${className}`}>
        <p className="glass mx-auto w-fit rounded-full px-4 py-2 text-center text-xs text-slate-500">
          <span className="font-semibold text-slate-800">LabFix</span> · Computer Laboratory Issue Reporting System
        </p>
      </footer>
    );
  }

  return (
    <footer className={`pb-4 ${className}`}>
      <div className="glass mx-auto flex max-w-6xl flex-col items-center justify-between gap-1.5 rounded-2xl px-5 py-3 text-xs text-slate-500 sm:flex-row">
        <p>
          <span className="font-semibold text-slate-800">LabFix</span>
          <span className="mx-1.5 text-slate-300" aria-hidden="true">/</span>
          Computer Laboratory Issue Reporting System
        </p>
        <p className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-600" aria-hidden="true" />
          Need help? Visit IT Support at the computer lab office.
        </p>
      </div>
    </footer>
  );
}
