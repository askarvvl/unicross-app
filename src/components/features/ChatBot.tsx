'use client';

/**
 * Floating AI chat bot.
 *
 * - Fixed launcher in the bottom-right (primary orange).
 * - Expands into a chat panel.
 * - Personalizes replies by sending the merged demo profile with every
 *   request. (In real-auth mode it falls back to /api/profile.)
 * - Messages persist to sessionStorage so the conversation survives page
 *   navigation but resets when the tab closes.
 */

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  type ReactNode,
} from 'react';
import type { Student } from '@/types';
import {
  loadDemoProfile,
  subscribeToProfileUpdates,
} from '@/lib/utils/demoProfile';

type ChatRole = 'user' | 'assistant';

interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
}

const STORAGE_KEY = 'unicross_chat_history';
const MAX_HISTORY = 20;

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadHistory(): ChatMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatMessage[];
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(-MAX_HISTORY);
  } catch {
    return [];
  }
}

function saveHistory(messages: ChatMessage[]): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(messages.slice(-MAX_HISTORY))
    );
  } catch {
    // ignore quota errors
  }
}

// ─── Markdown renderer ─────────────────────────────────────────────
// Kimi K2.5 replies back with lightweight markdown — **bold**, bullet
// lists, numbered lists, sometimes `inline code` or headings. Rather
// than pulling in a full markdown lib we parse a small dialect inline
// so the chat UI shows real formatting instead of raw `**` characters.

function parseInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let remaining = text;
  let idx = 0;

  while (remaining.length > 0) {
    const boldAt = remaining.indexOf('**');
    const codeAt = remaining.indexOf('`');

    let nextAt = -1;
    let kind: 'bold' | 'code' | null = null;

    if (boldAt !== -1 && (codeAt === -1 || boldAt < codeAt)) {
      nextAt = boldAt;
      kind = 'bold';
    } else if (codeAt !== -1) {
      nextAt = codeAt;
      kind = 'code';
    }

    if (kind === null) {
      nodes.push(remaining);
      break;
    }

    if (nextAt > 0) {
      nodes.push(remaining.slice(0, nextAt));
    }

    if (kind === 'bold') {
      const close = remaining.indexOf('**', nextAt + 2);
      if (close === -1) {
        // Unmatched `**` — render the rest as plain text.
        nodes.push(remaining.slice(nextAt));
        break;
      }
      nodes.push(
        <strong
          key={`${keyPrefix}-b${idx++}`}
          className="font-bold text-white"
        >
          {remaining.slice(nextAt + 2, close)}
        </strong>
      );
      remaining = remaining.slice(close + 2);
    } else {
      const close = remaining.indexOf('`', nextAt + 1);
      if (close === -1) {
        nodes.push(remaining.slice(nextAt));
        break;
      }
      nodes.push(
        <code
          key={`${keyPrefix}-c${idx++}`}
          className="rounded bg-dark-lighter px-1 py-0.5 font-mono text-[11px] text-primary"
        >
          {remaining.slice(nextAt + 1, close)}
        </code>
      );
      remaining = remaining.slice(close + 1);
    }
  }

  return nodes;
}

function renderMarkdown(content: string, keyPrefix: string): ReactNode {
  const lines = content.split('\n');
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let listType: 'ul' | 'ol' | null = null;
  let paragraphBuffer: string[] = [];
  let blockIdx = 0;

  function flushList(): void {
    if (listItems.length === 0 || !listType) return;
    const items = listItems;
    const type = listType;
    const rendered = items.map((item, i) => (
      <li key={i}>{parseInline(item, `${keyPrefix}-li${blockIdx}-${i}`)}</li>
    ));
    blocks.push(
      type === 'ul' ? (
        <ul
          key={`${keyPrefix}-blk${blockIdx++}`}
          className="my-1 list-disc space-y-1 pl-5 marker:text-primary"
        >
          {rendered}
        </ul>
      ) : (
        <ol
          key={`${keyPrefix}-blk${blockIdx++}`}
          className="my-1 list-decimal space-y-1 pl-5 marker:text-primary"
        >
          {rendered}
        </ol>
      )
    );
    listItems = [];
    listType = null;
  }

  function flushParagraph(): void {
    if (paragraphBuffer.length === 0) return;
    const text = paragraphBuffer.join(' ');
    blocks.push(
      <p
        key={`${keyPrefix}-blk${blockIdx++}`}
        className="leading-relaxed"
      >
        {parseInline(text, `${keyPrefix}-p${blockIdx}`)}
      </p>
    );
    paragraphBuffer = [];
  }

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+$/, '');

    // Blank line — end any open paragraph / list.
    if (line.trim() === '') {
      flushParagraph();
      flushList();
      continue;
    }

    // Bullet list: `- foo`, `* foo`, `• foo`
    const bulletMatch = line.match(/^\s*[-*•]\s+(.+)$/);
    if (bulletMatch) {
      flushParagraph();
      if (listType && listType !== 'ul') flushList();
      listType = 'ul';
      listItems.push(bulletMatch[1]);
      continue;
    }

    // Numbered list: `1. foo`, `2. foo`
    const numberedMatch = line.match(/^\s*\d+\.\s+(.+)$/);
    if (numberedMatch) {
      flushParagraph();
      if (listType && listType !== 'ol') flushList();
      listType = 'ol';
      listItems.push(numberedMatch[1]);
      continue;
    }

    // Heading: `# Foo`, `## Foo`, `### Foo` — render as bold line.
    const headerMatch = line.match(/^#{1,3}\s+(.+)$/);
    if (headerMatch) {
      flushParagraph();
      flushList();
      blocks.push(
        <p
          key={`${keyPrefix}-blk${blockIdx++}`}
          className="pt-1 text-sm font-bold text-white"
        >
          {parseInline(headerMatch[1], `${keyPrefix}-h${blockIdx}`)}
        </p>
      );
      continue;
    }

    // Regular text — accumulate into the current paragraph.
    flushList();
    paragraphBuffer.push(line);
  }

  flushList();
  flushParagraph();

  return <div className="space-y-2">{blocks}</div>;
}

// ─── UI bits ────────────────────────────────────────────────────────

function SparkIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3v2M12 19v2M5 12H3M21 12h-2M18.364 5.636l-1.414 1.414M7.05 16.95l-1.414 1.414M18.364 18.364l-1.414-1.414M7.05 7.05L5.636 5.636" />
      <circle cx="12" cy="12" r="4" />
    </svg>
  );
}

function CloseIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}

function SendIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 2L11 13" />
      <path d="M22 2l-7 20-4-9-9-4 20-7z" />
    </svg>
  );
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-3 py-2">
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-delay:-0.3s]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-delay:-0.15s]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted" />
    </div>
  );
}

// ─── Main ───────────────────────────────────────────────────────────

const SUGGESTIONS = [
  'Which universities match my profile best?',
  'How can I improve my application?',
  'Help me brainstorm a personal statement topic',
  'What scholarships should I apply for?',
];

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<Partial<Student> | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  // Hydrate history once on mount.
  useEffect(() => {
    setMessages(loadHistory());
  }, []);

  // Persist on every change.
  useEffect(() => {
    saveHistory(messages);
  }, [messages]);

  // Load profile (demo or real) and keep it in sync.
  useEffect(() => {
    const isDemo =
      typeof window !== 'undefined' &&
      localStorage.getItem('unicross_demo') === 'true';

    if (isDemo) {
      setProfile(loadDemoProfile());
      return subscribeToProfileUpdates(() => setProfile(loadDemoProfile()));
    }

    // Real-auth fallback.
    fetch('/api/profile')
      .then((res) => res.json())
      .then((data) => {
        if (data?.data) setProfile(data.data);
      })
      .catch(() => {});
  }, []);

  // Auto-scroll to the latest message whenever the list grows or typing begins.
  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, loading, open]);

  // Focus the input when the panel opens.
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open]);

  const sendMessage = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (!trimmed || loading) return;

      const userMsg: ChatMessage = {
        id: makeId(),
        role: 'user',
        content: trimmed,
      };

      // Build request history from what's currently in state (last MAX_HISTORY).
      const historyForApi = messages.slice(-MAX_HISTORY).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setLoading(true);

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            history: historyForApi,
            profile: profile ?? undefined,
          }),
        });

        const body = await res.json();

        if (!res.ok || body.error) {
          throw new Error(body.error ?? 'Chat failed');
        }

        const reply = body.data?.reply ?? '';
        const assistantMsg: ChatMessage = {
          id: makeId(),
          role: 'assistant',
          content: reply,
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        const assistantMsg: ChatMessage = {
          id: makeId(),
          role: 'assistant',
          content:
            err instanceof Error
              ? `Sorry — ${err.message}`
              : 'Sorry — something went wrong. Please try again.',
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } finally {
        setLoading(false);
      }
    },
    [loading, messages, profile]
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendMessage(input);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Enter to send, Shift+Enter for newline.
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  function handleClearChat() {
    setMessages([]);
    sessionStorage.removeItem(STORAGE_KEY);
  }

  // ─── Render ──────────────────────────────────────────────────

  return (
    <>
      {/* Floating launcher — always bottom-right */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AI chat"
          className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lg shadow-primary/40 transition-all hover:bg-primary-hover hover:scale-105 active:scale-95"
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
          </svg>
          <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-success text-[10px] font-bold text-white shadow-sm">
            AI
          </span>
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <div
          role="dialog"
          aria-label="UniCross AI advisor"
          className="fixed bottom-6 right-6 z-40 flex h-[min(600px,calc(100vh-6rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-border-dark bg-dark-card shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border-dark bg-dark-card px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white">
                <SparkIcon />
              </div>
              <div>
                <p className="text-sm font-bold text-white">UniCross Advisor</p>
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  Online — personalized to your profile
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearChat}
                  aria-label="Clear conversation"
                  title="Clear conversation"
                  className="rounded-lg p-2 text-muted transition-colors hover:bg-dark-lighter hover:text-white"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 6h18" />
                    <path d="M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                    <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                  </svg>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="rounded-lg p-2 text-muted transition-colors hover:bg-dark-lighter hover:text-white"
              >
                <CloseIcon />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto bg-dark px-4 py-4"
          >
            {messages.length === 0 && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-border-dark bg-dark-card p-4">
                  <p className="text-sm font-semibold text-white">
                    Hi{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}! I&rsquo;m your UniCross advisor.
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">
                    I&rsquo;ve reviewed your profile and I&rsquo;m ready to help
                    with university matching, application strategy, essays, or
                    anything else on your mind.
                  </p>
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                    Try asking
                  </p>
                  <div className="space-y-2">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => sendMessage(s)}
                        className="w-full rounded-xl border border-border-dark bg-dark-card px-3 py-2.5 text-left text-xs text-muted transition-colors hover:border-primary/40 hover:text-white"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${
                  m.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'whitespace-pre-wrap bg-primary text-white'
                      : 'bg-dark-card text-white'
                  }`}
                >
                  {m.role === 'user'
                    ? m.content
                    : renderMarkdown(m.content, m.id)}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl bg-dark-card">
                  <TypingDots />
                </div>
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-border-dark bg-dark-card p-3"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask me anything about your applications..."
                rows={1}
                maxLength={2000}
                className="flex-1 resize-none rounded-xl border border-border-dark bg-dark-lighter px-3 py-2.5 text-sm text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                style={{
                  minHeight: '42px',
                  maxHeight: '120px',
                }}
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-primary text-white transition-all hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
              >
                <SendIcon />
              </button>
            </div>
            <p className="mt-1.5 px-1 text-[10px] text-muted">
              Press Enter to send, Shift + Enter for a new line.
            </p>
          </form>
        </div>
      )}
    </>
  );
}
