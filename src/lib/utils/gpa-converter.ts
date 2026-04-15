/**
 * GPA Conversion Utility
 * Converts various GPA scales to a normalized 4.0 scale
 */

type GpaScale = '4.0' | '5.0' | '10.0' | '100' | 'percentage';

interface GpaConversionResult {
  converted: number;
  scale: '4.0';
  original: number;
  originalScale: GpaScale;
}

const SCALE_RANGES: Record<GpaScale, { min: number; max: number }> = {
  '4.0': { min: 0, max: 4.0 },
  '5.0': { min: 0, max: 5.0 },
  '10.0': { min: 0, max: 10.0 },
  '100': { min: 0, max: 100 },
  percentage: { min: 0, max: 100 },
};

export function convertGpaTo4Scale(
  gpa: number,
  scale: GpaScale
): GpaConversionResult {
  const range = SCALE_RANGES[scale];
  if (gpa < range.min || gpa > range.max) {
    throw new Error(`GPA ${gpa} is out of range for scale ${scale}`);
  }

  let converted: number;

  switch (scale) {
    case '4.0':
      converted = gpa;
      break;
    case '5.0':
      converted = (gpa / 5.0) * 4.0;
      break;
    case '10.0':
      converted = (gpa / 10.0) * 4.0;
      break;
    case '100':
    case 'percentage':
      if (gpa >= 90) converted = 4.0;
      else if (gpa >= 80) converted = 3.0 + ((gpa - 80) / 10) * 1.0;
      else if (gpa >= 70) converted = 2.0 + ((gpa - 70) / 10) * 1.0;
      else if (gpa >= 60) converted = 1.0 + ((gpa - 60) / 10) * 1.0;
      else converted = (gpa / 60) * 1.0;
      break;
  }

  return {
    converted: Math.round(converted * 100) / 100,
    scale: '4.0',
    original: gpa,
    originalScale: scale,
  };
}

export function getGpaLabel(gpa: number): string {
  if (gpa >= 3.7) return 'Excellent';
  if (gpa >= 3.3) return 'Very Good';
  if (gpa >= 3.0) return 'Good';
  if (gpa >= 2.5) return 'Above Average';
  if (gpa >= 2.0) return 'Average';
  return 'Below Average';
}
