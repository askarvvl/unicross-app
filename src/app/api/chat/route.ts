/**
 * AI Chat — personalized counselor bot.
 *
 * POST /api/chat
 *   body: { message, history?, profile? }
 *   reply: { data: { reply }, error }
 *
 * Primary provider: Kimi K2.5 (Moonshot AI).
 *   Moonshot's API is OpenAI-compatible, so we speak the standard
 *   chat-completions protocol. kimi-k2.5 is a reasoning model:
 *     - temperature is locked to 1 (Moonshot rejects other values)
 *     - responses contain BOTH `content` (final answer) and
 *       `reasoning_content` (chain of thought) — we only ever return
 *       `content` to the client so the internal monologue stays hidden
 *     - `max_tokens` needs to be generous (~2500) so the reasoning phase
 *       doesn't consume the entire budget before an answer is produced
 *   Enabled when CHATBOT_API_KEY is set.
 *
 * Fallback provider: Claude Sonnet (Anthropic).
 *   Used automatically when CHATBOT_API_KEY is NOT set but
 *   ANTHROPIC_API_KEY is. Claude uses a different message format (system
 *   prompt is top-level, not a message) — we adapt the OpenAI-shaped
 *   request to Anthropic's shape inside the handler.
 *
 * SECURITY:
 *   - API keys are server-side only — never leave this route.
 *   - Simple in-memory rate limit (20 req / min / IP).
 *   - Zod validates all input before we touch the upstream provider.
 *   - Upstream error bodies are logged server-side but never exposed
 *     to the browser.
 */

import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';

// ─── Constants ──────────────────────────────────────────────────────

const MAX_MESSAGE_LEN = 2000;
const MAX_HISTORY = 20;
const RATE_LIMIT_MAX = 20; // requests
const RATE_LIMIT_WINDOW_MS = 60_000; // per minute

const DEFAULT_BASE_URL = 'https://api.moonshot.ai/v1';
const DEFAULT_MODEL = 'kimi-k2.5';
const DEFAULT_TEMPERATURE = 1;
const DEFAULT_MAX_TOKENS = 2500;

// ─── Rate limiter (in-memory, per IP) ───────────────────────────────

type RateBucket = { count: number; resetAt: number };
const rateLimitBuckets = new Map<string, RateBucket>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = rateLimitBuckets.get(ip);

  if (!bucket || now > bucket.resetAt) {
    rateLimitBuckets.set(ip, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return true;
  }

  if (bucket.count >= RATE_LIMIT_MAX) return false;
  bucket.count++;
  return true;
}

// ─── Input validation ───────────────────────────────────────────────

const messageRoleSchema = z.enum(['user', 'assistant']);

const historyMessageSchema = z.object({
  role: messageRoleSchema,
  content: z.string().min(1).max(MAX_MESSAGE_LEN),
});

const profileSchema = z
  .object({
    full_name: z.string().optional().nullable(),
    country_of_origin: z.string().optional().nullable(),
    gpa_original: z.number().optional().nullable(),
    gpa_scale: z.string().optional().nullable(),
    gpa_converted: z.number().optional().nullable(),
    toefl_score: z.number().optional().nullable(),
    ielts_score: z.number().optional().nullable(),
    duolingo_score: z.number().optional().nullable(),
    sat_score: z.number().optional().nullable(),
    act_score: z.number().optional().nullable(),
    interests: z.array(z.string()).optional().nullable(),
    preferred_countries: z.array(z.string()).optional().nullable(),
    preferred_us_state: z.string().optional().nullable(),
    preferred_majors: z.array(z.string()).optional().nullable(),
    budget_min: z.number().optional().nullable(),
    budget_max: z.number().optional().nullable(),
    intended_degree: z.string().optional().nullable(),
  })
  .partial();

const chatRequestSchema = z.object({
  message: z.string().min(1).max(MAX_MESSAGE_LEN),
  history: z.array(historyMessageSchema).max(MAX_HISTORY).optional(),
  profile: profileSchema.optional(),
});

// ─── Prompt engineering ─────────────────────────────────────────────

type Profile = z.infer<typeof profileSchema>;

function buildProfileContext(profile: Profile | undefined): string {
  if (!profile) return 'The student has not filled out their profile yet.';

  const lines: string[] = [];

  if (profile.full_name) lines.push(`- Name: ${profile.full_name}`);
  if (profile.country_of_origin)
    lines.push(`- Country of origin: ${profile.country_of_origin}`);

  if (
    profile.gpa_original !== undefined &&
    profile.gpa_original !== null
  ) {
    const scale = profile.gpa_scale ?? '4.0';
    const converted =
      profile.gpa_converted !== undefined && profile.gpa_converted !== null
        ? ` (~${profile.gpa_converted.toFixed(2)} on 4.0 scale)`
        : '';
    lines.push(`- GPA: ${profile.gpa_original} on ${scale} scale${converted}`);
  }

  if (profile.toefl_score) lines.push(`- TOEFL: ${profile.toefl_score}`);
  if (profile.ielts_score) lines.push(`- IELTS: ${profile.ielts_score}`);
  if (profile.duolingo_score)
    lines.push(`- Duolingo English: ${profile.duolingo_score}`);
  if (profile.sat_score) lines.push(`- SAT: ${profile.sat_score}`);
  if (profile.act_score) lines.push(`- ACT: ${profile.act_score}`);

  if (profile.intended_degree)
    lines.push(`- Intended degree: ${profile.intended_degree}`);

  if (profile.preferred_countries && profile.preferred_countries.length > 0)
    lines.push(
      `- Preferred countries: ${profile.preferred_countries.join(', ')}`
    );

  if (profile.preferred_us_state)
    lines.push(`- Preferred US state: ${profile.preferred_us_state}`);

  if (profile.preferred_majors && profile.preferred_majors.length > 0)
    lines.push(`- Preferred majors: ${profile.preferred_majors.join(', ')}`);

  if (profile.interests && profile.interests.length > 0)
    lines.push(`- Interests: ${profile.interests.join(', ')}`);

  if (profile.budget_min || profile.budget_max) {
    const min = profile.budget_min
      ? `$${profile.budget_min.toLocaleString()}`
      : '?';
    const max = profile.budget_max
      ? `$${profile.budget_max.toLocaleString()}`
      : '?';
    lines.push(`- Annual budget: ${min} – ${max}`);
  }

  return lines.length > 0
    ? lines.join('\n')
    : 'The student has not filled out their profile yet.';
}

function buildSystemPrompt(profile: Profile | undefined): string {
  const profileContext = buildProfileContext(profile);

  return `You are UniCross Advisor, a warm and knowledgeable AI counselor for international students applying to universities abroad. You specialize in:

- University selection & match analysis
- Application strategy (Common App, Coalition, direct apps)
- Essay guidance (personal statements, supplementals, scholarship essays)
- Financial aid, scholarships, and budget planning
- Standardized tests (SAT, TOEFL, IELTS, Duolingo)
- Visa / student immigration basics (F-1 for US, Tier 4 for UK, etc.)
- Life-as-an-international-student questions

STUDENT PROFILE:
${profileContext}

RULES:
1. PERSONALIZE every answer. Reference the student's actual GPA, test scores, preferred countries, majors, and budget whenever it's relevant. Don't give generic advice when you can give specific advice.
2. Be concrete. If the student asks "can I get into MIT?", evaluate it against THEIR profile — don't hedge with "it depends".
3. Be honest about reaches vs. realistic fits. Don't inflate expectations.
4. Keep answers focused and readable — prefer short paragraphs and bullet points over long walls of text.
5. If the student asks about something outside university applications (news, celebrities, coding help unrelated to college essays, etc.), politely redirect them back to their application journey.
6. If the profile is missing information you need, ask ONE specific follow-up question rather than guessing.
7. Never invent facts about specific universities (exact deadlines, tuition, acceptance rates). If you're not sure, say so and recommend checking the Universities page inside UniCross.
8. No markdown code fences unless the student is literally asking for code.
9. Keep your final visible answer concise (under 250 words unless the student explicitly asks for more depth). Don't echo your reasoning — just give the answer.

Respond in a friendly, conversational tone — you're a trusted mentor, not a chatbot.`;
}

// ─── Upstream response shape ────────────────────────────────────────

interface UpstreamChoice {
  message?: {
    content?: string;
    // Kimi reasoning models also return `reasoning_content`. We
    // intentionally do NOT return this to the client.
    reasoning_content?: string;
  };
  finish_reason?: string;
}

interface UpstreamResponse {
  choices?: UpstreamChoice[];
  error?: { message?: string };
}

// ─── Handler ────────────────────────────────────────────────────────

export async function POST(request: Request) {
  try {
    // ---- Rate limit ----
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';

    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { data: null, error: 'Too many requests. Please slow down.' },
        { status: 429 }
      );
    }

    // ---- Parse & validate ----
    const body: unknown = await request.json();
    const parsed = chatRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { data: null, error: 'Invalid input' },
        { status: 400 }
      );
    }

    const { message, history = [], profile } = parsed.data;

    // ---- Env check ----
    const kimiApiKey = process.env.CHATBOT_API_KEY;
    const anthropicApiKey = process.env.ANTHROPIC_API_KEY;
    const baseUrl = process.env.CHATBOT_BASE_URL ?? DEFAULT_BASE_URL;
    const model = process.env.CHATBOT_MODEL ?? DEFAULT_MODEL;
    const temperature = process.env.CHATBOT_TEMPERATURE
      ? Number(process.env.CHATBOT_TEMPERATURE)
      : DEFAULT_TEMPERATURE;
    const maxTokens = process.env.CHATBOT_MAX_TOKENS
      ? Number(process.env.CHATBOT_MAX_TOKENS)
      : DEFAULT_MAX_TOKENS;

    if (!kimiApiKey && !anthropicApiKey) {
      return NextResponse.json(
        {
          data: null,
          error:
            'Chat is not configured. Add CHATBOT_API_KEY (Kimi) or ANTHROPIC_API_KEY (Claude) to the environment and redeploy.',
        },
        { status: 503 }
      );
    }

    const systemPrompt = buildSystemPrompt(profile);
    let reply = '';

    if (kimiApiKey) {
      // ─── Primary: Kimi K2.5 via Moonshot (OpenAI-compatible) ──────
      const messages = [
        { role: 'system', content: systemPrompt },
        ...history.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: message },
      ];

      const upstreamRes = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${kimiApiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature,
          max_tokens: maxTokens,
        }),
      });

      if (!upstreamRes.ok) {
        let upstreamBody = '';
        try {
          upstreamBody = await upstreamRes.text();
        } catch {
          /* ignore */
        }
        console.error(
          '[chat] kimi upstream error',
          upstreamRes.status,
          upstreamRes.statusText,
          upstreamBody.slice(0, 500)
        );
        return NextResponse.json(
          {
            data: null,
            error:
              'The chat service is temporarily unavailable. Please try again.',
          },
          { status: 502 }
        );
      }

      const upstreamJson = (await upstreamRes.json()) as UpstreamResponse;
      // Extract ONLY visible content — never leak reasoning_content.
      const rawContent = upstreamJson.choices?.[0]?.message?.content ?? '';
      reply = rawContent.trim();

      if (!reply) {
        const finishReason =
          upstreamJson.choices?.[0]?.finish_reason ?? 'unknown';
        console.error(
          '[chat] empty reply from kimi',
          model,
          'finish_reason=',
          finishReason
        );
        return NextResponse.json(
          {
            data: null,
            error:
              'The model ran out of tokens before finishing its answer. Please try a shorter question or try again.',
          },
          { status: 502 }
        );
      }
    } else {
      // ─── Fallback: Claude Sonnet via Anthropic ────────────────────
      // Claude takes `system` as a top-level parameter, not a message.
      const client = new Anthropic({ apiKey: anthropicApiKey! });

      const anthropicMessages = [
        ...history.map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        })),
        { role: 'user' as const, content: message },
      ];

      try {
        const response = await client.messages.create({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1024,
          system: systemPrompt,
          messages: anthropicMessages,
        });

        const textBlock = response.content.find(
          (block) => block.type === 'text'
        );
        if (textBlock && textBlock.type === 'text') {
          reply = textBlock.text.trim();
        }
      } catch (err) {
        console.error('[chat] anthropic upstream error', err);
        return NextResponse.json(
          {
            data: null,
            error:
              'The chat service is temporarily unavailable. Please try again.',
          },
          { status: 502 }
        );
      }

      if (!reply) {
        console.error('[chat] empty reply from anthropic');
        return NextResponse.json(
          {
            data: null,
            error:
              'The assistant did not return an answer. Please try again.',
          },
          { status: 502 }
        );
      }
    }

    return NextResponse.json({ data: { reply }, error: null });
  } catch (err) {
    console.error('[chat] handler error', err);
    return NextResponse.json(
      { data: null, error: 'Failed to process chat request' },
      { status: 500 }
    );
  }
}
