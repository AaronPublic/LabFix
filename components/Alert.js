// Message box with an icon. type: "error" | "success" | "info"
const STYLES = {
  error: { box: "border-crimson-200 bg-crimson-50 text-crimson-800", icon: <path d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /> },
  success: { box: "border-brand-200 bg-brand-50 text-brand-800", icon: <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /> },
  info: { box: "border-gold-200 bg-gold-50 text-gold-900", icon: <path d="M12 16v-4m0-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /> },
};

export default function Alert({ type = "info", children }) {
  if (!children) return null;
  const style = STYLES[type] || STYLES.info;
  return (
    <div role={type === "error" ? "alert" : "status"} className={`flex gap-2.5 rounded-lg border px-3.5 py-3 text-sm ${style.box}`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-px h-4 w-4 shrink-0" aria-hidden="true">
        {style.icon}
      </svg>
      <div className="font-medium">{children}</div>
    </div>
  );
}
