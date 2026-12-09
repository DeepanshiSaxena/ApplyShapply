import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Plus, User, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { InternshipCategory } from '../types/models';
import { getFriendlyErrorMessage } from '../lib/firestoreError';

const ALL_INTERESTS: InternshipCategory[] = [
  'Technology',
  'Design',
  'Marketing',
  'Business',
  'Architecture',
  'Research',
];

const SUGGESTED_SKILLS = [
  'HTML',
  'CSS',
  'JavaScript',
  'React',
  'Python',
  'Figma',
  'AutoCAD',
  'Excel',
  'Content Writing',
  'Communication',
  'SQL',
  'Git',
];

export function ProfileSetupPage() {
  const { user, profile, updateProfile, showToast } = useApp();
  const navigate = useNavigate();

  const [year, setYear] = useState<string>(profile?.year ? String(profile.year) : '');
  const [course, setCourse] = useState(profile?.course || '');
  const [college, setCollege] = useState(profile?.college || '');
  const [skills, setSkills] = useState<string[]>(profile?.skills || []);
  const [skillInput, setSkillInput] = useState('');
  const [interests, setInterests] = useState<InternshipCategory[]>(
    profile?.interests || []
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setYear(profile.year ? String(profile.year) : '');
    setCourse(profile.course || '');
    setCollege(profile.college || '');
    setSkills(profile.skills || []);
    setInterests(profile.interests || []);
  }, [profile]);

  const addSkill = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    if (skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkillInput('');
      return;
    }
    if (skills.length >= 30) {
      setError('You can add up to 30 skills.');
      return;
    }
    setSkills((prev) => [...prev, trimmed]);
    setSkillInput('');
  };

  const removeSkill = (skill: string) => {
    setSkills((prev) => prev.filter((s) => s !== skill));
  };

  const toggleInterest = (cat: InternshipCategory) => {
    setInterests((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericYear = Number(year);
    if (!year || numericYear < 1 || numericYear > 5) {
      setError('Academic Year is required (select 1st to 5th Year).');
      return;
    }
    if (!course.trim()) {
      setError('Course is required (for example, B.Tech CSE, B.Arch, BBA).');
      return;
    }

    setError('');
    setSaving(true);
    try {
      await updateProfile({
        academicYear: numericYear,
        course: course.trim(),
        college: college.trim(),
        skills,
        interests,
        profileCompleted: true,
      });
      showToast('Student profile saved to your ApplyShapply account');
      navigate('/profile', { replace: true });
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not save your student profile.'));
    } finally {
      setSaving(false);
    }
  };

  const displayName = user?.displayName || profile?.name || 'ApplyShapply Student';
  const displayEmail = user?.email || profile?.email || '';
  const photoUrl = user?.photoURL || profile?.photo_url || '';

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-12">
      <div className="max-w-2xl mx-auto space-y-6">
        <Link
          to={profile?.profile_completed ? '/profile' : '/'}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#496356] dark:text-[#B8C8BE] hover:text-[#245C45] dark:hover:text-[#F8FAF8]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{profile?.profile_completed ? 'Back to Profile' : 'Back to Home'}</span>
        </Link>

        <div className="rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] shadow-sm p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-[#245C45] dark:text-[#789B83]">
              STUDENT ONBOARDING
            </p>
            <h1 className="mt-1 text-3xl font-bold text-[#244235] dark:text-[#F8FAF8]">
              Complete your student profile
            </h1>
            <p className="mt-1 text-sm italic text-[#496356] dark:text-[#B8C8BE]">
              Tell us your year and skills so ApplyShapply and ApplyBuddy AI can highlight relevant roles.
            </p>
          </div>

          {/* Auto-filled Google Account Read-Only Block */}
          <div className="rounded-xl bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#E1EAE1] dark:border-[#35483E] p-4 flex flex-col sm:flex-row sm:items-center gap-4">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border border-[#B9CCBC] dark:border-[#35483E] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#E7EFE7] dark:bg-[#263831] border border-[#B9CCBC] dark:border-[#35483E] flex items-center justify-center text-[#245C45] dark:text-[#789B83] shrink-0">
                <User className="w-7 h-7" />
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 min-w-0">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#567063] dark:text-[#9DB3A6]">
                  Name (From Google)
                </p>
                <p className="text-sm font-semibold text-[#244235] dark:text-[#F8FAF8] truncate">
                  {displayName}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#567063] dark:text-[#9DB3A6]">
                  Email (From Google)
                </p>
                <p className="text-sm font-semibold text-[#244235] dark:text-[#F8FAF8] truncate">
                  {displayEmail}
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-xl bg-[#F4EAE8] dark:bg-[#2F1E1C] border border-[#7F2E27] px-4 py-2.5 text-xs font-semibold text-[#7F2E27] dark:text-[#F0C8C3]">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="setup-year"
                  className="block text-xs font-bold text-[#244235] dark:text-[#F8FAF8] mb-1.5"
                >
                  Academic Year *
                </label>
                <select
                  id="setup-year"
                  required
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
                >
                  <option value="">Select academic year</option>
                  <option value="1">1st Year</option>
                  <option value="2">2nd Year</option>
                  <option value="3">3rd Year</option>
                  <option value="4">4th Year</option>
                  <option value="5">5th Year</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="setup-course"
                  className="block text-xs font-bold text-[#244235] dark:text-[#F8FAF8] mb-1.5"
                >
                  Course *
                </label>
                <input
                  id="setup-course"
                  type="text"
                  required
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  placeholder="e.g. B.Tech CSE, B.Arch, BBA"
                  className="w-full px-3.5 py-2.5 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="setup-college"
                className="block text-xs font-bold text-[#244235] dark:text-[#F8FAF8] mb-1.5"
              >
                College / University (Optional)
              </label>
              <input
                id="setup-college"
                type="text"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                placeholder="e.g. GLA University, Mathura"
                className="w-full px-3.5 py-2.5 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
              />
            </div>

            {/* Skills Input + Chips */}
            <div className="space-y-2.5">
              <label
                htmlFor="setup-skill-input"
                className="block text-xs font-bold text-[#244235] dark:text-[#F8FAF8]"
              >
                Skills (Optional)
              </label>
              <div className="flex gap-2">
                <input
                  id="setup-skill-input"
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill(skillInput);
                    }
                  }}
                  placeholder="Type a skill and press Enter"
                  className="flex-1 px-3.5 py-2 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
                />
                <button
                  type="button"
                  onClick={() => addSkill(skillInput)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-[9px] bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#B9CCBC] dark:border-[#35483E] text-sm font-semibold text-[#244235] dark:text-[#F8FAF8] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </div>

              {skills.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] text-xs font-semibold"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                        aria-label={`Remove ${skill}`}
                        className="hover:opacity-75 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="pt-1 flex flex-wrap gap-1.5">
                {SUGGESTED_SKILLS.filter(
                  (s) => !skills.some((ex) => ex.toLowerCase() === s.toLowerCase())
                ).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => addSkill(s)}
                    className="px-2.5 py-1 rounded-full bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#D4E2D5] dark:border-[#35483E] text-xs text-[#496356] dark:text-[#B8C8BE] hover:border-[#245C45] cursor-pointer"
                  >
                    + {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Interests Multi-Select */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#244235] dark:text-[#F8FAF8]">
                Interests (Optional)
              </p>
              <div className="flex flex-wrap gap-2">
                {ALL_INTERESTS.map((cat) => {
                  const selected = interests.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleInterest(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        selected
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

            <div className="pt-4 border-t border-[#E7EFE7] dark:border-[#35483E] flex items-center justify-end gap-3">
              {profile?.profile_completed && (
                <Link
                  to="/profile"
                  className="px-4 py-2.5 rounded-[9px] border border-[#B9CCBC] dark:border-[#35483E] text-sm font-medium text-[#244235] dark:text-[#F8FAF8]"
                >
                  Cancel
                </Link>
              )}
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-[9px] bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{saving ? 'Saving...' : 'Save Student Profile'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
