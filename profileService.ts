import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import {
  clampString,
  normalizeStringList,
  SCHEMA_LIMITS,
  VALID_CATEGORIES,
} from '../lib/validation';
import { InternshipCategory, StudentProfile } from '../types/models';

function timestampToIsoDate(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString().slice(0, 10);
  }
  if (typeof ts === 'string' && ts.length >= 10) {
    return ts.slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

function docToStudentProfile(uid: string, data: Record<string, unknown>): StudentProfile {
  const rawInterests = Array.isArray(data.interests) ? data.interests : [];
  const validInterests = rawInterests.filter((c): c is InternshipCategory =>
    VALID_CATEGORIES.includes(c as InternshipCategory)
  );

  return {
    user_id: uid,
    name: typeof data.name === 'string' ? data.name : '',
    email: typeof data.email === 'string' ? data.email : '',
    photo_url: typeof data.photoURL === 'string' ? data.photoURL : '',
    year: typeof data.academicYear === 'number' ? data.academicYear : null,
    course: typeof data.course === 'string' ? data.course : '',
    college: typeof data.college === 'string' ? data.college : '',
    skills: Array.isArray(data.skills)
      ? data.skills.filter((s): s is string => typeof s === 'string')
      : [],
    interests: validInterests,
    profile_completed: Boolean(data.profileCompleted),
    created_at: timestampToIsoDate(data.createdAt),
    updated_at: timestampToIsoDate(data.updatedAt),
  };
}

export async function fetchUserProfile(uid: string): Promise<StudentProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return docToStudentProfile(uid, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(
  user: User,
  input: {
    academicYear: number | null;
    course: string;
    college: string;
    skills: string[];
    interests: InternshipCategory[];
    profileCompleted: boolean;
  }
): Promise<StudentProfile> {
  const uid = user.uid;
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const sanitizedSkills = normalizeStringList(input.skills, SCHEMA_LIMITS.SKILLS_MAX, 60);
  const sanitizedInterests = input.interests
    .filter((c) => VALID_CATEGORIES.includes(c))
    .slice(0, SCHEMA_LIMITS.INTERESTS_MAX);

  const safeYear =
    input.academicYear !== null &&
    Number.isInteger(input.academicYear) &&
    input.academicYear >= 1 &&
    input.academicYear <= 5
      ? input.academicYear
      : null;

  const baseFields = {
    name: clampString(user.displayName || user.email?.split('@')[0] || 'Student', SCHEMA_LIMITS.NAME_MAX),
    email: clampString(user.email || '', SCHEMA_LIMITS.EMAIL_MAX),
    photoURL: clampString(user.photoURL || '', SCHEMA_LIMITS.URL_MAX),
    academicYear: safeYear,
    course: clampString(input.course, SCHEMA_LIMITS.COURSE_MAX),
    college: clampString(input.college, SCHEMA_LIMITS.COLLEGE_MAX),
    skills: sanitizedSkills,
    interests: sanitizedInterests,
    profileCompleted: Boolean(input.profileCompleted),
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, baseFields);
    } else {
      await setDoc(ref, {
        uid,
        ...baseFields,
        createdAt: serverTimestamp(),
      });
    }
    const fresh = await getDoc(ref);
    if (fresh.exists()) {
      return docToStudentProfile(uid, fresh.data() as Record<string, unknown>);
    }
    return {
      user_id: uid,
      name: baseFields.name,
      email: baseFields.email,
      photo_url: baseFields.photoURL,
      year: baseFields.academicYear,
      course: baseFields.course,
      college: baseFields.college,
      skills: baseFields.skills,
      interests: baseFields.interests,
      profile_completed: baseFields.profileCompleted,
      updated_at: new Date().toISOString().slice(0, 10),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Deletes the authenticated user's Firestore profile, savedRoles, and applications.
 */
export async function deleteAllUserFirestoreData(uid: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    const savedSnap = await getDocs(queryLimit(`users/${uid}/savedRoles`));
    const appsSnap = await getDocs(queryLimit(`users/${uid}/applications`));

    const batch = writeBatch(db);
    savedSnap.forEach((docSnap) => batch.delete(docSnap.ref));
    appsSnap.forEach((docSnap) => batch.delete(docSnap.ref));
    await batch.commit();

    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function queryLimit(subPath: string) {
  const parts = subPath.split('/');
  return collection(db, parts[0], parts[1], parts[2]);
}
