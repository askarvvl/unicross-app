-- UniCross Initial Schema
-- Migration: 20260408000001_initial_schema.sql
-- Creates all core tables with constraints, indexes, and RLS enabled.

-- =============================================================================
-- 1. STUDENTS
-- =============================================================================

CREATE TABLE students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  country_of_origin text NOT NULL,
  date_of_birth date,
  gpa_original decimal(4,2),
  gpa_scale text DEFAULT '4.0',
  gpa_converted decimal(3,2),
  toefl_score integer,
  ielts_score decimal(2,1),
  duolingo_score integer,
  sat_score integer,
  act_score integer,
  interests text[],
  preferred_countries text[],
  preferred_majors text[],
  budget_min integer,
  budget_max integer,
  intended_degree text DEFAULT 'bachelor',
  profile_completeness integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),

  CONSTRAINT students_user_id_unique UNIQUE (user_id),
  CONSTRAINT students_intended_degree_check CHECK (
    intended_degree IN ('bachelor', 'master', 'phd')
  ),
  CONSTRAINT students_profile_completeness_check CHECK (
    profile_completeness >= 0 AND profile_completeness <= 100
  ),
  CONSTRAINT students_gpa_converted_check CHECK (
    gpa_converted IS NULL OR (gpa_converted >= 0 AND gpa_converted <= 4.00)
  ),
  CONSTRAINT students_toefl_check CHECK (
    toefl_score IS NULL OR (toefl_score >= 0 AND toefl_score <= 120)
  ),
  CONSTRAINT students_ielts_check CHECK (
    ielts_score IS NULL OR (ielts_score >= 0 AND ielts_score <= 9.0)
  ),
  CONSTRAINT students_duolingo_check CHECK (
    duolingo_score IS NULL OR (duolingo_score >= 10 AND duolingo_score <= 160)
  ),
  CONSTRAINT students_sat_check CHECK (
    sat_score IS NULL OR (sat_score >= 400 AND sat_score <= 1600)
  ),
  CONSTRAINT students_act_check CHECK (
    act_score IS NULL OR (act_score >= 1 AND act_score <= 36)
  ),
  CONSTRAINT students_budget_check CHECK (
    budget_min IS NULL OR budget_max IS NULL OR budget_min <= budget_max
  )
);

ALTER TABLE students ENABLE ROW LEVEL SECURITY;

-- Indexes
CREATE INDEX idx_students_user_id ON students(user_id);
CREATE INDEX idx_students_country ON students(country_of_origin);
CREATE INDEX idx_students_intended_degree ON students(intended_degree);

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER students_updated_at
  BEFORE UPDATE ON students
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();


-- =============================================================================
-- 2. UNIVERSITIES
-- =============================================================================

CREATE TABLE universities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  rank integer,
  location text NOT NULL,
  country text NOT NULL DEFAULT 'USA',
  type text NOT NULL,
  tuition_international integer,
  enrollment_ug integer,
  acceptance_rate decimal(4,1),
  toefl_minimum integer,
  ielts_minimum decimal(2,1),
  duolingo_minimum integer,
  sat_policy text,
  sat_avg text,
  act_avg text,
  application_fee integer,
  application_platform text,
  financial_aid_for_intl boolean DEFAULT false,
  need_blind_for_intl boolean DEFAULT false,
  financial_docs text[],
  credential_evaluation text,
  deadline_ea text,
  deadline_ed text,
  deadline_rd text,
  deadline_financial_aid text,
  schools_and_colleges text[],
  popular_majors text[],
  description text,
  website_url text,
  logo_url text,
  created_at timestamptz DEFAULT now(),

  CONSTRAINT universities_type_check CHECK (
    type IN ('Public', 'Private')
  ),
  CONSTRAINT universities_acceptance_rate_check CHECK (
    acceptance_rate IS NULL OR (acceptance_rate >= 0 AND acceptance_rate <= 100)
  )
);

ALTER TABLE universities ENABLE ROW LEVEL SECURITY;

-- Indexes
CREATE INDEX idx_universities_slug ON universities(slug);
CREATE INDEX idx_universities_rank ON universities(rank);
CREATE INDEX idx_universities_country ON universities(country);
CREATE INDEX idx_universities_type ON universities(type);
CREATE INDEX idx_universities_acceptance_rate ON universities(acceptance_rate);
CREATE INDEX idx_universities_tuition ON universities(tuition_international);


-- =============================================================================
-- 3. MATCH RESULTS
-- =============================================================================

CREATE TABLE match_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  university_id uuid NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
  match_score integer NOT NULL,
  category text NOT NULL,
  explanation text NOT NULL,
  factors jsonb,
  created_at timestamptz DEFAULT now(),

  CONSTRAINT match_results_student_university_unique UNIQUE (student_id, university_id),
  CONSTRAINT match_results_score_check CHECK (
    match_score >= 0 AND match_score <= 100
  ),
  CONSTRAINT match_results_category_check CHECK (
    category IN ('reach', 'target', 'safety')
  )
);

ALTER TABLE match_results ENABLE ROW LEVEL SECURITY;

-- Indexes
CREATE INDEX idx_match_results_student_id ON match_results(student_id);
CREATE INDEX idx_match_results_university_id ON match_results(university_id);
CREATE INDEX idx_match_results_category ON match_results(category);
CREATE INDEX idx_match_results_score ON match_results(match_score);


-- =============================================================================
-- 4. APPLICATIONS
-- =============================================================================

CREATE TABLE applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  university_id uuid NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
  status text DEFAULT 'researching',
  application_type text,
  deadline date,
  submitted_at timestamptz,
  decision_at timestamptz,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),

  CONSTRAINT applications_student_university_unique UNIQUE (student_id, university_id),
  CONSTRAINT applications_status_check CHECK (
    status IN ('researching', 'preparing', 'submitted', 'under_review', 'accepted', 'rejected', 'waitlisted')
  ),
  CONSTRAINT applications_type_check CHECK (
    application_type IS NULL OR application_type IN ('EA', 'ED', 'ED2', 'RD', 'Rolling')
  )
);

ALTER TABLE applications ENABLE ROW LEVEL SECURITY;

-- Indexes
CREATE INDEX idx_applications_student_id ON applications(student_id);
CREATE INDEX idx_applications_university_id ON applications(university_id);
CREATE INDEX idx_applications_status ON applications(status);
CREATE INDEX idx_applications_deadline ON applications(deadline);

-- Auto-update updated_at trigger
CREATE TRIGGER applications_updated_at
  BEFORE UPDATE ON applications
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();


-- =============================================================================
-- 5. DOCUMENTS
-- =============================================================================

CREATE TABLE documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  application_id uuid REFERENCES applications(id) ON DELETE CASCADE,
  document_type text NOT NULL,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_size integer,
  status text DEFAULT 'not_uploaded',
  uploaded_at timestamptz,
  created_at timestamptz DEFAULT now(),

  CONSTRAINT documents_type_check CHECK (
    document_type IN ('transcript', 'essay', 'recommendation', 'test_score', 'financial', 'passport', 'other')
  ),
  CONSTRAINT documents_status_check CHECK (
    status IN ('not_uploaded', 'uploaded', 'verified')
  ),
  CONSTRAINT documents_file_size_check CHECK (
    file_size IS NULL OR (file_size > 0 AND file_size <= 10485760)
  )
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- Indexes
CREATE INDEX idx_documents_student_id ON documents(student_id);
CREATE INDEX idx_documents_application_id ON documents(application_id);
CREATE INDEX idx_documents_type ON documents(document_type);
CREATE INDEX idx_documents_status ON documents(status);


-- =============================================================================
-- 6. ESSAY REVIEWS
-- =============================================================================

CREATE TABLE essay_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  essay_text text NOT NULL,
  prompt_type text DEFAULT 'general',
  university_id uuid REFERENCES universities(id) ON DELETE SET NULL,
  feedback text NOT NULL,
  tone_score integer,
  structure_score integer,
  content_score integer,
  overall_score integer,
  suggestions text[],
  created_at timestamptz DEFAULT now(),

  CONSTRAINT essay_reviews_prompt_type_check CHECK (
    prompt_type IN ('general', 'common_app', 'supplemental', 'scholarship')
  ),
  CONSTRAINT essay_reviews_tone_score_check CHECK (
    tone_score IS NULL OR (tone_score >= 1 AND tone_score <= 10)
  ),
  CONSTRAINT essay_reviews_structure_score_check CHECK (
    structure_score IS NULL OR (structure_score >= 1 AND structure_score <= 10)
  ),
  CONSTRAINT essay_reviews_content_score_check CHECK (
    content_score IS NULL OR (content_score >= 1 AND content_score <= 10)
  ),
  CONSTRAINT essay_reviews_overall_score_check CHECK (
    overall_score IS NULL OR (overall_score >= 1 AND overall_score <= 10)
  )
);

ALTER TABLE essay_reviews ENABLE ROW LEVEL SECURITY;

-- Indexes
CREATE INDEX idx_essay_reviews_student_id ON essay_reviews(student_id);
CREATE INDEX idx_essay_reviews_university_id ON essay_reviews(university_id);
CREATE INDEX idx_essay_reviews_prompt_type ON essay_reviews(prompt_type);
