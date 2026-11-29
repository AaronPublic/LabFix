// =============================================================
// lib/data-mock.js: MOCK data kept in memory.
//
// Used when DB_HOST is not set (your laptop, or the Part A deployment).
// It resets when the server restarts. lib/data-mysql.js has the same
// functions backed by RDS MySQL; lib/data.js picks one of the two.
// =============================================================
import crypto from "node:crypto";
import { AUDIT_ACTIONS, ROLES, STATUSES } from "./constants";
import { DEFAULT_REPORT_FORM, normalizeReportForm } from "./report-form";

// ---------- Mock data ----------

const labs = [
  { id: "lab-1", name: "Computer Lab 1", building: "Main Building, 2F", active: true, sortOrder: 1 },
  { id: "lab-2", name: "Computer Lab 2", building: "Main Building, 2F", active: true, sortOrder: 2 },
  { id: "lab-3", name: "Computer Lab 3", building: "Engineering Building, 3F", active: true, sortOrder: 3 },
  { id: "lab-4", name: "Computer Lab 4", building: "Engineering Building, 3F", active: true, sortOrder: 4 },
];

// Passwords are stored ONLY as scrypt "salt:hash" values (see lib/password.js).
// Demo passwords: Reporter123!, Support123! and Admin123!
const users = [
  {
    id: "u-1",
    name: "Juan Dela Cruz",
    email: "reporter@labfix.edu",
    role: "reporter",
    active: true,
    passwordChangedAt: null,
    createdAt: "2026-11-01T00:00:00.000Z",
    passwordHash:
      "c9cc945cb9f167c1c6785dcb69e41027:3483dce9216379fabf16eeef6f458fee36aa520fc47d7ae8c58af2dec5155fa56625aae5d9b18cd2761e622e517675e1487f5aea871da60e2fb916e09c7c82f0",
  },
  {
    id: "u-2",
    name: "Maria Santos",
    email: "itsupport@labfix.edu",
    role: "it_support",
    active: true,
    passwordChangedAt: null,
    createdAt: "2026-11-01T00:00:00.000Z",
    passwordHash:
      "5ad37bc8596b2eb89a6842bee0072ed8:0ecce96fd845662d42171bc47b13dbc9c66f76d80f8f1b329b36af4c8ac0eb639e3f0baecad08cc4f7d3176fc1d35cf3971e44658663cfa39d4cb97ea52e5874",
  },
  {
    id: "u-3",
    name: "Ana Reyes",
    email: "admin@labfix.edu",
    role: "admin",
    active: true,
    passwordChangedAt: null,
    createdAt: "2026-11-01T00:00:00.000Z",
    passwordHash:
      "ac0ecc61426b10a6284e27f4ed9d8952:5df4a4624f288bd8c160e265810ae3085d061d774fd21440fdad5fe03a62f2002850c578361c34c0a4f5d8ee0f787872759d521eaf949e97d7337b5b9a3fef3b",
  },
];

// Helper to build a sample report with its status history.
function sample(num, labId, pcNumber, issueType, description, status, createdAt, history) {
  return {
    id: formatReportId(num),
    labId,
    pcNumber,
    issueType,
    description,
    photoKey: `reports/sample-${num}.jpg`,
    customAnswers: [],
    status,
    reporterId: "u-1",
    reporterName: "Juan Dela Cruz",
    createdAt,
    updatedAt: history.length ? history[history.length - 1].at : createdAt,
    history: [
      { status: STATUSES.PENDING, at: createdAt, by: "Juan Dela Cruz", remarks: "Report submitted" },
      ...history,
    ],
  };
}

const sampleReports = [
  sample(1, "lab-1", "PC-03", "No display", "Monitor stays black even though the CPU is on. Tried another cable.", STATUSES.RESOLVED, "2026-11-17T01:15:00.000Z", [
    { status: STATUSES.IN_PROGRESS, at: "2026-11-17T03:00:00.000Z", by: "Maria Santos", remarks: "Checking the monitor and VGA cable." },
    { status: STATUSES.RESOLVED, at: "2026-11-17T05:30:00.000Z", by: "Maria Santos", remarks: "Replaced the faulty monitor." },
  ]),
  sample(2, "lab-2", "PC-12", "No internet connection", "Cannot open any website. The network icon shows no internet access.", STATUSES.IN_PROGRESS, "2026-11-19T02:40:00.000Z", [
    { status: STATUSES.IN_PROGRESS, at: "2026-11-19T06:10:00.000Z", by: "Maria Santos", remarks: "LAN port on the switch may be faulty." },
  ]),
  sample(3, "lab-3", "PC-07", "Keyboard or mouse problem", "Several keys on the keyboard (E, R, T) are not working.", STATUSES.PENDING, "2026-11-21T00:55:00.000Z", []),
  sample(4, "lab-1", "PC-20", "Won't turn on / won't boot", "PC does not turn on at all. No lights when pressing the power button.", STATUSES.PENDING, "2026-11-23T07:20:00.000Z", []),
  sample(5, "lab-4", "PC-15", "Software problem", "Visual Studio Code crashes every time we open a project folder.", STATUSES.IN_PROGRESS, "2026-11-22T04:05:00.000Z", [
    { status: STATUSES.IN_PROGRESS, at: "2026-11-22T08:45:00.000Z", by: "Maria Santos", remarks: "Reinstalling VS Code." },
  ]),
  sample(6, "lab-2", "PC-01", "Slow or freezing", "Instructor PC freezes for a few minutes when opening the browser.", STATUSES.RESOLVED, "2026-11-14T03:30:00.000Z", [
    { status: STATUSES.IN_PROGRESS, at: "2026-11-14T05:00:00.000Z", by: "Maria Santos", remarks: "Running disk and malware scan." },
    { status: STATUSES.RESOLVED, at: "2026-11-15T02:00:00.000Z", by: "Maria Santos", remarks: "Upgraded RAM to 8 GB. Running smoothly now." },
  ]),
];

// The audit log starts with the sample reports' history.
function historyAudit(reports) {
  const byName = new Map(users.map((u) => [u.name, u]));
  return reports.flatMap((r) =>
    r.history.map((h, i) => ({
      actorId: byName.get(h.by)?.id || null,
      actorName: h.by,
      actorRole: byName.get(h.by)?.role || null,
      action: i === 0 ? AUDIT_ACTIONS.REPORT_SUBMITTED : AUDIT_ACTIONS.REPORT_STATUS,
      targetType: "report",
      targetId: r.id,
      summary: i === 0 ? `Submitted ${r.id} (${r.pcNumber}, ${r.issueType})` : `Moved ${r.id} from ${r.history[i - 1].status} to ${h.status}`,
      details: i === 0 ? { status: h.status } : { from: r.history[i - 1].status, status: h.status, remarks: h.remarks },
      ip: null,
      at: h.at,
    }))
  );
}

// Keep the data on globalThis so every API route and page shares the SAME
// copy (and so it survives hot reloads in development).
// STORE_VERSION rebuilds the store once when this file changes shape.
const STORE_VERSION = 2;
if (globalThis.__labfix?.version !== STORE_VERSION) {
  const audit = historyAudit(sampleReports)
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((entry, i) => ({ id: i + 1, ...entry }));
  globalThis.__labfix = {
    version: STORE_VERSION,
    labs,
    users,
    reports: sampleReports,
    nextReportNumber: sampleReports.length + 1,
    audit,
    nextAuditId: audit.length + 1,
    settings: { report_form: null },
  };
}
const db = globalThis.__labfix;

// ---------- Helpers ----------

// 7 -> "LF-0007"
function formatReportId(num) {
  return `LF-${String(num).padStart(4, "0")}`;
}

// Add the lab name to a report so pages can show it easily.
function withLab(report) {
  const lab = db.labs.find((l) => l.id === report.labId);
  return { ...report, labName: lab ? lab.name : "Unknown lab" };
}

// Return a copy so callers cannot change the stored data by accident.
function copy(value) {
  return structuredClone(value);
}

// A user without the password hash (safe to send to pages).
function publicUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    active: u.active,
    passwordChangedAt: u.passwordChangedAt,
    createdAt: u.createdAt,
  };
}

const byLabOrder = (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name);

// ---------- Labs ----------

// Shown labs only, unless { includeHidden: true } (the Admin's lab editor).
export async function getLabs({ includeHidden = false } = {}) {
  return copy(db.labs.filter((l) => includeHidden || l.active).sort(byLabOrder));
}

// Any lab, shown or hidden (old reports still point at hidden labs).
export async function getLabById(id) {
  const lab = db.labs.find((l) => l.id === id);
  return lab ? copy(lab) : null;
}

// Returns { lab } or { conflict: "id" }.
export async function createLab({ id, name, building }) {
  if (db.labs.some((l) => l.id === id)) return { conflict: "id" };
  const lab = { id, name, building, active: true, sortOrder: Math.max(0, ...db.labs.map((l) => l.sortOrder)) + 1 };
  db.labs.push(lab);
  return { lab: copy(lab) };
}

// changes = { name?, building?, active?, sortOrder? }. Returns the lab, or null.
export async function updateLab(id, changes) {
  const lab = db.labs.find((l) => l.id === id);
  if (!lab) return null;
  for (const key of ["name", "building", "active", "sortOrder"]) {
    if (changes[key] !== undefined) lab[key] = changes[key];
  }
  return copy(lab);
}

// ---------- Reports ----------

// Filters are optional: { labId, status, reporterId }
export async function getReports(filters = {}) {
  const { labId, status, reporterId } = filters;
  return db.reports
    .filter((r) => !labId || r.labId === labId)
    .filter((r) => !status || r.status === status)
    .filter((r) => !reporterId || r.reporterId === reporterId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => copy(withLab(r)));
}

export async function getReportById(id) {
  const report = db.reports.find((r) => r.id === id);
  return report ? copy(withLab(report)) : null;
}

// Counts for the dashboard summary cards.
export async function getReportStats() {
  const count = (status) => db.reports.filter((r) => r.status === status).length;
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  return {
    total: db.reports.length,
    pending: count(STATUSES.PENDING),
    inProgress: count(STATUSES.IN_PROGRESS),
    resolved: count(STATUSES.RESOLVED),
    // Resolved reports whose last update (the "Resolved" entry) is from the last 7 days.
    resolvedLast7Days: db.reports.filter((r) => r.status === STATUSES.RESOLVED && r.updatedAt >= weekAgo).length,
  };
}

// Every shown lab with its open (not yet resolved) PCs, for the Home "Lab status" board.
// Only the PC number and status are returned: no reporter names or descriptions.
export async function getLabSummary() {
  return db.labs
    .filter((l) => l.active)
    .sort(byLabOrder)
    .map((lab) => ({
      ...copy(lab),
      open: db.reports
        .filter((r) => r.labId === lab.id && r.status !== STATUSES.RESOLVED)
        .sort((a, b) => a.pcNumber.localeCompare(b.pcNumber, undefined, { numeric: true }))
        .map((r) => ({ reportId: r.id, pcNumber: r.pcNumber, status: r.status })),
    }));
}

// data = { labId, pcNumber, issueType, description, photoKey (or null), customAnswers }, user = session user
export async function createReport(data, user) {
  const now = new Date().toISOString();
  const report = {
    id: formatReportId(db.nextReportNumber++),
    labId: data.labId,
    pcNumber: data.pcNumber,
    issueType: data.issueType,
    description: data.description,
    photoKey: data.photoKey || null,
    customAnswers: data.customAnswers || [],
    status: STATUSES.PENDING,
    reporterId: user.id,
    reporterName: user.name,
    createdAt: now,
    updatedAt: now,
    history: [{ status: STATUSES.PENDING, at: now, by: user.name, remarks: "Report submitted" }],
  };
  db.reports.push(report);
  await logAudit({
    actor: user,
    action: AUDIT_ACTIONS.REPORT_SUBMITTED,
    targetType: "report",
    targetId: report.id,
    summary: `Submitted ${report.id} (${report.pcNumber}, ${report.issueType})`,
    details: { status: STATUSES.PENDING },
  });
  return copy(withLab(report));
}

// Changes a report's status and adds an entry to its history.
// Returns the updated report, or null if the report does not exist.
export async function updateReportStatus(id, status, remarks, user) {
  const report = db.reports.find((r) => r.id === id);
  if (!report) return null;

  const now = new Date().toISOString();
  const from = report.status;
  report.status = status;
  report.updatedAt = now;
  report.history.push({ status, at: now, by: user.name, remarks: remarks || "" });
  await logAudit({
    actor: user,
    action: AUDIT_ACTIONS.REPORT_STATUS,
    targetType: "report",
    targetId: id,
    summary: from === status ? `Added a remark to ${id}` : `Moved ${id} from ${from} to ${status}`,
    details: { from, status, remarks: remarks || "" },
  });
  return copy(withLab(report));
}

// ---------- Users ----------

// Used by login. Returns the user INCLUDING the password hash,
// so only call this from server code that checks passwords.
export async function findUserByEmail(email) {
  const user = db.users.find((u) => u.email === String(email).toLowerCase());
  return user ? copy(user) : null;
}

// Used by the session check on every request. No password hash.
export async function getUserById(id) {
  const user = db.users.find((u) => u.id === id);
  return user ? publicUser(user) : null;
}

// filters = { q, role, active } (all optional). Newest first.
export async function listUsers({ q, role, active } = {}) {
  const term = String(q || "").toLowerCase();
  return db.users
    .filter((u) => !term || u.name.toLowerCase().includes(term) || u.email.includes(term))
    .filter((u) => !role || u.role === role)
    .filter((u) => active === undefined || u.active === active)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.name.localeCompare(b.name))
    .map(publicUser);
}

// { total, inactive, [role]: count } (total and role counts are ACTIVE users only).
export async function getUserCounts() {
  const counts = { total: 0, inactive: 0 };
  for (const u of db.users) {
    if (!u.active) {
      counts.inactive += 1;
      continue;
    }
    counts.total += 1;
    counts[u.role] = (counts[u.role] || 0) + 1;
  }
  return counts;
}

export async function countActiveAdmins() {
  return db.users.filter((u) => u.active && u.role === ROLES.ADMIN).length;
}

// Used by sign-up. Always creates a Reporter: the role never comes from the form.
// Returns { user } (without the password hash), or { conflict: "email" }.
export async function createUser({ name, email, passwordHash }) {
  return adminCreateUser({ name, email, passwordHash, role: ROLES.REPORTER });
}

// Used by the Admin's "New account". Any role.
export async function adminCreateUser({ name, email, role, passwordHash }) {
  if (db.users.some((u) => u.email === email)) return { conflict: "email" };

  const user = {
    id: crypto.randomUUID(),
    name,
    email,
    role,
    active: true,
    passwordChangedAt: null,
    createdAt: new Date().toISOString(),
    passwordHash,
  };
  db.users.push(user);
  return { user: publicUser(user) };
}

// changes = { role?, active? }. Returns the user, or null.
export async function updateUser(id, changes) {
  const user = db.users.find((u) => u.id === id);
  if (!user) return null;
  if (changes.role !== undefined) user.role = changes.role;
  if (changes.active !== undefined) user.active = changes.active;
  return publicUser(user);
}

// Saves a new password hash. Sessions made before changedAt (ISO) stop working.
export async function setUserPassword(id, passwordHash, changedAt) {
  const user = db.users.find((u) => u.id === id);
  if (!user) return null;
  user.passwordHash = passwordHash;
  user.passwordChangedAt = changedAt;
  return publicUser(user);
}

// ---------- Report form settings ----------

export async function getReportFormConfig() {
  return normalizeReportForm(db.settings.report_form ?? DEFAULT_REPORT_FORM);
}

export async function saveReportFormConfig(config) {
  db.settings.report_form = copy(config);
  return getReportFormConfig();
}

// ---------- Audit log ----------

// entry = { actor: { id, name, role } | null, action, targetType, targetId, summary, details, ip }
export async function logAudit({ actor, action, targetType = null, targetId = null, summary, details = null, ip = null }) {
  db.audit.push({
    id: db.nextAuditId++,
    actorId: actor?.id || null,
    actorName: actor?.name || "Unknown",
    actorRole: actor?.role || null,
    action,
    targetType,
    targetId: targetId === null ? null : String(targetId),
    summary: String(summary).slice(0, 300),
    details: details ? copy(details) : null,
    ip,
    at: new Date().toISOString(),
  });
}

// filters = { action, actorId, from, to (ISO), limit, offset }. Newest first.
// Returns { items, total }.
export async function getAuditLog({ action, actorId, from, to, limit = 25, offset = 0 } = {}) {
  const matches = db.audit
    .filter((e) => !action || e.action === action)
    .filter((e) => !actorId || e.actorId === actorId)
    .filter((e) => !from || e.at >= from)
    .filter((e) => !to || e.at < to)
    .sort((a, b) => b.at.localeCompare(a.at) || b.id - a.id);
  return { items: copy(matches.slice(offset, offset + limit)), total: matches.length };
}

// Everyone who appears in the audit log, for the "Person" filter.
export async function getAuditActors() {
  const seen = new Map();
  for (const e of db.audit) if (e.actorId && !seen.has(e.actorId)) seen.set(e.actorId, e.actorName);
  return [...seen].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
}
