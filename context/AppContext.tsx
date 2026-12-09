import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { getFriendlyErrorMessage } from '../lib/firestoreError';
import {
  loadThemePreference,
  saveThemePreference,
} from '../services/storageService';
import {
  checkAdminStatus,
  signInWithGoogle,
  signOutUser,
} from '../services/authService';
import {
  deleteAllUserFirestoreData,
  fetchUserProfile,
  saveUserProfile,
} from '../services/profileService';
import {
  fetchPublishedInternships,
  seedSampleInternshipsToFirestore,
} from '../services/firestoreInternshipService';
import {
  addUserSavedRole,
  fetchUserSavedRoles,
  removeUserSavedRole,
} from '../services/savedRolesService';
import {
  CreateApplicationInput,
  createUserApplication,
  deleteUserApplicationRecord,
  fetchUserApplications,
  updateUserApplicationRecord,
  updateUserApplicationStatus,
} from '../services/applicationsService';
import {
  ApplicationRecord,
  ApplicationStatus,
  Internship,
  InternshipCategory,
  SavedRoleRecord,
  StudentProfile,
} from '../types/models';

interface ToastMessage {
  id: number;
  text: string;
}

interface AppContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  // Firebase Authentication
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  loginWithGoogle: () => Promise<{ user: User; isNewUser: boolean }>;
  logout: () => Promise<void>;

  // Firestore Internships
  internships: Internship[];
  internshipsLoading: boolean;
  internshipsError: string | null;
  refreshInternships: () => Promise<void>;
  seedSampleInternships: () => Promise<{ created: number; skipped: number }>;

  // Firestore Saved Roles
  savedRoles: SavedRoleRecord[];
  savedRolesLoading: boolean;
  isSaved: (internshipId: string) => boolean;
  saveRole: (internshipId: string) => Promise<void>;
  unsaveRole: (internshipId: string) => Promise<void>;
  toggleSaveRole: (internshipId: string) => Promise<boolean>;

  // Firestore Application Tracker
  applications: ApplicationRecord[];
  applicationsLoading: boolean;
  addApplication: (data: CreateApplicationInput) => Promise<ApplicationRecord>;
  addApplicationFromInternship: (
    internship: Internship,
    status: ApplicationStatus,
    notes?: string,
    nextStep?: string
  ) => Promise<ApplicationRecord>;
  updateApplicationStatus: (id: string, status: ApplicationStatus) => Promise<void>;
  updateApplication: (
    id: string,
    updates: Partial<CreateApplicationInput>
  ) => Promise<void>;
  deleteApplication: (id: string) => Promise<void>;

  // Firestore Student Profile
  profile: StudentProfile | null;
  profileLoading: boolean;
  updateProfile: (input: {
    academicYear: number | null;
    course: string;
    college: string;
    skills: string[];
    interests: InternshipCategory[];
    profileCompleted: boolean;
  }) => Promise<StudentProfile>;
  deleteAccountData: () => Promise<void>;

  // Toast Feedback
  toast: ToastMessage | null;
  showToast: (text: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Auth State
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Firestore Data States
  const [internships, setInternships] = useState<Internship[]>([]);
  const [internshipsLoading, setInternshipsLoading] = useState(true);
  const [internshipsError, setInternshipsError] = useState<string | null>(null);

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [savedRoles, setSavedRoles] = useState<SavedRoleRecord[]>([]);
  const [savedRolesLoading, setSavedRolesLoading] = useState(false);

  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [applicationsLoading, setApplicationsLoading] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  const showToast = useCallback((text: string) => {
    const id = Date.now();
    setToast({ id, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3400);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  // Load published internships from Firestore
  const refreshInternships = useCallback(async () => {
    setInternshipsLoading(true);
    setInternshipsError(null);
    try {
      const list = await fetchPublishedInternships();
      setInternships(list);
    } catch (err) {
      setInternshipsError(
        getFriendlyErrorMessage(err, 'Could not load internships from Firestore.')
      );
    } finally {
      setInternshipsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshInternships();
  }, [refreshInternships]);

  // Subscribe to Firebase Auth state & load user-owned Firestore data
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (!firebaseUser) {
        setIsAdmin(false);
        setProfile(null);
        setSavedRoles([]);
        setApplications([]);
        setProfileLoading(false);
        setSavedRolesLoading(false);
        setApplicationsLoading(false);
        setAuthReady(true);
        return;
      }

      setProfileLoading(true);
      setSavedRolesLoading(true);
      setApplicationsLoading(true);

      try {
        const [adminFlag, userProfile, userSaved, userApps] = await Promise.all([
          checkAdminStatus(firebaseUser),
          fetchUserProfile(firebaseUser.uid),
          fetchUserSavedRoles(firebaseUser.uid),
          fetchUserApplications(firebaseUser.uid),
        ]);
        setIsAdmin(adminFlag);
        setProfile(userProfile);
        setSavedRoles(userSaved);
        setApplications(userApps);
      } catch (err) {
        showToast(getFriendlyErrorMessage(err, 'Failed to sync your account data.'));
      } finally {
        setProfileLoading(false);
        setSavedRolesLoading(false);
        setApplicationsLoading(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, [showToast]);

  const loginWithGoogle = useCallback(async () => {
    const signedInUser = await signInWithGoogle();
    const existingProfile = await fetchUserProfile(signedInUser.uid);
    const isNewUser = !existingProfile || !existingProfile.profile_completed;
    return { user: signedInUser, isNewUser };
  }, []);

  const logout = useCallback(async () => {
    await signOutUser();
    showToast('Signed out successfully');
  }, [showToast]);

  const seedSampleInternships = useCallback(async () => {
    const result = await seedSampleInternshipsToFirestore();
    await refreshInternships();
    return result;
  }, [refreshInternships]);

  const isSaved = useCallback(
    (internshipId: string) =>
      savedRoles.some((r) => r.internship_id === internshipId),
    [savedRoles]
  );

  const saveRole = useCallback(
    async (internshipId: string) => {
      if (!user) {
        showToast('Sign in with Google to save internships');
        return;
      }
      if (savedRoles.some((r) => r.internship_id === internshipId)) {
        return;
      }
      try {
        const created = await addUserSavedRole(user.uid, internshipId);
        setSavedRoles((prev) => {
          if (prev.some((r) => r.internship_id === internshipId)) return prev;
          return [created, ...prev];
        });
      } catch (err) {
        showToast(getFriendlyErrorMessage(err, 'Could not save internship.'));
        throw err;
      }
    },
    [user, savedRoles, showToast]
  );

  const unsaveRole = useCallback(
    async (internshipId: string) => {
      if (!user) return;
      try {
        await removeUserSavedRole(user.uid, internshipId);
        setSavedRoles((prev) =>
          prev.filter((r) => r.internship_id !== internshipId)
        );
      } catch (err) {
        showToast(getFriendlyErrorMessage(err, 'Could not remove saved role.'));
        throw err;
      }
    },
    [user, showToast]
  );

  const toggleSaveRole = useCallback(
    async (internshipId: string) => {
      if (!user) {
        showToast('Please sign in with Google to bookmark internships');
        return false;
      }
      const currentlySaved = savedRoles.some(
        (r) => r.internship_id === internshipId
      );
      if (currentlySaved) {
        await unsaveRole(internshipId);
        showToast('Removed from Saved Roles');
        return false;
      }
      await saveRole(internshipId);
      showToast('Saved to your shortlist');
      return true;
    },
    [user, savedRoles, saveRole, unsaveRole, showToast]
  );

  const addApplication = useCallback(
    async (data: CreateApplicationInput): Promise<ApplicationRecord> => {
      if (!user) {
        throw new Error('Please sign in with Google to track applications.');
      }
      const created = await createUserApplication(user.uid, data);
      setApplications((prev) => [created, ...prev]);
      return created;
    },
    [user]
  );

  const addApplicationFromInternship = useCallback(
    async (
      internship: Internship,
      status: ApplicationStatus,
      notes = '',
      nextStep = ''
    ): Promise<ApplicationRecord> => {
      if (!user) {
        throw new Error('Please sign in with Google to track applications.');
      }

      const existing = applications.find((a) => a.internship_id === internship.id);
      if (existing) {
        await updateUserApplicationRecord(user.uid, existing.id, {
          status,
          notes: notes || existing.notes,
          next_step: nextStep || existing.next_step,
        });
        const updated: ApplicationRecord = {
          ...existing,
          status,
          notes: notes || existing.notes,
          next_step: nextStep || existing.next_step,
          updated_at: todayIso(),
        };
        setApplications((prev) =>
          prev.map((a) => (a.id === existing.id ? updated : a))
        );
        return updated;
      }

      return addApplication({
        internship_id: internship.id,
        role_title: internship.title,
        company: internship.company,
        application_url: internship.source_url,
        applied_on: todayIso(),
        deadline: internship.deadline,
        work_mode: internship.work_mode,
        category: internship.category,
        status,
        notes: notes || 'Tracked after confirming submission on the external portal.',
        next_step: nextStep || 'Watch email for recruiter response',
      });
    },
    [user, applications, addApplication]
  );

  const updateApplicationStatus = useCallback(
    async (id: string, status: ApplicationStatus) => {
      if (!user) return;
      await updateUserApplicationStatus(user.uid, id, status);
      setApplications((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status, updated_at: todayIso() } : item
        )
      );
    },
    [user]
  );

  const updateApplication = useCallback(
    async (id: string, updates: Partial<CreateApplicationInput>) => {
      if (!user) return;
      await updateUserApplicationRecord(user.uid, id, updates);
      setApplications((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                role_title: updates.role_title ?? item.role_title,
                company: updates.company ?? item.company,
                company_initial: updates.company
                  ? (updates.company.trim()[0] || item.company_initial).toUpperCase()
                  : item.company_initial,
                application_url: updates.application_url ?? item.application_url,
                applied_on: updates.applied_on ?? item.applied_on,
                deadline: updates.deadline !== undefined ? updates.deadline : item.deadline,
                work_mode: updates.work_mode ?? item.work_mode,
                category: updates.category !== undefined ? updates.category : item.category,
                status: updates.status ?? item.status,
                notes: updates.notes ?? item.notes,
                next_step: updates.next_step ?? item.next_step,
                updated_at: todayIso(),
              }
            : item
        )
      );
    },
    [user]
  );

  const deleteApplication = useCallback(
    async (id: string) => {
      if (!user) return;
      await deleteUserApplicationRecord(user.uid, id);
      setApplications((prev) => prev.filter((item) => item.id !== id));
    },
    [user]
  );

  const updateProfile = useCallback(
    async (input: {
      academicYear: number | null;
      course: string;
      college: string;
      skills: string[];
      interests: InternshipCategory[];
      profileCompleted: boolean;
    }): Promise<StudentProfile> => {
      if (!user) {
        throw new Error('Please sign in with Google to update your profile.');
      }
      const saved = await saveUserProfile(user, input);
      setProfile(saved);
      return saved;
    },
    [user]
  );

  const deleteAccountData = useCallback(async () => {
    if (!user) return;
    await deleteAllUserFirestoreData(user.uid);
    setProfile(null);
    setSavedRoles([]);
    setApplications([]);
    await signOutUser();
    showToast('Account data deleted from Firestore and signed out');
  }, [user, showToast]);

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        user,
        authReady,
        isAdmin,
        loginWithGoogle,
        logout,
        internships,
        internshipsLoading,
        internshipsError,
        refreshInternships,
        seedSampleInternships,
        savedRoles,
        savedRolesLoading,
        isSaved,
        saveRole,
        unsaveRole,
        toggleSaveRole,
        applications,
        applicationsLoading,
        addApplication,
        addApplicationFromInternship,
        updateApplicationStatus,
        updateApplication,
        deleteApplication,
        profile,
        profileLoading,
        updateProfile,
        deleteAccountData,
        toast,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] px-4 py-2.5 text-sm font-medium shadow-lg border border-[#1B4634] dark:border-[#95B59F]"
        >
          {toast.text}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
