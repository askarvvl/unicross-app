-- ═══════════════════════════════════════════════════════════════════════════
-- Fix: Allow anonymous (public) users to read the universities catalog
-- ═══════════════════════════════════════════════════════════════════════════
-- The initial RLS policy only allowed `authenticated` users to SELECT from
-- universities. This breaks:
--   1. The public /universities catalog page (visitors not yet signed in)
--   2. Any REST API read using the publishable/anon key
--
-- This patch adds a second policy granting SELECT to anon as well.
-- Safe to run multiple times (DROP IF EXISTS first).
-- ═══════════════════════════════════════════════════════════════════════════

DROP POLICY IF EXISTS "universities_select_public" ON universities;

CREATE POLICY "universities_select_public"
  ON universities
  FOR SELECT
  TO anon
  USING (true);

-- Verify: should return 101
SELECT COUNT(*) AS total FROM universities;

-- Verify: show top 5 by rank
SELECT rank, name, location, acceptance_rate
FROM universities
ORDER BY rank NULLS LAST
LIMIT 5;
