/**
 * University Matcher — Hybrid rule-based scoring + AI explanations
 *
 * Step 1: Deterministic per-factor scoring (academic, financial, program,
 *         location) followed by a selectivity-aware ceiling so a 3%-acceptance
 *         school never shows as a "strong fit" regardless of the student's
 *         other stats. The final score is a real admission-likelihood
 *         estimate — 0 means "don't bother", 100 means "you're a shoo-in".
 * Step 2: Claude API generates tier-aware "Why this match?" explanations.
 *         Top tier reads as encouragement; reach tier is honest about the
 *         specific gap (GPA below typical admits, hyper-selective, etc.)
 *
 * Tiers are assigned by the student's final match score, NOT by raw school
 * selectivity. A strong student who's competitive for most schools will see
 * a packed `top` list and empty `mid` / `low` lists — and vice versa for a
 * weaker profile.
 */

import Anthropic from '@anthropic-ai/sdk';
import type {
  MatchInput,
  MatchResult,
  MatchResultSet,
  MatchFactors,
  MatchStudentInput,
  MatchUniversityInput,
} from '@/types';
import {
  parseStateFromLocation,
  stateDistanceMiles,
  locationFitScoreFromMiles,
  isValidUsState,
} from '@/lib/data/usStates';

// ─── Constants ──────────────────────────────────────────────────────

const WEIGHTS = {
  academic: 0.35,
  financial: 0.25,
  program: 0.25,
  location: 0.15,
} as const;

// Max schools per tier. Tiers are allowed to be empty — we don't force-fill
// them with backfill picks because that dilutes the personalization.
const MAX_PER_TIER = 6;

// Score thresholds for tier assignment. Must stay aligned with `categorize()`.
const TOP_THRESHOLD = 75; // >= 75  → top match   (strong_fit)
const MID_THRESHOLD = 50; // 50–74  → mid match   (target)
// < 50                              → low match   (reach)

// ─── Rule-based scoring helpers ─────────────────────────────────────

function parseSatRange(satAvg: string): { low: number; high: number } | null {
  const match = satAvg.match(/(\d{3,4})\s*[-–]\s*(\d{3,4})/);
  if (!match) return null;
  return { low: parseInt(match[1], 10), high: parseInt(match[2], 10) };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function estimateTargetGpa(acceptanceRate: number): number {
  // Rough typical-admit GPA based on school selectivity.
  if (acceptanceRate <= 10) return 3.9;
  if (acceptanceRate <= 25) return 3.75;
  if (acceptanceRate <= 50) return 3.45;
  return 3.1;
}

function scoreAcademicFit(
  student: MatchStudentInput,
  uni: MatchUniversityInput
): number {
  let score = 0;
  let factorCount = 0;

  // --- GPA vs estimated typical admit GPA ---
  // Signed diff — being ABOVE the target is always good; only below hurts.
  const targetGpa = estimateTargetGpa(uni.acceptance_rate);
  const gpaDiff = student.gpa_converted - targetGpa;

  if (gpaDiff >= 0.1) score += 100;
  else if (gpaDiff >= 0) score += 95;
  else if (gpaDiff >= -0.2) score += 75;
  else if (gpaDiff >= -0.4) score += 55;
  else if (gpaDiff >= -0.6) score += 35;
  else score += clamp(Math.round(30 + gpaDiff * 40), 0, 100);
  factorCount++;

  // --- TOEFL ---
  if (student.toefl_score !== undefined && uni.toefl_minimum > 0) {
    const toeflDiff = student.toefl_score - uni.toefl_minimum;
    if (toeflDiff >= 10) score += 100;
    else if (toeflDiff >= 0) score += 85;
    else if (toeflDiff >= -5) score += 50;
    else score += clamp(20 + toeflDiff * 4, 0, 100);
    factorCount++;
  }

  // --- IELTS ---
  if (student.ielts_score !== undefined && uni.ielts_minimum > 0) {
    const ieltsDiff = student.ielts_score - uni.ielts_minimum;
    if (ieltsDiff >= 0.5) score += 100;
    else if (ieltsDiff >= 0) score += 85;
    else if (ieltsDiff >= -0.5) score += 50;
    else score += clamp(20 + ieltsDiff * 40, 0, 100);
    factorCount++;
  }

  // --- SAT ---
  const satRange = parseSatRange(uni.sat_avg);
  if (student.sat_score !== undefined && satRange) {
    const midSat = (satRange.low + satRange.high) / 2;
    const satDiff = student.sat_score - midSat;
    if (satDiff >= 50) score += 100;
    else if (satDiff >= 0) score += 90;
    else if (satDiff >= -50) score += 70;
    else if (satDiff >= -100) score += 45;
    else score += clamp(Math.round(30 + satDiff / 5), 0, 100);
    factorCount++;
  } else if (
    student.sat_score === undefined &&
    uni.sat_policy.toLowerCase().includes('required')
  ) {
    // Penalty if SAT is required but the student has none.
    score += 20;
    factorCount++;
  }

  return factorCount > 0 ? Math.round(score / factorCount) : 50;
}

function scoreFinancialFit(
  student: MatchStudentInput,
  uni: MatchUniversityInput
): number {
  let score = 50; // neutral default when no budget given

  const budget = student.budget_max ?? student.budget_min;
  if (budget !== undefined && uni.tuition_international > 0) {
    const ratio = budget / uni.tuition_international;
    if (ratio >= 1.2) score = 95;
    else if (ratio >= 1.0) score = 85;
    else if (ratio >= 0.85) score = 65;
    else if (ratio >= 0.7) score = 45;
    else if (ratio >= 0.5) score = 25;
    else score = 10;
  }

  // Financial aid bonus — can rescue a borderline budget situation.
  if (uni.financial_aid_for_intl) {
    score = Math.min(100, score + 15);
  }

  return clamp(Math.round(score), 0, 100);
}

function scoreProgramFit(
  student: MatchStudentInput,
  uni: MatchUniversityInput
): number {
  if (student.preferred_majors.length === 0) return 50;

  const studentMajorsLower = student.preferred_majors.map((m) =>
    m.toLowerCase()
  );
  const uniMajorsLower = uni.popular_majors.map((m) => m.toLowerCase());

  let matches = 0;
  for (const sm of studentMajorsLower) {
    for (const um of uniMajorsLower) {
      // Fuzzy: substring either way, or a significant shared word (>=4 chars).
      if (um.includes(sm) || sm.includes(um)) {
        matches++;
        break;
      }
      const smWords = sm.split(/\s+/).filter((w) => w.length >= 4);
      const umWords = um.split(/\s+/).filter((w) => w.length >= 4);
      const hasOverlap = smWords.some((sw) =>
        umWords.some((uw) => sw === uw || uw.includes(sw) || sw.includes(uw))
      );
      if (hasOverlap) {
        matches++;
        break;
      }
    }
  }

  const matchRatio = matches / student.preferred_majors.length;
  return clamp(Math.round(matchRatio * 100), 0, 100);
}

/**
 * Score how well a university's location matches the student's preferences.
 *
 * The hierarchy:
 *   1. If the student picked a preferred US state AND the university is in
 *      the US, score by great-circle distance between state centroids.
 *      Same state → 100, coast-to-coast → ~10. This is what produces real
 *      variation in the location factor for US-heavy profiles.
 *   2. Otherwise, fall back to country-level matching. Any university in a
 *      preferred country gets a flat 70 (not 100 — we don't know how close
 *      it is to where the student actually wants to live).
 *   3. No country match → 15.
 *
 * Returning 70 (not 100) for a country match without a state anchor is
 * intentional: it means a student who only says "USA" gets the same
 * mid-range score for every US school, rather than every school looking
 * like a perfect location fit and washing out the factor entirely.
 */
function scoreLocationFit(
  student: MatchStudentInput,
  uni: MatchUniversityInput
): number {
  if (student.preferred_countries.length === 0) return 50;

  const uniLocation = uni.location.toLowerCase();

  // Per-country substring patterns for detecting non-US matches.
  const countryPatterns: Record<string, string[]> = {
    uk: ['united kingdom', 'england', 'scotland', 'wales', ', uk'],
    canada: ['canada', ', on', ', bc', ', qc', ', ab'],
    germany: ['germany'],
    netherlands: ['netherlands'],
    france: ['france'],
    australia: ['australia'],
    japan: ['japan'],
    'south korea': ['south korea', 'korea'],
    turkey: ['turkey'],
    uae: ['uae', 'united arab emirates'],
  };

  const prefersUsa = student.preferred_countries.some(
    (c) => c.toLowerCase() === 'usa' || c.toLowerCase() === 'united states'
  );
  const uniStateCode = parseStateFromLocation(uni.location);
  const uniIsInUsa = uniStateCode !== null;

  // --- Priority 1: distance-based scoring when both sides pin down a state
  if (
    prefersUsa &&
    uniIsInUsa &&
    student.preferred_us_state &&
    isValidUsState(student.preferred_us_state)
  ) {
    const miles = stateDistanceMiles(
      student.preferred_us_state,
      uniStateCode
    );
    return locationFitScoreFromMiles(miles);
  }

  // --- Priority 2: country-level match (no state anchor)
  if (prefersUsa && uniIsInUsa) {
    // Student wants USA but didn't specify a state. Give a mid-range score
    // so every US school doesn't look identical to the matcher.
    return 70;
  }

  for (const country of student.preferred_countries) {
    const key = country.toLowerCase();
    if (key === 'usa' || key === 'united states') continue; // handled above
    const patterns = countryPatterns[key];
    if (patterns) {
      const found = patterns.some((p) => uniLocation.includes(p));
      if (found) return 70;
    }
    // Fallback: direct substring check
    if (uniLocation.includes(key)) return 70;
  }

  return 15; // No location match
}

// ─── Selectivity ceiling ────────────────────────────────────────────

/**
 * Maximum possible match score at a school of this selectivity. A perfect
 * profile at a 3% school still can't score above ~55 — there's just too
 * much competition for admission to call it a "strong fit."
 *
 * The curve is calibrated so:
 *   - Top 10 elites (≤5%)  → reach territory no matter what
 *   - Strong selective (≤15%) → borderline target at best
 *   - Moderate (≤30%)       → can be top match for a solid student
 *   - Approachable (≤55%)   → top match for most decent profiles
 *   - Open (>55%)          → uncapped
 */
function selectivityCeiling(acceptanceRate: number): number {
  if (acceptanceRate <= 5) return 55;
  if (acceptanceRate <= 10) return 65;
  if (acceptanceRate <= 15) return 72;
  if (acceptanceRate <= 20) return 78;
  if (acceptanceRate <= 30) return 85;
  if (acceptanceRate <= 40) return 90;
  if (acceptanceRate <= 55) return 95;
  return 100;
}

// ─── Compute scores for all universities ────────────────────────────

type Scored = {
  uni: MatchUniversityInput;
  factors: MatchFactors;
  baseFit: number;
  ceiling: number;
  score: number;
};

function computeScores(input: MatchInput): Scored[] {
  return input.universities.map((uni) => {
    const factors: MatchFactors = {
      academic: scoreAcademicFit(input.student, uni),
      financial: scoreFinancialFit(input.student, uni),
      program: scoreProgramFit(input.student, uni),
      location: scoreLocationFit(input.student, uni),
    };

    const baseFit =
      factors.academic * WEIGHTS.academic +
      factors.financial * WEIGHTS.financial +
      factors.program * WEIGHTS.program +
      factors.location * WEIGHTS.location;

    // Apply the selectivity ceiling as a proportional scale. A perfect fit
    // at a 3% school scores 55; a perfect fit at a 60% school scores 100.
    // A weaker fit at the same schools scales down accordingly.
    const ceiling = selectivityCeiling(uni.acceptance_rate);
    const score = clamp(Math.round((baseFit * ceiling) / 100), 0, 100);

    return { uni, factors, baseFit, ceiling, score };
  });
}

function categorize(score: number): 'strong_fit' | 'target' | 'reach' {
  if (score >= TOP_THRESHOLD) return 'strong_fit';
  if (score >= MID_THRESHOLD) return 'target';
  return 'reach';
}

// ─── Tier selection (score-based, no backfill) ──────────────────────

type Tier = 'top' | 'mid' | 'low';
type TieredScored = Scored & { tier: Tier };

/**
 * Bucket every school into top / mid / low based purely on its personalized
 * match score. We sort each tier best-first and cap it at `MAX_PER_TIER`.
 *
 * Tiers can be empty. A strong student will naturally fill `top`, a weaker
 * student will fill `low` — that's the whole point.
 */
function selectByScore(scored: Scored[]): {
  top: TieredScored[];
  mid: TieredScored[];
  low: TieredScored[];
} {
  const sorted = [...scored].sort((a, b) => b.score - a.score);

  const top: TieredScored[] = [];
  const mid: TieredScored[] = [];
  const low: TieredScored[] = [];

  for (const s of sorted) {
    if (s.score >= TOP_THRESHOLD) {
      if (top.length < MAX_PER_TIER) top.push({ ...s, tier: 'top' });
    } else if (s.score >= MID_THRESHOLD) {
      if (mid.length < MAX_PER_TIER) mid.push({ ...s, tier: 'mid' });
    } else {
      if (low.length < MAX_PER_TIER) low.push({ ...s, tier: 'low' });
    }
  }

  // `low` is already sorted best-first, but reach schools are usually more
  // interesting sorted by prestige/name recognition — reverse so the
  // hardest reaches bubble up first (they're often the student's dream).
  low.sort((a, b) => a.uni.acceptance_rate - b.uni.acceptance_rate);

  return { top, mid, low };
}

// ─── Claude API: generate tier-aware explanations ───────────────────

async function generateExplanations(
  student: MatchStudentInput,
  scored: TieredScored[]
): Promise<Map<string, string>> {
  const explanationMap = new Map<string, string>();

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || scored.length === 0) {
    return explanationMap;
  }

  const client = new Anthropic({ apiKey });

  const matchSummaries = scored.map((s) => ({
    university_id: s.uni.id,
    university_name: s.uni.name,
    match_score: s.score,
    tier: s.tier,
    acceptance_rate: s.uni.acceptance_rate,
    academic_score: s.factors.academic,
    financial_score: s.factors.financial,
    program_score: s.factors.program,
    location_score: s.factors.location,
    tuition: s.uni.tuition_international,
    popular_majors: s.uni.popular_majors.slice(0, 5),
  }));

  const prompt = `You are a university admissions counselor helping an international student understand their personalized university matches.

Student profile:
- GPA (4.0 scale): ${student.gpa_converted}
- TOEFL: ${student.toefl_score ?? 'Not provided'}
- IELTS: ${student.ielts_score ?? 'Not provided'}
- SAT: ${student.sat_score ?? 'Not provided'}
- Preferred countries: ${student.preferred_countries.join(', ') || 'Any'}
- Preferred majors: ${student.preferred_majors.join(', ') || 'Undecided'}
- Budget: ${student.budget_max ? `$${student.budget_max}/year` : 'Not specified'}
- Intended degree: ${student.intended_degree}

Here are the universities grouped by tier, with pre-computed scores:
${JSON.stringify(matchSummaries, null, 2)}

For each university, write a 2-3 sentence personalized explanation. Your tone depends on the tier:

- tier "top" (strong fit, match_score ≥ 75): Be encouraging. Explain WHY the student's profile aligns well — reference their GPA, scores, and interests vs the school's strengths. Make them feel confident applying.

- tier "mid" (target, match_score 50-74): Be balanced. Acknowledge the fit but point out what's competitive or what they could strengthen. Realistic, not gushing.

- tier "low" (reach, match_score < 50): Be HONEST about the gap. Do NOT call it a safety or gush about the school. Name the specific reason it's a stretch: "Your 3.75 GPA is below the typical admitted student (~3.95)", "${"{school}"} only accepts X% of applicants", "Tuition of $X exceeds your $Y budget by a wide margin", "SAT below the middle-50 range", etc. Encourage the student to apply if it's a dream school, but be realistic.

Never invent numbers you can't see in the data. Never recommend a safety-school mindset for a reach — reach schools are reaches, full stop.

Respond ONLY with a valid JSON array. No markdown code fences, no extra text. Format:
[{"university_id": "...", "explanation": "..."}]`;

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
    });

    const textBlock = response.content.find((block) => block.type === 'text');
    if (!textBlock || textBlock.type !== 'text') return explanationMap;

    const raw = textBlock.text.trim();
    const jsonStr = raw.replace(/^```json?\s*/i, '').replace(/\s*```$/i, '');
    const parsed: Array<{ university_id: string; explanation: string }> =
      JSON.parse(jsonStr);

    for (const item of parsed) {
      explanationMap.set(item.university_id, item.explanation);
    }
  } catch {
    // API failure is non-fatal — the rule-based fallback covers every card.
  }

  return explanationMap;
}

// ─── Fallback explanation (rule-based, never calls an API) ──────────

/**
 * Generate a personalized explanation without Claude. Used when the API key
 * is missing or the request fails, and kept honest about the tier — reach
 * schools get a real "here's why it's hard" sentence, not a "safety school"
 * pleasantry.
 */
function fallbackExplanation(s: TieredScored): string {
  const { uni, score, factors, tier } = s;
  const acceptPct = `${uni.acceptance_rate}%`;

  if (tier === 'top') {
    const strengths: string[] = [];
    if (factors.academic >= 85) strengths.push('academic profile');
    if (factors.program >= 75) strengths.push('program alignment');
    if (factors.financial >= 75) strengths.push('budget fit');
    if (factors.location >= 75) strengths.push('location preference');
    const strengthText =
      strengths.length > 0
        ? ` Your ${strengths.slice(0, 2).join(' and ')} ${
            strengths.length === 1 ? 'is' : 'are'
          } well-matched to their typical admits.`
        : '';
    return `${uni.name} is a strong realistic fit at ${score}% match.${strengthText} Apply with confidence.`;
  }

  if (tier === 'mid') {
    const weakest = (Object.entries(factors) as Array<[keyof MatchFactors, number]>)
      .sort((a, b) => a[1] - b[1])[0];
    return `${uni.name} is a reasonable target at ${score}% match. Your profile is in the ballpark for their typical admits, though a stronger ${weakest[0]} fit (currently ${weakest[1]}/100) would improve your odds.`;
  }

  // Reach — be honest about the gap
  const reasons: string[] = [];
  if (uni.acceptance_rate <= 15) {
    reasons.push(`only ${acceptPct} of applicants get in`);
  }
  if (factors.academic < 60) {
    reasons.push(`your academic profile is below their typical admitted student`);
  }
  if (factors.financial < 50) {
    reasons.push(`tuition significantly exceeds your budget`);
  }
  if (factors.program < 50) {
    reasons.push(`their program focus doesn't align with your interests`);
  }
  if (factors.location < 30) {
    reasons.push(`it's outside your preferred countries`);
  }

  const reasonText =
    reasons.length > 0
      ? ` — ${reasons.slice(0, 2).join(', and ')}`
      : '';

  return `${uni.name} is a reach at ${score}% match${reasonText}. Apply if it's a dream school, but anchor your list with stronger fits.`;
}

// ─── Result assembly ────────────────────────────────────────────────

function buildResult(
  s: TieredScored,
  explanations: Map<string, string>
): MatchResult {
  const score = clamp(s.score, 0, 100);
  return {
    university_id: s.uni.id,
    university_name: s.uni.name,
    match_score: score,
    category: categorize(score),
    explanation: explanations.get(s.uni.id) ?? fallbackExplanation(s),
    factors: s.factors,
  };
}

// ─── Public API ─────────────────────────────────────────────────────

/**
 * Run the full matcher pipeline.
 *
 * Each tier is capped at `MAX_PER_TIER` and assigned by the student's real
 * personalized score — no forced quotas, no backfill across tiers. A strong
 * student who's competitive for most schools will see a full `top` list and
 * empty `mid` / `low`. A weaker student will see the reverse.
 */
export async function matchUniversities(
  input: MatchInput
): Promise<MatchResultSet> {
  // Step 1: Rule-based scoring for every university
  const scored = computeScores(input);

  // Step 2: Bucket by score (no forced backfill)
  const { top, mid, low } = selectByScore(scored);
  const selected = [...top, ...mid, ...low];

  // Step 3: Generate tier-aware AI explanations for just the selected schools
  const explanations = await generateExplanations(input.student, selected);

  // Step 4: Assemble
  return {
    top: top.map((s) => buildResult(s, explanations)),
    mid: mid.map((s) => buildResult(s, explanations)),
    low: low.map((s) => buildResult(s, explanations)),
  };
}
