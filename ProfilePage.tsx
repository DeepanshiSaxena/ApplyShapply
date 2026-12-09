import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  ClipboardCheck,
  Edit3,
  Loader2,
  LogOut,
  Plus,
  Shield,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { InternshipCategory } from '../types/models';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { getFriendlyErrorMessage } from '../lib/firestoreError';

const ALL_INTERESTS: InternshipCategory[] = [
  'Technology',
  'Design',
  'Marketing',
  'Business',
  'Architecture',
  'Research',
];

const YEAR_LABELS: Record<number, string> = {
  1: '1st Year',
  2: '2nd Year',
  3: '3rd Year',
  4: '4th Year',
  5: '5th Year',
};

export function ProfilePage() {
  const {
    user,
    isAdmin,
    profile,
    profileLoading,
    updateProfile,
    savedRoles,
    applications,
    logout,
    deleteAccountData,
    showToast,
  } = useApp();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [year, setYear] = useState<string>(profile?.year ? String(profile.year) : '');
  const [course, setCourse] = useState(profile?.course || '');
  const [college, setCollege] = useState(profile?.college || '');
  const [skills, setSkills] = useState<string[]>(profile?.skills || []);
  const [skillInput, setSkillInput] = useState('');
  const [interests, setInterests] = useState<InternshipCategory[]>(profile?.interests || []);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const startEdit = () => {
    setYear(profile?.year ? String(profile.year) : '');
    setCourse(profile?.course || '');
    setCollege(profile?.college || '');
    setSkills(profile?.skills || []);
    setInterests(profile?.interests || []);
    setFormError('');
    setEditing(true);
  };

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    if (!skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkills((prev) => [...prev, trimmed]);
    }
    setSkillInput('');
  };

  const toggleInterest = (cat: InternshipCategory) => {
    setInterests((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const numYear = Number(year);
    if (!year || numYear < 1 || numYear > 5) {
      setFormError('Please select your Academic Year (1st–5th Year).');
      return;
    }
    if (!course.trim()) {
      setFormError('Course cannot be empty.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      await updateProfile({
        academicYear: numYear,
        course: course.trim(),
        college: college.trim(),
        skills,
        interests,
        profileCompleted: true,
      });
      setEditing(false);
      showToast('Profile saved to Cloud Firestore');
    } catch (err) {
      setFormError(getFriendlyErrorMessage(err, 'Failed to update your profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/auth', { replace: true });
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'Sign out failed.'));
    }
  };

  const handleConfirmDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await deleteAccountData();
      setDeleteModalOpen(false);
      navigate('/auth', { replace: true });
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'Could not delete account data.'));
    } finally {
      setDeletingAccount(false);
    }
  };

  if (profileLoading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-20 flex flex-col items-center justify-center gap-3 text-[#496356] dark:text-[#B8C8BE]">
        <Loader2 className="w-6 h-6 animate-spin text-[#245C45] dark:text-[#789B83]" />
        <p className="text-sm italic">Loading your student profile...</p>
      </div>
    );
  }

  const displayName = user?.displayName || profile?.name || 'ApplyShapply Student';
  const displayEmail = user?.email || profile?.email || '';
  const photoUrl = user?.photoURL || profile?.photo_url || '';

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-12 space-y-7">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-4">
            <span className="text-xs font-semibold tracking-[0.2em] text-[#245C45] dark:text-[#789B83]">
              STUDENT PROFILE
            </span>
            <span className="h-px w-24 bg-[#CFDDCF] dark:bg-[#35483E]" aria-hidden="true" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#244235] dark:text-[#F8FAF8]">
            Profile Dashboard
          </h1>
          <p className="text-base italic text-[#496356] dark:text-[#B8C8BE]">
            Manage your academic year, skills, and interests — synced with Cloud Firestore and used by ApplyBuddy AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[9px] bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#B9CCBC] dark:border-[#35483E] text-xs sm:text-sm font-semibold text-[#244235] dark:text-[#F8FAF8] hover:border-[#245C45]"
            >
              <Shield className="w-4 h-4 text-[#245C45] dark:text-[#789B83]" />
              <span>Admin Portal</span>
            </Link>
          )}
          {!profile?.profile_completed && (
            <Link
              to="/profile/setup"
              className="px-4 py-2 rounded-[9px] border border-[#B9CCBC] dark:border-[#35483E] text-xs sm:text-sm font-semibold text-[#244235] dark:text-[#F8FAF8] hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26]"
            >
              Complete Onboarding
            </Link>
          )}
          {!editing && (
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[9px] bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Profile</span>
            </button>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Profile Info / Edit Card */}
        <section className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-4 pb-5 border-b border-[#E7EFE7] dark:border-[#35483E]">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border border-[#B9CCBC] dark:border-[#35483E] shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#B9CCBC] dark:border-[#35483E] flex items-center justify-center text-[#245C45] dark:text-[#789B83] shrink-0">
                <User className="w-8 h-8" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-bold text-[#244235] dark:text-[#F8FAF8] truncate">
                  {displayName}
                </h2>
                {isAdmin && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#245C45]/30 text-xs font-semibold text-[#245C45] dark:text-[#B8C8BE]">
                    Verified Admin
                  </span>
                )}
              </div>
              <p className="text-sm text-[#496356] dark:text-[#B8C8BE] truncate">
                {displayEmail}
              </p>
            </div>
          </div>

          {!editing ? (
            <div className="space-y-6">
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl bg-[#F7F9F5] dark:bg-[#1D2B26] p-4 border border-[#E7EFE7] dark:border-[#35483E]">
                  <dt className="text-xs font-semibold text-[#567063] dark:text-[#9DB3A6]">
                    Academic Year
                  </dt>
                  <dd className="mt-1 text-base font-bold text-[#244235] dark:text-[#F8FAF8]">
                    {profile?.year ? YEAR_LABELS[profile.year] : 'Not specified'}
                  </dd>
                </div>

                <div className="rounded-xl bg-[#F7F9F5] dark:bg-[#1D2B26] p-4 border border-[#E7EFE7] dark:border-[#35483E]">
                  <dt className="text-xs font-semibold text-[#567063] dark:text-[#9DB3A6]">
                    Course
                  </dt>
                  <dd className="mt-1 text-base font-bold text-[#244235] dark:text-[#F8FAF8]">
                    {profile?.course || 'Not specified'}
                  </dd>
                </div>

                <div className="rounded-xl bg-[#F7F9F5] dark:bg-[#1D2B26] p-4 border border-[#E7EFE7] dark:border-[#35483E]">
                  <dt className="text-xs font-semibold text-[#567063] dark:text-[#9DB3A6]">
                    College
                  </dt>
                  <dd className="mt-1 text-base font-bold text-[#244235] dark:text-[#F8FAF8]">
                    {profile?.college || 'Not specified'}
                  </dd>
                </div>
              </dl>

              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[#244235] dark:text-[#F8FAF8]">
                  Skills
                </h3>
                <div className="flex flex-wrap gap-2">
                  {profile?.skills && profile.skills.length > 0 ? (
                    profile.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1 rounded-full bg-[#E7EFE7] dark:bg-[#1D2B26] text-xs font-semibold text-[#244235] dark:text-[#F8FAF8]"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm italic text-[#567063] dark:text-[#B8C8BE]">
                      No skills added yet — click Edit Profile to add skills for ApplyBuddy AI matching.
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[#244235] dark:text-[#F8FAF8]">
                  Interests
                </h3>
                <div className="flex flex-wrap gap-2">
                  {profile?.interests && profile.interests.length > 0 ? (
                    profile.interests.map((interest) => (
                      <span
                        key={interest}
                        className="px-3 py-1 rounded-full bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#D4E2D5] dark:border-[#35483E] text-xs font-semibold text-[#244235] dark:text-[#D5E3D9]"
                      >
                        {interest}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm italic text-[#567063] dark:text-[#B8C8BE]">
                      Not specified
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-5">
              {formError && (
                <div className="rounded-xl bg-[#F4EAE8] dark:bg-[#2F1E1C] border border-[#7F2E27] px-4 py-2.5 text-xs font-semibold text-[#7F2E27] dark:text-[#F0C8C3]">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="edit-year"
                    className="block text-xs font-bold text-[#244235] dark:text-[#F8FAF8] mb-1.5"
                  >
                    Academic Year *
                  </label>
                  <select
                    id="edit-year"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
                  >
                    <option value="">Select year</option>
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                    <option value="5">5th Year</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="edit-course"
                    className="block text-xs font-bold text-[#244235] dark:text-[#F8FAF8] mb-1.5"
                  >
                    Course *
                  </label>
                  <input
                    id="edit-course"
                    type="text"
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-college"
                  className="block text-xs font-bold text-[#244235] dark:text-[#F8FAF8] mb-1.5"
                >
                  College (Optional)
                </label>
                <input
                  id="edit-college"
                  type="text"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="edit-skill"
                  className="block text-xs font-bold text-[#244235] dark:text-[#F8FAF8]"
                >
                  Skills
                </label>
                <div className="flex gap-2">
                  <input
                    id="edit-skill"
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSkill();
                      }
                    }}
                    placeholder="Add a skill..."
                    className="flex-1 px-3.5 py-2 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
                  />
                  <button
                    type="button"
                    onClick={addSkill}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-[9px] bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#B9CCBC] dark:border-[#35483E] text-sm font-semibold text-[#244235] dark:text-[#F8FAF8] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] text-xs font-semibold"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSkills((prev) => prev.filter((s) => s !== skill))
                        }
                        aria-label={`Remove ${skill}`}
                        className="cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-[#244235] dark:text-[#F8FAF8]">
                  Interests
                </p>
                <div className="flex flex-wrap gap-2">
                  {ALL_INTERESTS.map((cat) => {
                    const active = interests.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleInterest(cat)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                          active
                            ? 'bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] border-[#245C45] dark:border-[#789B83]'
                            : 'bg-[#F7F9F5] dark:bg-[#1D2B26] text-[#244235] dark:text-[#D5E3D9] border-[#D4E2D5] dark:border-[#35483E]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#E7EFE7] dark:border-[#35483E]">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-4 py-2 rounded-[9px] border border-[#B9CCBC] dark:border-[#35483E] text-sm font-medium text-[#244235] dark:text-[#F8FAF8] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-[9px] bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Right Sidebar: Live Activity Counts + Account Actions + Policies */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
            <Link
              to="/saved"
              className="rounded-2xl bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#D4E2D5] dark:border-[#35483E] p-5 flex items-center justify-between hover:border-[#245C45] dark:hover:border-[#789B83] transition-colors"
            >
              <div>
                <p className="text-xs font-semibold text-[#496356] dark:text-[#B8C8BE]">
                  Saved Roles
                </p>
                <p className="mt-1 text-3xl font-bold text-[#244235] dark:text-[#F8FAF8] tabular-nums">
                  {savedRoles.length}
                </p>
              </div>
              <Bookmark className="w-6 h-6 text-[#245C45] dark:text-[#789B83]" />
            </Link>

            <Link
              to="/tracker"
              className="rounded-2xl bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#D4E2D5] dark:border-[#35483E] p-5 flex items-center justify-between hover:border-[#245C45] dark:hover:border-[#789B83] transition-colors"
            >
              <div>
                <p className="text-xs font-semibold text-[#496356] dark:text-[#B8C8BE]">
                  Tracked Applications
                </p>
                <p className="mt-1 text-3xl font-bold text-[#244235] dark:text-[#F8FAF8] tabular-nums">
                  {applications.length}
                </p>
              </div>
              <ClipboardCheck className="w-6 h-6 text-[#245C45] dark:text-[#789B83]" />
            </Link>
          </div>

          {/* Account Controls & Legal Links */}
          <div className="rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] p-5 space-y-3">
            <h3 className="text-base font-bold text-[#244235] dark:text-[#F8FAF8]">
              Account &amp; Policies
            </h3>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[9px] border border-[#B9CCBC] dark:border-[#35483E] text-sm font-semibold text-[#244235] dark:text-[#F8FAF8] hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out</span>
            </button>

            <button
              type="button"
              onClick={() => setDeleteModalOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[9px] border border-[#7F2E27]/40 text-sm font-semibold text-[#7F2E27] dark:text-[#E5B8B3] hover:bg-[#7F2E27] hover:text-white transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Account Data</span>
            </button>

            <div className="pt-3 border-t border-[#E7EFE7] dark:border-[#35483E] flex items-center justify-between text-xs text-[#496356] dark:text-[#B8C8BE]">
              <Link to="/privacy" className="hover:underline">
                Privacy Policy
              </Link>
              <Link to="/terms" className="hover:underline">
                Terms of Use
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {/* Delete Account Confirmation Dialog */}
      <ConfirmDialog
        open={deleteModalOpen}
        title="Delete your stored ApplyShapply data?"
        description="This will permanently delete your student profile, Saved Roles, and Application Tracker entries from Cloud Firestore and sign you out."
        confirmLabel={deletingAccount ? 'Deleting...' : 'Yes, Delete My Data'}
        cancelLabel="Cancel"
        destructive
        onConfirm={handleConfirmDeleteAccount}
        onCancel={() => !deletingAccount && setDeleteModalOpen(false)}
      />
    </div>
  );
}
