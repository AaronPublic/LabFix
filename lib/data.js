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

export const getLabs = (...args) => source.getLabs(...args);
export const getLabById = (...args) => source.getLabById(...args);
export const getReports = (...args) => source.getReports(...args);
export const getReportById = (...args) => source.getReportById(...args);
export const getReportStats = (...args) => source.getReportStats(...args);
export const getLabSummary = (...args) => source.getLabSummary(...args);
export const getRecentActivity = (...args) => source.getRecentActivity(...args);
export const createReport = (...args) => source.createReport(...args);
export const updateReportStatus = (...args) => source.updateReportStatus(...args);
export const findUserByEmail = (...args) => source.findUserByEmail(...args);
export const createUser = (...args) => source.createUser(...args);
