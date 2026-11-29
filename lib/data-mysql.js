// =============================================================
// lib/data-mysql.js: the same data functions as lib/data-mock.js,
// backed by RDS MySQL. Used when DB_HOST is set (see lib/data.js).
// Tables: db/schema.sql (and db/migrations/ for existing databases).
//
// Every query uses ? placeholders. NEVER build SQL by joining strings
// with user input (that is how SQL injection happens).
//
// The app's database account cannot DELETE (db/app-user.sql), so users,
// labs, issue types and custom fields are switched off, never removed.
// =============================================================
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import mysql from "mysql2/promise";
import { AUDIT_ACTIONS, ROLES, STATUSES } from "./constants";
import { DEFAULT_REPORT_FORM, normalizeReportForm } from "./report-form";

// TLS to the database. With DB_SSL_CA (path to the RDS CA bundle) the server
// certificate is verified, which is what you want in production.
// Without it the connection is still encrypted but not verified.
// DB_SSL=false turns TLS off (only for a MySQL on your own laptop).
function sslOptions() {
  if (process.env.DB_SSL === "false") return undefined;
  if (process.env.DB_SSL_CA) return { ca: readFileSync(process.env.DB_SSL_CA, "utf8"), rejectUnauthorized: true };
  return { rejectUnauthorized: false };
}

// One shared connection pool, created on first use. Kept on globalThis
// so hot reloads in development do not open new pools.
function pool() {
  if (!globalThis.__labfixPool) {
    globalThis.__labfixPool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      connectionLimit: 5,
      timezone: "Z", // DATETIME values are stored and read as UTC
      ssl: sslOptions(),
    });
  }
  return globalThis.__labfixPool;
}

async function query(sql, params = []) {
  const [rows] = await pool().query(sql, params);
  return rows;
}

// Runs fn(conn) in a transaction: everything is saved, or nothing is.
async function transaction(fn) {
  const conn = await pool().getConnection();
  try {
    await conn.beginTransaction();
    const value = await fn(conn);
    await conn.commit();
    return value;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

// ---------- Helpers ----------

// 7 -> "LF-0007"
function formatReportId(num) {
  return `LF-${String(num).padStart(4, "0")}`;
}

// "LF-0007" -> 7, anything else -> null
function parseReportId(id) {
  const match = /^LF-(\d{1,9})$/.exec(String(id));
  return match ? Number(match[1]) : null;
}

const iso = (value) => (value ? new Date(value).toISOString() : null);

// JSON columns: mysql2 usually parses them already; strings are parsed here just in case.
function json(value, fallback) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }
  return value;
}

// Columns shared by every report query (with lab and reporter names).
const REPORT_SELECT = `
  SELECT r.id, r.lab_id, l.name AS lab_name, r.pc_number, r.issue_type, r.description,
         r.photo_key, r.custom_answers, r.status, r.reporter_id, u.name AS reporter_name, r.created_at, r.updated_at
  FROM reports r
  JOIN labs l ON l.id = r.lab_id
  JOIN users u ON u.id = r.reporter_id`;

// Load the status history of several reports in one query.
async function historyFor(reportIds) {
  if (reportIds.length === 0) return new Map();
  const rows = await query(
    `SELECT h.report_id, h.status, h.remarks, h.changed_at, u.name AS by_name
     FROM report_history h
     JOIN users u ON u.id = h.changed_by
     WHERE h.report_id IN (?)
     ORDER BY h.changed_at, h.id`,
    [reportIds]
  );
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.report_id)) map.set(row.report_id, []);
    map.get(row.report_id).push({ status: row.status, at: iso(row.changed_at), by: row.by_name, remarks: row.remarks || "" });
  }
  return map;
}

// Database row -> the report object the pages use (same shape as the mock data).
function toReport(row, history) {
  return {
    id: formatReportId(row.id),
    labId: row.lab_id,
    labName: row.lab_name,
    pcNumber: row.pc_number,
    issueType: row.issue_type,
    description: row.description,
    photoKey: row.photo_key || null,
    customAnswers: json(row.custom_answers, []),
    status: row.status,
    reporterId: row.reporter_id,
    reporterName: row.reporter_name,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
    history: history || [],
  };
}

async function withHistory(rows) {
  const history = await historyFor(rows.map((r) => r.id));
  return rows.map((row) => toReport(row, history.get(row.id)));
}

const LAB_SELECT = "SELECT id, name, building, active, sort_order AS sortOrder FROM labs";
const toLab = (row) => ({ ...row, active: Boolean(row.active), sortOrder: Number(row.sortOrder) || 0 });

const USER_SELECT = "SELECT id, name, email, role, active, password_changed_at, created_at FROM users";
function toUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    active: Boolean(row.active),
    passwordChangedAt: iso(row.password_changed_at),
    createdAt: iso(row.created_at),
  };
}

// ---------- Labs ----------

// Shown labs only, unless { includeHidden: true } (the Admin's lab editor).
export async function getLabs({ includeHidden = false } = {}) {
  const rows = await query(`${LAB_SELECT} ${includeHidden ? "" : "WHERE active = 1"} ORDER BY sort_order, name`);
  return rows.map(toLab);
}

// Any lab, shown or hidden (old reports still point at hidden labs).
export async function getLabById(id) {
  const rows = await query(`${LAB_SELECT} WHERE id = ?`, [String(id)]);
  return rows[0] ? toLab(rows[0]) : null;
}

// Returns { lab } or { conflict: "id" }.
export async function createLab({ id, name, building }) {
  try {
    await query(
      "INSERT INTO labs (id, name, building, active, sort_order) SELECT ?, ?, ?, 1, COALESCE(MAX(sort_order), 0) + 1 FROM labs",
      [id, name, building]
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return { conflict: "id" };
    throw error;
  }
  return { lab: await getLabById(id) };
}

// changes = { name?, building?, active?, sortOrder? }. Returns the lab, or null.
export async function updateLab(id, changes) {
  const columns = { name: "name", building: "building", active: "active", sortOrder: "sort_order" };
  const sets = [];
  const params = [];
  for (const [key, column] of Object.entries(columns)) {
    if (changes[key] === undefined) continue;
    sets.push(`${column} = ?`); // column names come from the fixed list above, never from input
    params.push(key === "active" ? (changes[key] ? 1 : 0) : changes[key]);
  }
  if (sets.length) await query(`UPDATE labs SET ${sets.join(", ")} WHERE id = ?`, [...params, String(id)]);
  return getLabById(id);
}

// ---------- Reports ----------

// Filters are optional: { labId, status, reporterId }
export async function getReports(filters = {}) {
  const where = [];
  const params = [];
  if (filters.labId) {
    where.push("r.lab_id = ?");
    params.push(filters.labId);
  }
  if (filters.status) {
    where.push("r.status = ?");
    params.push(filters.status);
  }
  if (filters.reporterId) {
    where.push("r.reporter_id = ?");
    params.push(filters.reporterId);
  }
  const rows = await query(
    `${REPORT_SELECT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY r.created_at DESC, r.id DESC`,
    params
  );
  return withHistory(rows);
}

export async function getReportById(id) {
  const num = parseReportId(id);
  if (num === null) return null;
  const rows = await query(`${REPORT_SELECT} WHERE r.id = ?`, [num]);
  if (rows.length === 0) return null;
  const [report] = await withHistory(rows);
  return report;
}

// Counts for the dashboard and Home count tiles.
export async function getReportStats() {
  const [row] = await query(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(status = ?), 0) AS pending,
            COALESCE(SUM(status = ?), 0) AS in_progress,
            COALESCE(SUM(status = ?), 0) AS resolved,
            COALESCE(SUM(status = ? AND updated_at >= UTC_TIMESTAMP() - INTERVAL 7 DAY), 0) AS resolved_7d
     FROM reports`,
    [STATUSES.PENDING, STATUSES.IN_PROGRESS, STATUSES.RESOLVED, STATUSES.RESOLVED]
  );
  return {
    total: Number(row.total),
    pending: Number(row.pending),
    inProgress: Number(row.in_progress),
    resolved: Number(row.resolved),
    resolvedLast7Days: Number(row.resolved_7d),
  };
}

// Every shown lab with its open (not yet resolved) PCs, for the Home "Lab status" board.
// Only the PC number and status are returned: no reporter names or descriptions.
export async function getLabSummary() {
  const [labs, open] = await Promise.all([
    getLabs(),
    query("SELECT id, lab_id, pc_number, status FROM reports WHERE status <> ?", [STATUSES.RESOLVED]),
  ]);
  return labs.map((lab) => ({
    ...lab,
    open: open
      .filter((r) => r.lab_id === lab.id)
      .sort((a, b) => a.pc_number.localeCompare(b.pc_number, undefined, { numeric: true }))
      .map((r) => ({ reportId: formatReportId(r.id), pcNumber: r.pc_number, status: r.status })),
  }));
}

// data = { labId, pcNumber, issueType, description, photoKey (or null), customAnswers }, user = session user
export async function createReport(data, user) {
  const id = await transaction(async (conn) => {
    const [result] = await conn.query(
      `INSERT INTO reports (lab_id, pc_number, issue_type, description, photo_key, custom_answers, status, reporter_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
      [
        data.labId,
        data.pcNumber,
        data.issueType,
        data.description,
        data.photoKey || null,
        data.customAnswers?.length ? JSON.stringify(data.customAnswers) : null,
        STATUSES.PENDING,
        user.id,
      ]
    );
    await conn.query("INSERT INTO report_history (report_id, status, remarks, changed_by, changed_at) VALUES (?, ?, ?, ?, UTC_TIMESTAMP())", [
      result.insertId,
      STATUSES.PENDING,
      "Report submitted",
      user.id,
    ]);
    const reportId = formatReportId(result.insertId);
    await insertAudit(conn, {
      actor: user,
      action: AUDIT_ACTIONS.REPORT_SUBMITTED,
      targetType: "report",
      targetId: reportId,
      summary: `Submitted ${reportId} (${data.pcNumber}, ${data.issueType})`,
      details: { status: STATUSES.PENDING },
    });
    return reportId;
  });
  return getReportById(id);
}

// Changes a report's status and adds an entry to its history.
// Returns the updated report, or null if the report does not exist.
export async function updateReportStatus(id, status, remarks, user) {
  const num = parseReportId(id);
  if (num === null) return null;

  const found = await transaction(async (conn) => {
    // FOR UPDATE locks the row, so the "from" status is still right when we write.
    const [rows] = await conn.query("SELECT status FROM reports WHERE id = ? FOR UPDATE", [num]);
    if (rows.length === 0) return false;
    const from = rows[0].status;

    // Set updated_at explicitly so a remark without a status change still counts as an update.
    await conn.query("UPDATE reports SET status = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?", [status, num]);
    await conn.query("INSERT INTO report_history (report_id, status, remarks, changed_by, changed_at) VALUES (?, ?, ?, ?, UTC_TIMESTAMP())", [
      num,
      status,
      remarks || "",
      user.id,
    ]);
    await insertAudit(conn, {
      actor: user,
      action: AUDIT_ACTIONS.REPORT_STATUS,
      targetType: "report",
      targetId: id,
      summary: from === status ? `Added a remark to ${id}` : `Moved ${id} from ${from} to ${status}`,
      details: { from, status, remarks: remarks || "" },
    });
    return true;
  });
  return found ? getReportById(id) : null;
}

// ---------- Users ----------

// Used by login. Returns the user INCLUDING the password hash,
// so only call this from server code that checks passwords.
export async function findUserByEmail(email) {
  const rows = await query(
    "SELECT id, name, email, role, active, password_changed_at, created_at, password_hash FROM users WHERE email = ?",
    [String(email).toLowerCase()]
  );
  return rows[0] ? { ...toUser(rows[0]), passwordHash: rows[0].password_hash } : null;
}

// Used by the session check on every request. No password hash.
export async function getUserById(id) {
  const rows = await query(`${USER_SELECT} WHERE id = ?`, [String(id)]);
  return rows[0] ? toUser(rows[0]) : null;
}

// filters = { q, role, active } (all optional). Newest first.
export async function listUsers({ q, role, active } = {}) {
  const where = [];
  const params = [];
  if (q) {
    // Escape % and _ so they are matched as plain characters.
    const like = `%${String(q).replace(/[\\%_]/g, "\\$&")}%`;
    where.push("(name LIKE ? OR email LIKE ?)");
    params.push(like, like);
  }
  if (role) {
    where.push("role = ?");
    params.push(role);
  }
  if (active !== undefined) {
    where.push("active = ?");
    params.push(active ? 1 : 0);
  }
  const rows = await query(`${USER_SELECT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY created_at DESC, name`, params);
  return rows.map(toUser);
}

// { total, inactive, [role]: count } (total and role counts are ACTIVE users only).
export async function getUserCounts() {
  const rows = await query("SELECT role, active, COUNT(*) AS n FROM users GROUP BY role, active");
  const counts = { total: 0, inactive: 0 };
  for (const row of rows) {
    const n = Number(row.n);
    if (!row.active) {
      counts.inactive += n;
      continue;
    }
    counts.total += n;
    counts[row.role] = (counts[row.role] || 0) + n;
  }
  return counts;
}

export async function countActiveAdmins() {
  const [row] = await query("SELECT COUNT(*) AS n FROM users WHERE role = ? AND active = 1", [ROLES.ADMIN]);
  return Number(row.n);
}

// Used by sign-up. Always creates a Reporter: the role never comes from the form.
// The UNIQUE key on email stops duplicates, even when two sign-ups
// arrive at the same moment.
// Returns { user } (without the password hash), or { conflict: "email" }.
export async function createUser({ name, email, passwordHash }) {
  return adminCreateUser({ name, email, passwordHash, role: ROLES.REPORTER });
}

// Used by the Admin's "New account". Any role.
export async function adminCreateUser({ name, email, role, passwordHash }) {
  const id = crypto.randomUUID();
  try {
    await query("INSERT INTO users (id, name, email, role, password_hash) VALUES (?, ?, ?, ?, ?)", [id, name, email, role, passwordHash]);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return { conflict: "email" };
    throw error;
  }
  return { user: await getUserById(id) };
}

// changes = { role?, active? }. Returns the user, or null.
export async function updateUser(id, changes) {
  const sets = [];
  const params = [];
  if (changes.role !== undefined) {
    sets.push("role = ?");
    params.push(changes.role);
  }
  if (changes.active !== undefined) {
    sets.push("active = ?");
    params.push(changes.active ? 1 : 0);
  }
  if (sets.length) await query(`UPDATE users SET ${sets.join(", ")} WHERE id = ?`, [...params, String(id)]);
  return getUserById(id);
}

// Saves a new password hash. Sessions made before changedAt (ISO) stop working.
export async function setUserPassword(id, passwordHash, changedAt) {
  await query("UPDATE users SET password_hash = ?, password_changed_at = ? WHERE id = ?", [passwordHash, new Date(changedAt), String(id)]);
  return getUserById(id);
}

// ---------- Report form settings ----------

export async function getReportFormConfig() {
  const rows = await query("SELECT value FROM settings WHERE name = 'report_form'");
  return normalizeReportForm(rows[0] ? json(rows[0].value, DEFAULT_REPORT_FORM) : DEFAULT_REPORT_FORM);
}

// actor = the Admin saving it.
export async function saveReportFormConfig(config, actor) {
  await query(
    `INSERT INTO settings (name, value, updated_at, updated_by) VALUES ('report_form', ?, UTC_TIMESTAMP(), ?)
     ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = VALUES(updated_at), updated_by = VALUES(updated_by)`,
    [JSON.stringify(config), actor?.id || null]
  );
  return getReportFormConfig();
}

// ---------- Audit log ----------

async function insertAudit(conn, { actor, action, targetType = null, targetId = null, summary, details = null, ip = null }) {
  await conn.query(
    `INSERT INTO audit_log (actor_id, actor_name, actor_role, action, target_type, target_id, summary, details, ip, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(3))`,
    [
      actor?.id || null,
      actor?.name || "Unknown",
      actor?.role || null,
      action,
      targetType,
      targetId === null ? null : String(targetId),
      String(summary).slice(0, 300),
      details ? JSON.stringify(details) : null,
      ip ? String(ip).slice(0, 45) : null,
    ]
  );
}

// entry = { actor: { id, name, role } | null, action, targetType, targetId, summary, details, ip }
export async function logAudit(entry) {
  await insertAudit(pool(), entry);
}

// filters = { action, actorId, from, to (ISO), limit, offset }. Newest first.
// Returns { items, total }.
export async function getAuditLog({ action, actorId, from, to, limit = 25, offset = 0 } = {}) {
  const where = [];
  const params = [];
  if (action) {
    where.push("action = ?");
    params.push(action);
  }
  if (actorId) {
    where.push("actor_id = ?");
    params.push(actorId);
  }
  if (from) {
    where.push("created_at >= ?");
    params.push(new Date(from));
  }
  if (to) {
    where.push("created_at < ?");
    params.push(new Date(to));
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const [rows, [count]] = await Promise.all([
    query(
      `SELECT id, actor_id, actor_name, actor_role, action, target_type, target_id, summary, details, ip, created_at
       FROM audit_log ${whereSql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)]
    ),
    query(`SELECT COUNT(*) AS n FROM audit_log ${whereSql}`, params),
  ]);
  return {
    items: rows.map((row) => ({
      id: row.id,
      actorId: row.actor_id,
      actorName: row.actor_name,
      actorRole: row.actor_role,
      action: row.action,
      targetType: row.target_type,
      targetId: row.target_id,
      summary: row.summary,
      details: json(row.details, null),
      ip: row.ip,
      at: iso(row.created_at),
    })),
    total: Number(count.n),
  };
}

// Everyone who appears in the audit log, for the "Person" filter.
export async function getAuditActors() {
  return query(
    `SELECT actor_id AS id, MAX(actor_name) AS name FROM audit_log
     WHERE actor_id IS NOT NULL GROUP BY actor_id ORDER BY name`
  );
}
