import Image from "next/image";
import Link from "next/link";
import UniversityMap from "@/components/features/UniversityMap";

/* ─── UniCross Brand Logo ─── */
function UniCrossLogo({ className = "h-7" }: { className?: string }) {
  return (
    <Image
      src="/images/unicross-logo.png"
      alt="UniCross"
      width={220}
      height={41}
      className={className}
      style={{ width: "auto" }}
      priority
    />
  );
}

/* ─── Reusable: Arrow Button ─── */
function ArrowButton({
  className = "",
  size = "md",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const sizes = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-12 w-12",
  };
  return (
    <div
      className={`flex ${sizes[size]} items-center justify-center rounded-full bg-primary text-white transition-all hover:scale-110 hover:shadow-lg hover:shadow-primary/30 ${className}`}
    >
      <svg
        width={size === "sm" ? 14 : 18}
        height={size === "sm" ? 14 : 18}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M7 17L17 7" />
        <path d="M7 7h10v10" />
      </svg>
    </div>
  );
}

/* ─── Reusable: Sparkle ─── */
function Sparkle({ className = "text-primary" }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="M12 0C12.5 6 18 11.5 24 12C18 12.5 12.5 18 12 24C11.5 18 6 12.5 0 12C6 11.5 11.5 6 12 0Z" />
    </svg>
  );
}

const FEATURED_LOGOS = [
  "princeton-university",
  "massachusetts-institute-of-technology",
  "harvard-university",
  "stanford-university",
  "yale-university",
  "columbia-university",
  "university-of-chicago",
  "duke-university",
  "brown-university",
  "cornell-university",
  "rice-university",
  "dartmouth-college",
  "northwestern-university",
  "vanderbilt-university",
  "carnegie-mellon-university",
  "new-york-university",
  "boston-university",
  "georgetown-university",
  "university-of-southern-california",
  "emory-university",
];

/* ═══════════════════════════════════════════ */
/*                  MAIN PAGE                  */
/* ═══════════════════════════════════════════ */

export default function Home() {
  return (
    <div className="bg-dark text-white">
      <Nav />
      <Hero />
      <Marquee />
      <Features />
      <Mission />
      <Universities />
      <HowItWorks />
      <Stats />
      <Testimonials />
      <CTASection />
      <Footer />
    </div>
  );
}

/* ─── Navigation ─── */
function Nav() {
  return (
    <nav className="fixed top-0 z-50 w-full border-b border-border-dark/50 bg-dark/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link href="/">
          <UniCrossLogo className="h-6 md:h-7" />
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          <Link
            href="#features"
            className="text-sm font-medium uppercase tracking-wider text-muted transition-colors hover:text-primary"
          >
            Features
          </Link>
          <Link
            href="#how-it-works"
            className="text-sm font-medium uppercase tracking-wider text-muted transition-colors hover:text-primary"
          >
            How It Works
          </Link>
          <Link
            href="#universities"
            className="text-sm font-medium uppercase tracking-wider text-muted transition-colors hover:text-primary"
          >
            Universities
          </Link>
          <Link
            href="/login"
            className="flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-primary-hover hover:shadow-lg hover:shadow-primary/25"
          >
            Get Started
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M7 17L17 7" />
              <path d="M7 7h10v10" />
            </svg>
          </Link>
        </div>

        <button className="flex h-10 w-10 items-center justify-center rounded-full border border-border-dark text-white md:hidden">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <line x1="3" y1="7" x2="21" y2="7" />
            <line x1="3" y1="17" x2="21" y2="17" />
          </svg>
        </button>
      </div>
    </nav>
  );
}

/* ─── Hero ─── */
function Hero() {
  return (
    <section className="noise-overlay hero-gradient relative overflow-hidden px-6 pt-24 pb-0 md:pt-28">
      <div className="relative z-10 mx-auto max-w-7xl">
        <div className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
          {/* Left content */}
          <div className="pb-10 md:pb-16">
            {/* Badge */}
            <div
              className="animate-fade-up mb-6 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary-light px-4 py-2"
              style={{ animationDelay: "0ms" }}
            >
              <Sparkle className="h-3 w-3 text-primary" />
              <span className="text-xs font-bold uppercase tracking-widest text-primary">
                AI-Powered Platform
              </span>
            </div>

            {/* Main heading — BOLD condensed uppercase */}
            <h1
              className="animate-fade-up font-body text-5xl leading-[0.95] font-extrabold tracking-tight text-white uppercase md:text-8xl lg:text-9xl"
              style={{ animationDelay: "100ms" }}
            >
              Find your
              <br />
              <span className="text-primary">perfect</span>
              <br />
              university
            </h1>

            <p
              className="animate-fade-up mt-6 max-w-md text-base leading-relaxed text-muted md:text-lg"
              style={{ animationDelay: "200ms" }}
            >
              AI-powered matching finds the best universities based on your
              interests, goals, and profile. Apply directly, upload documents,
              and track your admission status in real time.
            </p>

            {/* CTA row */}
            <div
              className="animate-fade-up mt-8 flex items-center gap-4"
              style={{ animationDelay: "300ms" }}
            >
              <Link
                href="/signup"
                className="group flex items-center gap-3 rounded-full bg-primary px-8 py-4 text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-primary-hover hover:shadow-xl hover:shadow-primary/25"
              >
                Get Started Free
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                >
                  <path d="M7 17L17 7" />
                  <path d="M7 7h10v10" />
                </svg>
              </Link>
              <Link
                href="#how-it-works"
                className="rounded-full border border-border-dark px-8 py-4 text-sm font-bold uppercase tracking-wider text-muted transition-all hover:border-primary/50 hover:text-white"
              >
                Learn More
              </Link>
            </div>
          </div>

          {/* Right — Stats column */}
          <div
            className="animate-fade-up hidden flex-col gap-6 pb-16 lg:flex"
            style={{ animationDelay: "400ms" }}
          >
            {[
              { value: "101", suffix: "+", label: "UNIVERSITIES" },
              { value: "92", suffix: "%", label: "MATCH ACCURACY" },
              { value: "50", suffix: "+", label: "US STATES" },
            ].map((stat) => (
              <div key={stat.label} className="text-right">
                <p className="text-5xl font-extrabold leading-none text-white">
                  {stat.value}
                  <span className="text-primary">{stat.suffix}</span>
                </p>
                <p className="mt-1 text-xs font-bold tracking-widest text-muted uppercase">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom border accent */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
    </section>
  );
}

/* ─── Marquee (University Logos) ─── */
function Marquee() {
  return (
    <div className="overflow-hidden border-y border-border-dark bg-dark-card py-6">
      <p className="mb-5 text-center text-xs font-bold tracking-[0.2em] text-muted uppercase">
        Match with 100+ top universities worldwide
      </p>
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-dark-card to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-dark-card to-transparent" />
        <div className="animate-scroll-left flex w-max items-center gap-10">
          {[...FEATURED_LOGOS, ...FEATURED_LOGOS].map((slug, i) => (
            <div
              key={`${slug}-${i}`}
              className="relative h-12 w-12 shrink-0 opacity-50 grayscale invert transition-all hover:opacity-100 hover:grayscale-0"
            >
              <Image
                src={`/logos/${slug}.png`}
                alt={slug.replace(/-/g, " ")}
                fill
                className="object-contain"
                sizes="48px"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Features (Bento Grid) ─── */
function Features() {
  return (
    <section id="features" className="px-6 py-16 md:py-24">
      <div className="mx-auto max-w-7xl">
        {/* Section header */}
        <div className="mb-12 flex items-end justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <Sparkle className="h-3 w-3 text-primary" />
              <span className="text-xs font-bold uppercase tracking-widest text-primary">
                What We Do
              </span>
            </div>
            <h2 className="font-body text-3xl font-extrabold uppercase tracking-tight text-white md:text-5xl">
              Everything you need
              <br />
              <span className="text-muted">for your application.</span>
            </h2>
          </div>
          <Link href="#features" className="hidden md:block">
            <ArrowButton size="lg" />
          </Link>
        </div>

        {/* Bento Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {/* Card 1 — AI Matching (large) */}
          <div className="group relative overflow-hidden rounded-2xl border border-border-dark bg-dark-card p-8 transition-all hover:border-primary/30 md:col-span-2 lg:col-span-2 lg:row-span-2">
            <div className="absolute top-0 right-0 h-64 w-64 rounded-full bg-primary/5 blur-3xl transition-all group-hover:bg-primary/10" />
            <div className="relative">
              <div className="mb-6 flex items-center justify-between">
                <span className="rounded-full bg-primary-light px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary">
                  Core Feature
                </span>
                <ArrowButton size="sm" />
              </div>
              <h3 className="mb-3 text-2xl font-extrabold uppercase tracking-tight text-white md:text-4xl">
                AI University
                <br />
                <span className="text-primary">Matching</span>
              </h3>
              <p className="mb-8 max-w-md text-sm leading-relaxed text-muted">
                Our AI analyzes your GPA, test scores, budget, and interests
                against 100+ universities. Get a personalized ranked list of
                Reach, Target, and Safety schools with match explanations.
              </p>

              {/* Mini match preview */}
              <div className="space-y-3">
                {[
                  { name: "Stanford University", score: 92, cat: "Target", color: "bg-warning" },
                  { name: "MIT", score: 78, cat: "Reach", color: "bg-error" },
                  { name: "Georgia Tech", score: 96, cat: "Safety", color: "bg-success" },
                ].map((m) => (
                  <div
                    key={m.name}
                    className="flex items-center gap-4 rounded-xl border border-border-dark bg-dark-lighter/50 p-3"
                  >
                    <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-dark p-1">
                      <Image
                        src={`/logos/${m.name === "MIT" ? "massachusetts-institute-of-technology" : m.name === "Georgia Tech" ? "georgia-institute-of-technology" : "stanford-university"}.png`}
                        alt={m.name}
                        fill
                        className="object-contain p-0.5"
                        sizes="36px"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">
                        {m.name}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-border-dark">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${m.score}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold tabular-nums text-primary">
                          {m.score}%
                        </span>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${m.color}`}
                    >
                      {m.cat}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Card 2 — Essay Coach */}
          <div className="group relative overflow-hidden rounded-2xl border border-border-dark bg-dark-card p-8 transition-all hover:border-primary/30">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-light">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#FE7743"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06" />
                  <path d="M10 2c1 .5 2 2 2 5" />
                </svg>
              </div>
              <ArrowButton size="sm" />
            </div>
            <h3 className="mb-2 text-lg font-extrabold uppercase tracking-tight text-white">
              AI Essay Coach
            </h3>
            <p className="text-sm leading-relaxed text-muted">
              Submit your personal statement and get instant AI feedback on
              tone, structure, and content from an admissions officer
              perspective.
            </p>
          </div>

          {/* Card 3 — Document Pipeline */}
          <div className="group relative overflow-hidden rounded-2xl border border-border-dark bg-dark-card p-8 transition-all hover:border-primary/30">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-light">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#FE7743"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                  <rect width="20" height="14" x="2" y="6" rx="2" />
                </svg>
              </div>
              <ArrowButton size="sm" />
            </div>
            <h3 className="mb-2 text-lg font-extrabold uppercase tracking-tight text-white">
              Smart Documents
            </h3>
            <p className="text-sm leading-relaxed text-muted">
              Auto-generated checklists per university. Upload transcripts,
              essays, and test scores. Track every document&apos;s status in real
              time.
            </p>
          </div>

          {/* Card 4 — Deadline Tracker */}
          <div className="group relative overflow-hidden rounded-2xl border border-border-dark bg-primary p-8 transition-all hover:bg-primary-hover">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                  <path d="m9 16 2 2 4-4" />
                </svg>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M7 17L17 7" />
                  <path d="M7 7h10v10" />
                </svg>
              </div>
            </div>
            <h3 className="mb-2 text-lg font-extrabold uppercase tracking-tight text-white">
              Deadline Tracker
            </h3>
            <p className="text-sm leading-relaxed text-white/80">
              Never miss Early Decision or Regular Decision. Track every
              application from research to acceptance.
            </p>
          </div>

          {/* Card 5 — University Catalog */}
          <div className="group relative overflow-hidden rounded-2xl border border-border-dark bg-dark-card p-8 transition-all hover:border-primary/30">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-light">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#FE7743"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M2 12h20" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
              </div>
              <ArrowButton size="sm" />
            </div>
            <h3 className="mb-2 text-lg font-extrabold uppercase tracking-tight text-white">
              100+ Universities
            </h3>
            <p className="text-sm leading-relaxed text-muted">
              Browse, search, and compare top universities worldwide. Full
              profiles with tuition, requirements, and acceptance rates.
            </p>
          </div>

          {/* Card 6 — GPA Converter */}
          <div className="group relative overflow-hidden rounded-2xl border border-border-dark bg-dark-card p-8 transition-all hover:border-primary/30">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-light">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#FE7743"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z" />
                  <path d="m7 16.5-4.74-2.85" />
                  <path d="m7 16.5 5-3" />
                  <path d="M7 16.5v5.17" />
                  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z" />
                  <path d="m17 16.5-5-3" />
                  <path d="m17 16.5 4.74-2.85" />
                  <path d="M17 16.5v5.17" />
                  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z" />
                  <path d="M12 8 7.26 5.15" />
                  <path d="m12 8 4.74-2.85" />
                  <path d="M12 13.5V8" />
                </svg>
              </div>
              <ArrowButton size="sm" />
            </div>
            <h3 className="mb-2 text-lg font-extrabold uppercase tracking-tight text-white">
              GPA Converter
            </h3>
            <p className="text-sm leading-relaxed text-muted">
              Automatic GPA conversion from any grading system — Russian 5.0,
              Indian 10.0, percentage, or letter grades to 4.0 scale.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Mission Statement ─── */
function Mission() {
  return (
    <section className="border-y border-border-dark px-6 py-16 md:py-24">
      <div className="mx-auto max-w-5xl text-center">
        <p className="font-display text-2xl leading-relaxed font-normal tracking-tight text-white md:text-4xl lg:text-5xl">
          &ldquo;We&apos;re building a world where choosing a university is as
          easy as choosing a song on{" "}
          <span className="text-primary italic">Spotify</span> —{" "}
          <span className="underline decoration-primary/40 decoration-2 underline-offset-4">
            personalized
          </span>
          ,{" "}
          <span className="underline decoration-primary/40 decoration-2 underline-offset-4">
            global
          </span>
          , and{" "}
          <span className="underline decoration-primary/40 decoration-2 underline-offset-4">
            open to everyone
          </span>
          .&rdquo;
        </p>
      </div>
    </section>
  );
}

/* ─── Universities Showcase ─── */
function Universities() {
  return (
    <section id="universities" className="px-6 py-16 md:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-12 flex items-end justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <Sparkle className="h-3 w-3 text-primary" />
              <span className="text-xs font-bold uppercase tracking-widest text-primary">
                University Network
              </span>
            </div>
            <h2 className="font-body text-3xl font-extrabold uppercase tracking-tight text-white md:text-5xl">
              Match with 100+
              <br />
              <span className="text-muted">top universities.</span>
            </h2>
          </div>
          <Link href="/universities" className="hidden md:block">
            <ArrowButton size="lg" />
          </Link>
        </div>

        <UniversityMap />
      </div>
    </section>
  );
}

/* ─── How It Works ─── */
function HowItWorks() {
  const steps = [
    {
      num: "01",
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#FE7743" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      ),
      title: "Create Profile",
      desc: "Enter your GPA, test scores, budget, preferred countries, and interests. We auto-convert your GPA to 4.0 scale.",
    },
    {
      num: "02",
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#FE7743" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.582a.5.5 0 0 1 0 .963L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
        </svg>
      ),
      title: "Get AI Matches",
      desc: "Our AI returns a ranked list of Reach, Target, and Safety universities with match scores and explanations.",
    },
    {
      num: "03",
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#FE7743" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
          <rect width="20" height="14" x="2" y="6" rx="2" />
        </svg>
      ),
      title: "Upload & Apply",
      desc: "Submit documents directly on the platform. Track status from preparation to acceptance in real time.",
    },
    {
      num: "04",
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#FE7743" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      ),
      title: "Get Accepted",
      desc: "Track every deadline, get essay feedback, and manage all applications until you get your acceptance letter.",
    },
  ];

  return (
    <section id="how-it-works" className="border-t border-border-dark px-6 py-16 md:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-12">
          <div className="mb-3 flex items-center gap-2">
            <Sparkle className="h-3 w-3 text-primary" />
            <span className="text-xs font-bold uppercase tracking-widest text-primary">
              Simple Process
            </span>
          </div>
          <h2 className="font-body text-3xl font-extrabold uppercase tracking-tight text-white md:text-5xl">
            From profile to
            <br />
            <span className="text-primary">acceptance.</span>
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <div
              key={step.num}
              className="group relative rounded-2xl border border-border-dark bg-dark-card p-8 transition-all hover:border-primary/30"
            >
              <span className="absolute top-6 right-6 font-body text-5xl font-extrabold text-border-dark transition-colors group-hover:text-primary/20">
                {step.num}
              </span>
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-primary-light">
                {step.icon}
              </div>
              <h3 className="mb-2 text-lg font-extrabold uppercase tracking-tight text-white">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted">{step.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Stats ─── */
function Stats() {
  return (
    <section className="border-y border-border-dark bg-dark-card px-6 py-16 md:py-20">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 md:grid-cols-4 md:gap-12">
        {[
          { value: "101", suffix: "+", label: "Universities" },
          { value: "50", suffix: "+", label: "US States Covered" },
          { value: "92", suffix: "%", label: "Match Accuracy" },
          { value: "$0", suffix: "", label: "To Get Started" },
        ].map((stat) => (
          <div key={stat.label} className="text-center">
            <p className="font-body text-5xl font-extrabold tracking-tight text-white md:text-6xl">
              {stat.value}
              <span className="text-primary">{stat.suffix}</span>
            </p>
            <p className="mt-2 text-xs font-bold uppercase tracking-widest text-muted">
              {stat.label}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── Testimonials ─── */
function Testimonials() {
  const testimonials = [
    {
      name: "Aizhan K.",
      from: "Bishkek, Kyrgyzstan",
      text: "UniCross matched me with 3 universities I never considered — and I got accepted to 2 of them. Way better than the $500 agency I was paying.",
      avatar: "A",
    },
    {
      name: "Daulet M.",
      from: "Almaty, Kazakhstan",
      text: "The essay coach literally transformed my personal statement. The AI feedback was more useful than what my school counselor gave me.",
      avatar: "D",
    },
    {
      name: "Nodira S.",
      from: "Tashkent, Uzbekistan",
      text: "Having all deadlines, documents, and university info in one place saved me from missing my Early Decision deadline.",
      avatar: "N",
    },
  ];

  return (
    <section className="px-6 py-16 md:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-12">
          <div className="mb-3 flex items-center gap-2">
            <Sparkle className="h-3 w-3 text-primary" />
            <span className="text-xs font-bold uppercase tracking-widest text-primary">
              Testimonials
            </span>
          </div>
          <h2 className="font-body text-3xl font-extrabold uppercase tracking-tight text-white md:text-5xl">
            What students
            <br />
            <span className="text-muted">say about us.</span>
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {testimonials.map((t) => (
            <div
              key={t.name}
              className="group rounded-2xl border border-border-dark bg-dark-card p-8 transition-all hover:border-primary/30"
            >
              {/* Stars */}
              <div className="mb-5 flex gap-1">
                {[...Array(5)].map((_, i) => (
                  <svg
                    key={i}
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="#FE7743"
                    stroke="none"
                  >
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                ))}
              </div>

              <p className="mb-6 text-sm leading-relaxed text-muted">
                &ldquo;{t.text}&rdquo;
              </p>

              <div className="flex items-center gap-3 border-t border-border-dark pt-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
                  {t.avatar}
                </div>
                <div>
                  <p className="text-sm font-bold text-white">{t.name}</p>
                  <p className="text-xs text-muted">{t.from}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── CTA ─── */
function CTASection() {
  return (
    <section className="relative overflow-hidden px-6 py-16 md:py-24">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-0 left-1/3 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute bottom-0 right-1/3 h-64 w-64 rounded-full bg-primary/5 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-4xl rounded-3xl border border-primary/20 bg-dark-card p-10 text-center md:p-16">
        <Sparkle className="mx-auto mb-6 h-6 w-6 text-primary" />
        <h2 className="font-body text-3xl font-extrabold uppercase tracking-tight text-white md:text-6xl">
          Start your journey
          <br />
          <span className="text-primary">today.</span>
        </h2>
        <p className="mx-auto mt-4 max-w-md text-base text-muted">
          Join hundreds of international students who found their perfect
          university with UniCross. No agencies. No guesswork. Just AI.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link
            href="/signup"
            className="animate-pulse-glow group flex items-center gap-3 rounded-full bg-primary px-10 py-4 text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-primary-hover"
          >
            Get Started — It&apos;s Free
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            >
              <path d="M7 17L17 7" />
              <path d="M7 7h10v10" />
            </svg>
          </Link>
          <p className="text-sm text-muted">No credit card required</p>
        </div>
      </div>
    </section>
  );
}

/* ─── Footer ─── */
function Footer() {
  return (
    <footer className="border-t border-border-dark px-6 py-12">
      <div className="mx-auto max-w-7xl">
        {/* Large wordmark */}
        <div className="mb-12 overflow-hidden">
          <p className="font-body text-6xl font-extrabold uppercase tracking-tighter text-border-dark md:text-9xl">
            UNICROSS
          </p>
        </div>

        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <Link href="/">
            <UniCrossLogo className="h-6" />
          </Link>

          <div className="flex gap-8 text-sm">
            <Link
              href="#features"
              className="font-medium uppercase tracking-wider text-muted transition-colors hover:text-primary"
            >
              Features
            </Link>
            <Link
              href="#universities"
              className="font-medium uppercase tracking-wider text-muted transition-colors hover:text-primary"
            >
              Universities
            </Link>
            <Link
              href="#how-it-works"
              className="font-medium uppercase tracking-wider text-muted transition-colors hover:text-primary"
            >
              How It Works
            </Link>
          </div>

          <p className="text-sm text-muted/50">
            &copy; 2026 UniCross. Built with AI.
          </p>
        </div>
      </div>
    </footer>
  );
}
