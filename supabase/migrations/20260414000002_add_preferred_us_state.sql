-- 20260414000002_add_preferred_us_state.sql
-- Add `preferred_us_state` column to the students table.
--
-- This powers the geographic proximity factor in the university matcher.
-- Previously every US school scored 100 on location for students who
-- picked "USA" as a preferred country, which flattened the location
-- factor and made every school look like a perfect location fit.
--
-- With a preferred state set, the matcher can compute great-circle
-- distance between state centroids and give real variation:
--   - Same state     → 100
--   - Same region    → 65–82
--   - Coast to coast → 10–28
--
-- Nullable because many students won't care which state they end up in,
-- and because non-USA-focused students don't need it. The CHECK constraint
-- ensures only valid two-letter uppercase codes are persisted.

ALTER TABLE students
  ADD COLUMN IF NOT EXISTS preferred_us_state text;

-- Enforce the shape at the DB level so garbage like 'ca' or 'California'
-- can't creep in via a bad client. The matcher's `isValidUsState` gate is
-- case-insensitive but we standardize on uppercase for storage.
ALTER TABLE students
  DROP CONSTRAINT IF EXISTS students_preferred_us_state_check;

ALTER TABLE students
  ADD CONSTRAINT students_preferred_us_state_check
  CHECK (preferred_us_state IS NULL OR preferred_us_state ~ '^[A-Z]{2}$');
