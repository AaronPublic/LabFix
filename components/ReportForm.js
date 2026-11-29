"use client";
// The "Report an Issue" form. Sends multipart form data to POST /api/reports.
// The browser checks here are only for convenience. The server checks everything again.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ALLOWED_PHOTO_TYPES,
  DESCRIPTION_MAX,
  DESCRIPTION_MIN,
  ISSUE_TYPES,
  MAX_PHOTO_BYTES,
} from "@/lib/constants";
import { buttonClass, cardClass, inputClass, labelClass, textareaClass } from "@/lib/ui";
import Alert from "./Alert";
import SubmitButton from "./SubmitButton";

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-sm text-crimson-700">
      {message}
    </p>
  );
}

function Required() {
  return (
    <span className="text-crimson-600" aria-hidden="true">
      *
    </span>
  );
}

// Numbered section: a small step number, title, and hint.
function Step({ number, title, hint, children }) {
  return (
    <section className="grid gap-3 px-5 py-4 sm:grid-cols-[2rem_1fr] sm:gap-x-4 sm:px-6">
      <span className="tabular flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-700" aria-hidden="true">
        {number}
      </span>
      <div className="min-w-0">
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {hint && <p className="mt-0.5 text-sm text-slate-500">{hint}</p>}
        <div className="mt-3">{children}</div>
      </div>
    </section>
  );
}

export default function ReportForm({ labs }) {
  const [labId, setLabId] = useState("");
  const [pcNumber, setPcNumber] = useState("");
  const [issueType, setIssueType] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submittedId, setSubmittedId] = useState("");
  const fileInput = useRef(null);

  // Free the preview image memory when the photo changes.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function choosePhoto(event) {
    const file = event.target.files?.[0];
    setErrors((e) => ({ ...e, photo: "" }));
    if (!file) return;

    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      setErrors((e) => ({ ...e, photo: "Only JPEG, PNG, or WEBP photos are allowed." }));
      event.target.value = "";
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setErrors((e) => ({ ...e, photo: "Photo is too large. The maximum size is 5 MB." }));
      event.target.value = "";
      return;
    }
    setPhoto(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function removePhoto() {
    setPhoto(null);
    setPreviewUrl("");
    if (fileInput.current) fileInput.current.value = "";
  }

  // Quick checks before sending (same rules as lib/validation.js).
  function checkForm() {
    const found = {};
    if (!labId) found.labId = "Please choose a lab.";
    if (!/^[A-Za-z0-9-]{1,10}$/.test(pcNumber.trim())) {
      found.pcNumber = "Use letters, numbers, and dashes only (max 10), e.g. PC-12.";
    }
    if (!issueType) found.issueType = "Please choose an issue type.";
    const len = description.trim().length;
    if (len < DESCRIPTION_MIN || len > DESCRIPTION_MAX) {
      found.description = `Description must be ${DESCRIPTION_MIN} to ${DESCRIPTION_MAX} characters.`;
    }
    if (!photo) found.photo = "Please attach a photo of the problem.";
    return found;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    const found = checkForm();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFormError("Please fix the highlighted fields.");
      // Move focus to the first field with a problem.
      const first = ["labId", "pcNumber", "issueType", "description", "photo"].find((f) => found[f]);
      document.getElementById(first === "issueType" ? "issueType-0" : first)?.focus();
      return;
    }

    const formData = new FormData();
    formData.append("labId", labId);
    formData.append("pcNumber", pcNumber.trim());
    formData.append("issueType", issueType);
    formData.append("description", description.trim());
    formData.append("photo", photo);

    setLoading(true);
    try {
      const res = await fetch("/api/reports", { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        setFormError("Your session has expired. Please log in again.");
      } else if (res.status === 413) {
        setErrors({ photo: "Photo is too large. The maximum size is 5 MB." });
        setFormError("Please fix the highlighted fields.");
      } else if (!res.ok) {
        setErrors(data.fields || {});
        setFormError(data.error || "Could not submit the report. Please try again.");
      } else {
        setSubmittedId(data.id);
      }
    } catch {
      setFormError("Cannot reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function startOver() {
    setLabId("");
    setPcNumber("");
    setIssueType("");
    setDescription("");
    removePhoto();
    setErrors({});
    setFormError("");
    setSubmittedId("");
  }

  // ----- Success screen -----
  if (submittedId) {
    return (
      <div className={`px-6 py-10 text-center sm:px-10 ${cardClass}`} role="status">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-brand-100">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
            <path d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-xl font-semibold text-slate-900">Report submitted</h2>
        <p className="mt-1.5 text-slate-600">IT Support can see it now. You can follow its status on My Reports.</p>
        <div className="glass-inset mx-auto mt-6 inline-flex flex-col rounded-xl px-6 py-3">
          <span className="text-xs text-slate-500">Report ID</span>
          <span className="font-mono text-xl font-semibold text-slate-900">{submittedId}</span>
        </div>
        <div className="mt-8 flex flex-col justify-center gap-2 sm:flex-row">
          <button type="button" onClick={startOver} className={buttonClass("secondary")}>
            Report another
          </button>
          <Link href="/my-reports" className={buttonClass("primary")}>
            View my reports
          </Link>
        </div>
      </div>
    );
  }

  // ----- The form -----
  const describedBy = (field) => (errors[field] ? `${field}-error` : undefined);
  const descLength = description.length;

  return (
    <form onSubmit={handleSubmit} noValidate className={`overflow-hidden ${cardClass}`}>
      {formError && (
        <div className="px-5 pt-5 sm:px-7">
          <Alert type="error">{formError}</Alert>
        </div>
      )}

      <div className="grid lg:grid-cols-[3fr_2fr] lg:divide-x lg:divide-slate-900/[0.06]">
        <div className="divide-y divide-slate-900/[0.06]">
          {/* Step 1: where */}
          <Step number="1" title="Where is the computer?" hint="Choose the lab and type the number on the PC's label.">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="labId" className={labelClass}>
                  Lab <Required />
                </label>
                <select
                  id="labId"
                  value={labId}
                  onChange={(e) => setLabId(e.target.value)}
                  aria-invalid={Boolean(errors.labId)}
                  aria-describedby={describedBy("labId")}
                  className={inputClass(errors.labId)}
                >
                  <option value="">Select a lab</option>
                  {labs.map((lab) => (
                    <option key={lab.id} value={lab.id}>
                      {lab.name} ({lab.building})
                    </option>
                  ))}
                </select>
                <FieldError id="labId-error" message={errors.labId} />
              </div>

              <div>
                <label htmlFor="pcNumber" className={labelClass}>
                  PC number <Required />
                </label>
                <input
                  id="pcNumber"
                  type="text"
                  maxLength={10}
                  value={pcNumber}
                  onChange={(e) => setPcNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. PC-12"
                  autoCapitalize="characters"
                  autoComplete="off"
                  aria-invalid={Boolean(errors.pcNumber)}
                  aria-describedby={describedBy("pcNumber")}
                  className={`${inputClass(errors.pcNumber)} font-mono`}
                />
                <FieldError id="pcNumber-error" message={errors.pcNumber} />
              </div>
            </div>
          </Step>

          {/* Step 2: what */}
          <Step number="2" title="What is the problem?">
            <fieldset aria-describedby={describedBy("issueType")}>
              <legend className={labelClass}>
                Issue type <Required />
              </legend>
              <div className="flex flex-wrap gap-2">
                {ISSUE_TYPES.map((type, i) => {
                  const selected = issueType === type;
                  return (
                    <label
                      key={type}
                      className={`flex min-h-10 items-center rounded-full border px-3.5 text-sm select-none transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-600 ${
                        selected
                          ? "border-brand-700 bg-brand-700 font-medium text-white"
                          : "border-slate-300 bg-white/70 text-slate-700 hover:border-slate-400 hover:bg-white/60"
                      }`}
                    >
                      <input
                        id={`issueType-${i}`}
                        type="radio"
                        name="issueType"
                        value={type}
                        checked={selected}
                        onChange={() => setIssueType(type)}
                        className="sr-only"
                      />
                      {type}
                    </label>
                  );
                })}
              </div>
              <FieldError id="issueType-error" message={errors.issueType} />
            </fieldset>

            <div className="mt-5">
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="description" className="text-sm font-medium text-slate-900">
                  Description <Required />
                </label>
                <span className={`tabular text-xs ${descLength > DESCRIPTION_MAX ? "text-crimson-700" : "text-slate-500"}`}>
                  {descLength}/{DESCRIPTION_MAX}
                </span>
              </div>
              <textarea
                id="description"
                rows={3}
                maxLength={DESCRIPTION_MAX}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What happened? For example: the monitor stays black even when the PC is on."
                aria-invalid={Boolean(errors.description)}
                aria-describedby={describedBy("description")}
                className={textareaClass(errors.description)}
              />
              <FieldError id="description-error" message={errors.description} />
            </div>
          </Step>
        </div>

        <div className="border-t border-slate-900/[0.06] lg:border-t-0">
          {/* Step 3: photo */}
          <Step number="3" title="Add a photo" hint="A clear photo helps IT Support fix it faster.">
            {previewUrl ? (
              <div className="glass-inset overflow-hidden rounded-lg">
                <img src={previewUrl} alt="Preview of the selected photo" className="mx-auto max-h-48 w-auto object-contain" />
                <div className="flex items-center justify-between gap-3 border-t border-slate-900/[0.06] bg-white/60 px-3 py-2 text-sm">
                  <span className="truncate text-slate-600">
                    {photo.name} · {(photo.size / 1024 / 1024).toFixed(2)} MB
                  </span>
                  <button type="button" onClick={removePhoto} className="min-h-9 rounded-md px-2 font-medium text-crimson-700 hover:bg-crimson-50">
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <label
                htmlFor="photo"
                className={`flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-10 text-center lg:min-h-52 transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-600 ${
                  errors.photo ? "border-crimson-300 bg-crimson-50/50" : "border-slate-300 bg-white/40 hover:border-brand-400 hover:bg-white/70"
                }`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="mb-2 h-7 w-7 text-slate-400" aria-hidden="true">
                  <path d="M3 8a2 2 0 012-2h2l2-2h6l2 2h2a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
                <span className="text-sm font-medium text-slate-900">
                  Take or choose a photo <Required />
                </span>
                <span className="mt-1 text-xs text-slate-500">JPEG, PNG, or WEBP · up to 5 MB</span>
              </label>
            )}
            <input
              ref={fileInput}
              id="photo"
              type="file"
              accept={ALLOWED_PHOTO_TYPES.join(",")}
              onChange={choosePhoto}
              aria-describedby={describedBy("photo")}
              className="sr-only"
            />
            <FieldError id="photo-error" message={errors.photo} />
          </Step>
          <div className="flex flex-col gap-2 border-t border-slate-900/[0.06] bg-white/35 px-5 py-4 sm:px-6 lg:border-t-0 lg:bg-transparent lg:pt-0">
            <SubmitButton loading={loading} loadingText="Submitting..." variant="accent" className="w-full">
              Submit report
            </SubmitButton>
            <p className="text-center text-xs text-slate-500">
              <span className="text-crimson-600">*</span> Required
            </p>
          </div>
        </div>
      </div>

    </form>
  );
}
