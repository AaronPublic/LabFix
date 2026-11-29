"use client";
// Shown when something goes wrong while loading a page.
import { buttonClass, cardClass } from "@/lib/ui";

export default function Error({ reset }) {
  return (
    <div className={`mx-auto max-w-md px-6 py-10 text-center ${cardClass}`} role="alert">
      <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-crimson-50 text-crimson-600">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5" aria-hidden="true">
          <path d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <h2 className="text-lg font-semibold text-slate-900">Something went wrong</h2>
      <p className="mt-1.5 text-sm text-slate-600">Please try again. If the problem continues, contact IT Support.</p>
      <button onClick={() => reset()} className={buttonClass("primary", "mt-6")}>
        Try again
      </button>
    </div>
  );
}
