/**
 * Firestore Security Rules Test Suite (Dirty Dozen Adversarial Verification)
 *
 * Run against the Firebase Emulator Suite once local emulators are installed:
 *   firebase emulators:exec "npx tsx firestore.rules.test.ts"
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED' | 'ALLOW';
  rationale: string;
}

export const DIRTY_DOZEN_SECURITY_TESTS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Cross-User PII Profile Read',
    path: '/users/victimUid',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'PII isolation restricts /users/{uid} reads strictly to owner or verified admin.',
  },
  {
    id: 'DD-02',
    name: 'Shadow Field Privilege Escalation on Profile',
    path: '/users/attackerUid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'hasOnly() schema guard rejects unknown keys such as isAdmin or role.',
  },
  {
    id: 'DD-03',
    name: 'Unverified Email Admin Spoof',
    path: '/internships/spoof-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isAdmin() requires email_verified == true.',
  },
  {
    id: 'DD-04',
    name: 'Standard Student Modifying Official Internship',
    path: '/internships/int-001',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Internship writes are restricted strictly to verified admins.',
  },
  {
    id: 'DD-05',
    name: 'Public Read of Unpublished Draft Internship',
    path: '/internships/draft-1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'Public reads require existing().isPublished == true.',
  },
  {
    id: 'DD-06',
    name: 'Cross-User Saved Roles Enumeration',
    path: '/users/victimUid/savedRoles',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'Subcollection list requires isOwner(uid).',
  },
  {
    id: 'DD-07',
    name: 'Orphaned Saved Role Bookmark',
    path: '/users/u1/savedRoles/does-not-exist',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'exists() gate verifies the internship exists and is published.',
  },
  {
    id: 'DD-08',
    name: 'Cross-User Application Deletion',
    path: '/users/victimUid/applications/app-1',
    operation: 'delete',
    expected: 'PERMISSION_DENIED',
    rationale: 'Application deletion requires verified owner uid.',
  },
  {
    id: 'DD-09',
    name: 'Invalid Application Status Value',
    path: '/users/u1/applications/app-1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidApplication() enforces the strict 8-value status allowlist.',
  },
  {
    id: 'DD-10',
    name: 'Client Timestamp Forgery & Immutable createdAt Overwrite',
    path: '/users/u1/applications/app-1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'updatedAt must equal request.time and createdAt cannot change.',
  },
  {
    id: 'DD-11',
    name: 'Oversized Array / String Resource Poisoning',
    path: '/users/u1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Every string and list enforces explicit .size() bounds.',
  },
  {
    id: 'DD-12',
    name: 'Client Self-Granting Admin Collection Write',
    path: '/admins/attackerUid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: '/admins/{uid} blocks all client writes with allow write: if false.',
  },
];
