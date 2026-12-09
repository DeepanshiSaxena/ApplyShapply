import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Calendar,
  CheckCircle2,
  Coins,
  GraduationCap,
  Laptop,
  Loader2,
  MapPin,
  Share2,
} from 'lucide-react';
import { DetailsAccentIllustration } from '../components/Illustrations';
import { ApplyBuddyPanel } from '../components/ApplyBuddyPanel';
import {
  formatDisplayDate,
  formatEligibleYears,
  getSimilarInternshipsFromList,
  isInternshipExpired,
} from '../services/internshipService';
import { fetchInternshipById } from '../services/firestoreInternshipService';
import { getFriendlyErrorMessage } from '../lib/firestoreError';
import { useApp } from '../context/AppContext';
import { Internship } from '../types/models';

export function InternshipDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    user,
    internships,
    internshipsLoading,
    isSaved,
    toggleSaveRole,
    saveRole,
    applications,
    addApplicationFromInternship,
    showToast,
  } = useApp();

  const cached = useMemo(
    () => (id ? internships.find((item) => item.id === id) || null : null),
    [id, internships]
  );

  const [fetchedItem, setFetchedItem] = useState<Internship | null>(null);
  const [loadingDirect, setLoadingDirect] = useState(false);

  useEffect(() => {
    let active = true;
    if (!id || cached) {
      setFetchedItem(null);
      return;
    }
    setLoadingDirect(true);
    fetchInternshipById(id)
      .then((docItem) => {
        if (active) setFetchedItem(docItem);
      })
      .catch(() => {
        if (active) setFetchedItem(null);
      })
      .finally(() => {
        if (active) setLoadingDirect(false);
      });
    return () => {
      active = false;
    };
  }, [id, cached]);

  const internship = cached || fetchedItem;

  const similarRoles = useMemo(
    () =>
      internship
        ? getSimilarInternshipsFromList(internships, internship, 3)
        : [],
    [internships, internship]
  );

  const [visitedSource, setVisitedSource] = useState(false);
  const [showPostApplyPrompt, setShowPostApplyPrompt] = useState(false);
  const [trackingBusy, setTrackingBusy] = useState(false);

  useEffect(() => {
    setVisitedSource(false);
    setShowPostApplyPrompt(false);
  }, [id]);

  useEffect(() => {
    if (!visitedSource) return;

    const handleReturn = () => {
      if (document.visibilityState === 'visible') {
        setShowPostApplyPrompt(true);
      }
    };
    const handleFocus = () => setShowPostApplyPrompt(true);

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleReturn);
    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleReturn);
    };
  }, [visitedSource]);

  if ((internshipsLoading || loadingDirect) && !internship) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-20 flex flex-col items-center justify-center gap-3 text-[#496356] dark:text-[#B8C8BE]">
        <Loader2 className="w-6 h-6 animate-spin text-[#245C45] dark:text-[#789B83]" />
        <p className="text-sm italic">Loading internship details from Firestore...</p>
      </div>
    );
  }

  if (!internship) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="text-3xl font-bold text-[#244235] dark:text-[#F8FAF8]">
          Internship not found
        </h1>
        <p className="text-sm text-[#496356] dark:text-[#B8C8BE]">
          This listing may have been unpublished or removed from Firestore.
        </p>
        <Link
          to="/internships"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[9px] bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Internships</span>
        </Link>
      </div>
    );
  }

  const saved = isSaved(internship.id);
  const expired = isInternshipExpired(internship.deadline);
  const existingApplication = applications.find(
    (app) => app.internship_id === internship.id
  );

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Internship link copied to clipboard');
      } else {
        showToast('Link ready to share from your address bar');
      }
    } catch {
      showToast('Link ready to share from your address bar');
    }
  };

  const handleExternalApplyClick = () => {
    setVisitedSource(true);
  };

  const handleConfirmSubmitted = async () => {
    if (!user) {
      showToast('Sign in with Google to record applications in your Tracker');
      navigate(`/auth?redirect=${encodeURIComponent(`/internships/${internship.id}`)}`);
      return;
    }
    setTrackingBusy(true);
    try {
      await addApplicationFromInternship(
        internship,
        'Applied',
        'Confirmed submission via external application link.',
        'Monitor email for recruiter response'
      );
      setShowPostApplyPrompt(false);
      setVisitedSource(false);
      showToast('Saved to your Firestore Application Tracker as Applied');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'Could not record application.'));
    } finally {
      setTrackingBusy(false);
    }
  };

  const handleNotSubmittedSave = async () => {
    if (!user) {
      showToast('Sign in with Google to save roles');
      navigate(`/auth?redirect=${encodeURIComponent(`/internships/${internship.id}`)}`);
      return;
    }
    setTrackingBusy(true);
    try {
      await saveRole(internship.id);
      setShowPostApplyPrompt(false);
      setVisitedSource(false);
      showToast('Saved for later — not marked as applied');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'Could not save role.'));
    } finally {
      setTrackingBusy(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-6 pb-10 space-y-8">
      <div>
        <Link
          to="/internships"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#496356] dark:text-[#B8C8BE] hover:text-[#245C45] dark:hover:text-[#F8FAF8] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Internships</span>
        </Link>
      </div>

      {/* Top Banner Card */}
      <section className="relative overflow-hidden rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] shadow-[0_4px_20px_rgba(36,66,53,0.05)] p-6 sm:p-7">
        <div className="relative z-10 flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex items-start gap-4 sm:gap-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#245C45] dark:bg-[#1D2B26] border border-[#1B4634] dark:border-[#35483E] text-white dark:text-[#E7EFE7] flex items-center justify-center text-3xl sm:text-4xl font-bold font-editorial shrink-0">
              {internship.company_initial}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#244235] dark:text-[#F8FAF8] leading-tight">
                  {internship.title}
                </h1>
                {internship.is_sample_data && (
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#E7EFE7] dark:bg-[#1D2B26] text-[#245C45] dark:text-[#B8C8BE] border border-[#B9CCBC] dark:border-[#35483E]">
                    Sample Listing
                  </span>
                )}
                {expired && (
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#E8ECE9] dark:bg-[#1D2B26] text-[#495E54] dark:text-[#B8C8BE] border border-[#C7D3CA] dark:border-[#35483E]">
                    Expired
                  </span>
                )}
              </div>

              <p className="text-base sm:text-lg text-[#496356] dark:text-[#B8C8BE]">
                <span className="font-semibold text-[#244235] dark:text-[#F8FAF8]">
                  {internship.company}
                </span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>
                  {internship.location} ({internship.work_mode})
                </span>
              </p>

              <div className="pt-1.5 flex flex-wrap items-center gap-2 text-xs">
                <span className="px-3 py-1 rounded-full bg-[#E7EFE7] dark:bg-[#1D2B26] text-[#244235] dark:text-[#D5E3D9] font-medium">
                  {internship.category}
                </span>
                <span className="px-3 py-1 rounded-full bg-[#E7EFE7] dark:bg-[#1D2B26] text-[#244235] dark:text-[#D5E3D9] font-medium">
                  {internship.work_mode}
                </span>
                <span className="px-3 py-1 rounded-full bg-[#E7EFE7] dark:bg-[#1D2B26] text-[#244235] dark:text-[#D5E3D9] font-medium">
                  Eligible: {formatEligibleYears(internship.eligible_years)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start shrink-0 bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#DCE6DC] dark:border-[#35483E] rounded-xl p-1">
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share internship link"
              title="Copy link"
              className="p-2.5 rounded-lg text-[#244235] dark:text-[#F8FAF8] hover:bg-[#E7EFE7] dark:hover:bg-[#263831] transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <span className="h-5 w-px bg-[#D0DFD1] dark:bg-[#35483E]" aria-hidden="true" />
            <button
              type="button"
              onClick={() => void toggleSaveRole(internship.id)}
              aria-label={saved ? 'Remove from Saved Roles' : 'Save internship'}
              aria-pressed={saved}
              title={saved ? 'Saved' : 'Save role'}
              className={`p-2.5 rounded-lg transition-colors cursor-pointer ${
                saved
                  ? 'bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19]'
                  : 'text-[#244235] dark:text-[#F8FAF8] hover:bg-[#E7EFE7] dark:hover:bg-[#263831]'
              }`}
            >
              <Bookmark className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>

        <DetailsAccentIllustration className="hidden lg:block pointer-events-none absolute right-24 bottom-0 w-48 h-28 opacity-85" />
      </section>

      {/* Post-Apply Confirmation Card */}
      {(visitedSource || showPostApplyPrompt) && (
        <section
          role="region"
          aria-label="Confirm application submission"
          className="rounded-2xl bg-[#E7EFE7] dark:bg-[#1D2B26] border-2 border-[#245C45] dark:border-[#789B83] p-5 sm:p-6 shadow-md"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-lg sm:text-xl font-bold text-[#244235] dark:text-[#F8FAF8]">
                Did you submit your application to {internship.company}?
              </h2>
              <p className="text-sm text-[#496356] dark:text-[#B8C8BE]">
                ApplyShapply never marks roles as applied automatically. Confirm below only if
                you completed the application on the external site.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={trackingBusy}
                onClick={() => void handleConfirmSubmitted()}
                className="px-4 py-2.5 rounded-[9px] bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-sm font-semibold cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {trackingBusy ? 'Saving...' : 'Yes, I applied — Track it'}
              </button>
              <button
                type="button"
                disabled={trackingBusy}
                onClick={() => void handleNotSubmittedSave()}
                className="px-4 py-2.5 rounded-[9px] bg-white dark:bg-[#263831] border border-[#B9CCBC] dark:border-[#35483E] text-[#244235] dark:text-[#F8FAF8] text-sm font-medium cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                Not yet — Save for later
              </button>
              <button
                type="button"
                onClick={() => {
                  setVisitedSource(false);
                  setShowPostApplyPrompt(false);
                }}
                className="px-3 py-2 text-xs font-medium text-[#496356] dark:text-[#B8C8BE] hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Two-Column Details + Right Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-8">
          <section className="space-y-3">
            <div className="flex items-center gap-4">
              <h2 className="text-2xl font-bold text-[#244235] dark:text-[#F8FAF8] whitespace-nowrap">
                About the Internship
              </h2>
              <span className="h-px flex-1 bg-[#D2DED3] dark:bg-[#35483E]" aria-hidden="true" />
            </div>
            <p className="text-base text-[#355245] dark:text-[#D5E3D9] leading-relaxed">
              {internship.description}
            </p>
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-4">
              <h2 className="text-2xl font-bold text-[#244235] dark:text-[#F8FAF8] whitespace-nowrap">
                Key Responsibilities
              </h2>
              <span className="h-px flex-1 bg-[#D2DED3] dark:bg-[#35483E]" aria-hidden="true" />
            </div>
            <ul className="space-y-2.5 text-base text-[#355245] dark:text-[#D5E3D9]">
              {internship.responsibilities.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-[#245C45] dark:bg-[#789B83] shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-4">
              <h2 className="text-2xl font-bold text-[#244235] dark:text-[#F8FAF8] whitespace-nowrap">
                Eligibility
              </h2>
              <span className="h-px flex-1 bg-[#D2DED3] dark:bg-[#35483E]" aria-hidden="true" />
            </div>
            {internship.eligible_years.length === 0 ? (
              <div className="rounded-xl bg-[#E7EFE7]/80 dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] p-4 text-sm text-[#244235] dark:text-[#D5E3D9]">
                <strong>Academic Year Eligibility: Not specified.</strong> Please review the
                original employer source link before applying — ApplyShapply does not assume
                first-year eligibility when data is missing.
              </div>
            ) : null}
            <ul className="space-y-2.5 text-base text-[#355245] dark:text-[#D5E3D9]">
              {internship.eligibility_notes.map((note, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-[#245C45] dark:bg-[#789B83] shrink-0" aria-hidden="true" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-4">
              <h2 className="text-2xl font-bold text-[#244235] dark:text-[#F8FAF8] whitespace-nowrap">
                Required Skills
              </h2>
              <span className="h-px flex-1 bg-[#D2DED3] dark:bg-[#35483E]" aria-hidden="true" />
            </div>
            <div className="flex flex-wrap gap-2.5">
              {internship.required_skills.length > 0 ? (
                internship.required_skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-3.5 py-1.5 rounded-full bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#D4E2D5] dark:border-[#35483E] text-sm font-semibold text-[#244235] dark:text-[#F8FAF8]"
                  >
                    {skill}
                  </span>
                ))
              ) : (
                <span className="text-sm text-[#567063] dark:text-[#B8C8BE]">Not specified</span>
              )}
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-4">
              <h2 className="text-2xl font-bold text-[#244235] dark:text-[#F8FAF8] whitespace-nowrap">
                What You Will Learn
              </h2>
              <span className="h-px flex-1 bg-[#D2DED3] dark:bg-[#35483E]" aria-hidden="true" />
            </div>
            <ul className="space-y-2.5 text-base text-[#355245] dark:text-[#D5E3D9]">
              {internship.learning_outcomes.map((outcome, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 mt-1.5 text-[#245C45] dark:text-[#789B83] shrink-0" />
                  <span>{outcome}</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="pt-2">
            <ApplyBuddyPanel internship={internship} compact />
          </div>
        </div>

        {/* Right Application Summary */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          <div className="rounded-2xl bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#D4E2D5] dark:border-[#35483E] p-6 space-y-5">
            <h2 className="text-2xl font-bold text-[#244235] dark:text-[#F8FAF8]">
              Application Summary
            </h2>

            <dl className="divide-y divide-[#D0DFD1] dark:divide-[#35483E] text-sm">
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="inline-flex items-center gap-2 text-[#496356] dark:text-[#B8C8BE]">
                  <Coins className="w-4 h-4 text-[#245C45] dark:text-[#789B83]" />
                  <span>Stipend</span>
                </dt>
                <dd className="font-bold text-[#244235] dark:text-[#F8FAF8] text-right tabular-nums">
                  {internship.stipend ?? 'Not specified'}
                </dd>
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="inline-flex items-center gap-2 text-[#496356] dark:text-[#B8C8BE]">
                  <MapPin className="w-4 h-4 text-[#245C45] dark:text-[#789B83]" />
                  <span>Location</span>
                </dt>
                <dd className="font-bold text-[#244235] dark:text-[#F8FAF8] text-right">
                  {internship.location}
                </dd>
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="inline-flex items-center gap-2 text-[#496356] dark:text-[#B8C8BE]">
                  <Laptop className="w-4 h-4 text-[#245C45] dark:text-[#789B83]" />
                  <span>Work Mode</span>
                </dt>
                <dd className="font-bold text-[#244235] dark:text-[#F8FAF8] text-right">
                  {internship.work_mode}
                </dd>
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="inline-flex items-center gap-2 text-[#496356] dark:text-[#B8C8BE]">
                  <Calendar className="w-4 h-4 text-[#245C45] dark:text-[#789B83]" />
                  <span>Application Deadline</span>
                </dt>
                <dd className="font-bold text-[#244235] dark:text-[#F8FAF8] text-right tabular-nums">
                  {formatDisplayDate(internship.deadline)}
                </dd>
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="inline-flex items-center gap-2 text-[#496356] dark:text-[#B8C8BE]">
                  <GraduationCap className="w-4 h-4 text-[#245C45] dark:text-[#789B83]" />
                  <span>Eligible Years</span>
                </dt>
                <dd className="font-bold text-[#244235] dark:text-[#F8FAF8] text-right">
                  {formatEligibleYears(internship.eligible_years)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="space-y-3">
            <a
              href={internship.source_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleExternalApplyClick}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-base font-bold transition-colors shadow-sm"
            >
              <span>Apply Now</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>

            <button
              type="button"
              onClick={() => void toggleSaveRole(internship.id)}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-white dark:bg-[#263831] border border-[#245C45] dark:border-[#789B83] text-[#244235] dark:text-[#F8FAF8] hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26] text-base font-semibold transition-colors cursor-pointer"
            >
              <Bookmark className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
              <span>{saved ? 'Saved Internship' : 'Save Internship'}</span>
            </button>

            {existingApplication ? (
              <div className="rounded-xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] p-3.5 text-xs text-[#496356] dark:text-[#B8C8BE] flex items-center justify-between gap-2">
                <span>
                  In your tracker as{' '}
                  <strong className="text-[#244235] dark:text-[#F8FAF8]">
                    {existingApplication.status}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/tracker')}
                  className="font-semibold text-[#245C45] dark:text-[#789B83] hover:underline cursor-pointer"
                >
                  Open Tracker
                </button>
              </div>
            ) : null}

            {internship.is_sample_data ? (
              <p className="text-xs italic text-[#496356] dark:text-[#B8C8BE] leading-relaxed px-1">
                <strong>Sample / Demo Listing:</strong> This record is clearly labelled demonstration
                data seeded into Cloud Firestore, not a verified live hiring opening. The external
                placeholder link ({internship.source_url}) is for workflow testing only.
              </p>
            ) : (
              <p className="text-xs italic text-[#567063] dark:text-[#B8C8BE] leading-relaxed px-1">
                Opens original external source in a new tab ({internship.source_url}). ApplyShapply
                links to external opportunities and does not submit applications on your behalf.
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* Similar Opportunities */}
      {similarRoles.length > 0 && (
        <section className="pt-4 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#244235] dark:text-[#F8FAF8]">
              Similar Opportunities
            </h2>
            <Link
              to="/internships"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#245C45] dark:text-[#B8C8BE] hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {similarRoles.map((sim) => {
              const simSaved = isSaved(sim.id);
              return (
                <article
                  key={sim.id}
                  className="rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] p-4 flex items-start justify-between gap-3 hover:border-[#789B83] transition-colors"
                >
                  <Link
                    to={`/internships/${sim.id}`}
                    className="flex items-start gap-3.5 min-w-0 flex-1"
                  >
                    <span className="w-11 h-11 rounded-xl bg-[#245C45] dark:bg-[#1D2B26] text-white dark:text-[#E7EFE7] flex items-center justify-center text-xl font-bold font-editorial shrink-0">
                      {sim.company_initial}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-[#244235] dark:text-[#F8FAF8] leading-snug line-clamp-2">
                        {sim.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#496356] dark:text-[#B8C8BE] truncate">
                        {sim.company} · {sim.location} ({sim.work_mode})
                      </p>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={() => void toggleSaveRole(sim.id)}
                    aria-label={simSaved ? `Unsave ${sim.title}` : `Save ${sim.title}`}
                    className="p-1.5 rounded-lg text-[#244235] dark:text-[#B8C8BE] hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26] cursor-pointer shrink-0"
                  >
                    <Bookmark className="w-4 h-4" fill={simSaved ? 'currentColor' : 'none'} />
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
