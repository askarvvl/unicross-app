/**
 * UniCross — Shared TypeScript Interfaces
 */

// ─── Student ────────────────────────────────────────────────────────

export interface Student {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  country_of_origin: string;
  date_of_birth: string | null;
  gpa_original: number | null;
  gpa_scale: '4.0' | '5.0' | '10.0' | '100' | 'percentage';
  gpa_converted: number | null;
  toefl_score: number | null;
  ielts_score: number | null;
  duolingo_score: number | null;
  sat_score: number | null;
  act_score: number | null;
  interests: string[];
  preferred_countries: string[];
  /**
   * Two-letter US state code (e.g. `"CA"`, `"NY"`). Optional — only set when
   * the student has USA in `preferred_countries` and has told us where they'd
   * like to live. Drives geographic proximity scoring in the matcher so US
   * schools aren't all scored identically on location.
   */
  preferred_us_state: string | null;
  preferred_majors: string[];
  budget_min: number | null;
  budget_max: number | null;
  intended_degree: 'bachelor' | 'master' | 'phd';
  created_at: string;
  updated_at: string;
}

// ─── University ─────────────────────────────────────────────────────

export interface UniversityDeadlines {
  early_action: string | null;
  early_decision: string | null;
  regular_decision: string | null;
  financial_aid_deadline: string | null;
}

export interface UniversityRequirements {
  toefl_minimum: number;
  ielts_minimum: number;
  duolingo_minimum: number;
  sat_policy: string;
  sat_avg: string;
  act_avg: string;
  application_fee: number;
  application_platform: string;
  financial_docs: string[];
  credential_evaluation: string;
  financial_aid_for_intl: boolean;
  need_blind_for_intl: boolean;
  deadlines: UniversityDeadlines;
}

export interface University {
  rank: number;
  name: string;
  location: string;
  type: string;
  tuition_international: number;
  enrollment_ug: number;
  acceptance_rate: number;
  international_requirements: UniversityRequirements;
  schools_and_colleges: string[];
  popular_majors: string[];
}

// ─── AI Matcher ─────────────────────────────────────────────────────

export interface MatchStudentInput {
  gpa_converted: number;
  toefl_score?: number;
  ielts_score?: number;
  sat_score?: number;
  preferred_countries: string[];
  /**
   * Two-letter US state code. If set (and USA is in preferred_countries),
   * the matcher scores geographic proximity between this state and each
   * university's state instead of giving every US school a flat location
   * score.
   */
  preferred_us_state?: string;
  preferred_majors: string[];
  budget_min?: number;
  budget_max?: number;
  intended_degree: string;
}

export interface MatchUniversityInput {
  id: string;
  name: string;
  acceptance_rate: number;
  tuition_international: number;
  toefl_minimum: number;
  ielts_minimum: number;
  sat_policy: string;
  sat_avg: string;
  financial_aid_for_intl: boolean;
  popular_majors: string[];
  location: string;
  rank: number;
}

export interface MatchInput {
  student: MatchStudentInput;
  universities: MatchUniversityInput[];
}

export interface MatchFactors {
  academic: number;
  financial: number;
  program: number;
  location: number;
}

export interface MatchResult {
  university_id: string;
  university_name: string;
  match_score: number;
  /**
   * Derived from `match_score` and aligned with the tier the card lives in:
   *   - `strong_fit` (score >= 75) — top match, student's profile aligns well
   *   - `target`     (score 50–74) — mid match, reasonable shot
   *   - `reach`      (score < 50)  — low match, stretch / reach
   */
  category: 'strong_fit' | 'target' | 'reach';
  explanation: string;
  factors: MatchFactors;
}

/**
 * Split match result — the matcher returns up to `MAX_PER_TIER` schools per
 * tier. Tiers are assigned by the student's personalized match score, NOT by
 * raw school selectivity, so a student who's competitive for most schools
 * will see a full `top` list and mostly-empty `mid` / `low` lists, while a
 * student with a weaker profile will see the reverse.
 */
export interface MatchResultSet {
  top: MatchResult[];
  mid: MatchResult[];
  low: MatchResult[];
}

// ─── AI Essay Coach ─────────────────────────────────────────────────

export interface EssayInput {
  essay_text: string;
  prompt_type: 'general' | 'common_app' | 'supplemental' | 'scholarship';
  university_name?: string;
  word_limit?: number;
}

export interface EssayFeedback {
  feedback: string;
  tone_score: number;
  structure_score: number;
  content_score: number;
  overall_score: number;
  suggestions: string[];
}
