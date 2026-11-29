"use client";
// IT Support form to change a report's status. Sends PATCH /api/reports/[id].
import { useRouter } from "next/navigation";
import { useState } from "react";
import { REMARKS_MAX, STATUS_LIST } from "@/lib/constants";
import { statusStyle } from "@/lib/status-styles";
import { labelClass, textareaClass } from "@/lib/ui";
import Alert from "./Alert";
import SubmitButton from "./SubmitButton";

export default function StatusUpdateForm({ reportId, currentStatus }) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (status === currentStatus && !remarks.trim()) {
      setError("Choose a different status or add a remark.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/reports/${encodeURIComponent(reportId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, remarks: remarks.trim() }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const fieldMessage = data.fields ? Object.values(data.fields)[0] : "";
        setError(fieldMessage || data.error || "Could not update the status. Please try again.");
      } else {
        setSuccess(`Status updated to "${data.report.status}".`);
        setRemarks("");
        router.refresh(); // reload the server data (badge + timeline)
      }
    } catch {
      setError("Cannot reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Alert type="error">{error}</Alert>
      <Alert type="success">{success}</Alert>

      {/* Status choices: Pending -> In Progress -> Resolved */}
      <fieldset>
        <legend className={labelClass}>Status</legend>
        <div className="space-y-1.5">
          {STATUS_LIST.map((s) => {
            const selected = status === s;
            return (
              <label
                key={s}
                className={`flex min-h-11 items-center gap-3 rounded-lg border px-3 text-sm transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-600 ${
                  selected ? "border-brand-600 bg-brand-50/60 font-medium text-slate-900" : "border-slate-200 bg-white/50 text-slate-700 hover:border-slate-300 hover:bg-white/80"
                }`}
              >
                <input type="radio" name="status" value={s} checked={selected} onChange={() => setStatus(s)} className="sr-only" />
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${selected ? "border-brand-700" : "border-slate-300"}`}
                  aria-hidden="true"
                >
                  {selected && <span className="h-2 w-2 rounded-full bg-brand-700" />}
                </span>
                <span className={`h-2 w-2 rounded-full ${statusStyle(s).dot}`} aria-hidden="true" />
                {s}
                {s === currentStatus && <span className="ml-auto text-xs font-normal text-slate-500">Current</span>}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="remarks" className="text-sm font-medium text-slate-900">
            Remarks <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <span className="tabular text-xs text-slate-500">
            {remarks.length}/{REMARKS_MAX}
          </span>
        </div>
        <textarea
          id="remarks"
          rows={3}
          maxLength={REMARKS_MAX}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="e.g. Replaced the power supply."
          className={textareaClass()}
        />
        <p className="mt-1.5 text-xs text-slate-500">The reporter sees this on their reports.</p>
      </div>

      <SubmitButton loading={loading} loadingText="Saving..." className="w-full">
        Save update
      </SubmitButton>
    </form>
  );
}
