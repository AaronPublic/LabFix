// =============================================================
// lib/report-form.js: the settings for the "Report an Issue" form.
//
// The Admin edits these on /admin/report-form. They are saved as one
// JSON value (settings table, key "report_form"). Until the Admin saves
// anything, DEFAULT_REPORT_FORM is used, which is the original form.
//
// This file has no server-only imports, so the form, the editor and
// the server all use the same rules.
//
// Nothing is ever deleted: issue types and custom fields are hidden
// (active: false), so old reports still show what was chosen.
// =============================================================
import { ISSUE_TYPES } from "./constants";

export const CORE_FIELDS = ["labId", "pcNumber", "issueType", "description", "photo"];
export const CUSTOM_FIELD_TYPES = {
  text: "Short text",
  textarea: "Long text",
  select: "Dropdown",
  yesno: "Yes / No",
};

export const FORM_LIMITS = {
  label: 60,
  hint: 160,
  placeholder: 120,
  issueTypeName: 50,
  issueTypes: 20,
  customFields: 15,
  options: 20,
  optionText: 60,
  textAnswer: 300,
  textareaAnswer: 1000,
};

// Which text each core field shows. A field without a key here does not use that text.
const CORE_TEXT_KEYS = {
  labId: ["label", "hint", "placeholder"],
  pcNumber: ["label", "hint", "placeholder"],
  issueType: ["label", "hint"],
  description: ["label", "hint", "placeholder"],
  photo: ["label", "hint"],
};
export const coreTextKeys = (field) => CORE_TEXT_KEYS[field] || [];

export const CORE_FIELD_NAMES = {
  labId: "Lab",
  pcNumber: "PC number",
  issueType: "Issue type",
  description: "Description",
  photo: "Photo",
};

// Stable ids for the default issue types, so renaming one keeps its id.
const slug = (name) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30) || "type";

export const DEFAULT_REPORT_FORM = {
  core: {
    labId: { label: "Lab", hint: "Choose the lab and type the number on the PC's label.", placeholder: "Select a lab" },
    pcNumber: { label: "PC number", hint: "", placeholder: "e.g. PC-12" },
    issueType: { label: "Issue type", hint: "Pick the closest match, then describe what you saw." },
    description: {
      label: "Description",
      hint: "",
      placeholder: "What happened? For example: the monitor stays black even when the PC is on.",
    },
    photo: { label: "Add a photo", hint: "A clear photo helps IT Support fix it faster." },
  },
  photoRequired: true,
  issueTypes: ISSUE_TYPES.map((name) => ({ id: slug(name), name, active: true })),
  customFields: [],
};

// A random id for new issue types and custom fields (works in the browser and Node).
export function newId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

const str = (value, max) => (typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "");
const ID_PATTERN = /^[a-z0-9-]{1,40}$/;

// Fill in anything missing with the defaults and drop unknown keys.
// Used when READING a saved config, so a bad or old value never breaks the form.
export function normalizeReportForm(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const core = {};
  for (const field of CORE_FIELDS) {
    core[field] = {};
    for (const key of coreTextKeys(field)) {
      const saved = input.core?.[field]?.[key];
      core[field][key] = typeof saved === "string" ? saved : DEFAULT_REPORT_FORM.core[field][key];
    }
  }

  const issueTypes = Array.isArray(input.issueTypes)
    ? input.issueTypes
        .filter((t) => t && ID_PATTERN.test(t.id) && typeof t.name === "string" && t.name.trim())
        .map((t) => ({ id: t.id, name: t.name.trim(), active: t.active !== false }))
    : DEFAULT_REPORT_FORM.issueTypes;

  const customFields = Array.isArray(input.customFields)
    ? input.customFields
        .filter((f) => f && ID_PATTERN.test(f.id) && CUSTOM_FIELD_TYPES[f.type] && typeof f.label === "string" && f.label.trim())
        .map((f) => ({
          id: f.id,
          type: f.type,
          label: f.label.trim(),
          hint: typeof f.hint === "string" ? f.hint : "",
          placeholder: typeof f.placeholder === "string" ? f.placeholder : "",
          required: Boolean(f.required),
          options: f.type === "select" && Array.isArray(f.options) ? f.options.filter((o) => typeof o === "string" && o.trim()) : [],
          active: f.active !== false,
        }))
    : [];

  return {
    core,
    photoRequired: input.photoRequired !== false,
    issueTypes: issueTypes.length ? issueTypes : DEFAULT_REPORT_FORM.issueTypes,
    customFields,
  };
}

// Check a config the Admin wants to SAVE. Returns { ok, errors, data }.
// errors is a flat list of messages (the editor shows them at the top).
export function validateReportFormConfig(raw) {
  const errors = [];
  const input = raw && typeof raw === "object" ? raw : {};

  const core = {};
  for (const field of CORE_FIELDS) {
    core[field] = {};
    for (const key of coreTextKeys(field)) {
      const value = str(input.core?.[field]?.[key], FORM_LIMITS[key]);
      core[field][key] = value;
    }
    if (!core[field].label) errors.push(`${CORE_FIELD_NAMES[field]}: the label can't be empty.`);
  }

  const issueTypes = [];
  const typeNames = new Set();
  for (const t of Array.isArray(input.issueTypes) ? input.issueTypes : []) {
    const name = str(t?.name, FORM_LIMITS.issueTypeName);
    const id = ID_PATTERN.test(t?.id) ? t.id : newId("type");
    if (!name) {
      errors.push("Every issue type needs a name.");
      continue;
    }
    if (typeNames.has(name.toLowerCase())) errors.push(`The issue type "${name}" is listed twice.`);
    typeNames.add(name.toLowerCase());
    issueTypes.push({ id, name, active: t.active !== false });
  }
  if (issueTypes.length > FORM_LIMITS.issueTypes) errors.push(`Use at most ${FORM_LIMITS.issueTypes} issue types.`);
  if (!issueTypes.some((t) => t.active)) errors.push("Keep at least one issue type shown on the form.");

  const customFields = [];
  const fieldIds = new Set();
  for (const f of Array.isArray(input.customFields) ? input.customFields : []) {
    const type = CUSTOM_FIELD_TYPES[f?.type] ? f.type : null;
    const label = str(f?.label, FORM_LIMITS.label);
    const id = ID_PATTERN.test(f?.id) && !fieldIds.has(f.id) ? f.id : newId("field");
    fieldIds.add(id);
    if (!type) {
      errors.push("A custom field has an unknown type.");
      continue;
    }
    if (!label) {
      errors.push("Every custom field needs a label.");
      continue;
    }
    const options =
      type === "select"
        ? [...new Set((Array.isArray(f.options) ? f.options : []).map((o) => str(o, FORM_LIMITS.optionText)).filter(Boolean))]
        : [];
    if (type === "select" && options.length === 0) errors.push(`"${label}": a dropdown needs at least one option.`);
    if (options.length > FORM_LIMITS.options) errors.push(`"${label}": use at most ${FORM_LIMITS.options} options.`);
    customFields.push({
      id,
      type,
      label,
      hint: str(f.hint, FORM_LIMITS.hint),
      placeholder: type === "text" || type === "textarea" ? str(f.placeholder, FORM_LIMITS.placeholder) : "",
      required: Boolean(f.required),
      options,
      active: f.active !== false,
    });
  }
  if (customFields.length > FORM_LIMITS.customFields) errors.push(`Use at most ${FORM_LIMITS.customFields} custom fields.`);

  return {
    ok: errors.length === 0,
    errors: [...new Set(errors)],
    data: { core, photoRequired: input.photoRequired !== false, issueTypes, customFields },
  };
}

// Check the custom-field answers of a submitted report.
// answers = { [fieldId]: string }. Returns { errors, data } where data is the
// snapshot saved on the report: [{ fieldId, label, type, value }].
export function validateCustomAnswers(config, answers) {
  const errors = {};
  const data = [];
  for (const field of config.customFields.filter((f) => f.active)) {
    const key = `custom_${field.id}`;
    const raw = typeof answers?.[field.id] === "string" ? answers[field.id].trim() : "";
    let value = raw;

    if (field.type === "text" || field.type === "textarea") {
      const max = field.type === "text" ? FORM_LIMITS.textAnswer : FORM_LIMITS.textareaAnswer;
      if (raw.length > max) errors[key] = `Use ${max} characters or less.`;
    } else if (field.type === "select") {
      if (raw && !field.options.includes(raw)) errors[key] = "Choose one of the options.";
    } else if (field.type === "yesno") {
      if (raw && raw !== "yes" && raw !== "no") errors[key] = "Choose Yes or No.";
      value = raw === "yes" ? "Yes" : raw === "no" ? "No" : "";
    }
    if (field.required && !raw && !errors[key]) {
      errors[key] = field.type === "text" || field.type === "textarea" ? "This field is required." : "Please choose an option.";
    }
    if (value && !errors[key]) data.push({ fieldId: field.id, label: field.label, type: field.type, value });
  }
  return { errors, data };
}

// Short, human list of what changed between two configs (for the audit log).
export function describeFormChanges(before, after) {
  const changes = [];
  for (const field of CORE_FIELDS) {
    for (const key of coreTextKeys(field)) {
      if (before.core[field][key] !== after.core[field][key]) changes.push(`${CORE_FIELD_NAMES[field]} ${key}`);
    }
  }
  if (before.photoRequired !== after.photoRequired) changes.push(after.photoRequired ? "photo now required" : "photo now optional");

  const byId = (list) => new Map(list.map((x) => [x.id, x]));
  const diffList = (oldList, newList, noun, name) => {
    const oldMap = byId(oldList);
    for (const item of newList) {
      const old = oldMap.get(item.id);
      if (!old) changes.push(`added ${noun} "${name(item)}"`);
      else if (old.active && !item.active) changes.push(`removed ${noun} "${name(item)}"`);
      else if (!old.active && item.active) changes.push(`restored ${noun} "${name(item)}"`);
      else if (JSON.stringify(old) !== JSON.stringify(item)) changes.push(`edited ${noun} "${name(item)}"`);
    }
    const order = (list) => list.filter((x) => oldMap.has(x.id)).map((x) => x.id).join();
    if (order(oldList) !== order(newList.filter((x) => oldMap.has(x.id)))) changes.push(`reordered ${noun}s`);
  };
  diffList(before.issueTypes, after.issueTypes, "issue type", (t) => t.name);
  diffList(before.customFields, after.customFields, "field", (f) => f.label);
  return changes;
}
