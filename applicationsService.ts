import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import {
  clampString,
  generateDocumentId,
  isValidHttpUrl,
  sanitizeOptionalIsoDate,
  SCHEMA_LIMITS,
  VALID_CATEGORIES,
  VALID_WORK_MODES,
} from '../lib/validation';
import {
  ALL_APPLICATION_STATUSES,
  ApplicationRecord,
  ApplicationStatus,
  InternshipCategory,
  WorkMode,
} from '../types/models';

function timestampToIsoDate(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString().slice(0, 10);
  }
  if (typeof ts === 'string' && ts.length >= 10) {
    return ts.slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

function docToApplication(
  uid: string,
  docId: string,
  data: Record<string, unknown>
): ApplicationRecord {
  const company = typeof data.company === 'string' ? data.company : 'Company';
  const workMode: WorkMode = VALID_WORK_MODES.includes(data.workMode as WorkMode)
    ? (data.workMode as WorkMode)
    : 'Remote';
  const status: ApplicationStatus = ALL_APPLICATION_STATUSES.includes(
    data.status as ApplicationStatus
  )
    ? (data.status as ApplicationStatus)
    : 'Applied';
  const category = VALID_CATEGORIES.includes(data.category as InternshipCategory)
    ? (data.category as InternshipCategory)
    : null;

  return {
    id: docId,
    user_id: uid,
    internship_id: typeof data.internshipId === 'string' ? data.internshipId : null,
    role_title: typeof data.internshipTitle === 'string' ? data.internshipTitle : '',
    company,
    company_initial: (company.trim()[0] || 'A').toUpperCase(),
    application_url: typeof data.applicationUrl === 'string' ? data.applicationUrl : '',
    applied_on: typeof data.appliedOn === 'string' && data.appliedOn ? data.appliedOn : timestampToIsoDate(data.createdAt),
    deadline: typeof data.deadline === 'string' && data.deadline ? data.deadline : null,
    work_mode: workMode,
    category,
    status,
    notes: typeof data.notes === 'string' ? data.notes : '',
    next_step: typeof data.nextStep === 'string' ? data.nextStep : '',
    updated_at: timestampToIsoDate(data.updatedAt),
  };
}

export interface CreateApplicationInput {
  internship_id: string | null;
  role_title: string;
  company: string;
  application_url: string;
  applied_on: string;
  deadline: string | null;
  work_mode: WorkMode;
  category?: InternshipCategory | null;
  status: ApplicationStatus;
  notes: string;
  next_step: string;
}

export async function fetchUserApplications(uid: string): Promise<ApplicationRecord[]> {
  const path = `users/${uid}/applications`;
  try {
    const q = query(collection(db, 'users', uid, 'applications'), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToApplication(uid, d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createUserApplication(
  uid: string,
  input: CreateApplicationInput
): Promise<ApplicationRecord> {
  const applicationId = generateDocumentId('app');
  const path = `users/${uid}/applications/${applicationId}`;

  const title = clampString(input.role_title, SCHEMA_LIMITS.TITLE_MAX);
  const company = clampString(input.company, SCHEMA_LIMITS.COMPANY_MAX);
  const rawUrl = clampString(input.application_url, SCHEMA_LIMITS.URL_MAX);
  const safeUrl = rawUrl && isValidHttpUrl(rawUrl) ? rawUrl : '';
  const appliedOn = sanitizeOptionalIsoDate(input.applied_on) || new Date().toISOString().slice(0, 10);
  const deadline = sanitizeOptionalIsoDate(input.deadline);

  if (!title || !company) {
    throw new Error('Internship title and company are required.');
  }

  const payload = {
    applicationId,
    internshipId: input.internship_id || null,
    internshipTitle: title,
    company,
    applicationUrl: safeUrl,
    appliedOn,
    deadline,
    workMode: input.work_mode,
    category: input.category ?? null,
    status: input.status,
    notes: clampString(input.notes, SCHEMA_LIMITS.NOTES_MAX),
    nextStep: clampString(input.next_step, SCHEMA_LIMITS.NEXT_STEP_MAX),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'applications', applicationId), payload);
    return {
      id: applicationId,
      user_id: uid,
      internship_id: payload.internshipId,
      role_title: title,
      company,
      company_initial: (company[0] || 'A').toUpperCase(),
      application_url: safeUrl,
      applied_on: appliedOn,
      deadline,
      work_mode: payload.workMode,
      category: payload.category,
      status: payload.status,
      notes: payload.notes,
      next_step: payload.nextStep,
      updated_at: new Date().toISOString().slice(0, 10),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserApplicationStatus(
  uid: string,
  applicationId: string,
  status: ApplicationStatus
): Promise<void> {
  const path = `users/${uid}/applications/${applicationId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'applications', applicationId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserApplicationRecord(
  uid: string,
  applicationId: string,
  updates: Partial<CreateApplicationInput>
): Promise<void> {
  const path = `users/${uid}/applications/${applicationId}`;
  const patch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.role_title !== undefined) {
    patch.internshipTitle = clampString(updates.role_title, SCHEMA_LIMITS.TITLE_MAX);
  }
  if (updates.company !== undefined) {
    patch.company = clampString(updates.company, SCHEMA_LIMITS.COMPANY_MAX);
  }
  if (updates.application_url !== undefined) {
    const cleaned = clampString(updates.application_url, SCHEMA_LIMITS.URL_MAX);
    patch.applicationUrl = cleaned && isValidHttpUrl(cleaned) ? cleaned : '';
  }
  if (updates.applied_on !== undefined) {
    patch.appliedOn = sanitizeOptionalIsoDate(updates.applied_on) || new Date().toISOString().slice(0, 10);
  }
  if (updates.deadline !== undefined) {
    patch.deadline = sanitizeOptionalIsoDate(updates.deadline);
  }
  if (updates.work_mode !== undefined) {
    patch.workMode = updates.work_mode;
  }
  if (updates.category !== undefined) {
    patch.category = updates.category ?? null;
  }
  if (updates.status !== undefined) {
    patch.status = updates.status;
  }
  if (updates.notes !== undefined) {
    patch.notes = clampString(updates.notes, SCHEMA_LIMITS.NOTES_MAX);
  }
  if (updates.next_step !== undefined) {
    patch.nextStep = clampString(updates.next_step, SCHEMA_LIMITS.NEXT_STEP_MAX);
  }

  try {
    await updateDoc(doc(db, 'users', uid, 'applications', applicationId), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserApplicationRecord(
  uid: string,
  applicationId: string
): Promise<void> {
  const path = `users/${uid}/applications/${applicationId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'applications', applicationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
