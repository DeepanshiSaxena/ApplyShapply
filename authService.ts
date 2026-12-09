import { signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';

// Bootstrapped project owner email matching firestore.rules isAdmin() check
const BOOTSTRAPPED_ADMIN_EMAIL = 'saxenadeepanshi485@gmail.com';

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

/**
 * Checks whether the signed-in user holds verified admin privileges
 * (via server-managed /admins/{uid} doc or verified bootstrapped owner email).
 * Final enforcement always happens server-side in firestore.rules.
 */
export async function checkAdminStatus(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    // Non-admin users may receive permission denied if doc doesn't match; treat cleanly as false unless unexpected
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
      return false;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}
