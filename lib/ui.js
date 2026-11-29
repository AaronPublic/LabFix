// Shared Tailwind class strings, so buttons, inputs and cards look the same on every page.

// Buttons: 44px tall on phones (easy to tap), 40px on larger screens.
const BUTTON_BASE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10";

const BUTTON_VARIANTS = {
  primary: "bg-brand-700 text-white hover:bg-brand-800",
  accent: "bg-gold-400 text-brand-950 hover:bg-gold-300", // the one main action on a page
  secondary: "border border-slate-300/80 bg-white/70 text-slate-800 hover:border-slate-400 hover:bg-white",
  ghost: "text-slate-700 hover:bg-white/60",
};

export function buttonClass(variant = "primary", extra = "") {
  return `${BUTTON_BASE} ${BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.primary} ${extra}`;
}

// Text inputs and selects. 16px text on phones stops iOS from zooming in.
const FIELD_BASE =
  "w-full rounded-lg border bg-white/80 px-3 text-base text-slate-900 placeholder:text-slate-400 transition-colors duration-150 focus:border-brand-600 focus:ring-3 focus:ring-brand-600/15 focus:outline-none sm:text-sm";

export function inputClass(hasError = false) {
  return `${FIELD_BASE} min-h-11 sm:min-h-10 ${hasError ? "border-crimson-400 bg-crimson-50/30" : "border-slate-300"}`;
}

export function textareaClass(hasError = false) {
  return `${FIELD_BASE} resize-y py-2.5 ${hasError ? "border-crimson-400 bg-crimson-50/30" : "border-slate-300"}`;
}

export const labelClass = "mb-1.5 block text-sm font-medium text-slate-900";

// Frosted glass card (the `glass` utility is defined in app/globals.css).
export const cardClass = "glass rounded-2xl";

// Small uppercase label above a value (detail pages, stat tiles).
export const eyebrowClass = "text-xs font-medium tracking-wide text-slate-500 uppercase";
