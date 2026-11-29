// Shows the report photo. For now there is no real photo, so we show a
// placeholder box. Later, getPhotoUrl() in lib/storage.js will return an
// S3 pre-signed URL and the real image will be shown.
export default function PhotoPlaceholder({ photoUrl, photoKey }) {
  if (photoUrl) {
    return <img src={photoUrl} alt="Photo of the reported problem" className="max-h-56 w-full rounded-lg border border-slate-900/[0.06] bg-white/50 object-contain" />;
  }

  return (
    <div className="flex h-44 w-full flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white/40 p-6 text-center">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-3 h-8 w-8 text-slate-400" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="9" cy="10" r="1.5" />
        <path d="M21 16l-5-5-8 8" />
      </svg>
      <p className="text-sm font-medium text-slate-700">{photoKey ? "Photo will load from Amazon S3" : "No photo attached"}</p>
      {photoKey && <p className="mt-1 font-mono text-xs break-all text-slate-500">{photoKey}</p>}
    </div>
  );
}
