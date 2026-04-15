/**
 * US states — centroids, metadata, and distance helpers.
 *
 * Used by the university matcher to score location fit by geographic
 * proximity (student's preferred state → university's state). Also used
 * by the profile page and onboarding modal to render the state picker.
 *
 * Centroid lat/lng values come from USGS geographic state centers. They're
 * not precise — a California centroid doesn't know whether the school is in
 * San Diego or San Francisco — but they're accurate enough for the "how far
 * is this school from where I want to live?" question.
 */
export interface UsState {
  code: string; // ISO two-letter
  name: string;
  lat: number;
  lng: number;
}

export const US_STATES: readonly UsState[] = [
  { code: 'AL', name: 'Alabama', lat: 32.806671, lng: -86.79113 },
  { code: 'AK', name: 'Alaska', lat: 61.370716, lng: -152.404419 },
  { code: 'AZ', name: 'Arizona', lat: 33.729759, lng: -111.431221 },
  { code: 'AR', name: 'Arkansas', lat: 34.969704, lng: -92.373123 },
  { code: 'CA', name: 'California', lat: 36.116203, lng: -119.681564 },
  { code: 'CO', name: 'Colorado', lat: 39.059811, lng: -105.311104 },
  { code: 'CT', name: 'Connecticut', lat: 41.597782, lng: -72.755371 },
  { code: 'DE', name: 'Delaware', lat: 39.318523, lng: -75.507141 },
  { code: 'DC', name: 'District of Columbia', lat: 38.897438, lng: -77.026817 },
  { code: 'FL', name: 'Florida', lat: 27.766279, lng: -81.686783 },
  { code: 'GA', name: 'Georgia', lat: 33.040619, lng: -83.643074 },
  { code: 'HI', name: 'Hawaii', lat: 21.094318, lng: -157.498337 },
  { code: 'ID', name: 'Idaho', lat: 44.240459, lng: -114.478828 },
  { code: 'IL', name: 'Illinois', lat: 40.349457, lng: -88.986137 },
  { code: 'IN', name: 'Indiana', lat: 39.849426, lng: -86.258278 },
  { code: 'IA', name: 'Iowa', lat: 42.011539, lng: -93.210526 },
  { code: 'KS', name: 'Kansas', lat: 38.5266, lng: -96.726486 },
  { code: 'KY', name: 'Kentucky', lat: 37.66814, lng: -84.670067 },
  { code: 'LA', name: 'Louisiana', lat: 31.169546, lng: -91.867805 },
  { code: 'ME', name: 'Maine', lat: 44.693947, lng: -69.381927 },
  { code: 'MD', name: 'Maryland', lat: 39.063946, lng: -76.802101 },
  { code: 'MA', name: 'Massachusetts', lat: 42.230171, lng: -71.530106 },
  { code: 'MI', name: 'Michigan', lat: 43.326618, lng: -84.536095 },
  { code: 'MN', name: 'Minnesota', lat: 45.694454, lng: -93.900192 },
  { code: 'MS', name: 'Mississippi', lat: 32.741646, lng: -89.678696 },
  { code: 'MO', name: 'Missouri', lat: 38.456085, lng: -92.288368 },
  { code: 'MT', name: 'Montana', lat: 46.921925, lng: -110.454353 },
  { code: 'NE', name: 'Nebraska', lat: 41.12537, lng: -98.268082 },
  { code: 'NV', name: 'Nevada', lat: 38.313515, lng: -117.055374 },
  { code: 'NH', name: 'New Hampshire', lat: 43.452492, lng: -71.563896 },
  { code: 'NJ', name: 'New Jersey', lat: 40.298904, lng: -74.521011 },
  { code: 'NM', name: 'New Mexico', lat: 34.840515, lng: -106.248482 },
  { code: 'NY', name: 'New York', lat: 42.165726, lng: -74.948051 },
  { code: 'NC', name: 'North Carolina', lat: 35.630066, lng: -79.806419 },
  { code: 'ND', name: 'North Dakota', lat: 47.528912, lng: -99.784012 },
  { code: 'OH', name: 'Ohio', lat: 40.388783, lng: -82.764915 },
  { code: 'OK', name: 'Oklahoma', lat: 35.565342, lng: -96.928917 },
  { code: 'OR', name: 'Oregon', lat: 44.572021, lng: -122.070938 },
  { code: 'PA', name: 'Pennsylvania', lat: 40.590752, lng: -77.209755 },
  { code: 'RI', name: 'Rhode Island', lat: 41.680893, lng: -71.51178 },
  { code: 'SC', name: 'South Carolina', lat: 33.856892, lng: -80.945007 },
  { code: 'SD', name: 'South Dakota', lat: 44.299782, lng: -99.438828 },
  { code: 'TN', name: 'Tennessee', lat: 35.747845, lng: -86.692345 },
  { code: 'TX', name: 'Texas', lat: 31.054487, lng: -97.563461 },
  { code: 'UT', name: 'Utah', lat: 40.150032, lng: -111.862434 },
  { code: 'VT', name: 'Vermont', lat: 44.045876, lng: -72.710686 },
  { code: 'VA', name: 'Virginia', lat: 37.769337, lng: -78.169968 },
  { code: 'WA', name: 'Washington', lat: 47.400902, lng: -121.490494 },
  { code: 'WV', name: 'West Virginia', lat: 38.491226, lng: -80.954453 },
  { code: 'WI', name: 'Wisconsin', lat: 44.268543, lng: -89.616508 },
  { code: 'WY', name: 'Wyoming', lat: 42.755966, lng: -107.30249 },
] as const;

// Fast lookup map
const STATE_BY_CODE: ReadonlyMap<string, UsState> = new Map(
  US_STATES.map((s) => [s.code, s])
);

/** Find a state by its two-letter code. Case-insensitive. */
export function getUsState(code: string | null | undefined): UsState | undefined {
  if (!code) return undefined;
  return STATE_BY_CODE.get(code.toUpperCase());
}

/** Is `code` a valid US two-letter state code we know about? */
export function isValidUsState(code: string | null | undefined): boolean {
  return getUsState(code) !== undefined;
}

/**
 * Extract the two-letter state code from a university location string like
 * `"Cambridge, MA"`, `"Los Angeles, CA"`, or `"New York, NY 10027"`.
 *
 * Returns `null` if no valid state code is found — non-US schools, malformed
 * input, or edge cases like `"Washington, D.C."` (handled separately below).
 */
export function parseStateFromLocation(location: string): string | null {
  if (!location) return null;

  // Match the comma + two capital letters pattern ("Cambridge, MA"). Allow
  // optional trailing ZIP or extra words.
  const match = location.match(/,\s*([A-Z]{2})(?:[\s,]|$)/);
  if (match && isValidUsState(match[1])) {
    return match[1];
  }

  // Special case: Washington, D.C. — the period throws off the simple regex.
  if (/washington,\s*d\.?c\.?/i.test(location)) return 'DC';

  return null;
}

// ─── Haversine distance ────────────────────────────────────────────

const EARTH_RADIUS_MILES = 3958.8;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function haversineDistanceMiles(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_MILES * c;
}

/**
 * Great-circle distance in miles between two states' geographic centroids.
 * Returns `Infinity` if either code is unknown — callers should treat that
 * as "can't tell" and fall back to a neutral score.
 */
export function stateDistanceMiles(a: string, b: string): number {
  const s1 = getUsState(a);
  const s2 = getUsState(b);
  if (!s1 || !s2) return Infinity;
  if (s1.code === s2.code) return 0;
  return haversineDistanceMiles(s1.lat, s1.lng, s2.lat, s2.lng);
}

/**
 * Convert a miles distance into a 0–100 location-fit score, with 100 meaning
 * "same state" and dropping off roughly with great-circle distance. Tuned so:
 *
 *   Same state     → 100
 *   Neighbor       → 85–90
 *   Same region    → 65–75
 *   Cross-region   → 40–55
 *   Coast to coast → 15–25
 */
export function locationFitScoreFromMiles(distanceMiles: number): number {
  if (!isFinite(distanceMiles)) return 50;
  if (distanceMiles === 0) return 100;
  if (distanceMiles <= 150) return 92;
  if (distanceMiles <= 300) return 82;
  if (distanceMiles <= 500) return 70;
  if (distanceMiles <= 800) return 56;
  if (distanceMiles <= 1200) return 42;
  if (distanceMiles <= 1800) return 28;
  if (distanceMiles <= 2500) return 18;
  return 10;
}
