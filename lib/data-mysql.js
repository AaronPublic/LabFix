// =============================================================
// lib/data-mysql.js: the same data functions as lib/data-mock.js,
// backed by RDS MySQL. Used when DB_HOST is set (see lib/data.js).
// Tables: db/schema.sql.
//
// Every query uses ? placeholders. NEVER build SQL by joining strings
// with user input (that is how SQL injection happens).
// =============================================================
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import mysql from "mysql2/promise";
import { ROLES, STATUSES } from "./constants";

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

const iso = (value) => new Date(value).toISOString();

// Columns shared by every report query (with lab and reporter names).
const REPORT_SELECT = `
  SELECT r.id, r.lab_id, l.name AS lab_name, r.pc_number, r.issue_type, r.description,
         r.photo_key, r.status, r.reporter_id, u.name AS reporter_name, u.school_id AS reporter_school_id, r.created_at, r.updated_at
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
    photoKey: row.photo_key,
    status: row.status,
    reporterId: row.reporter_id,
    reporterName: row.reporter_name,
    reporterSchoolId: row.reporter_school_id || null,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
    history: history || [],
  };
}

async function withHistory(rows) {
  const history = await historyFor(rows.map((r) => r.id));
  return rows.map((row) => toReport(row, history.get(row.id)));
}

// ---------- Data functions (used by pages and API routes) ----------

export async function getLabs() {
  return query("SELECT id, name, building FROM labs ORDER BY name");
}

export async function getLabById(id) {
  const rows = await query("SELECT id, name, building FROM labs WHERE id = ?", [String(id)]);
  return rows[0] || null;
}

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

// Every lab with its open (not yet resolved) PCs, for the Home "Lab status" board.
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

// The newest status changes across all reports (newest first).
// `submitted` is true for a report's first history entry (when it was reported).
export async function getRecentActivity(limit = 6) {
  const rows = await query(
    `SELECT h.report_id, r.pc_number, h.status, h.remarks, h.changed_at, u.name AS by_name,
            h.id = (SELECT MIN(h2.id) FROM report_history h2 WHERE h2.report_id = h.report_id) AS submitted
     FROM report_history h
     JOIN reports r ON r.id = h.report_id
     JOIN users u ON u.id = h.changed_by
     ORDER BY h.changed_at DESC, h.id DESC
     LIMIT ?`,
    [Number(limit)]
  );
  return rows.map((row) => ({
    reportId: formatReportId(row.report_id),
    pcNumber: row.pc_number,
    submitted: Boolean(row.submitted),
    status: row.status,
    at: iso(row.changed_at),
    by: row.by_name,
    remarks: row.remarks || "",
  }));
}

// data = { labId, pcNumber, issueType, description, photoKey }, user = session user
export async function createReport(data, user) {
  const conn = await pool().getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.query(
      `INSERT INTO reports (lab_id, pc_number, issue_type, description, photo_key, status, reporter_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
      [data.labId, data.pcNumber, data.issueType, data.description, data.photoKey, STATUSES.PENDING, user.id]
    );
    await conn.query("INSERT INTO report_history (report_id, status, remarks, changed_by, changed_at) VALUES (?, ?, ?, ?, UTC_TIMESTAMP())", [
      result.insertId,
      STATUSES.PENDING,
      "Report submitted",
      user.id,
    ]);
    await conn.commit();
    return getReportById(formatReportId(result.insertId));
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

// Changes a report's status and adds an entry to its history.
// Returns the updated report, or null if the report does not exist.
export async function updateReportStatus(id, status, remarks, user) {
  const num = parseReportId(id);
  if (num === null) return null;

  const conn = await pool().getConnection();
  try {
    await conn.beginTransaction();
    // Set updated_at explicitly so a remark without a status change still counts as an update.
    const [result] = await conn.query("UPDATE reports SET status = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?", [status, num]);
    if (result.affectedRows === 0) {
      await conn.rollback();
      return null;
    }
    await conn.query("INSERT INTO report_history (report_id, status, remarks, changed_by, changed_at) VALUES (?, ?, ?, ?, UTC_TIMESTAMP())", [
      num,
      status,
      remarks || "",
      user.id,
    ]);
    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
  return getReportById(id);
}

// Used by login. Returns the user INCLUDING the password hash,
// so only call this from server code that checks passwords.
export async function findUserByEmail(email) {
  const rows = await query("SELECT id, name, email, school_id AS schoolId, role, password_hash AS passwordHash FROM users WHERE email = ?", [
    String(email).toLowerCase(),
  ]);
  return rows[0] || null;
}

// Used by sign-up. Always creates a Reporter: the role never comes from the form.
// The UNIQUE keys on email and school_id stop duplicates, even when two
// sign-ups arrive at the same moment.
// Returns { user } (without the password hash), or { conflict: "email" | "schoolId" }.
export async function createUser({ name, email, schoolId, passwordHash }) {
  const id = crypto.randomUUID();
  try {
    await query("INSERT INTO users (id, name, email, school_id, role, password_hash) VALUES (?, ?, ?, ?, ?, ?)", [
      id,
      name,
      email,
      schoolId,
      ROLES.REPORTER,
      passwordHash,
    ]);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      // The message names the key, e.g. "Duplicate entry '...' for key 'users.school_id'"
      return { conflict: /school_id/.test(error.message) ? "schoolId" : "email" };
    }
    throw error;
  }
  return { user: { id, name, email, schoolId, role: ROLES.REPORTER } };
}
