// Shared values used by both the pages and the API routes.

export const ROLES = {
  REPORTER: "reporter",
  IT_SUPPORT: "it_support",
  ADMIN: "admin",
};

// Every role, in the order they are listed in pickers.
export const ROLE_LIST = [ROLES.REPORTER, ROLES.IT_SUPPORT, ROLES.ADMIN];

// Staff can see every report and update its status. Admin can do
// everything IT Support can, plus manage users, the report form and the audit log.
export const STAFF_ROLES = [ROLES.IT_SUPPORT, ROLES.ADMIN];

// Friendly names for each role (shown in the navbar).
export const ROLE_LABELS = {
  [ROLES.REPORTER]: "Reporter",
  [ROLES.IT_SUPPORT]: "IT Support",
  [ROLES.ADMIN]: "Admin",
};

// sessionStorage key: sign-up saves the new email here so the login page can fill it in.
export const REGISTERED_EMAIL_KEY = "labfix:registered-email";

// Where each role goes after logging in. "/" shows a different Home for each role.
export const ROLE_HOME = {
  [ROLES.REPORTER]: "/",
  [ROLES.IT_SUPPORT]: "/",
  [ROLES.ADMIN]: "/",
};

export const STATUSES = {
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  RESOLVED: "Resolved",
};

// Status order: Pending -> In Progress -> Resolved
export const STATUS_LIST = [STATUSES.PENDING, STATUSES.IN_PROGRESS, STATUSES.RESOLVED];

// The default issue types. The Admin can change the list on /admin/report-form
// (see lib/report-form.js); these are only the starting values.
export const ISSUE_TYPES = [
  "No display",
  "Won't turn on / won't boot",
  "No internet connection",
  "Keyboard or mouse problem",
  "Slow or freezing",
  "Software problem",
  "Other",
];

// Report form limits
export const PC_NUMBER_PATTERN = /^[A-Za-z0-9-]{1,10}$/;
export const DESCRIPTION_MIN = 10;
export const DESCRIPTION_MAX = 500;
export const REMARKS_MAX = 300;

// Photo upload limits
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Session settings
export const SESSION_COOKIE = "labfix_session";
export const SESSION_MAX_AGE = 8 * 60 * 60; // 8 hours, in seconds

// Login rate limit: 5 attempts per 15 minutes
export const LOGIN_MAX_ATTEMPTS = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;

// Dates are shown in the university's local time zone.
export const TIME_ZONE = "Asia/Manila";

// Sign-up form limits
export const NAME_MIN = 2;
export const NAME_MAX = 100;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

// Sign-up rate limit: 5 new accounts per hour from one IP
export const REGISTER_MAX_ATTEMPTS = 5;
export const REGISTER_WINDOW_MS = 60 * 60 * 1000;

// ---------- Audit log ----------

// Every kind of event the audit log records, with the label shown on /admin/audit.
export const AUDIT_ACTIONS = {
  REPORT_SUBMITTED: "report.submitted",
  REPORT_STATUS: "report.status_changed",
  LOGIN: "auth.login",
  LOGIN_FAILED: "auth.login_failed",
  SIGNED_UP: "user.signed_up",
  USER_CREATED: "user.created",
  USER_ROLE: "user.role_changed",
  USER_DEACTIVATED: "user.deactivated",
  USER_REACTIVATED: "user.reactivated",
  USER_PASSWORD: "user.password_reset",
  FORM_UPDATED: "form.updated",
  LAB_CREATED: "lab.created",
  LAB_UPDATED: "lab.updated",
};

export const AUDIT_LABELS = {
  [AUDIT_ACTIONS.REPORT_SUBMITTED]: "Report submitted",
  [AUDIT_ACTIONS.REPORT_STATUS]: "Status changed",
  [AUDIT_ACTIONS.LOGIN]: "Logged in",
  [AUDIT_ACTIONS.LOGIN_FAILED]: "Failed login",
  [AUDIT_ACTIONS.SIGNED_UP]: "Signed up",
  [AUDIT_ACTIONS.USER_CREATED]: "Account created",
  [AUDIT_ACTIONS.USER_ROLE]: "Role changed",
  [AUDIT_ACTIONS.USER_DEACTIVATED]: "Account deactivated",
  [AUDIT_ACTIONS.USER_REACTIVATED]: "Account reactivated",
  [AUDIT_ACTIONS.USER_PASSWORD]: "Password reset",
  [AUDIT_ACTIONS.FORM_UPDATED]: "Report form changed",
  [AUDIT_ACTIONS.LAB_CREATED]: "Lab added",
  [AUDIT_ACTIONS.LAB_UPDATED]: "Lab changed",
};

// Lab names
export const LAB_NAME_MAX = 100;
export const LAB_BUILDING_MAX = 100;
