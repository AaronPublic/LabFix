// Decorative login art: a lab monitor whose screen shows a report ticket
// moving by itself from Pending -> In Progress -> Resolved, the way a real
// LabFix report does. The animation lives in globals.css (.lt-*), and with
// "reduce motion" it simply shows the finished (Resolved) ticket.
// Hidden from screen readers: it repeats what the text already says.

const PILLS = [
  { phase: "lt-phase-1", label: "Pending", className: "bg-crimson-400/15 text-crimson-200 ring-crimson-300/40", dot: "bg-crimson-400" },
  { phase: "lt-phase-2", label: "In Progress", className: "bg-gold-300/15 text-gold-100 ring-gold-300/40", dot: "bg-gold-300" },
  { phase: "lt-phase-3", label: "Resolved", className: "bg-brand-300/20 text-brand-50 ring-brand-200/40", dot: "bg-brand-200" },
];

const STEPS = [
  { step: "", dot: "bg-crimson-400", who: "Juan reported it", note: "Monitor stays black" },
  { step: "lt-step-2", dot: "bg-gold-300", who: "Maria picked it up", note: "Checking the cable" },
  { step: "lt-step-3", dot: "bg-brand-200", who: "Fixed", note: "Replaced the VGA cable" },
];

export default function LiveTicket() {
  return (
    <div aria-hidden="true" className="lt-anim relative mx-auto w-full max-w-[22rem] select-none">
      {/* Monitor */}
      <div className="glass-dark rounded-[22px] p-2.5">
        <div className="relative overflow-hidden rounded-[14px] bg-brand-950/70 p-4 ring-1 ring-white/10">
          {/* Faint screen grid + glow */}
          <div className="absolute inset-0 [background-image:linear-gradient(rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.04)_1px,transparent_1px)] [background-size:18px_18px]" />
          <div className="absolute -top-16 left-1/2 h-32 w-56 -translate-x-1/2 rounded-full bg-brand-400/25 blur-2xl" />

          {/* Ticket */}
          <div className="glass-dark relative rounded-xl p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-xs text-white/60">LF-0128</span>
              <span className="grid">
                {PILLS.map((p) => (
                  <span
                    key={p.label}
                    className={`${p.phase} col-start-1 row-start-1 inline-flex items-center justify-end gap-1.5 justify-self-end rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ring-1 ring-inset ${p.className}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${p.dot}`} />
                    {p.label}
                  </span>
                ))}
              </span>
            </div>
            <p className="mt-2 text-[15px] font-semibold text-white">No display</p>
            <p className="text-xs text-white/55">
              Computer Lab 3 · <span className="font-mono">PC-07</span>
            </p>

            {/* Progress: one segment per stage */}
            <div className="mt-3.5 grid grid-cols-3 gap-1">
              <span className="h-1 rounded-full bg-white/70" />
              <span className="relative h-1 rounded-full bg-white/10">
                <span className="lt-step-2 absolute inset-0 rounded-full bg-white/70" />
              </span>
              <span className="relative h-1 rounded-full bg-white/10">
                <span className="lt-step-3 absolute inset-0 rounded-full bg-white/70" />
              </span>
            </div>

            {/* Timeline */}
            <ol className="mt-4 space-y-2.5">
              {STEPS.map((s) => (
                <li key={s.who} className={`${s.step} flex items-start gap-2.5`}>
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${s.dot}`} />
                  <span className="min-w-0 text-xs leading-snug">
                    <span className="block font-medium text-white/85">{s.who}</span>
                    <span className="block text-white/50">{s.note}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* Stand */}
      <div className="mx-auto h-5 w-14 bg-gradient-to-b from-white/15 to-white/5" />
      <div className="mx-auto h-1.5 w-32 rounded-full bg-white/15" />

      {/* Floating chips: other things happening in the labs */}
      <div className="lt-float glass-dark absolute top-1/3 -left-6 hidden items-center gap-2 rounded-xl px-3 py-2 sm:flex lg:-left-12" style={{ animationDelay: "-2s" }}>
        <span className="h-2 w-2 rounded-full bg-gold-300" />
        <span className="font-mono text-[11px] text-white/80">PC-12</span>
        <span className="text-[11px] text-white/50">In Progress</span>
      </div>
      <div className="lt-float glass-dark absolute -bottom-2 -left-2 hidden items-center gap-2 rounded-xl px-3 py-2 sm:flex lg:-left-8" style={{ animationDelay: "-4s" }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 text-brand-200">
          <path d="M5 13l4 4L19 7" />
        </svg>
        <span className="text-[11px] text-white/80">Lab 1 · all PCs working</span>
      </div>

      {/* Floating "notification" */}
      <div className="lt-float glass-dark absolute -top-5 -right-4 flex items-center gap-2 rounded-xl px-3 py-2 sm:-right-10">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold-300/20 text-gold-200">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
            <path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0" />
          </svg>
        </span>
        <span className="text-[11px] leading-tight">
          <span className="block font-medium text-white/90">Status updated</span>
          <span className="block text-white/55">just now</span>
        </span>
      </div>
    </div>
  );
}
