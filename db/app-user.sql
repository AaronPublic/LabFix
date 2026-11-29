-- =============================================================
-- The database account the app uses (least privilege: it can read,
-- add and change rows, but cannot drop tables or delete data).
-- Run once as the RDS master user, AFTER schema.sql:
--   mysql -h <RDS_ENDPOINT> -u admin -p labfix
--   then paste the two lines below, with your own strong password.
-- Put the same password in .env.local as DB_PASSWORD.
-- =============================================================

CREATE USER 'labfix_app'@'%' IDENTIFIED BY 'CHANGE-ME-to-a-long-random-password';
GRANT SELECT, INSERT, UPDATE ON labfix.* TO 'labfix_app'@'%';
