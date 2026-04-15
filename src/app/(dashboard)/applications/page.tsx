'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

type AppStatus = 'researching' | 'preparing' | 'submitted' | 'under_review' | 'accepted' | 'rejected' | 'waitlisted';

interface Application {
  id: string;
  university_name: string;
  university_slug: string;
  university_logo: string;
  status: AppStatus;
  application_type: string | null;
  deadline: string | null;
  notes: string;
  created_at: string;
}

const STATUS_CONFIG: Record<AppStatus, { label: string; color: string; bg: string }> = {
  researching: { label: 'Researching', color: 'text-info', bg: 'bg-info/10' },
  preparing: { label: 'Preparing', color: 'text-warning', bg: 'bg-warning/10' },
  submitted: { label: 'Submitted', color: 'text-primary', bg: 'bg-primary/10' },
  under_review: { label: 'Under Review', color: 'text-muted', bg: 'bg-slate/10' },
  accepted: { label: 'Accepted', color: 'text-success', bg: 'bg-success/10' },
  rejected: { label: 'Rejected', color: 'text-error', bg: 'bg-error/10' },
  waitlisted: { label: 'Waitlisted', color: 'text-warning', bg: 'bg-warning/10' },
};

const SAMPLE_APPS: Application[] = [
  {
    id: '1',
    university_name: 'Massachusetts Institute of Technology',
    university_slug: 'massachusetts-institute-of-technology',
    university_logo: '/logos/massachusetts-institute-of-technology.png',
    status: 'preparing',
    application_type: 'EA',
    deadline: '2026-11-01',
    notes: 'Need to finish supplemental essays',
    created_at: '2026-04-08',
  },
  {
    id: '2',
    university_name: 'Stanford University',
    university_slug: 'stanford-university',
    university_logo: '/logos/stanford-university.png',
    status: 'researching',
    application_type: 'REA',
    deadline: '2026-11-01',
    notes: '',
    created_at: '2026-04-08',
  },
  {
    id: '3',
    university_name: 'University of Michigan',
    university_slug: 'university-of-michigan-ann-arbor',
    university_logo: '/logos/university-of-michigan-ann-arbor.png',
    status: 'researching',
    application_type: 'EA',
    deadline: '2026-11-01',
    notes: '',
    created_at: '2026-04-08',
  },
];

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>(SAMPLE_APPS);
  const [filter, setFilter] = useState<AppStatus | 'all'>('all');

  const filtered = filter === 'all' ? applications : applications.filter((a) => a.status === filter);

  const counts = applications.reduce(
    (acc, a) => {
      acc[a.status] = (acc[a.status] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  function updateStatus(id: string, status: AppStatus) {
    setApplications((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a))
    );
  }

  function removeApplication(id: string) {
    setApplications((prev) => prev.filter((a) => a.id !== id));
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Application Tracker</h1>
          <p className="mt-1 text-sm text-muted">
            Track your university applications in one place
          </p>
        </div>
        <Link
          href="/universities"
          className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-primary-hover hover:shadow-lg hover:shadow-primary/25"
        >
          + Add University
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-border-dark bg-dark-card p-4">
          <p className="text-sm uppercase tracking-wider text-muted">Total</p>
          <p className="mt-1 text-2xl font-bold text-white">{applications.length}</p>
        </div>
        <div className="rounded-2xl border border-border-dark bg-dark-card p-4">
          <p className="text-sm uppercase tracking-wider text-muted">Submitted</p>
          <p className="mt-1 text-2xl font-bold text-primary">{counts.submitted || 0}</p>
        </div>
        <div className="rounded-2xl border border-border-dark bg-dark-card p-4">
          <p className="text-sm uppercase tracking-wider text-muted">Accepted</p>
          <p className="mt-1 text-2xl font-bold text-success">{counts.accepted || 0}</p>
        </div>
        <div className="rounded-2xl border border-border-dark bg-dark-card p-4">
          <p className="text-sm uppercase tracking-wider text-muted">Deadlines</p>
          <p className="mt-1 text-2xl font-bold text-warning">
            {applications.filter((a) => a.deadline && a.status !== 'submitted').length}
          </p>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 overflow-x-auto">
        <button
          onClick={() => setFilter('all')}
          className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-all ${
            filter === 'all' ? 'bg-slate-light text-white' : 'bg-dark-lighter text-muted hover:text-white'
          }`}
        >
          All ({applications.length})
        </button>
        {(Object.keys(STATUS_CONFIG) as AppStatus[]).map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-all ${
              filter === status
                ? `${STATUS_CONFIG[status].bg} ${STATUS_CONFIG[status].color}`
                : 'bg-dark-lighter text-muted hover:text-white'
            }`}
          >
            {STATUS_CONFIG[status].label} ({counts[status] || 0})
          </button>
        ))}
      </div>

      {/* Application list */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-border-dark bg-dark-card p-12 text-center">
            <p className="text-lg font-medium text-white">No applications yet</p>
            <p className="mt-1 text-sm text-muted">Browse universities and add them to your list</p>
            <Link
              href="/universities"
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-white hover:bg-primary-hover"
            >
              Browse Universities
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 17L17 7" />
                <path d="M7 7h10v10" />
              </svg>
            </Link>
          </div>
        ) : (
          filtered.map((app) => (
            <div
              key={app.id}
              className="flex items-center gap-4 rounded-2xl border border-border-dark bg-dark-card p-5 transition-all hover:border-primary/30"
            >
              <Image
                src={app.university_logo}
                alt={app.university_name}
                width={48}
                height={48}
                className="h-12 w-12 rounded-xl object-contain"
              />
              <div className="flex-1">
                <Link
                  href={`/universities/${app.university_slug}`}
                  className="font-semibold text-white hover:text-primary"
                >
                  {app.university_name}
                </Link>
                <div className="mt-1 flex items-center gap-3 text-xs text-muted">
                  {app.application_type && <span>{app.application_type}</span>}
                  {app.deadline && (
                    <span>
                      Deadline:{' '}
                      {new Date(app.deadline).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  )}
                </div>
              </div>
              <select
                value={app.status}
                onChange={(e) => updateStatus(app.id, e.target.value as AppStatus)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${STATUS_CONFIG[app.status].bg} ${STATUS_CONFIG[app.status].color} border-0 bg-dark-lighter focus:outline-none focus:ring-2 focus:ring-primary/20`}
              >
                {(Object.keys(STATUS_CONFIG) as AppStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {STATUS_CONFIG[s].label}
                  </option>
                ))}
              </select>
              <button
                onClick={() => removeApplication(app.id)}
                className="rounded-lg p-2 text-muted hover:bg-error/10 hover:text-error"
              >
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                </svg>
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
