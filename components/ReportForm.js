"use client";
// The "Report an Issue" form. Sends multipart form data to POST /api/reports.
// The browser checks here are only for convenience. The server checks everything again.
//
// config = the form settings the Admin edits (lib/report-form.js): field text,
// issue types, custom fields and whether a photo is required.
// preview = true on the Admin's editor: the form works but can't be submitted.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ALLOWED_PHOTO_TYPES, DESCRIPTION_MAX, DESCRIPTION_MIN, MAX_PHOTO_BYTES } from "@/lib/constants";
import { FORM_LIMITS } from "@/lib/report-form";
import { buttonClass, cardClass, inputClass, labelClass, textareaClass } from "@/lib/ui";
import Alert from "./Alert";
import IssueIcon from "./IssueIcon";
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

// Numbered section: a step number, title, and hint.
function Step({ number, title, hint, children }) {
  return (
    <section className="px-5 py-6 sm:px-7">
      <div className="flex items-start gap-3.5">
        <span className="tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-700 text-sm font-bold text-white shadow-sm shadow-brand-900/20" aria-hidden="true">
          {number}
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-bold tracking-tight text-slate-900">{title}</h2>
          {hint && <p className="mt-0.5 text-sm text-slate-500">{hint}</p>}
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

const NEXT_STEPS = [
  "IT Support sees your report right away.",
  "They update the status as they work on it.",
  "Follow every update on My Reports.",
];

function Hint({ id, children }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 text-xs text-slate-500">
      {children}
    </p>
  );
}

// One custom field added by the Admin. name/id = "custom_<fieldId>".
function CustomField({ field, value, onChange, error }) {
  const key = `custom_${field.id}`;
  const described = [field.hint && `${key}-hint`, error && `${key}-error`].filter(Boolean).join(" ") || undefined;
  const label = (
    <>
      {field.label} {field.required ? <Required /> : <span className="font-normal text-slate-500">(optional)</span>}
    </>
  );

  if (field.type === "yesno") {
    return (
      <fieldset aria-describedby={described}>
        <legend className={labelClass}>{label}</legend>
        <div className="flex gap-2.5">
          {["yes", "no"].map((option, i) => {
            const selected = value === option;
            return (
              <label
                key={option}
                className={`flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-lg border px-4 text-sm font-medium select-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-600 sm:flex-none sm:min-w-24 ${
                  selected ? "border-brand-600 bg-brand-50/80 text-brand-900 ring-2 ring-brand-600/15" : error ? "border-crimson-300 bg-white/60 text-slate-700" : "border-slate-200 bg-white/60 text-slate-700 hover:border-slate-300"
                }`}
              >
                <input
                  id={i === 0 ? key : undefined}
                  type="radio"
                  name={key}
                  value={option}
                  checked={selected}
                  onChange={() => onChange(option)}
                  className="sr-only"
                />
                {option === "yes" ? "Yes" : "No"}
              </label>
            );
          })}
        </div>
        <Hint id={`${key}-hint`}>{field.hint}</Hint>
        <FieldError id={`${key}-error`} message={error} />
      </fieldset>
    );
  }

  const common = {
    id: key,
    name: key,
    value,
    onChange: (e) => onChange(e.target.value),
    "aria-invalid": Boolean(error),
    "aria-describedby": described,
  };
  return (
    <div>
      <label htmlFor={key} className={labelClass}>
        {label}
      </label>
      {field.type === "select" ? (
        <select {...common} className={`${inputClass(error)} sm:min-h-11`}>
          <option value="">Select an option</option>
          {field.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : field.type === "textarea" ? (
        <textarea {...common} rows={3} maxLength={FORM_LIMITS.textareaAnswer} placeholder={field.placeholder} className={textareaClass(error)} />
      ) : (
        <input {...common} type="text" maxLength={FORM_LIMITS.textAnswer} placeholder={field.placeholder} autoComplete="off" className={`${inputClass(error)} sm:min-h-11`} />
      )}
      <Hint id={`${key}-hint`}>{field.hint}</Hint>
      <FieldError id={`${key}-error`} message={error} />
    </div>
  );
}

export default function ReportForm({ labs, config, preview = false }) {
  const { core, photoRequired } = config;
  const issueTypes = config.issueTypes.filter((t) => t.active);
  const customFields = config.customFields.filter((f) => f.active);

  const [labId, setLabId] = useState("");
  const [pcNumber, setPcNumber] = useState("");
  const [issueType, setIssueType] = useState("");
  const [description, setDescription] = useState("");
  const [custom, setCustom] = useState({}); // { [fieldId]: value }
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
    for (const field of customFields) {
      const value = (custom[field.id] || "").trim();
      if (field.required && !value) {
        found[`custom_${field.id}`] = field.type === "text" || field.type === "textarea" ? "This field is required." : "Please choose an option.";
      }
    }
    if (photoRequired && !photo) found.photo = "Please attach a photo of the problem.";
    return found;
  }

  const fieldOrder = ["labId", "pcNumber", "issueType", "description", ...customFields.map((f) => `custom_${f.id}`), "photo"];

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    const found = checkForm();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFormError("Please fix the highlighted fields.");
      // Move focus to the first field with a problem.
      const first = fieldOrder.find((f) => found[f]);
      document.getElementById(first === "issueType" ? "issueType-0" : first)?.focus();
      return;
    }
    if (preview) {
      setFormError("This is a preview. Reports can't be sent from here.");
      return;
    }

    const formData = new FormData();
    formData.append("labId", labId);
    formData.append("pcNumber", pcNumber.trim());
    formData.append("issueType", issueType);
    formData.append("description", description.trim());
    for (const field of customFields) {
      if (custom[field.id]) formData.append(`custom_${field.id}`, custom[field.id].trim());
    }
    if (photo) formData.append("photo", photo);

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
    setCustom({});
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
    <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.65fr_1fr]">
      {/* Left card: where + what */}
      <div className={`divide-y divide-slate-900/[0.06] ${cardClass}`}>
        {formError && (
          <div className="px-5 pt-5 sm:px-7">
            <Alert type="error">{formError}</Alert>
          </div>
        )}

        {/* Step 1: where */}
        <Step number="1" title="Where is the computer?" hint={core.labId.hint}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="labId" className={labelClass}>
                {core.labId.label} <Required />
              </label>
              <select
                id="labId"
                value={labId}
                onChange={(e) => setLabId(e.target.value)}
                aria-invalid={Boolean(errors.labId)}
                aria-describedby={describedBy("labId")}
                className={`${inputClass(errors.labId)} sm:min-h-11`}
              >
                <option value="">{core.labId.placeholder || "Select a lab"}</option>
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
                {core.pcNumber.label} <Required />
              </label>
              <input
                id="pcNumber"
                type="text"
                maxLength={10}
                value={pcNumber}
                onChange={(e) => setPcNumber(e.target.value.toUpperCase())}
                placeholder={core.pcNumber.placeholder}
                autoCapitalize="characters"
                autoComplete="off"
                aria-invalid={Boolean(errors.pcNumber)}
                aria-describedby={describedBy("pcNumber")}
                className={`${inputClass(errors.pcNumber)} font-mono sm:min-h-11`}
              />
              <Hint id="pcNumber-hint">{core.pcNumber.hint}</Hint>
              <FieldError id="pcNumber-error" message={errors.pcNumber} />
            </div>
          </div>
        </Step>

        {/* Step 2: what */}
        <Step number="2" title="What is the problem?" hint={core.issueType.hint}>
          <fieldset aria-describedby={describedBy("issueType")}>
            <legend className={labelClass}>
              {core.issueType.label} <Required />
            </legend>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {issueTypes.map(({ name: type }, i) => {
                const selected = issueType === type;
                return (
                  <label
                    key={type}
                    className={`relative flex min-h-[92px] flex-col items-start justify-between gap-2.5 rounded-xl border p-3 text-sm leading-snug select-none transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-600 ${
                      selected
                        ? "border-brand-600 bg-brand-50/80 font-semibold text-brand-900 shadow-sm ring-2 ring-brand-600/15"
                        : errors.issueType
                          ? "border-crimson-300 bg-white/60 font-medium text-slate-700 hover:bg-white/90"
                          : "border-slate-200 bg-white/60 font-medium text-slate-700 hover:border-slate-300 hover:bg-white/90"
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
                    <IssueIcon issueType={type} tint={selected ? "bg-brand-700 text-white ring-brand-700" : undefined} />
                    {type}
                    {selected && (
                      <span className="absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-700 text-white" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
                          <path d="M5 13l4 4L19 7" />
                        </svg>
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
            <FieldError id="issueType-error" message={errors.issueType} />
          </fieldset>

          <div className="mt-6">
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="description" className="text-sm font-medium text-slate-900">
                {core.description.label} <Required />
              </label>
              <span className={`tabular text-xs ${descLength > DESCRIPTION_MAX ? "text-crimson-700" : "text-slate-500"}`}>
                {descLength}/{DESCRIPTION_MAX}
              </span>
            </div>
            <textarea
              id="description"
              rows={4}
              maxLength={DESCRIPTION_MAX}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={core.description.placeholder}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={describedBy("description")}
              className={textareaClass(errors.description)}
            />
            <Hint id="description-hint">{core.description.hint}</Hint>
            <FieldError id="description-error" message={errors.description} />
          </div>
        </Step>

        {/* Step 3: extra questions the Admin added (only when there are any) */}
        {customFields.length > 0 && (
          <Step number="3" title="A few more details">
            <div className="grid gap-5 sm:grid-cols-2">
              {customFields.map((field) => (
                <div key={field.id} className={field.type === "textarea" ? "sm:col-span-2" : ""}>
                  <CustomField
                    field={field}
                    value={custom[field.id] || ""}
                    onChange={(value) => setCustom((c) => ({ ...c, [field.id]: value }))}
                    error={errors[`custom_${field.id}`]}
                  />
                </div>
              ))}
            </div>
          </Step>
        )}
      </div>

      {/* Right card: photo + submit */}
      <div className={`flex flex-col lg:sticky lg:top-24 ${cardClass}`}>
        {/* Step 3: photo */}
        <Step number={customFields.length > 0 ? "4" : "3"} title={core.photo.label} hint={core.photo.hint}>
          {previewUrl ? (
            <div className="glass-inset overflow-hidden rounded-xl">
              <img src={previewUrl} alt="Preview of the selected photo" className="mx-auto max-h-64 w-auto object-contain" />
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
              className={`flex min-h-56 flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-600 ${
                errors.photo ? "border-crimson-300 bg-crimson-50/50" : "border-slate-300 bg-white/40 hover:border-brand-400 hover:bg-white/70"
              }`}
            >
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
                  <path d="M3 8a2 2 0 012-2h2l2-2h6l2 2h2a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
              </span>
              <span className="text-[15px] font-semibold text-slate-900">
                Take or choose a photo {photoRequired ? <Required /> : <span className="font-normal text-slate-500">(optional)</span>}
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

        <div className="border-t border-slate-900/[0.06] px-5 pt-5 pb-6 sm:px-7">
          <SubmitButton loading={loading} loadingText="Submitting..." variant="accent" className="min-h-12 w-full text-[15px] sm:min-h-12">
            {preview ? "Submit report (preview)" : "Submit report"}
          </SubmitButton>
          <p className="mt-2 text-center text-xs text-slate-500">
            <span className="text-crimson-600">*</span> Required
          </p>

          <p className="mt-5 text-xs font-semibold tracking-wide text-slate-500 uppercase">What happens next</p>
          <ol className="mt-2.5 space-y-2">
            {NEXT_STEPS.map((text, i) => (
              <li key={text} className="flex gap-2.5 text-sm text-slate-600">
                <span className="tabular flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/80 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-900/10">
                  {i + 1}
                </span>
                {text}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </form>
  );
}
