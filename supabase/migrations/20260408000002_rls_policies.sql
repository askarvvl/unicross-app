-- UniCross Row Level Security Policies
-- Migration: 20260408000002_rls_policies.sql
-- Defines access control for all tables.

-- =============================================================================
-- 1. STUDENTS — users can read/write only their own profile
-- =============================================================================

CREATE POLICY "students_select_own"
  ON students
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "students_insert_own"
  ON students
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "students_update_own"
  ON students
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);


-- =============================================================================
-- 2. UNIVERSITIES — readable by all authenticated users
--    Only service_role (server-side) can insert/update/delete.
--    No explicit policies for INSERT/UPDATE/DELETE means they are denied
--    for all roles except service_role which bypasses RLS.
-- =============================================================================

CREATE POLICY "universities_select_authenticated"
  ON universities
  FOR SELECT
  TO authenticated
  USING (true);


-- =============================================================================
-- 3. MATCH RESULTS — students can read their own matches,
--    insert only for their own student_id
-- =============================================================================

-- To resolve student ownership, we join through the students table.
-- The subquery checks that the student_id belongs to the current user.

CREATE POLICY "match_results_select_own"
  ON match_results
  FOR SELECT
  TO authenticated
  USING (
    student_id IN (
      SELECT id FROM students WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "match_results_insert_own"
  ON match_results
  FOR INSERT
  TO authenticated
  WITH CHECK (
    student_id IN (
      SELECT id FROM students WHERE user_id = auth.uid()
    )
  );


-- =============================================================================
-- 4. APPLICATIONS — full CRUD for own applications
-- =============================================================================

CREATE POLICY "applications_select_own"
  ON applications
  FOR SELECT
  TO authenticated
  USING (
    student_id IN (
      SELECT id FROM students WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "applications_insert_own"
  ON applications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    student_id IN (
      SELECT id FROM students WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "applications_update_own"
  ON applications
  FOR UPDATE
  TO authenticated
  USING (
    student_id IN (
      SELECT id FROM students WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    student_id IN (
      SELECT id FROM students WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "applications_delete_own"
  ON applications
  FOR DELETE
  TO authenticated
  USING (
    student_id IN (
      SELECT id FROM students WHERE user_id = auth.uid()
    )
  );


-- =============================================================================
-- 5. DOCUMENTS — full CRUD for own documents
-- =============================================================================

CREATE POLICY "documents_select_own"
  ON documents
  FOR SELECT
  TO authenticated
  USING (
    student_id IN (
      SELECT id FROM students WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "documents_insert_own"
  ON documents
  FOR INSERT
  TO authenticated
  WITH CHECK (
    student_id IN (
      SELECT id FROM students WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "documents_update_own"
  ON documents
  FOR UPDATE
  TO authenticated
  USING (
    student_id IN (
      SELECT id FROM students WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    student_id IN (
      SELECT id FROM students WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "documents_delete_own"
  ON documents
  FOR DELETE
  TO authenticated
  USING (
    student_id IN (
      SELECT id FROM students WHERE user_id = auth.uid()
    )
  );


-- =============================================================================
-- 6. ESSAY REVIEWS — students can read and create their own reviews
-- =============================================================================

CREATE POLICY "essay_reviews_select_own"
  ON essay_reviews
  FOR SELECT
  TO authenticated
  USING (
    student_id IN (
      SELECT id FROM students WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "essay_reviews_insert_own"
  ON essay_reviews
  FOR INSERT
  TO authenticated
  WITH CHECK (
    student_id IN (
      SELECT id FROM students WHERE user_id = auth.uid()
    )
  );
