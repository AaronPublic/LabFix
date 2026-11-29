-- =============================================================
-- LabFix database (MySQL 8). Run once, as the RDS master user:
--   mysql -h <RDS_ENDPOINT> -u admin -p labfix < db/schema.sql
-- Then create the first Admin with:
--   node --env-file=.env.local scripts/create-user.mjs --role admin --name "..." --email ...
-- The Admin can make every other account from the web app (/admin/users).
-- All times are stored in UTC.
--
-- Database made with an older version of this file? Run the files in
-- db/migrations/ instead (they change the existing tables).
-- =============================================================

CREATE TABLE IF NOT EXISTS labs (
  id          VARCHAR(20)  PRIMARY KEY,          -- e.g. 'lab-1'
  name        VARCHAR(100) NOT NULL,
  building    VARCHAR(100) NOT NULL,
  active      TINYINT(1)   NOT NULL DEFAULT 1,   -- 0 = hidden from the report form (old reports keep it)
  sort_order  INT          NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS users (
  id                   VARCHAR(36)  PRIMARY KEY, -- random UUID
  name                 VARCHAR(100) NOT NULL,
  email                VARCHAR(254) NOT NULL UNIQUE,
  role                 ENUM('reporter','it_support','admin') NOT NULL,
  password_hash        VARCHAR(200) NOT NULL,    -- "salt:hash" from lib/password.js, never plain text
  active               TINYINT(1)   NOT NULL DEFAULT 1, -- 0 = deactivated: cannot log in
  password_changed_at  DATETIME(3) NULL,         -- sessions made before this stop working (to the millisecond)
  created_at           DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP())
);

CREATE TABLE IF NOT EXISTS reports (
  id              INT AUTO_INCREMENT PRIMARY KEY, -- shown as LF-0001 in the app
  lab_id          VARCHAR(20)  NOT NULL,
  pc_number       VARCHAR(10)  NOT NULL,
  issue_type      VARCHAR(50)  NOT NULL,
  description     VARCHAR(500) NOT NULL,
  photo_key       VARCHAR(255) NULL,              -- S3 object key, not the photo itself (NULL = no photo)
  custom_answers  JSON NULL,                      -- answers to the Admin's extra fields: [{fieldId,label,type,value}]
  status          ENUM('Pending','In Progress','Resolved') NOT NULL DEFAULT 'Pending',
  reporter_id     VARCHAR(36)  NOT NULL,
  created_at      DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  updated_at      DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  FOREIGN KEY (lab_id) REFERENCES labs(id),
  FOREIGN KEY (reporter_id) REFERENCES users(id),
  INDEX idx_reports_status (status),
  INDEX idx_reports_reporter (reporter_id),
  INDEX idx_reports_created (created_at)
);

CREATE TABLE IF NOT EXISTS report_history (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  report_id   INT NOT NULL,
  status      ENUM('Pending','In Progress','Resolved') NOT NULL,
  remarks     VARCHAR(300),
  changed_by  VARCHAR(36) NOT NULL,
  changed_at  DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  FOREIGN KEY (report_id) REFERENCES reports(id),
  FOREIGN KEY (changed_by) REFERENCES users(id),
  INDEX idx_history_report (report_id),
  INDEX idx_history_changed (changed_at)
);

-- Settings the Admin edits. Row 'report_form' = the Report an Issue form (see lib/report-form.js).
CREATE TABLE IF NOT EXISTS settings (
  name        VARCHAR(50) PRIMARY KEY,
  value       JSON NOT NULL,
  updated_at  DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  updated_by  VARCHAR(36) NULL
);

-- Who did what, and when. Only the Admin can see it (/admin/audit).
-- actor_name and actor_role are copied in, so the log still reads right
-- after someone is renamed or their role changes.
CREATE TABLE IF NOT EXISTS audit_log (
  id           BIGINT AUTO_INCREMENT PRIMARY KEY,
  actor_id     VARCHAR(36) NULL,                  -- NULL for failed logins
  actor_name   VARCHAR(254) NOT NULL,
  actor_role   VARCHAR(20) NULL,
  action       VARCHAR(40) NOT NULL,              -- e.g. 'report.status_changed' (AUDIT_ACTIONS in lib/constants.js)
  target_type  VARCHAR(20) NULL,                  -- 'report' | 'user' | 'lab' | 'form'
  target_id    VARCHAR(40) NULL,
  summary      VARCHAR(300) NOT NULL,
  details      JSON NULL,
  ip           VARCHAR(45) NULL,
  created_at   DATETIME(3) NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  INDEX idx_audit_created (created_at),
  INDEX idx_audit_action (action),
  INDEX idx_audit_actor (actor_id)
);

-- The computer labs. Edit to match your school, then run this file.
-- (The Admin can also add, rename and hide labs on /admin/report-form.)
INSERT IGNORE INTO labs (id, name, building, sort_order) VALUES
  ('lab-1', 'Computer Lab 1', 'Main Building, 2F', 1),
  ('lab-2', 'Computer Lab 2', 'Main Building, 2F', 2),
  ('lab-3', 'Computer Lab 3', 'Engineering Building, 3F', 3),
  ('lab-4', 'Computer Lab 4', 'Engineering Building, 3F', 4);
