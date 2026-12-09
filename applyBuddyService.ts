import { auth } from '../lib/firebase';
import { Internship, StudentProfile } from '../types/models';

export type ApplyBuddyMode = 'explain' | 'compare' | 'interview_prep' | 'chat';

export interface ExplainAIResponse {
  headline: string;
  plainSummary: string;
  keyTakeaways: string[];
  eligibilityNote: string;
  disclaimer: string;
}

export interface CompareAIResponse {
  headline: string;
  matchingSkills: string[];
  missingSkills: string[];
  approximateMatchPercent: number;
  eligibilitySummary: string;
  improvementSuggestions: string[];
  disclaimer: string;
}

export interface InterviewPrepAIResponse {
  headline: string;
  questions: { question: string; suggestedAnswer: string }[];
  preparationTips: string[];
  topicsToRevise: string[];
  disclaimer: string;
}

export interface ChatAIResponse {
  reply: string;
  disclaimer: string;
}

export interface ApplyBuddyHealth {
  configured: boolean;
  model: string;
  provider: string;
}

/**
 * Uses Firebase Cloud Functions base URL when configured via VITE_FUNCTIONS_BASE_URL,
 * otherwise calls the built-in Express server-side Gemini API routes at /api/apply-buddy/*.
 */
function getApiBaseUrl(): string {
  const fnBase = (import.meta.env.VITE_FUNCTIONS_BASE_URL as string | undefined)?.trim();
  if (fnBase) {
    return fnBase.replace(/\/+$/, '');
  }
  return '/api/apply-buddy';
}

function serializeInternship(internship: Internship) {
  return {
    title: internship.title,
    company: internship.company,
    location: internship.location,
    workMode: internship.work_mode,
    category: internship.category,
    eligibleYears: internship.eligible_years,
    requiredSkills: internship.required_skills,
    deadline: internship.deadline,
    stipend: internship.stipend,
    description: internship.description,
    responsibilities: internship.responsibilities,
    eligibility: internship.eligibility_notes,
    learningOutcomes: internship.learning_outcomes,
  };
}

function serializeProfile(profile: StudentProfile | null) {
  if (!profile) {
    return { academicYear: null, course: '', skills: [], interests: [] };
  }
  return {
    academicYear: profile.year,
    course: profile.course,
    skills: profile.skills,
    interests: profile.interests,
  };
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  try {
    const token = await auth.currentUser?.getIdToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Public/non-signed-in fallback if endpoint permits
  }
  return headers;
}

async function postApplyBuddy<T>(endpoint: string, body: unknown): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(`${getApiBaseUrl()}/${endpoint}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    // Non-JSON response
  }

  if (!res.ok) {
    const message =
      typeof data.error === 'string'
        ? data.error
        : `ApplyBuddy AI request failed (HTTP ${res.status}).`;
    throw new Error(message);
  }

  return data as T;
}

export async function checkApplyBuddyHealth(): Promise<ApplyBuddyHealth> {
  const res = await fetch(`${getApiBaseUrl()}/health`);
  if (!res.ok) {
    return { configured: false, model: 'gemini-4-hydrogen', provider: 'Unavailable' };
  }
  return (await res.json()) as ApplyBuddyHealth;
}

export async function requestExplainInternship(
  internship: Internship,
  profile: StudentProfile | null
): Promise<ExplainAIResponse> {
  return postApplyBuddy<ExplainAIResponse>('explain', {
    internship: serializeInternship(internship),
    profile: serializeProfile(profile),
  });
}

export async function requestSkillComparison(
  internship: Internship,
  profile: StudentProfile | null
): Promise<CompareAIResponse> {
  return postApplyBuddy<CompareAIResponse>('compare', {
    internship: serializeInternship(internship),
    profile: serializeProfile(profile),
  });
}

export async function requestInterviewPrep(
  internship: Internship,
  profile: StudentProfile | null
): Promise<InterviewPrepAIResponse> {
  return postApplyBuddy<InterviewPrepAIResponse>('interview-prep', {
    internship: serializeInternship(internship),
    profile: serializeProfile(profile),
  });
}

export async function requestApplyBuddyChat(
  internship: Internship,
  profile: StudentProfile | null,
  message: string,
  history: { role: 'user' | 'assistant'; text: string }[]
): Promise<ChatAIResponse> {
  return postApplyBuddy<ChatAIResponse>('chat', {
    internship: serializeInternship(internship),
    profile: serializeProfile(profile),
    message,
    history,
  });
}
