import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const applicationSchema = z.object({
  university_id: z.string().uuid(),
  status: z.enum([
    'researching',
    'preparing',
    'submitted',
    'under_review',
    'accepted',
    'rejected',
    'waitlisted',
  ]).optional(),
  application_type: z.enum(['EA', 'ED', 'ED2', 'RD', 'Rolling']).nullable().optional(),
  deadline: z.string().nullable().optional(),
  notes: z.string().max(2000).optional(),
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

    // Get student ID
    const { data: student } = await supabase
      .from('students')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!student) {
      return NextResponse.json({ data: [], error: null });
    }

    const { data, error } = await supabase
      .from('applications')
      .select('*, universities(name, slug, rank, location, logo_url)')
      .eq('student_id', student.id)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ data: null, error: 'Failed to fetch applications' }, { status: 500 });
    }

    return NextResponse.json({ data, error: null });
  } catch {
    return NextResponse.json({ data: null, error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ data: null, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = applicationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { data: null, error: 'Invalid input', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { data: student } = await supabase
      .from('students')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!student) {
      return NextResponse.json({ data: null, error: 'Profile not found. Please create your profile first.' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('applications')
      .insert({
        student_id: student.id,
        ...parsed.data,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ data: null, error: 'You already have an application for this university' }, { status: 409 });
      }
      return NextResponse.json({ data: null, error: 'Failed to create application' }, { status: 500 });
    }

    return NextResponse.json({ data, error: null }, { status: 201 });
  } catch {
    return NextResponse.json({ data: null, error: 'Internal server error' }, { status: 500 });
  }
}
