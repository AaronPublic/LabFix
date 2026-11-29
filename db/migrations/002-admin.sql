-- =============================================================
-- Migration 002: Admin role, user management, editable report form,
-- and the admin-only audit log.
--
-- Only for a database made with an OLDER db/schema.sql.
-- (A new database: just run db/schema.sql, it already has all of this.)
-- Run ONCE, as the RDS master user (the app account cannot ALTER tables):
--   mysql -h <RDS_ENDPOINT> -u admin -p labfix < db/migrations/002-admin.sql
-- Take an RDS snapshot first.
-- =============================================================

-- Users: the Admin role, deactivation, and "log out everywhere" after a password reset.
ALTER TABLE users
  MODIFY role ENUM('reporter','it_support','admin') NOT NULL,
  ADD COLUMN active TINYINT(1) NOT NULL DEFAULT 1 AFTER password_hash,
  ADD COLUMN password_changed_at DATETIME(3) NULL AFTER active;

-- Labs: hide instead of delete, and a display order.
ALTER TABLE labs
  ADD COLUMN active TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN sort_order INT NOT NULL DEFAULT 0;
UPDATE labs SET sort_order = CAST(SUBSTRING_INDEX(id, '-', -1) AS UNSIGNED) WHERE id REGEXP '^lab-[0-9]+$';

-- Reports: the photo can be made optional, and answers to custom fields.
ALTER TABLE reports
  MODIFY photo_key VARCHAR(255) NULL,
  ADD COLUMN custom_answers JSON NULL AFTER photo_key;

CREATE TABLE IF NOT EXISTS settings (
  name        VARCHAR(50) PRIMARY KEY,
  value       JSON NOT NULL,
  updated_at  DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  updated_by  VARCHAR(36) NULL
);

CREATE TABLE IF NOT EXISTS audit_log (
  id           BIGINT AUTO_INCREMENT PRIMARY KEY,
  actor_id     VARCHAR(36) NULL,
  actor_name   VARCHAR(254) NOT NULL,
  actor_role   VARCHAR(20) NULL,
  action       VARCHAR(40) NOT NULL,
  target_type  VARCHAR(20) NULL,
  target_id    VARCHAR(40) NULL,
  summary      VARCHAR(300) NOT NULL,
  details      JSON NULL,
  ip           VARCHAR(45) NULL,
  created_at   DATETIME(3) NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  INDEX idx_audit_created (created_at),
  INDEX idx_audit_action (action),
  INDEX idx_audit_actor (actor_id)
);

-- Copy the existing report history into the audit log, so past activity is kept.
-- The first history row of each report is its submission.
-- Run-once guard: nothing is copied if the audit log already has rows.
INSERT INTO audit_log (actor_id, actor_name, actor_role, action, target_type, target_id, summary, details, created_at)
SELECT h.changed_by,
       u.name,
       u.role,
       IF(h.id = f.first_id, 'report.submitted', 'report.status_changed'),
       'report',
       CONCAT('LF-', LPAD(h.report_id, 4, '0')),
       IF(h.id = f.first_id,
          CONCAT('Submitted LF-', LPAD(h.report_id, 4, '0'), ' (', r.pc_number, ', ', r.issue_type, ')'),
          CONCAT('Moved LF-', LPAD(h.report_id, 4, '0'), ' to ', h.status)),
       JSON_OBJECT('status', h.status, 'remarks', COALESCE(h.remarks, '')),
       h.changed_at
FROM report_history h
JOIN users u ON u.id = h.changed_by
JOIN reports r ON r.id = h.report_id
JOIN (SELECT report_id, MIN(id) AS first_id FROM report_history GROUP BY report_id) f ON f.report_id = h.report_id
WHERE NOT EXISTS (SELECT 1 FROM (SELECT id FROM audit_log LIMIT 1) existing);

-- Next: create the first Admin account
--   node --env-file=.env.local scripts/create-user.mjs --role admin --name "Your Name" --email you@school.edu
