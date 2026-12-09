import { Internship, InternshipCategory, InternshipFilters, WorkMode } from '../types/models';

export function isInternshipExpired(deadline: string | null): boolean {
  if (!deadline) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(deadline + 'T00:00:00');
  return due.getTime() < today.getTime();
}

export function daysUntilDeadline(deadline: string | null): number | null {
  if (!deadline) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(deadline + 'T00:00:00');
  return Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatDisplayDate(dateStr: string | null): string {
  if (!dateStr) return 'Not specified';
  const parsed = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(parsed.getTime())) return 'Not specified';
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatEligibleYears(years: number[]): string {
  if (!years || years.length === 0) return 'Not specified';
  const sorted = [...years].sort((a, b) => a - b);
  const ordinal = (y: number) => {
    if (y === 1) return '1st';
    if (y === 2) return '2nd';
    if (y === 3) return '3rd';
    return `${y}th`;
  };
  if (sorted.length === 1) return `${ordinal(sorted[0])} Year`;
  const isContiguous = sorted.every((y, i) => i === 0 || y === sorted[i - 1] + 1);
  if (isContiguous) {
    return `${ordinal(sorted[0])} – ${ordinal(sorted[sorted.length - 1])} Year`;
  }
  return `${sorted.map(ordinal).join(', ')} Year`;
}

export const DEFAULT_FILTERS: InternshipFilters = {
  query: '',
  location: '',
  years: [],
  workModes: [],
  categories: [],
  skills: [],
  paidFilter: 'all',
  beginnerFriendlyOnly: false,
  deadlineWindow: 'all',
  sortBy: 'latest',
};

export function getFeaturedInternshipsFromList(internships: Internship[]): Internship[] {
  const featured = internships.filter((item) => item.featured);
  return featured.length > 0 ? featured.slice(0, 4) : internships.slice(0, 4);
}

export function getSimilarInternshipsFromList(
  internships: Internship[],
  current: Internship,
  count = 3
): Internship[] {
  const others = internships.filter((item) => item.id !== current.id);
  const scored = others.map((candidate) => {
    let score = 0;
    if (candidate.category === current.category) score += 4;
    if (candidate.work_mode === current.work_mode) score += 2;
    const sharedSkills = candidate.required_skills.filter((skill) =>
      current.required_skills.some((s) => s.toLowerCase() === skill.toLowerCase())
    ).length;
    score += sharedSkills * 2;
    return { candidate, score };
  });
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((entry) => entry.candidate);
}

export function getAvailableFilterOptionsFromList(internships: Internship[]) {
  const skillsSet = new Set<string>();
  const locationsSet = new Set<string>();
  const categoriesSet = new Set<InternshipCategory>();
  const workModes: WorkMode[] = ['Remote', 'On-site', 'Hybrid'];

  internships.forEach((item) => {
    item.required_skills.forEach((s) => skillsSet.add(s));
    locationsSet.add(item.location);
    categoriesSet.add(item.category);
  });

  return {
    skills: Array.from(skillsSet).sort(),
    locations: Array.from(locationsSet).sort(),
    categories: Array.from(categoriesSet),
    workModes,
    years: [1, 2, 3, 4, 5],
  };
}

/**
 * Pure filtering & sorting over Firestore-fetched internships adhering strictly to PRD rules:
 * - BR-01: First-year filter checks explicit eligible_years data; empty/unknown is NOT matched.
 * - BR-02: Remote filter checks explicit stored remote boolean / work_mode, not keyword guessing.
 */
export function filterInternships(
  internships: Internship[],
  filters: InternshipFilters
): Internship[] {
  const q = filters.query.trim().toLowerCase();
  const loc = filters.location.trim().toLowerCase();

  const filtered = internships.filter((item) => {
    if (q) {
      const hay = [
        item.title,
        item.company,
        item.category,
        ...item.required_skills,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }

    if (loc) {
      const locHay = `${item.location} ${item.work_mode}`.toLowerCase();
      if (!locHay.includes(loc)) return false;
    }

    if (filters.years.length > 0) {
      if (!item.eligible_years || item.eligible_years.length === 0) return false;
      const matchesAnyYear = filters.years.some((year) =>
        item.eligible_years.includes(year)
      );
      if (!matchesAnyYear) return false;
    }

    if (filters.workModes.length > 0) {
      const matchesMode = filters.workModes.some((mode) => {
        if (mode === 'Remote') return item.remote === true;
        return item.work_mode === mode;
      });
      if (!matchesMode) return false;
    }

    if (filters.categories.length > 0) {
      if (!filters.categories.includes(item.category)) return false;
    }

    if (filters.skills.length > 0) {
      const itemSkillsLower = item.required_skills.map((s) => s.toLowerCase());
      const matchesSkill = filters.skills.some((skill) =>
        itemSkillsLower.includes(skill.toLowerCase())
      );
      if (!matchesSkill) return false;
    }

    if (filters.paidFilter === 'paid' && item.paid !== true) return false;
    if (filters.paidFilter === 'unpaid' && item.paid !== false) return false;

    if (filters.beginnerFriendlyOnly && !item.beginner_friendly) return false;

    if (filters.deadlineWindow !== 'all') {
      const days = daysUntilDeadline(item.deadline);
      if (filters.deadlineWindow === 'open') {
        if (days !== null && days < 0) return false;
      } else if (filters.deadlineWindow === '7days') {
        if (days === null || days < 0 || days > 7) return false;
      } else if (filters.deadlineWindow === '30days') {
        if (days === null || days < 0 || days > 30) return false;
      }
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === 'deadline') {
      if (!a.deadline && !b.deadline) return 0;
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return a.deadline.localeCompare(b.deadline);
    }
    if (filters.sortBy === 'stipend') {
      const sa = typeof a.stipend_amount === 'number' ? a.stipend_amount : -1;
      const sb = typeof b.stipend_amount === 'number' ? b.stipend_amount : -1;
      return sb - sa;
    }
    if (filters.sortBy === 'company') {
      return a.company.localeCompare(b.company);
    }
    return b.posted_on.localeCompare(a.posted_on);
  });
}
