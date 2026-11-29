// =============================================================
// lib/data.js: the ONE place pages and API routes get data from.
//
// It picks the data source from the environment:
//   DB_HOST set     -> RDS MySQL  (lib/data-mysql.js)
//   DB_HOST not set -> mock data  (lib/data-mock.js, resets on restart)
// Both files have the same functions with the same inputs and outputs,
// so nothing else in the app changes.
// =============================================================
import * as mock from "./data-mock";
import * as mysql from "./data-mysql";

const source = process.env.DB_HOST ? mysql : mock;

// Labs
export const getLabs = (...args) => source.getLabs(...args);
export const getLabById = (...args) => source.getLabById(...args);
export const createLab = (...args) => source.createLab(...args);
export const updateLab = (...args) => source.updateLab(...args);

// Reports
export const getReports = (...args) => source.getReports(...args);
export const getReportById = (...args) => source.getReportById(...args);
export const getReportStats = (...args) => source.getReportStats(...args);
export const getLabSummary = (...args) => source.getLabSummary(...args);
export const createReport = (...args) => source.createReport(...args);
export const updateReportStatus = (...args) => source.updateReportStatus(...args);

// Users
export const findUserByEmail = (...args) => source.findUserByEmail(...args);
export const getUserById = (...args) => source.getUserById(...args);
export const listUsers = (...args) => source.listUsers(...args);
export const getUserCounts = (...args) => source.getUserCounts(...args);
export const countActiveAdmins = (...args) => source.countActiveAdmins(...args);
export const createUser = (...args) => source.createUser(...args);
export const adminCreateUser = (...args) => source.adminCreateUser(...args);
export const updateUser = (...args) => source.updateUser(...args);
export const setUserPassword = (...args) => source.setUserPassword(...args);

// Report form settings
export const getReportFormConfig = (...args) => source.getReportFormConfig(...args);
export const saveReportFormConfig = (...args) => source.saveReportFormConfig(...args);

// Audit log
export const logAudit = (...args) => source.logAudit(...args);
export const getAuditLog = (...args) => source.getAuditLog(...args);
export const getAuditActors = (...args) => source.getAuditActors(...args);
