import { NextResponse } from 'next/server';
import { z } from 'zod';
import { reviewEssay } from '@/lib/ai/essay-coach';
import type { EssayInput } from '@/types';

const essayRequestSchema = z.object({
  essay_text: z
    .string()
    .min(50, 'Essay must be at least 50 characters')
    .max(20000, 'Essay must be under 20,000 characters'),
  prompt_type: z.enum(['general', 'common_app', 'supplemental', 'scholarship']),
  university_name: z.string().max(200).optional(),
  word_limit: z.number().int().min(50).max(5000).optional(),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = essayRequestSchema.safeParse(body);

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

    const input: EssayInput = parsed.data;
    const feedback = await reviewEssay(input);

    return NextResponse.json({ data: feedback, error: null });
  } catch {
    return NextResponse.json(
      { data: null, error: 'Failed to process essay review' },
      { status: 500 }
    );
  }
}
