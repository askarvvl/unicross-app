-- 20260414000001_rename_match_category.sql
-- Rename the match_results.category value 'safety' → 'strong_fit'.
--
-- The matching algorithm now labels high-likelihood matches as
-- "strong_fit" instead of "safety" so the badge shown on each card
-- matches the tier section it lives in (Top Match — Strong Fits).
-- Previously a high-scoring card landing in the Low Match section
-- would still show a green "SAFETY" badge, which was confusing.

-- 1. Drop the existing check constraint so we can migrate the rows.
ALTER TABLE match_results
  DROP CONSTRAINT IF EXISTS match_results_category_check;

-- 2. Backfill any existing rows from the old value to the new one.
UPDATE match_results
  SET category = 'strong_fit'
  WHERE category = 'safety';

-- 3. Re-add the check constraint with the new accepted values.
ALTER TABLE match_results
  ADD CONSTRAINT match_results_category_check
  CHECK (category IN ('reach', 'target', 'strong_fit'));
