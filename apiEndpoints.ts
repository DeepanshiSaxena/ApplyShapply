/**
 * Active Backend Integration Endpoints & Firestore Collections
 *
 * - Authentication & User Data: Firebase Authentication + Cloud Firestore
 *   (collections: users, internships, users/{uid}/savedRoles, users/{uid}/applications, admins)
 * - ApplyBuddy AI (Gemini API): Secure server-side Express routes (/api/apply-buddy/*)
 *   or deployed Firebase Cloud Functions v2 (via VITE_FUNCTIONS_BASE_URL).
 */

export const API_CONFIG = {
  FUNCTIONS_BASE_URL:
    (import.meta.env.VITE_FUNCTIONS_BASE_URL as string | undefined)?.replace(/\/+$/, '') ||
    '/api/apply-buddy',
} as const;

export const FIRESTORE_COLLECTIONS = {
  USERS: 'users',
  INTERNSHIPS: 'internships',
  SAVED_ROLES: (uid: string) => `users/${uid}/savedRoles`,
  APPLICATIONS: (uid: string) => `users/${uid}/applications`,
  ADMINS: 'admins',
} as const;

export const APPLY_BUDDY_ENDPOINTS = {
  HEALTH: `${API_CONFIG.FUNCTIONS_BASE_URL}/health`,
  EXPLAIN: `${API_CONFIG.FUNCTIONS_BASE_URL}/explain`,
  COMPARE: `${API_CONFIG.FUNCTIONS_BASE_URL}/compare`,
  INTERVIEW_PREP: `${API_CONFIG.FUNCTIONS_BASE_URL}/interview-prep`,
  CHAT: `${API_CONFIG.FUNCTIONS_BASE_URL}/chat`,
} as const;
