import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { getAllUniversities, getUniversityBySlug } from '@/lib/utils/universities';

export function generateStaticParams() {
  return getAllUniversities().map((u) => ({ slug: u.slug }));
}

function formatCurrency(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-dark-lighter p-4">
      <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-1 text-lg font-bold text-white">{value}</p>
    </div>
  );
}

export default async function UniversityDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const uni = getUniversityBySlug(slug);
  if (!uni) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Back */}
      <Link href="/universities" className="inline-flex items-center gap-1 text-sm text-muted hover:text-primary">
        <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        Back to Catalog
      </Link>

      {/* Hero */}
      <div className="flex items-start gap-5 rounded-2xl border border-border-dark bg-dark-card p-6">
        <Image src={uni.logo_url} alt={uni.name} width={80} height={80} className="h-20 w-20 rounded-2xl object-contain" />
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl font-bold text-white">{uni.name}</h1>
            <span className="rounded-full bg-primary/15 px-3 py-1 text-sm font-bold text-primary">#{uni.rank}</span>
          </div>
          <p className="mt-1 text-sm text-muted">{uni.location} &middot; {uni.type}</p>
          <div className="mt-3 flex gap-2">
            {uni.financial_aid_for_intl && (
              <span className="rounded-full bg-success/10 px-3 py-1 text-xs font-medium text-success">
                Financial Aid for International Students
              </span>
            )}
            {uni.need_blind_for_intl && (
              <span className="rounded-full bg-info/10 px-3 py-1 text-xs font-medium text-info">
                Need-Blind for International
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Tuition (Intl)" value={formatCurrency(uni.tuition_international)} />
        <Stat label="Acceptance Rate" value={`${uni.acceptance_rate}%`} />
        <Stat label="Enrollment (UG)" value={uni.enrollment_ug.toLocaleString()} />
        <Stat label="Application Fee" value={formatCurrency(uni.application_fee)} />
      </div>

      {/* Test Scores */}
      <section className="rounded-2xl border border-border-dark bg-dark-card p-6">
        <h2 className="text-lg font-bold text-white">Admission Requirements</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-border-dark p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted">English Proficiency</p>
            <div className="mt-2 space-y-2 text-sm text-white">
              <div className="flex justify-between"><span className="text-muted">TOEFL Minimum</span><span className="font-semibold">{uni.toefl_minimum}</span></div>
              <div className="flex justify-between"><span className="text-muted">IELTS Minimum</span><span className="font-semibold">{uni.ielts_minimum}</span></div>
              <div className="flex justify-between"><span className="text-muted">Duolingo Minimum</span><span className="font-semibold">{uni.duolingo_minimum}</span></div>
            </div>
          </div>
          <div className="rounded-xl border border-border-dark p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted">Standardized Tests</p>
            <div className="mt-2 space-y-2 text-sm text-white">
              <div className="flex justify-between"><span className="text-muted">SAT Policy</span><span className="max-w-[200px] text-right font-semibold">{uni.sat_policy}</span></div>
              <div className="flex justify-between"><span className="text-muted">SAT Average</span><span className="font-semibold">{uni.sat_avg}</span></div>
              <div className="flex justify-between"><span className="text-muted">ACT Average</span><span className="font-semibold">{uni.act_avg}</span></div>
            </div>
          </div>
        </div>
        <div className="mt-4 rounded-xl border border-border-dark p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">Application Details</p>
          <div className="mt-2 space-y-2 text-sm text-white">
            <div className="flex justify-between"><span className="text-muted">Platform</span><span className="font-semibold">{uni.application_platform}</span></div>
            <div className="flex justify-between"><span className="text-muted">Credential Evaluation</span><span className="max-w-[300px] text-right font-semibold">{uni.credential_evaluation}</span></div>
          </div>
        </div>
      </section>

      {/* Deadlines */}
      <section className="rounded-2xl border border-border-dark bg-dark-card p-6">
        <h2 className="text-lg font-bold text-white">Important Deadlines</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          {[
            { label: 'Early Action', value: uni.deadline_ea },
            { label: 'Early Decision', value: uni.deadline_ed },
            { label: 'Regular Decision', value: uni.deadline_rd },
            { label: 'Financial Aid', value: uni.deadline_financial_aid },
          ].map((d) => (
            <div key={d.label} className="rounded-xl border border-border-dark p-3 text-center">
              <p className="text-xs text-muted">{d.label}</p>
              <p className="mt-1 text-sm font-semibold text-white">{d.value ?? 'N/A'}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Financial Docs */}
      {uni.financial_docs.length > 0 && (
        <section className="rounded-2xl border border-border-dark bg-dark-card p-6">
          <h2 className="text-lg font-bold text-white">Required Financial Documents</h2>
          <ul className="mt-3 space-y-2">
            {uni.financial_docs.map((doc) => (
              <li key={doc} className="flex items-center gap-2 text-sm text-muted">
                <svg width="16" height="16" fill="none" stroke="#FE7743" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M9 12l2 2 4-4" />
                  <circle cx="12" cy="12" r="10" />
                </svg>
                {doc}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Schools */}
      <section className="rounded-2xl border border-border-dark bg-dark-card p-6">
        <h2 className="text-lg font-bold text-white">Schools & Colleges</h2>
        <div className="mt-3 space-y-2">
          {uni.schools_and_colleges.map((school) => (
            <div key={school} className="rounded-lg bg-dark-lighter px-4 py-2.5 text-sm text-muted">
              {school}
            </div>
          ))}
        </div>
      </section>

      {/* Popular Majors */}
      <section className="rounded-2xl border border-border-dark bg-dark-card p-6">
        <h2 className="text-lg font-bold text-white">Popular Majors</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {uni.popular_majors.map((major) => (
            <span key={major} className="rounded-full border border-border-dark px-3 py-1.5 text-sm text-muted">
              {major}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
