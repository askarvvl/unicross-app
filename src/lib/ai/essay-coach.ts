/**
 * Essay Coach — AI-powered essay review from an admissions officer perspective
 *
 * Calls Claude API to evaluate tone, structure, and content of a personal
 * essay and returns structured, actionable feedback.
 */

import Anthropic from '@anthropic-ai/sdk';
import type { EssayInput, EssayFeedback } from '@/types';

// ─── Prompt construction ────────────────────────────────────────────

function buildSystemPrompt(): string {
  return `You are an experienced university admissions officer with 15+ years of reviewing personal essays at top universities. You are warm, direct, and constructive. You have deep expertise in what makes essays stand out in competitive admissions pools.

Your evaluation style:
- Be specific. Instead of "good writing," say exactly what works and why.
- Be actionable. Every improvement suggestion should be concrete enough that the student can immediately apply it.
- Be encouraging but honest. Don't sugarcoat fundamental issues, but always frame feedback constructively.
- Consider the international student perspective. Many applicants are writing in a second language.`;
}

function buildUserPrompt(input: EssayInput): string {
  const wordCount = input.essay_text
    .split(/\s+/)
    .filter((w) => w.length > 0).length;

  const promptTypeLabels: Record<EssayInput['prompt_type'], string> = {
    general: 'General personal essay',
    common_app: 'Common Application personal essay',
    supplemental: 'Supplemental essay (university-specific)',
    scholarship: 'Scholarship application essay',
  };

  return `Review the following ${promptTypeLabels[input.prompt_type]}.

${input.university_name ? `Target university: ${input.university_name}` : 'Target university: General (not university-specific)'}
Word count: ${wordCount}${input.word_limit ? ` / ${input.word_limit} limit` : ''}

Essay:
---
${input.essay_text}
---

Evaluate this essay and respond ONLY with a valid JSON object (no markdown code fences, no extra text) in this exact format:
{
  "tone_score": <number 1-10>,
  "structure_score": <number 1-10>,
  "content_score": <number 1-10>,
  "overall_score": <number 1-10>,
  "feedback": "<2-4 sentence overall assessment from an admissions officer perspective>",
  "suggestions": ["<specific actionable suggestion 1>", "<specific actionable suggestion 2>", "..."]
}

Scoring guide:
- 1-3: Needs significant revision. Major issues with clarity, structure, or relevance.
- 4-5: Below average. Several areas need improvement but has potential.
- 6-7: Solid. Meets expectations with room for polishing.
- 8-9: Strong. Would stand out positively in an admissions pool.
- 10: Exceptional. Publishable quality, deeply memorable.

Provide 3-6 suggestions. Each suggestion should be 1-2 sentences and directly actionable.`;
}

// ─── Validation & fallback ──────────────────────────────────────────

function isValidFeedback(data: unknown): data is EssayFeedback {
  if (typeof data !== 'object' || data === null) return false;
  const d = data as Record<string, unknown>;
  return (
    typeof d.tone_score === 'number' &&
    typeof d.structure_score === 'number' &&
    typeof d.content_score === 'number' &&
    typeof d.overall_score === 'number' &&
    typeof d.feedback === 'string' &&
    Array.isArray(d.suggestions) &&
    d.suggestions.every((s: unknown) => typeof s === 'string')
  );
}

function buildFallbackFeedback(input: EssayInput): EssayFeedback {
  const wordCount = input.essay_text
    .split(/\s+/)
    .filter((w) => w.length > 0).length;

  return {
    tone_score: 5,
    structure_score: 5,
    content_score: 5,
    overall_score: 5,
    feedback: `Your essay is ${wordCount} words. We were unable to generate detailed AI feedback at this time. Please try again in a moment.`,
    suggestions: [
      'Ensure your opening sentence immediately engages the reader.',
      'Check that each paragraph has a clear purpose and transitions smoothly.',
      'End with a forward-looking conclusion that ties back to your main theme.',
    ],
  };
}

// ─── Public API ─────────────────────────────────────────────────────

export async function reviewEssay(input: EssayInput): Promise<EssayFeedback> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return buildFallbackFeedback(input);
  }

  const client = new Anthropic({ apiKey });

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      system: buildSystemPrompt(),
      messages: [{ role: 'user', content: buildUserPrompt(input) }],
    });

    const textBlock = response.content.find((block) => block.type === 'text');
    if (!textBlock || textBlock.type !== 'text') {
      return buildFallbackFeedback(input);
    }

    const raw = textBlock.text.trim();
    const jsonStr = raw.replace(/^```json?\s*/i, '').replace(/\s*```$/i, '');
    const parsed: unknown = JSON.parse(jsonStr);

    if (!isValidFeedback(parsed)) {
      return buildFallbackFeedback(input);
    }

    // Clamp scores to valid range
    return {
      tone_score: Math.max(1, Math.min(10, Math.round(parsed.tone_score))),
      structure_score: Math.max(
        1,
        Math.min(10, Math.round(parsed.structure_score))
      ),
      content_score: Math.max(
        1,
        Math.min(10, Math.round(parsed.content_score))
      ),
      overall_score: Math.max(
        1,
        Math.min(10, Math.round(parsed.overall_score))
      ),
      feedback: parsed.feedback,
      suggestions: parsed.suggestions.slice(0, 8),
    };
  } catch {
    return buildFallbackFeedback(input);
  }
}
