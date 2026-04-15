/**
 * Seed Script: Import universities from universities_detailed.json into Supabase
 *
 * Usage: npx tsx scripts/seed-universities.ts
 *
 * Requires: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY in .env.local
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

interface RawUniversity {
  rank: number;
  name: string;
  location: string;
  type: string;
  tuition_international: number;
  enrollment_ug: number;
  acceptance_rate: number;
  international_requirements: {
    toefl_minimum: number;
    ielts_minimum: number;
    duolingo_minimum: number;
    sat_policy: string;
    sat_avg: string;
    act_avg: string;
    application_fee: number;
    application_platform: string;
    financial_docs: string[];
    credential_evaluation: string;
    financial_aid_for_intl: boolean;
    need_blind_for_intl: boolean;
    deadlines: {
      early_action: string | null;
      early_decision: string | null;
      regular_decision: string | null;
      financial_aid_deadline: string | null;
    };
  };
  schools_and_colleges: string[];
  popular_majors: string[];
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

async function seed() {
  const dataPath = resolve(__dirname, '../../unicross/data/universities_detailed.json');
  const raw: RawUniversity[] = JSON.parse(readFileSync(dataPath, 'utf-8'));

  console.log(`Found ${raw.length} universities to seed`);

  const mapped = raw.map((u) => ({
    name: u.name,
    slug: slugify(u.name),
    rank: u.rank,
    location: u.location,
    country: 'USA',
    type: u.type,
    tuition_international: u.tuition_international,
    enrollment_ug: u.enrollment_ug,
    acceptance_rate: u.acceptance_rate,
    toefl_minimum: u.international_requirements.toefl_minimum,
    ielts_minimum: u.international_requirements.ielts_minimum,
    duolingo_minimum: u.international_requirements.duolingo_minimum,
    sat_policy: u.international_requirements.sat_policy,
    sat_avg: u.international_requirements.sat_avg,
    act_avg: u.international_requirements.act_avg,
    application_fee: u.international_requirements.application_fee,
    application_platform: u.international_requirements.application_platform,
    financial_aid_for_intl: u.international_requirements.financial_aid_for_intl,
    need_blind_for_intl: u.international_requirements.need_blind_for_intl,
    financial_docs: u.international_requirements.financial_docs,
    credential_evaluation: u.international_requirements.credential_evaluation,
    deadline_ea: u.international_requirements.deadlines.early_action,
    deadline_ed: u.international_requirements.deadlines.early_decision,
    deadline_rd: u.international_requirements.deadlines.regular_decision,
    deadline_financial_aid: u.international_requirements.deadlines.financial_aid_deadline,
    schools_and_colleges: u.schools_and_colleges,
    popular_majors: u.popular_majors,
    logo_url: `/logos/${slugify(u.name)}.png`,
  }));

  // Insert in batches of 25
  const batchSize = 25;
  let inserted = 0;

  for (let i = 0; i < mapped.length; i += batchSize) {
    const batch = mapped.slice(i, i + batchSize);
    const { error } = await supabase.from('universities').upsert(batch, {
      onConflict: 'slug',
    });

    if (error) {
      console.error(`Error inserting batch ${i / batchSize + 1}:`, error.message);
    } else {
      inserted += batch.length;
      console.log(`Inserted ${inserted}/${mapped.length} universities`);
    }
  }

  console.log('Seed complete!');
}

seed().catch(console.error);
