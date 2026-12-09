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
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import { SavedRoleRecord } from '../types/models';

function timestampToIso(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return new Date().toISOString();
}

export async function fetchUserSavedRoles(uid: string): Promise<SavedRoleRecord[]> {
  const path = `users/${uid}/savedRoles`;
  try {
    const q = query(collection(db, 'users', uid, 'savedRoles'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          user_id: uid,
          internship_id: typeof data.internshipId === 'string' ? data.internshipId : d.id,
          saved_at: timestampToIso(data.savedAt),
        };
      })
      .sort((a, b) => b.saved_at.localeCompare(a.saved_at));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Document ID is internshipId — structurally guarantees zero duplicate bookmarks.
 */
export async function addUserSavedRole(
  uid: string,
  internshipId: string
): Promise<SavedRoleRecord> {
  const path = `users/${uid}/savedRoles/${internshipId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'savedRoles', internshipId), {
      internshipId,
      savedAt: serverTimestamp(),
    });
    return {
      user_id: uid,
      internship_id: internshipId,
      saved_at: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeUserSavedRole(
  uid: string,
  internshipId: string
): Promise<void> {
  const path = `users/${uid}/savedRoles/${internshipId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'savedRoles', internshipId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
