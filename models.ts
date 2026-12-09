export type WorkMode = 'Remote' | 'On-site' | 'Hybrid';

export type InternshipCategory =
  | 'Technology'
  | 'Design'
  | 'Marketing'
  | 'Business'
  | 'Architecture'
  | 'Research';

export type ApplicationStatus =
  | 'Saved / Interested'
  | 'Applied'
  | 'Assessment'
  | 'Interview'
  | 'Offer Received'
  | 'Selected'
  | 'Rejected'
  | 'Withdrawn';

export const ALL_APPLICATION_STATUSES: ApplicationStatus[] = [
  'Saved / Interested',
  'Applied',
  'Assessment',
  'Interview',
  'Offer Received',
  'Selected',
  'Rejected',
  'Withdrawn',
];

export const KANBAN_STATUSES: ApplicationStatus[] = [
  'Applied',
  'Assessment',
  'Interview',
  'Offer Received',
  'Selected',
  'Rejected',
];

/**
 * Firestore collection: internships/{internshipId}
 */
export interface Internship {
  id: string;
  title: string;
  company: string;
  company_initial: string;
  companyLogo: string;
  location: string;
  remote: boolean;
  work_mode: WorkMode;
  eligible_years: number[]; // Empty array means "Not specified"
  required_skills: string[];
  deadline: string | null; // ISO date YYYY-MM-DD or null ("Not specified")
  source_url: string;
  category: InternshipCategory;
  stipend: string | null; // null means "Not specified"
  stipend_amount?: number | null; // numeric monthly INR only when specified
  paid: boolean | null; // null means "Not specified"
  beginner_friendly: boolean;
  featured?: boolean;
  posted_on: string; // ISO date YYYY-MM-DD
  description: string;
  responsibilities: string[];
  eligibility_notes: string[];
  learning_outcomes: string[];
  isPublished: boolean;
  is_sample_data: boolean;
}

/**
 * Firestore collection: users/{uid}
 */
export interface StudentProfile {
  user_id: string;
  name: string;
  email: string;
  photo_url: string;
  year: number | null; // 1 to 5
  course: string;
  college: string;
  skills: string[];
  interests: InternshipCategory[];
  profile_completed: boolean;
  created_at?: string;
  updated_at: string;
}

/**
 * Firestore subcollection: users/{uid}/savedRoles/{internshipId}
 */
export interface SavedRoleRecord {
  user_id: string;
  internship_id: string;
  saved_at: string; // ISO timestamp
}

/**
 * Firestore subcollection: users/{uid}/applications/{applicationId}
 */
export interface ApplicationRecord {
  id: string;
  user_id: string;
  internship_id: string | null; // null for manually added external roles
  role_title: string;
  company: string;
  company_initial: string;
  application_url: string;
  applied_on: string; // ISO date YYYY-MM-DD
  deadline: string | null; // ISO date YYYY-MM-DD
  work_mode: WorkMode;
  category?: InternshipCategory | null;
  status: ApplicationStatus;
  notes: string;
  next_step: string;
  updated_at: string; // ISO date YYYY-MM-DD
}

export interface InternshipFilters {
  query: string;
  location: string;
  years: number[];
  workModes: WorkMode[];
  categories: InternshipCategory[];
  skills: string[];
  paidFilter: 'all' | 'paid' | 'unpaid';
  beginnerFriendlyOnly: boolean;
  deadlineWindow: 'all' | '7days' | '30days' | 'open';
  sortBy: 'latest' | 'deadline' | 'stipend' | 'company';
}
