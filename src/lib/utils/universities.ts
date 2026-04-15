import universitiesData from '@/data/universities_detailed.json';

export interface UniversityDisplay {
  slug: string;
  name: string;
  rank: number;
  location: string;
  type: string;
  tuition_international: number;
  enrollment_ug: number;
  acceptance_rate: number;
  toefl_minimum: number;
  ielts_minimum: number;
  duolingo_minimum: number;
  sat_policy: string;
  sat_avg: string;
  act_avg: string;
  application_fee: number;
  application_platform: string;
  financial_aid_for_intl: boolean;
  need_blind_for_intl: boolean;
  financial_docs: string[];
  credential_evaluation: string;
  deadline_ea: string | null;
  deadline_ed: string | null;
  deadline_rd: string | null;
  deadline_financial_aid: string | null;
  schools_and_colleges: string[];
  popular_majors: string[];
  logo_url: string;
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

interface RawUni {
  rank: number;
  name: string;
  location: string;
  type: string;
  tuition_international: number;
  enrollment_ug: number;
  acceptance_rate: number;
  international_requirements: {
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
    deadlines: {
      early_action: string | null;
      early_decision: string | null;
      regular_decision: string | null;
      financial_aid_deadline: string | null;
    };
  };
  schools_and_colleges: string[];
  popular_majors: string[];
}

// Cache the mapped list — `universitiesData` is a 144 KB JSON import.
// Without this, every call to getAllUniversities() re-maps 101 rows.
let cachedUniversities: UniversityDisplay[] | null = null;
let cachedBySlug: Map<string, UniversityDisplay> | null = null;

export function getAllUniversities(): UniversityDisplay[] {
  if (cachedUniversities) return cachedUniversities;

  cachedUniversities = (universitiesData as RawUni[]).map((u) => ({
    slug: slugify(u.name),
    name: u.name,
    rank: u.rank,
    location: u.location,
    type: u.type,
    tuition_international: u.tuition_international,
    enrollment_ug: u.enrollment_ug,
    acceptance_rate: u.acceptance_rate,
    toefl_minimum: u.international_requirements.toefl_minimum,
    ielts_minimum: u.international_requirements.ielts_minimum,
    duolingo_minimum: u.international_requirements.duolingo_minimum,
    sat_policy: u.international_requirements.sat_policy,
    sat_avg: u.international_requirements.sat_avg,
    act_avg: u.international_requirements.act_avg,
    application_fee: u.international_requirements.application_fee,
    application_platform: u.international_requirements.application_platform,
    financial_aid_for_intl: u.international_requirements.financial_aid_for_intl,
    need_blind_for_intl: u.international_requirements.need_blind_for_intl,
    financial_docs: u.international_requirements.financial_docs,
    credential_evaluation: u.international_requirements.credential_evaluation,
    deadline_ea: u.international_requirements.deadlines.early_action,
    deadline_ed: u.international_requirements.deadlines.early_decision,
    deadline_rd: u.international_requirements.deadlines.regular_decision,
    deadline_financial_aid: u.international_requirements.deadlines.financial_aid_deadline,
    schools_and_colleges: u.schools_and_colleges,
    popular_majors: u.popular_majors,
    logo_url: `/logos/${slugify(u.name)}.png`,
  }));

  cachedBySlug = new Map(cachedUniversities.map((u) => [u.slug, u]));
  return cachedUniversities;
}

export function getUniversityBySlug(slug: string): UniversityDisplay | undefined {
  if (!cachedBySlug) getAllUniversities(); // populates the map
  return cachedBySlug!.get(slug);
}
