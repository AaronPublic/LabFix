-- =============================================================
-- Adds the Student / Employee ID column used by the sign-up page.
-- Only needed if you ran db/schema.sql BEFORE sign-up was added.
-- Run once, as the RDS master user:
--   mysql -h <RDS_ENDPOINT> -u admin -p labfix < db/migrations/001-add-school-id.sql
-- =============================================================

ALTER TABLE users
  ADD COLUMN school_id VARCHAR(20) NULL UNIQUE AFTER email;
