"use client";

import { useState } from "react";
import Image from "next/image";
import { US_STATE_PATHS } from "@/data/us-state-paths";

/* ─── State center coordinates on a 960×600 SVG canvas ─── */
const STATE_COORDS: Record<string, { x: number; y: number }> = {
  AL: { x: 655, y: 405 },
  AZ: { x: 205, y: 360 },
  AR: { x: 548, y: 368 },
  CA: { x: 79, y: 285 },
  CO: { x: 320, y: 275 },
  CT: { x: 850, y: 195 },
  DC: { x: 810, y: 270 },
  DE: { x: 830, y: 255 },
  FL: { x: 753, y: 490 },
  GA: { x: 718, y: 405 },
  ID: { x: 200, y: 150 },
  IL: { x: 600, y: 270 },
  IN: { x: 650, y: 260 },
  IA: { x: 525, y: 210 },
  KS: { x: 445, y: 290 },
  KY: { x: 680, y: 305 },
  LA: { x: 560, y: 445 },
  MA: { x: 870, y: 170 },
  MD: { x: 810, y: 253 },
  ME: { x: 893, y: 85 },
  MI: { x: 663, y: 185 },
  MN: { x: 506, y: 124 },
  MO: { x: 548, y: 300 },
  MS: { x: 600, y: 410 },
  MT: { x: 280, y: 95 },
  NC: { x: 784, y: 330 },
  NE: { x: 420, y: 225 },
  NH: { x: 862, y: 130 },
  NJ: { x: 840, y: 230 },
  NM: { x: 295, y: 370 },
  NV: { x: 140, y: 240 },
  NY: { x: 825, y: 165 },
  OH: { x: 710, y: 245 },
  OK: { x: 455, y: 355 },
  OR: { x: 100, y: 120 },
  PA: { x: 800, y: 215 },
  RI: { x: 870, y: 185 },
  SC: { x: 755, y: 370 },
  TN: { x: 665, y: 340 },
  TX: { x: 420, y: 430 },
  UT: { x: 223, y: 260 },
  VA: { x: 790, y: 285 },
  VT: { x: 850, y: 140 },
  WA: { x: 130, y: 55 },
  WI: { x: 575, y: 160 },
  WV: { x: 744, y: 270 },
};

/* ─── University data with state mapping ─── */
const UNIVERSITIES: {
  name: string;
  slug: string;
  location: string;
  state: string;
  rank: number;
}[] = [
  { name: "Princeton University", slug: "princeton-university", location: "Princeton, NJ", state: "NJ", rank: 1 },
  { name: "MIT", slug: "massachusetts-institute-of-technology", location: "Cambridge, MA", state: "MA", rank: 2 },
  { name: "Harvard University", slug: "harvard-university", location: "Cambridge, MA", state: "MA", rank: 3 },
  { name: "Stanford University", slug: "stanford-university", location: "Stanford, CA", state: "CA", rank: 4 },
  { name: "Yale University", slug: "yale-university", location: "New Haven, CT", state: "CT", rank: 5 },
  { name: "UChicago", slug: "university-of-chicago", location: "Chicago, IL", state: "IL", rank: 6 },
  { name: "Johns Hopkins", slug: "johns-hopkins-university", location: "Baltimore, MD", state: "MD", rank: 7 },
  { name: "UPenn", slug: "university-of-pennsylvania", location: "Philadelphia, PA", state: "PA", rank: 8 },
  { name: "Caltech", slug: "california-institute-of-technology", location: "Pasadena, CA", state: "CA", rank: 9 },
  { name: "Duke University", slug: "duke-university", location: "Durham, NC", state: "NC", rank: 10 },
  { name: "Northwestern", slug: "northwestern-university", location: "Evanston, IL", state: "IL", rank: 11 },
  { name: "Dartmouth", slug: "dartmouth-college", location: "Hanover, NH", state: "NH", rank: 12 },
  { name: "Brown University", slug: "brown-university", location: "Providence, RI", state: "RI", rank: 13 },
  { name: "Vanderbilt", slug: "vanderbilt-university", location: "Nashville, TN", state: "TN", rank: 14 },
  { name: "Rice University", slug: "rice-university", location: "Houston, TX", state: "TX", rank: 15 },
  { name: "Columbia University", slug: "columbia-university", location: "New York, NY", state: "NY", rank: 16 },
  { name: "Cornell University", slug: "cornell-university", location: "Ithaca, NY", state: "NY", rank: 17 },
  { name: "Notre Dame", slug: "university-of-notre-dame", location: "Notre Dame, IN", state: "IN", rank: 18 },
  { name: "UCLA", slug: "university-of-california-los-angeles", location: "Los Angeles, CA", state: "CA", rank: 19 },
  { name: "Carnegie Mellon", slug: "carnegie-mellon-university", location: "Pittsburgh, PA", state: "PA", rank: 20 },
  { name: "Georgetown", slug: "georgetown-university", location: "Washington, DC", state: "DC", rank: 21 },
  { name: "Emory University", slug: "emory-university", location: "Atlanta, GA", state: "GA", rank: 22 },
  { name: "UVA", slug: "university-of-virginia", location: "Charlottesville, VA", state: "VA", rank: 23 },
  { name: "USC", slug: "university-of-southern-california", location: "Los Angeles, CA", state: "CA", rank: 24 },
  { name: "U of Michigan", slug: "university-of-michigan-ann-arbor", location: "Ann Arbor, MI", state: "MI", rank: 25 },
  { name: "NYU", slug: "new-york-university", location: "New York, NY", state: "NY", rank: 26 },
  { name: "UF", slug: "university-of-florida", location: "Gainesville, FL", state: "FL", rank: 27 },
  { name: "UC Berkeley", slug: "university-of-california-berkeley", location: "Berkeley, CA", state: "CA", rank: 28 },
  { name: "UNC Chapel Hill", slug: "university-of-north-carolina-at-chapel-hill", location: "Chapel Hill, NC", state: "NC", rank: 29 },
  { name: "UT Austin", slug: "university-of-texas-at-austin", location: "Austin, TX", state: "TX", rank: 30 },
  { name: "Boston University", slug: "boston-university", location: "Boston, MA", state: "MA", rank: 31 },
  { name: "WashU", slug: "washington-university-in-st-louis", location: "St. Louis, MO", state: "MO", rank: 32 },
  { name: "Georgia Tech", slug: "georgia-institute-of-technology", location: "Atlanta, GA", state: "GA", rank: 33 },
  { name: "Tufts University", slug: "tufts-university", location: "Medford, MA", state: "MA", rank: 34 },
  { name: "Ohio State", slug: "ohio-state-university", location: "Columbus, OH", state: "OH", rank: 35 },
  { name: "Purdue", slug: "purdue-university", location: "West Lafayette, IN", state: "IN", rank: 36 },
  { name: "Boston College", slug: "boston-college", location: "Chestnut Hill, MA", state: "MA", rank: 37 },
  { name: "U of Washington", slug: "university-of-washington", location: "Seattle, WA", state: "WA", rank: 38 },
  { name: "U of Wisconsin", slug: "university-of-wisconsin-madison", location: "Madison, WI", state: "WI", rank: 39 },
  { name: "U of Minnesota", slug: "university-of-minnesota-twin-cities", location: "Minneapolis, MN", state: "MN", rank: 40 },
];

/* ─── Group universities by state ─── */
function groupByState(unis: typeof UNIVERSITIES) {
  const groups: Record<string, typeof UNIVERSITIES> = {};
  for (const u of unis) {
    if (!groups[u.state]) groups[u.state] = [];
    groups[u.state].push(u);
  }
  return groups;
}

/* ─── States that have universities (for highlighting) ─── */
const UNIVERSITY_STATES = new Set(UNIVERSITIES.map((u) => u.state));

export default function UniversityMap() {
  const [hovered, setHovered] = useState<{
    state: string;
    unis: typeof UNIVERSITIES;
    x: number;
    y: number;
  } | null>(null);

  const grouped = groupByState(UNIVERSITIES);

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-border-dark bg-dark-card">
      {/* Map container */}
      <div className="relative w-full">
        <svg
          viewBox="0 0 960 600"
          className="block w-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* State outlines */}
          {Object.entries(US_STATE_PATHS).map(([state, path]) => {
            const hasUni = UNIVERSITY_STATES.has(state);
            const isHovered = hovered?.state === state;
            return (
              <path
                key={state}
                d={path}
                fill={
                  isHovered
                    ? "#FE774340"
                    : hasUni
                      ? "#1A2F3F"
                      : "#132636"
                }
                stroke="#1E3648"
                strokeWidth="0.8"
                className="transition-colors duration-200"
              />
            );
          })}

          {/* University dots */}
          {Object.entries(grouped).map(([state, unis]) => {
            const coords = STATE_COORDS[state];
            if (!coords) return null;
            const count = unis.length;
            const isHovered = hovered?.state === state;
            const r = isHovered ? 14 : 10;

            return (
              <g
                key={state}
                onMouseEnter={() =>
                  setHovered({ state, unis, x: coords.x, y: coords.y })
                }
                onMouseLeave={() => setHovered(null)}
                className="cursor-pointer"
              >
                {/* Pulse ring */}
                <circle
                  cx={coords.x}
                  cy={coords.y}
                  r="16"
                  fill="none"
                  stroke="#FE7743"
                  strokeWidth="1"
                  opacity="0.3"
                >
                  <animate
                    attributeName="r"
                    from="10"
                    to="22"
                    dur="2s"
                    repeatCount="indefinite"
                  />
                  <animate
                    attributeName="opacity"
                    from="0.4"
                    to="0"
                    dur="2s"
                    repeatCount="indefinite"
                  />
                </circle>
                {/* Dot */}
                <circle
                  cx={coords.x}
                  cy={coords.y}
                  r={r}
                  fill={isHovered ? "#FE7743" : "#FE7743CC"}
                  stroke={isHovered ? "#FE7743" : "#FE774380"}
                  strokeWidth="2"
                  className="transition-all duration-200"
                />
                {/* Count label */}
                {count > 1 && (
                  <text
                    x={coords.x}
                    y={coords.y + 4}
                    textAnchor="middle"
                    fill="white"
                    fontSize="10"
                    fontWeight="bold"
                    className="pointer-events-none"
                  >
                    {count}
                  </text>
                )}
                {/* Invisible larger hit area */}
                <circle
                  cx={coords.x}
                  cy={coords.y}
                  r="20"
                  fill="transparent"
                />
              </g>
            );
          })}
        </svg>

        {/* Tooltip (HTML overlay positioned above SVG) */}
        {hovered && (
          <div
            className="pointer-events-none absolute z-50 w-64 rounded-xl border border-border-dark bg-dark p-4 shadow-md"
            style={{
              left: `${(hovered.x / 960) * 100}%`,
              top: `${hovered.y < 300 ? (hovered.y / 600) * 100 + 5 : (hovered.y / 600) * 100 - 5}%`,
              transform: `translate(-50%, ${hovered.y < 300 ? "0" : "-100%"})`,
            }}
          >
            <div className="space-y-3">
              {hovered.unis.map((uni) => (
                <div key={uni.slug} className="flex items-center gap-3">
                  <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-white/10 p-1">
                    <Image
                      src={`/logos/${uni.slug}.png`}
                      alt={uni.name}
                      fill
                      className="object-contain p-0.5"
                      sizes="36px"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">
                      {uni.name}
                    </p>
                    <p className="text-xs text-muted">{uni.location}</p>
                  </div>
                  <span className="ml-auto shrink-0 text-xs font-bold text-primary">
                    #{uni.rank}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom bar */}
      <div className="flex items-center justify-between border-t border-border-dark px-6 py-4">
        <p className="text-xs font-bold uppercase tracking-widest text-muted">
          {UNIVERSITIES.length} universities across{" "}
          {Object.keys(grouped).length} states
        </p>
        <div className="flex items-center gap-2">
          <div className="h-2.5 w-2.5 rounded-full bg-primary" />
          <span className="text-xs text-muted">Hover to explore</span>
        </div>
      </div>
    </div>
  );
}
