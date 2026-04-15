import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const profileSchema = z.object({
  full_name: z.string().min(1).max(200),
  email: z.string().email(),
  country_of_origin: z.string().min(1),
  date_of_birth: z.string().nullable().optional(),
  gpa_original: z.number().min(0).max(100).nullable().optional(),
  gpa_scale: z.enum(['4.0', '5.0', '10.0', '100', 'percentage']).optional(),
  gpa_converted: z.number().min(0).max(4.0).nullable().optional(),
  toefl_score: z.number().int().min(0).max(120).nullable().optional(),
  ielts_score: z.number().min(0).max(9).nullable().optional(),
  duolingo_score: z.number().int().min(0).max(160).nullable().optional(),
  sat_score: z.number().int().min(400).max(1600).nullable().optional(),
  act_score: z.number().int().min(1).max(36).nullable().optional(),
  interests: z.array(z.string()).optional(),
  preferred_countries: z.array(z.string()).optional(),
  // Two-letter US state code or null. Powers geographic proximity scoring
  // in the university matcher when USA is in preferred_countries.
  preferred_us_state: z
    .string()
    .length(2)
    .regex(/^[A-Z]{2}$/)
    .nullable()
    .optional(),
  preferred_majors: z.array(z.string()).optional(),
  budget_min: z.number().int().min(0).nullable().optional(),
  budget_max: z.number().int().min(0).nullable().optional(),
  intended_degree: z.enum(['bachelor', 'master', 'phd']).optional(),
});

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ data: null, error: 'Unauthorized' }, { status: 401 });
    }

    const { data, error } = await supabase
      .from('students')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error && error.code !== 'PGRST116') {
      return NextResponse.json({ data: null, error: 'Failed to fetch profile' }, { status: 500 });
    }

    return NextResponse.json({ data, error: null });
  } catch {
    return NextResponse.json({ data: null, error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ data: null, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = profileSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { data: null, error: 'Invalid input', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const profileData = {
      ...parsed.data,
      user_id: user.id,
      updated_at: new Date().toISOString(),
    };

    // Upsert: create if not exists, update if exists
    const { data, error } = await supabase
      .from('students')
      .upsert(profileData, { onConflict: 'user_id' })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ data: null, error: 'Failed to save profile' }, { status: 500 });
    }

    return NextResponse.json({ data, error: null });
  } catch {
    return NextResponse.json({ data: null, error: 'Internal server error' }, { status: 500 });
  }
}
