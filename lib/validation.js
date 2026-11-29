// =============================================================
// lib/validation.js: check ALL user input on the server.
// Never trust the browser: someone can skip the form and send
// any data they want straight to the API.
// Each function returns { ok, errors, data }.
//   errors = { fieldName: "message" }
//   data   = the cleaned-up values (only use these after ok is true)
// =============================================================
import {
  ALLOWED_PHOTO_TYPES,
  DESCRIPTION_MAX,
  DESCRIPTION_MIN,
  LAB_BUILDING_MAX,
  LAB_NAME_MAX,
  MAX_PHOTO_BYTES,
  NAME_MAX,
  NAME_MIN,
  PC_NUMBER_PATTERN,
  REMARKS_MAX,
  ROLE_LIST,
  STATUS_LIST,
} from "./constants";
import { getLabById } from "./data";
import { passwordError } from "./password-rules";
import { validateCustomAnswers } from "./report-form";

export { validateReportFormConfig } from "./report-form";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Turn any value into a trimmed string ("" if it is not a string).
function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function result(errors, data) {
  return { ok: Object.keys(errors).length === 0, errors, data };
}

export function validateLogin(input) {
  const email = text(input?.email).toLowerCase();
  const password = typeof input?.password === "string" ? input.password : "";
  const errors = {};

  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (!password || password.length > 200) {
    errors.password = "Enter your password.";
  }
  return result(errors, { email, password });
}

// Email domains allowed to sign up, from ALLOWED_EMAIL_DOMAINS ("ua.edu.ph,other.edu").
// An empty list means any domain (fine on your laptop, not in production).
export function getAllowedDomains() {
  return (process.env.ALLOWED_EMAIL_DOMAINS || "")
    .split(",")
    .map((domain) => domain.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean);
}

// "juan@ua.edu.ph" and "juan@student.ua.edu.ph" both match "ua.edu.ph".
function isAllowedDomain(email, domains) {
  if (domains.length === 0) return true;
  const domain = email.split("@").pop();
  return domains.some((allowed) => domain === allowed || domain.endsWith(`.${allowed}`));
}

// Collapse repeated spaces: "Juan   Dela Cruz" -> "Juan Dela Cruz"
const cleanName = (value) => text(value).replace(/\s+/g, " ");
const isValidName = (name) => name.length >= NAME_MIN && name.length <= NAME_MAX && /^[\p{L}][\p{L}\p{M} .'-]*$/u.test(name);
const isValidEmail = (email) => Boolean(email) && email.length <= 254 && EMAIL_PATTERN.test(email);

export function validateRegistration(input) {
  const name = cleanName(input?.name);
  const email = text(input?.email).toLowerCase();
  // Passwords are NOT trimmed: spaces are allowed and count.
  const password = typeof input?.password === "string" ? input.password : "";
  const errors = {};

  if (!isValidName(name)) {
    errors.name = "Enter your full name (letters, spaces, . ' - only).";
  }

  const domains = getAllowedDomains();
  if (!isValidEmail(email)) {
    errors.email = "Enter a valid email address.";
  } else if (!isAllowedDomain(email, domains)) {
    errors.email = `Use your university email (@${domains[0]}).`;
  }

  const passwordProblem = passwordError(password, { name, email });
  if (passwordProblem) errors.password = passwordProblem;

  return result(errors, { name, email, password });
}

// Admin "New account". Same rules as sign-up, plus a role, but any email
// domain is allowed (IT staff may use a different address).
export function validateAdminUser(input) {
  const name = cleanName(input?.name);
  const email = text(input?.email).toLowerCase();
  const role = text(input?.role);
  const password = typeof input?.password === "string" ? input.password : "";
  const errors = {};

  if (!isValidName(name)) errors.name = "Enter the full name (letters, spaces, . ' - only).";
  if (!isValidEmail(email)) errors.email = "Enter a valid email address.";
  if (!ROLE_LIST.includes(role)) errors.role = "Choose a role.";
  const passwordProblem = passwordError(password, { name, email });
  if (passwordProblem) errors.password = passwordProblem;

  return result(errors, { name, email, role, password });
}

// Admin "Reset password". details = the user, so the password can't be their name or email.
export function validateNewPassword(input, details) {
  const password = typeof input?.password === "string" ? input.password : "";
  const problem = passwordError(password, { name: details.name, email: details.email });
  return result(problem ? { password: problem } : {}, { password });
}

// Admin "Change role" / "Deactivate". Exactly one change per request.
export function validateUserChange(input) {
  const errors = {};
  const data = {};
  if (input?.role !== undefined) {
    if (!ROLE_LIST.includes(input.role)) errors.role = "Choose a role.";
    else data.role = input.role;
  }
  if (input?.active !== undefined) {
    if (typeof input.active !== "boolean") errors.active = "Invalid value.";
    else data.active = input.active;
  }
  if (Object.keys(data).length + Object.keys(errors).length === 0) errors.form = "Nothing to change.";
  return result(errors, data);
}

// Admin lab editor. partial = true for edits (only the fields that are sent).
export function validateLab(input, { partial = false } = {}) {
  const errors = {};
  const data = {};

  if (!partial || input?.name !== undefined) {
    const name = cleanName(input?.name);
    if (!name || name.length > LAB_NAME_MAX) errors.name = `Enter the lab name (up to ${LAB_NAME_MAX} characters).`;
    data.name = name;
  }
  if (!partial || input?.building !== undefined) {
    const building = cleanName(input?.building);
    if (!building || building.length > LAB_BUILDING_MAX) errors.building = `Enter the building and floor (up to ${LAB_BUILDING_MAX} characters).`;
    data.building = building;
  }
  if (partial && input?.active !== undefined) {
    if (typeof input.active !== "boolean") errors.active = "Invalid value.";
    data.active = input.active;
  }
  if (partial && input?.sortOrder !== undefined) {
    if (!Number.isInteger(input.sortOrder) || input.sortOrder < 0 || input.sortOrder > 9999) errors.sortOrder = "Invalid order.";
    data.sortOrder = input.sortOrder;
  }
  return result(errors, data);
}

// config = the report form settings (getReportFormConfig in lib/data.js).
// input.custom = { [fieldId]: string } answers to the Admin's custom fields.
export async function validateReport(input, config) {
  const labId = text(input.labId);
  const pcNumber = text(input.pcNumber).toUpperCase();
  const issueType = text(input.issueType);
  const description = text(input.description);
  const errors = {};

  const lab = labId ? await getLabById(labId) : null;
  if (!lab || !lab.active) {
    errors.labId = "Please choose a lab.";
  }
  if (!PC_NUMBER_PATTERN.test(pcNumber)) {
    errors.pcNumber = "Use letters, numbers, and dashes only (max 10), e.g. PC-12.";
  }
  // Only issue types the Admin has left on the form.
  if (!config.issueTypes.some((t) => t.active && t.name === issueType)) {
    errors.issueType = "Please choose an issue type.";
  }
  if (description.length < DESCRIPTION_MIN || description.length > DESCRIPTION_MAX) {
    errors.description = `Description must be ${DESCRIPTION_MIN} to ${DESCRIPTION_MAX} characters.`;
  }

  const custom = validateCustomAnswers(config, input.custom);
  Object.assign(errors, custom.errors);

  return result(errors, { labId, pcNumber, issueType, description, customAnswers: custom.data });
}

// Check the first bytes of the file ("magic bytes") to find its REAL type.
// The file name and the browser's content type can both be faked.
function detectImageType(bytes) {
  const startsWith = (sig, offset = 0) => sig.every((b, i) => bytes[offset + i] === b);

  if (startsWith([0xff, 0xd8, 0xff])) return { mime: "image/jpeg", ext: "jpg" };
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: "image/png", ext: "png" };
  // WEBP = "RIFF" + 4 size bytes + "WEBP"
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

// file = a File from request.formData()
// required: false when the Admin made the photo optional. Then "no file"
// is fine (data is null), but a file that IS sent must still be a real image.
export async function validatePhoto(file, { required = true } = {}) {
  const fail = (message) => result({ photo: message }, null);

  if (!file || typeof file === "string" || file.size === 0) {
    return required ? fail("Please attach a photo of the problem.") : result({}, null);
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return fail("Photo is too large. The maximum size is 5 MB.");
  }
  if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
    return fail("Only JPEG, PNG, or WEBP photos are allowed.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectImageType(buffer);
  if (!detected) {
    return fail("This file is not a real JPEG, PNG, or WEBP image.");
  }
  return result({}, { buffer, contentType: detected.mime, ext: detected.ext });
}

export function validateStatusUpdate(input) {
  const status = text(input?.status);
  const remarks = text(input?.remarks);
  const errors = {};

  if (!STATUS_LIST.includes(status)) {
    errors.status = "Please choose a valid status.";
  }
  if (remarks.length > REMARKS_MAX) {
    errors.remarks = `Remarks must be ${REMARKS_MAX} characters or less.`;
  }
  return result(errors, { status, remarks });
}
