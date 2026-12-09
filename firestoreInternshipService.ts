import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import {
  clampString,
  generateDocumentId,
  isValidHttpUrl,
  normalizeStringList,
  sanitizeOptionalIsoDate,
  SCHEMA_LIMITS,
  VALID_CATEGORIES,
  VALID_WORK_MODES,
} from '../lib/validation';
import { Internship, InternshipCategory, WorkMode } from '../types/models';
import { SEED_SAMPLE_INTERNSHIPS } from '../data/seedInternshipsData';

const COLLECTION_NAME = 'internships';

function timestampToIsoDate(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString().slice(0, 10);
  }
  if (typeof ts === 'string' && ts.length >= 10) {
    return ts.slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

function docToInternship(id: string, data: Record<string, unknown>): Internship {
  const company = typeof data.company === 'string' ? data.company : 'Unknown';
  const workMode: WorkMode = VALID_WORK_MODES.includes(data.workMode as WorkMode)
    ? (data.workMode as WorkMode)
    : data.remote === true
    ? 'Remote'
    : 'On-site';

  const category: InternshipCategory = VALID_CATEGORIES.includes(
    data.category as InternshipCategory
  )
    ? (data.category as InternshipCategory)
    : 'Technology';

  return {
    id,
    title: typeof data.title === 'string' ? data.title : 'Untitled Role',
    company,
    company_initial: (company.trim()[0] || 'A').toUpperCase(),
    companyLogo: typeof data.companyLogo === 'string' ? data.companyLogo : '',
    location: typeof data.location === 'string' ? data.location : 'Not specified',
    remote: Boolean(data.remote),
    work_mode: workMode,
    eligible_years: Array.isArray(data.eligibleYears)
      ? data.eligibleYears.filter((y): y is number => typeof y === 'number')
      : [],
    required_skills: Array.isArray(data.requiredSkills)
      ? data.requiredSkills.filter((s): s is string => typeof s === 'string')
      : [],
    deadline: typeof data.deadline === 'string' && data.deadline ? data.deadline : null,
    source_url: typeof data.sourceUrl === 'string' ? data.sourceUrl : '',
    category,
    stipend: typeof data.stipend === 'string' && data.stipend ? data.stipend : null,
    stipend_amount: typeof data.stipendAmount === 'number' ? data.stipendAmount : null,
    paid: typeof data.paid === 'boolean' ? data.paid : null,
    beginner_friendly: Boolean(data.beginnerFriendly),
    featured: Boolean(data.featured),
    posted_on: timestampToIsoDate(data.createdAt),
    description: typeof data.description === 'string' ? data.description : '',
    responsibilities: Array.isArray(data.responsibilities)
      ? data.responsibilities.filter((r): r is string => typeof r === 'string')
      : [],
    eligibility_notes: Array.isArray(data.eligibility)
      ? data.eligibility.filter((e): e is string => typeof e === 'string')
      : [],
    learning_outcomes: Array.isArray(data.learningOutcomes)
      ? data.learningOutcomes.filter((l): l is string => typeof l === 'string')
      : [],
    isPublished: Boolean(data.isPublished),
    is_sample_data: Boolean(data.isSample),
  };
}

export interface InternshipWriteInput {
  id?: string;
  title: string;
  company: string;
  companyLogo?: string;
  location: string;
  workMode: WorkMode;
  eligibleYears: number[];
  requiredSkills: string[];
  deadline: string | null;
  sourceUrl: string;
  category: InternshipCategory;
  stipend: string | null;
  stipendAmount: number | null;
  paid: boolean | null;
  beginnerFriendly: boolean;
  featured: boolean;
  description: string;
  responsibilities: string[];
  eligibility: string[];
  learningOutcomes: string[];
  isPublished: boolean;
  isSample: boolean;
}

function buildValidatedPayload(id: string, input: InternshipWriteInput) {
  const title = clampString(input.title, SCHEMA_LIMITS.TITLE_MAX);
  const company = clampString(input.company, SCHEMA_LIMITS.COMPANY_MAX);
  const location = clampString(input.location, SCHEMA_LIMITS.LOCATION_MAX);
  const description = clampString(input.description, SCHEMA_LIMITS.DESCRIPTION_MAX);
  const sourceUrl = clampString(input.sourceUrl, SCHEMA_LIMITS.URL_MAX);

  if (title.length < 2) throw new Error('Title must be at least 2 characters.');
  if (!company) throw new Error('Company name is required.');
  if (!location) throw new Error('Location is required.');
  if (description.length < 10) throw new Error('Description must be at least 10 characters.');
  if (!isValidHttpUrl(sourceUrl)) {
    throw new Error('Source URL must be a valid http:// or https:// URL.');
  }

  const eligibleYears = Array.from(
    new Set(
      input.eligibleYears.filter((y) => Number.isInteger(y) && y >= 1 && y <= 5)
    )
  ).sort((a, b) => a - b);

  const stipendClean = input.stipend ? clampString(input.stipend, SCHEMA_LIMITS.STIPEND_MAX) : null;
  const stipendAmount =
    typeof input.stipendAmount === 'number' && !Number.isNaN(input.stipendAmount) && input.stipendAmount >= 0
      ? Math.min(1000000, Math.round(input.stipendAmount))
      : null;

  return {
    id,
    title,
    company,
    companyLogo: clampString(input.companyLogo || '', 500),
    location,
    workMode: input.workMode,
    remote: input.workMode === 'Remote',
    eligibleYears,
    requiredSkills: normalizeStringList(input.requiredSkills, SCHEMA_LIMITS.REQ_SKILLS_MAX, 60),
    deadline: sanitizeOptionalIsoDate(input.deadline),
    sourceUrl,
    category: input.category,
    stipend: stipendClean,
    stipendAmount,
    paid: input.paid,
    beginnerFriendly: Boolean(input.beginnerFriendly),
    featured: Boolean(input.featured),
    description,
    responsibilities: normalizeStringList(input.responsibilities, SCHEMA_LIMITS.LIST_ITEMS_MAX, 300),
    eligibility: normalizeStringList(input.eligibility, SCHEMA_LIMITS.LIST_ITEMS_MAX, 300),
    learningOutcomes: normalizeStringList(input.learningOutcomes, SCHEMA_LIMITS.LIST_ITEMS_MAX, 300),
    isPublished: Boolean(input.isPublished),
    isSample: Boolean(input.isSample),
  };
}

export async function fetchPublishedInternships(): Promise<Internship[]> {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where('isPublished', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToInternship(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.posted_on.localeCompare(a.posted_on));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

export async function fetchAllInternshipsForAdmin(): Promise<Internship[]> {
  try {
    const q = query(collection(db, COLLECTION_NAME), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToInternship(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.posted_on.localeCompare(a.posted_on));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

export async function fetchInternshipById(id: string): Promise<Internship | null> {
  const path = `${COLLECTION_NAME}/${id}`;
  try {
    const snap = await getDoc(doc(db, COLLECTION_NAME, id));
    if (!snap.exists()) return null;
    return docToInternship(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createInternshipAdmin(input: InternshipWriteInput): Promise<Internship> {
  const id = input.id && SCHEMA_LIMITS.ID_REGEX.test(input.id)
    ? input.id
    : generateDocumentId('int');
  const path = `${COLLECTION_NAME}/${id}`;
  const payload = buildValidatedPayload(id, input);

  try {
    await setDoc(doc(db, COLLECTION_NAME, id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const fresh = await getDoc(doc(db, COLLECTION_NAME, id));
    return docToInternship(id, (fresh.data() || payload) as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInternshipAdmin(
  id: string,
  input: InternshipWriteInput
): Promise<Internship> {
  const path = `${COLLECTION_NAME}/${id}`;
  const payload = buildValidatedPayload(id, input);
  const { id: _ignoreId, ...updatableFields } = payload;

  try {
    await updateDoc(doc(db, COLLECTION_NAME, id), {
      ...updatableFields,
      updatedAt: serverTimestamp(),
    });
    const fresh = await getDoc(doc(db, COLLECTION_NAME, id));
    return docToInternship(id, (fresh.data() || payload) as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function togglePublishInternshipAdmin(
  id: string,
  nextPublished: boolean
): Promise<void> {
  const path = `${COLLECTION_NAME}/${id}`;
  try {
    await updateDoc(doc(db, COLLECTION_NAME, id), {
      isPublished: nextPublished,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInternshipAdmin(id: string): Promise<void> {
  const path = `${COLLECTION_NAME}/${id}`;
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Idempotently seeds the 12 clearly labelled sample internship documents into Firestore.
 * Uses deterministic IDs (sample-int-001..sample-int-012) and skips existing documents
 * to prevent duplicate seed uploads. Admin-only (enforced by firestore.rules).
 */
export async function seedSampleInternshipsToFirestore(): Promise<{
  created: number;
  skipped: number;
}> {
  let created = 0;
  let skipped = 0;

  for (const item of SEED_SAMPLE_INTERNSHIPS) {
    const path = `${COLLECTION_NAME}/${item.id}`;
    try {
      const ref = doc(db, COLLECTION_NAME, item.id);
      const existing = await getDoc(ref);
      if (existing.exists()) {
        skipped += 1;
        continue;
      }

      const payload = buildValidatedPayload(item.id, {
        id: item.id,
        title: item.title,
        company: item.company,
        companyLogo: item.companyLogo,
        location: item.location,
        workMode: item.work_mode,
        eligibleYears: item.eligible_years,
        requiredSkills: item.required_skills,
        deadline: item.deadline,
        sourceUrl: item.source_url,
        category: item.category,
        stipend: item.stipend,
        stipendAmount: item.stipend_amount ?? null,
        paid: item.paid,
        beginnerFriendly: item.beginner_friendly,
        featured: Boolean(item.featured),
        description: item.description,
        responsibilities: item.responsibilities,
        eligibility: item.eligibility_notes,
        learningOutcomes: item.learning_outcomes,
        isPublished: true,
        isSample: true,
      });

      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return { created, skipped };
}
