-- =============================================================
-- LabFix database (MySQL 8). Run once, as the RDS master user:
--   mysql -h <RDS_ENDPOINT> -u admin -p labfix < db/schema.sql
-- Then create accounts with: node --env-file=.env.local scripts/create-user.mjs
-- All times are stored in UTC.
-- =============================================================

CREATE TABLE IF NOT EXISTS labs (
  id        VARCHAR(20)  PRIMARY KEY,            -- e.g. 'lab-1'
  name      VARCHAR(100) NOT NULL,
  building  VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id             VARCHAR(36)  PRIMARY KEY,       -- random UUID
  name           VARCHAR(100) NOT NULL,
  email          VARCHAR(254) NOT NULL UNIQUE,
  school_id      VARCHAR(20)  NULL UNIQUE,       -- Student / Employee ID (NULL for IT Support)
  role           ENUM('reporter','it_support') NOT NULL,
  password_hash  VARCHAR(200) NOT NULL,          -- "salt:hash" from lib/password.js, never plain text
  created_at     DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP())
);

CREATE TABLE IF NOT EXISTS reports (
  id           INT AUTO_INCREMENT PRIMARY KEY,   -- shown as LF-0001 in the app
  lab_id       VARCHAR(20)  NOT NULL,
  pc_number    VARCHAR(10)  NOT NULL,
  issue_type   VARCHAR(50)  NOT NULL,
  description  VARCHAR(500) NOT NULL,
  photo_key    VARCHAR(255) NOT NULL,            -- S3 object key, not the photo itself
  status       ENUM('Pending','In Progress','Resolved') NOT NULL DEFAULT 'Pending',
  reporter_id  VARCHAR(36)  NOT NULL,
  created_at   DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  updated_at   DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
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

-- The computer labs. Edit to match your school, then run this file.
INSERT IGNORE INTO labs (id, name, building) VALUES
  ('lab-1', 'Computer Lab 1', 'Main Building, 2F'),
  ('lab-2', 'Computer Lab 2', 'Main Building, 2F'),
  ('lab-3', 'Computer Lab 3', 'Engineering Building, 3F'),
  ('lab-4', 'Computer Lab 4', 'Engineering Building, 3F');
