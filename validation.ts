import { InternshipCategory, WorkMode } from '../types/models';

/**
 * Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules.
 */
export const SCHEMA_LIMITS = {
  ID_MAX: 128,
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  URL_MAX: 1000,
  URL_REGEX: /^https?:\/\/.+$/,
  ISO_DATE_REGEX: /^\d{4}-\d{2}-\d{2}$/,
  NAME_MAX: 120,
  EMAIL_MAX: 254,
  COURSE_MAX: 120,
  COLLEGE_MAX: 180,
  SKILLS_MAX: 30,
  INTERESTS_MAX: 10,
  TITLE_MAX: 160,
  COMPANY_MAX: 120,
  LOCATION_MAX: 120,
  STIPEND_MAX: 80,
  DESCRIPTION_MAX: 4000,
  LIST_ITEMS_MAX: 15,
  REQ_SKILLS_MAX: 25,
  NOTES_MAX: 2000,
  NEXT_STEP_MAX: 300,
} as const;

export const VALID_WORK_MODES: WorkMode[] = ['Remote', 'On-site', 'Hybrid'];
export const VALID_CATEGORIES: InternshipCategory[] = [
  'Technology',
  'Design',
  'Marketing',
  'Business',
  'Architecture',
  'Research',
];

export function clampString(val: string | undefined | null, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

export function normalizeStringList(items: string[], maxCount: number, maxItemLen = 200): string[] {
  const seen = new Map<string, string>();
  for (const raw of items) {
    const cleaned = raw.trim().slice(0, maxItemLen);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, cleaned);
    }
    if (seen.size >= maxCount) break;
  }
  return Array.from(seen.values());
}

export function isValidHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > SCHEMA_LIMITS.URL_MAX) return false;
  return SCHEMA_LIMITS.URL_REGEX.test(trimmed);
}

export function sanitizeOptionalIsoDate(val: string | null | undefined): string | null {
  const trimmed = (val ?? '').trim();
  if (!trimmed) return null;
  return SCHEMA_LIMITS.ISO_DATE_REGEX.test(trimmed) ? trimmed : null;
}

export function generateDocumentId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${random}`;
}
