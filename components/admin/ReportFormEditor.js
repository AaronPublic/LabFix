"use client";
// The Admin's editor for the "Report an Issue" form.
//
// Form settings (field text, photo, issue types, custom fields) are edited as
// a DRAFT and saved together with "Save changes" (PUT /api/admin/report-form).
// Labs are real rows in the database, so each lab change is saved right away
// (/api/admin/labs).
//
// The Preview tab shows the real ReportForm with the draft, so the Admin
// sees exactly what reporters will see before saving.
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  CORE_FIELD_NAMES,
  CORE_FIELDS,
  coreTextKeys,
  CUSTOM_FIELD_TYPES,
  FORM_LIMITS,
  newId,
} from "@/lib/report-form";
import { buttonClass, cardClass, inputClass, labelClass, textareaClass } from "@/lib/ui";
import Alert from "../Alert";
import Modal from "../Modal";
import ReportForm from "../ReportForm";
import Spinner from "../Spinner";

const TEXT_LABELS = { label: "Label", hint: "Help text", placeholder: "Placeholder" };

async function send(url, method, body) {
  try {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, data };
  } catch {
    return { ok: false, data: { error: "Cannot reach the server. Check your connection and try again." } };
  }
}

// Move item i of a list up (-1) or down (+1).
function move(list, i, dir) {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

function Section({ title, hint, action, children }) {
  return (
    <section className={cardClass}>
      <div className="flex flex-col gap-2 border-b border-slate-900/[0.06] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold tracking-tight text-slate-900">{title}</h2>
          {hint && <p className="mt-0.5 text-sm text-slate-500">{hint}</p>}
        </div>
        {action}
      </div>
      <div className="px-5 py-4">{children}</div>
    </section>
  );
}

function IconButton({ label, onClick, disabled, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 ring-1 ring-slate-900/10 ring-inset hover:bg-white hover:text-slate-900 disabled:opacity-30"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}
const UP = <path d="M18 15l-6-6-6 6" />;
const DOWN = <path d="M6 9l6 6 6-6" />;

function SmallButton({ onClick, children, tone = "default", disabled }) {
  const tones = {
    default: "text-slate-700 hover:bg-white",
    danger: "text-crimson-700 hover:bg-crimson-50",
    brand: "text-brand-700 hover:bg-brand-50",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-9 items-center rounded-lg px-3 text-xs font-semibold ring-1 ring-slate-900/10 ring-inset disabled:opacity-40 ${tones[tone]}`}
    >
      {children}
    </button>
  );
}

// ---------- Custom field dialog ----------

function FieldDialog({ open, field, onClose, onSave }) {
  const [draft, setDraft] = useState(field);
  const [optionsText, setOptionsText] = useState((field?.options || []).join("\n"));
  const [error, setError] = useState("");
  const set = (key) => (value) => setDraft((d) => ({ ...d, [key]: value }));

  function save(event) {
    event.preventDefault();
    const label = draft.label.trim();
    const options = optionsText
      .split("\n")
      .map((o) => o.trim())
      .filter(Boolean);
    if (!label) return setError("Give the field a label.");
    if (draft.type === "select" && options.length === 0) return setError("Add at least one option (one per line).");
    if (options.length > FORM_LIMITS.options) return setError(`Use at most ${FORM_LIMITS.options} options.`);
    onSave({ ...draft, label, options: draft.type === "select" ? [...new Set(options)] : [] });
  }

  if (!field) return null;
  const usesPlaceholder = draft.type === "text" || draft.type === "textarea";

  return (
    <Modal open={open} onClose={onClose} title={field.isNew ? "Add a field" : `Edit field: ${field.label}`} size="lg">
      <form onSubmit={save} noValidate className="space-y-4">
        <Alert type="error">{error}</Alert>
        <div>
          <label htmlFor="field-type" className={labelClass}>
            Type
          </label>
          <select id="field-type" value={draft.type} onChange={(e) => set("type")(e.target.value)} className={inputClass()}>
            {Object.entries(CUSTOM_FIELD_TYPES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="field-label" className={labelClass}>
            Label
          </label>
          <input
            id="field-label"
            value={draft.label}
            maxLength={FORM_LIMITS.label}
            onChange={(e) => set("label")(e.target.value)}
            placeholder="e.g. Class / section"
            className={inputClass()}
          />
        </div>
        <div>
          <label htmlFor="field-hint" className={labelClass}>
            Help text <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <input id="field-hint" value={draft.hint} maxLength={FORM_LIMITS.hint} onChange={(e) => set("hint")(e.target.value)} className={inputClass()} />
        </div>
        {usesPlaceholder && (
          <div>
            <label htmlFor="field-placeholder" className={labelClass}>
              Placeholder <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <input
              id="field-placeholder"
              value={draft.placeholder}
              maxLength={FORM_LIMITS.placeholder}
              onChange={(e) => set("placeholder")(e.target.value)}
              className={inputClass()}
            />
          </div>
        )}
        {draft.type === "select" && (
          <div>
            <label htmlFor="field-options" className={labelClass}>
              Options <span className="font-normal text-slate-500">(one per line)</span>
            </label>
            <textarea id="field-options" rows={4} value={optionsText} onChange={(e) => setOptionsText(e.target.value)} className={textareaClass()} />
          </div>
        )}
        <label className="flex items-center gap-2.5 text-sm font-medium text-slate-900">
          <input type="checkbox" checked={draft.required} onChange={(e) => set("required")(e.target.checked)} className="h-4 w-4 accent-brand-700" />
          Required
        </label>
        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className={buttonClass("secondary", "w-full sm:w-auto")}>
            Cancel
          </button>
          <button type="submit" className={buttonClass("primary", "w-full sm:w-auto")}>
            {field.isNew ? "Add field" : "Done"}
          </button>
        </div>
        <p className="text-xs text-slate-500">Changes are kept in your draft until you press Save changes.</p>
      </form>
    </Modal>
  );
}

// ---------- Labs (saved right away) ----------

function LabsEditor({ labs }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(null); // { lab?: lab } to add or edit
  const [values, setValues] = useState({ name: "", building: "" });
  const [fieldErrors, setFieldErrors] = useState({});

  async function patch(lab, body, key) {
    setBusy(key);
    setError("");
    const { ok, data } = await send(`/api/admin/labs/${encodeURIComponent(lab.id)}`, "PATCH", body);
    setBusy("");
    if (!ok) setError(data.error || "Could not save the lab.");
    else router.refresh();
    return ok;
  }

  async function reorder(i, dir) {
    const next = move(labs, i, dir);
    if (next === labs) return;
    // Give every lab its new position (1, 2, 3...), one request each.
    setBusy(`move-${labs[i].id}`);
    for (const [index, lab] of next.entries()) {
      if (lab.sortOrder !== index + 1) {
        const { ok, data } = await send(`/api/admin/labs/${encodeURIComponent(lab.id)}`, "PATCH", { sortOrder: index + 1 });
        if (!ok) {
          setError(data.error || "Could not reorder the labs.");
          break;
        }
      }
    }
    setBusy("");
    router.refresh();
  }

  function openDialog(lab) {
    setDialog({ lab });
    setValues({ name: lab?.name || "", building: lab?.building || "" });
    setFieldErrors({});
  }

  async function saveDialog(event) {
    event.preventDefault();
    setBusy("dialog");
    const lab = dialog.lab;
    const { ok, data } = lab
      ? await send(`/api/admin/labs/${encodeURIComponent(lab.id)}`, "PATCH", values)
      : await send("/api/admin/labs", "POST", values);
    setBusy("");
    if (!ok) {
      setFieldErrors(data.fields || { name: data.error || "Could not save the lab." });
      return;
    }
    setDialog(null);
    router.refresh();
  }

  return (
    <Section
      title="Labs"
      hint="Saved right away. Hidden labs disappear from the form but keep their old reports."
      action={
        <button type="button" onClick={() => openDialog(null)} className={buttonClass("secondary", "!min-h-9")}>
          Add lab
        </button>
      }
    >
      {error && (
        <div className="mb-3">
          <Alert type="error">{error}</Alert>
        </div>
      )}
      <ul className="space-y-2">
        {labs.map((lab, i) => (
          <li key={lab.id} className={`glass-inset flex flex-wrap items-center gap-3 rounded-xl px-3 py-2.5 ${lab.active ? "" : "opacity-60"}`}>
            <div className="flex gap-1">
              <IconButton label={`Move ${lab.name} up`} onClick={() => reorder(i, -1)} disabled={i === 0 || Boolean(busy)}>
                {UP}
              </IconButton>
              <IconButton label={`Move ${lab.name} down`} onClick={() => reorder(i, 1)} disabled={i === labs.length - 1 || Boolean(busy)}>
                {DOWN}
              </IconButton>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">
                {lab.name} {!lab.active && <span className="ml-1 text-xs font-medium text-slate-500">(hidden)</span>}
              </p>
              <p className="truncate text-xs text-slate-500">{lab.building}</p>
            </div>
            <div className="flex gap-1.5">
              <SmallButton onClick={() => openDialog(lab)} disabled={Boolean(busy)}>
                Edit
              </SmallButton>
              <SmallButton
                tone={lab.active ? "danger" : "brand"}
                onClick={() => patch(lab, { active: !lab.active }, `active-${lab.id}`)}
                disabled={Boolean(busy)}
              >
                {busy === `active-${lab.id}` && <Spinner />}
                {lab.active ? "Hide" : "Show"}
              </SmallButton>
            </div>
          </li>
        ))}
      </ul>

      <Modal open={Boolean(dialog)} onClose={() => setDialog(null)} busy={busy === "dialog"} title={dialog?.lab ? `Edit ${dialog.lab.name}` : "Add a lab"}>
        <form onSubmit={saveDialog} noValidate className="space-y-4">
          <div>
            <label htmlFor="lab-name" className={labelClass}>
              Lab name
            </label>
            <input
              id="lab-name"
              value={values.name}
              maxLength={100}
              onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
              placeholder="e.g. Computer Lab 5"
              aria-invalid={Boolean(fieldErrors.name)}
              className={inputClass(fieldErrors.name)}
            />
            {fieldErrors.name && <p className="mt-1.5 text-sm text-crimson-700">{fieldErrors.name}</p>}
          </div>
          <div>
            <label htmlFor="lab-building" className={labelClass}>
              Building and floor
            </label>
            <input
              id="lab-building"
              value={values.building}
              maxLength={100}
              onChange={(e) => setValues((v) => ({ ...v, building: e.target.value }))}
              placeholder="e.g. Main Building, 3F"
              aria-invalid={Boolean(fieldErrors.building)}
              className={inputClass(fieldErrors.building)}
            />
            {fieldErrors.building && <p className="mt-1.5 text-sm text-crimson-700">{fieldErrors.building}</p>}
          </div>
          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setDialog(null)} disabled={busy === "dialog"} className={buttonClass("secondary", "w-full sm:w-auto")}>
              Cancel
            </button>
            <button type="submit" disabled={busy === "dialog"} className={buttonClass("primary", "w-full sm:w-auto")}>
              {busy === "dialog" && <Spinner />}
              {dialog?.lab ? "Save lab" : "Add lab"}
            </button>
          </div>
        </form>
      </Modal>
    </Section>
  );
}

// ---------- The editor ----------

export default function ReportFormEditor({ initialConfig, labs }) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialConfig);
  const [draft, setDraft] = useState(initialConfig);
  const [tab, setTab] = useState("edit");
  const [editing, setEditing] = useState(null); // custom field being edited
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState([]);
  const [notice, setNotice] = useState("");

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);
  const update = (fn) => {
    setNotice("");
    setDraft((d) => fn(structuredClone(d)));
  };

  async function save() {
    setSaving(true);
    setErrors([]);
    const { ok, data } = await send("/api/admin/report-form", "PUT", { config: draft });
    setSaving(false);
    if (!ok) {
      setErrors(data.errors || [data.error || "Could not save the form."]);
      return;
    }
    setSaved(data.config);
    setDraft(data.config);
    setNotice(data.changed ? "Saved. Reporters see the new form now." : "No changes to save.");
    router.refresh();
  }

  const activeTypes = draft.issueTypes.filter((t) => t.active).length;

  return (
    <div className="pb-24">
      {/* Edit / Preview tabs */}
      <div role="tablist" aria-label="Editor view" className="glass mb-4 inline-flex gap-1 rounded-xl p-1">
        {[
          ["edit", "Edit"],
          ["preview", "Preview"],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`min-h-9 rounded-lg px-4 text-sm font-medium ${tab === value ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-white/70"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {errors.length > 0 && (
        <div className="mb-4">
          <Alert type="error">
            <ul className="list-disc space-y-0.5 pl-4">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </Alert>
        </div>
      )}
      {notice && (
        <div className="mb-4">
          <Alert type="success">{notice}</Alert>
        </div>
      )}

      {tab === "preview" ? (
        <div>
          <p className="mb-3 text-sm text-slate-600">This is the form with your {dirty ? "unsaved " : ""}changes. You can fill it in to try it, but it can't be sent.</p>
          <ReportForm key={JSON.stringify(draft)} labs={labs.filter((l) => l.active)} config={draft} preview />
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            {/* Core field text */}
            <Section title="Field text" hint="The five standard fields always stay on the form. You can change what they say.">
              <div className="space-y-5">
                {CORE_FIELDS.map((field) => (
                  <fieldset key={field} className="glass-inset rounded-xl p-3.5">
                    <legend className="sr-only">{CORE_FIELD_NAMES[field]}</legend>
                    <p className="mb-2.5 text-sm font-semibold text-slate-900" aria-hidden="true">
                      {CORE_FIELD_NAMES[field]}
                      {field === "photo" && <span className="font-normal text-slate-500"> · the label is the step title</span>}
                    </p>
                    <div className="space-y-2.5">
                      {coreTextKeys(field).map((key) => (
                        <div key={key}>
                          <label htmlFor={`core-${field}-${key}`} className="mb-1 block text-xs font-medium text-slate-600">
                            {TEXT_LABELS[key]}
                          </label>
                          <input
                            id={`core-${field}-${key}`}
                            value={draft.core[field][key]}
                            maxLength={FORM_LIMITS[key]}
                            onChange={(e) =>
                              update((d) => {
                                d.core[field][key] = e.target.value;
                                return d;
                              })
                            }
                            className={inputClass(key === "label" && !draft.core[field][key].trim())}
                          />
                        </div>
                      ))}
                    </div>
                  </fieldset>
                ))}
                <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5">
                  <input
                    type="checkbox"
                    checked={draft.photoRequired}
                    onChange={(e) =>
                      update((d) => {
                        d.photoRequired = e.target.checked;
                        return d;
                      })
                    }
                    className="mt-0.5 h-4 w-4 accent-brand-700"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-slate-900">Photo is required</span>
                    <span className="block text-xs text-slate-500">Turn off to let reporters send a report without a photo.</span>
                  </span>
                </label>
              </div>
            </Section>
          </div>

          <div className="space-y-4">
            {/* Issue types */}
            <Section
              title="Issue types"
              hint="The cards reporters pick from. Old reports keep the name they were sent with."
              action={
                <button
                  type="button"
                  disabled={draft.issueTypes.length >= FORM_LIMITS.issueTypes}
                  onClick={() =>
                    update((d) => {
                      d.issueTypes.push({ id: newId("type"), name: "", active: true });
                      return d;
                    })
                  }
                  className={buttonClass("secondary", "!min-h-9")}
                >
                  Add issue type
                </button>
              }
            >
              <ul className="space-y-2">
                {draft.issueTypes.map((type, i) => (
                  <li key={type.id} className={`flex items-center gap-2 ${type.active ? "" : "opacity-60"}`}>
                    <div className="flex gap-1">
                      <IconButton label="Move up" onClick={() => update((d) => ({ ...d, issueTypes: move(d.issueTypes, i, -1) }))} disabled={i === 0}>
                        {UP}
                      </IconButton>
                      <IconButton
                        label="Move down"
                        onClick={() => update((d) => ({ ...d, issueTypes: move(d.issueTypes, i, 1) }))}
                        disabled={i === draft.issueTypes.length - 1}
                      >
                        {DOWN}
                      </IconButton>
                    </div>
                    <label htmlFor={`type-${type.id}`} className="sr-only">
                      Issue type name
                    </label>
                    <input
                      id={`type-${type.id}`}
                      value={type.name}
                      maxLength={FORM_LIMITS.issueTypeName}
                      placeholder="Issue type name"
                      onChange={(e) =>
                        update((d) => {
                          d.issueTypes[i].name = e.target.value;
                          return d;
                        })
                      }
                      className={`${inputClass(!type.name.trim())} flex-1`}
                    />
                    <SmallButton
                      tone={type.active ? "danger" : "brand"}
                      disabled={type.active && activeTypes <= 1}
                      onClick={() =>
                        update((d) => {
                          d.issueTypes[i].active = !d.issueTypes[i].active;
                          return d;
                        })
                      }
                    >
                      {type.active ? "Hide" : "Show"}
                    </SmallButton>
                  </li>
                ))}
              </ul>
            </Section>

            {/* Custom fields */}
            <Section
              title="Extra fields"
              hint="Your own questions, shown as a step after the description. IT Support sees the answers on each report."
              action={
                <button
                  type="button"
                  disabled={draft.customFields.length >= FORM_LIMITS.customFields}
                  onClick={() =>
                    setEditing({ id: newId("field"), type: "text", label: "", hint: "", placeholder: "", required: false, options: [], active: true, isNew: true })
                  }
                  className={buttonClass("secondary", "!min-h-9")}
                >
                  Add field
                </button>
              }
            >
              {draft.customFields.length === 0 ? (
                <p className="text-sm text-slate-500">No extra fields yet. Reporters see only the standard fields.</p>
              ) : (
                <ul className="space-y-2">
                  {draft.customFields.map((field, i) => (
                    <li key={field.id} className={`glass-inset flex flex-wrap items-center gap-3 rounded-xl px-3 py-2.5 ${field.active ? "" : "opacity-60"}`}>
                      <div className="flex gap-1">
                        <IconButton label={`Move ${field.label} up`} onClick={() => update((d) => ({ ...d, customFields: move(d.customFields, i, -1) }))} disabled={i === 0}>
                          {UP}
                        </IconButton>
                        <IconButton
                          label={`Move ${field.label} down`}
                          onClick={() => update((d) => ({ ...d, customFields: move(d.customFields, i, 1) }))}
                          disabled={i === draft.customFields.length - 1}
                        >
                          {DOWN}
                        </IconButton>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {field.label}
                          {!field.active && <span className="ml-1 text-xs font-medium text-slate-500">(removed)</span>}
                        </p>
                        <p className="text-xs text-slate-500">
                          {CUSTOM_FIELD_TYPES[field.type]} · {field.required ? "required" : "optional"}
                          {field.type === "select" && ` · ${field.options.length} option${field.options.length === 1 ? "" : "s"}`}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <SmallButton onClick={() => setEditing({ ...field })}>Edit</SmallButton>
                        <SmallButton
                          tone={field.active ? "danger" : "brand"}
                          onClick={() =>
                            update((d) => {
                              d.customFields[i].active = !d.customFields[i].active;
                              return d;
                            })
                          }
                        >
                          {field.active ? "Remove" : "Restore"}
                        </SmallButton>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <LabsEditor labs={labs} />
          </div>
        </div>
      )}

      <FieldDialog
        key={editing?.id || "none"}
        open={Boolean(editing)}
        field={editing}
        onClose={() => setEditing(null)}
        onSave={(field) => {
          const { isNew, ...clean } = field;
          update((d) => {
            const i = d.customFields.findIndex((f) => f.id === clean.id);
            if (i === -1) d.customFields.push(clean);
            else d.customFields[i] = clean;
            return d;
          });
          setEditing(null);
        }}
      />

      {/* Save bar: stays at the bottom of the screen while there are unsaved changes */}
      {dirty && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/70 bg-white/85 px-4 py-3 shadow-[0_-8px_24px_-12px_rgb(15_23_42/0.25)] backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium text-slate-700">You have unsaved changes to the form.</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setDraft(saved);
                  setErrors([]);
                }}
                disabled={saving}
                className={buttonClass("secondary", "flex-1 sm:flex-none")}
              >
                Discard
              </button>
              <button type="button" onClick={save} disabled={saving} aria-busy={saving} className={buttonClass("accent", "flex-1 sm:flex-none")}>
                {saving && <Spinner />}
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
