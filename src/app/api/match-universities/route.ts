import { NextResponse } from 'next/server';
import { z } from 'zod';
import { matchUniversities } from '@/lib/ai/matcher';
import type { MatchInput, MatchUniversityInput } from '@/types';
import universitiesData from '@/data/universities_detailed.json';

const matchRequestSchema = z.object({
  gpa_converted: z.number().min(0).max(4.0),
  toefl_score: z.number().int().min(0).max(120).optional(),
  ielts_score: z.number().min(0).max(9).optional(),
  sat_score: z.number().int().min(400).max(1600).optional(),
  preferred_countries: z.array(z.string()),
  // Two-letter US state code, e.g. "CA". Optional — when present, the matcher
  // uses great-circle distance between this state and each US school's state
  // for the location factor instead of a flat country-level score.
  preferred_us_state: z
    .string()
    .length(2)
    .regex(/^[A-Z]{2}$/)
    .optional(),
  preferred_majors: z.array(z.string()),
  budget_min: z.number().int().min(0).optional(),
  budget_max: z.number().int().min(0).optional(),
  intended_degree: z.string().min(1),
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = matchRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          data: null,
          error: 'Invalid input',
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    // Transform university data into the shape the matcher expects
    const universities: MatchUniversityInput[] = (
      universitiesData as Array<{
        rank: number;
        name: string;
        location: string;
        tuition_international: number;
        acceptance_rate: number;
        international_requirements: {
          toefl_minimum: number;
          ielts_minimum: number;
          sat_policy: string;
          sat_avg: string;
          financial_aid_for_intl: boolean;
        };
        popular_majors: string[];
      }>
    ).map((u) => ({
      id: slugify(u.name),
      name: u.name,
      acceptance_rate: u.acceptance_rate,
      tuition_international: u.tuition_international,
      toefl_minimum: u.international_requirements.toefl_minimum,
      ielts_minimum: u.international_requirements.ielts_minimum,
      sat_policy: u.international_requirements.sat_policy,
      sat_avg: u.international_requirements.sat_avg,
      financial_aid_for_intl:
        u.international_requirements.financial_aid_for_intl,
      popular_majors: u.popular_majors,
      location: u.location,
      rank: u.rank,
    }));

    const input: MatchInput = {
      student: parsed.data,
      universities,
    };

    const results = await matchUniversities(input);

    return NextResponse.json({ data: results, error: null });
  } catch {
    return NextResponse.json(
      { data: null, error: 'Failed to process match request' },
      { status: 500 }
    );
  }
}
