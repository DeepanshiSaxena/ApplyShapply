import React from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Trash2 } from 'lucide-react';
import { Internship } from '../types/models';
import {
  formatDisplayDate,
  formatEligibleYears,
  isInternshipExpired,
} from '../services/internshipService';
import { useApp } from '../context/AppContext';

interface InternshipCardProps {
  internship: Internship;
  /** Optional custom remove handler for Saved Roles page (triggers confirmation dialog) */
  onRequestRemove?: (internship: Internship) => void;
  showViewDetailsAction?: boolean;
}

export function InternshipCard({
  internship,
  onRequestRemove,
  showViewDetailsAction = false,
}: InternshipCardProps) {
  const { isSaved, toggleSaveRole } = useApp();
  const saved = isSaved(internship.id);
  const expired = isInternshipExpired(internship.deadline);

  const handleBookmarkClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onRequestRemove && saved) {
      onRequestRemove(internship);
    } else {
      void toggleSaveRole(internship.id).catch(() => {
        // Error toast already shown in AppContext
      });
    }
  };

  return (
    <article className="group rounded-2xl bg-white dark:bg-[#263831] border border-[#E1E9E1] dark:border-[#35483E] shadow-[0_2px_10px_rgba(36,66,53,0.04)] hover:shadow-[0_6px_22px_rgba(36,66,53,0.08)] hover:border-[#B9CCBC] dark:hover:border-[#527060] transition-all duration-200 px-5 py-4 sm:px-6 sm:py-5">
      <div className="flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-6">
        {/* Left: Company badge + Role identity */}
        <div className="flex items-start gap-4 flex-1 min-w-0">
          <Link
            to={`/internships/${internship.id}`}
            aria-label={`View ${internship.title} at ${internship.company}`}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#245C45] dark:bg-[#1D2B26] border border-[#1B4634] dark:border-[#35483E] text-white dark:text-[#E7EFE7] flex items-center justify-center text-2xl font-bold font-editorial shrink-0"
          >
            {internship.company_initial}
          </Link>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/internships/${internship.id}`}
                className="text-lg sm:text-xl font-bold text-[#244235] dark:text-[#F8FAF8] group-hover:text-[#245C45] dark:group-hover:text-[#B8C8BE] transition-colors leading-snug"
              >
                {internship.title}
              </Link>
              {internship.is_sample_data && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-[#E7EFE7] dark:bg-[#1D2B26] text-[#245C45] dark:text-[#B8C8BE] border border-[#C6D5C8] dark:border-[#35483E]">
                  Sample
                </span>
              )}
              {expired && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-[#E8ECE9] dark:bg-[#1D2B26] text-[#495E54] dark:text-[#B8C8BE] border border-[#C7D3CA] dark:border-[#35483E]">
                  Expired
                </span>
              )}
            </div>

            <p className="mt-0.5 text-sm text-[#4E695C] dark:text-[#B8C8BE]">
              <span>{internship.company}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>
                {internship.location} ({internship.work_mode})
              </span>
            </p>

            {/* Tags matching the approved mockup horizontal card grammar */}
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-full bg-[#E7EFE7] dark:bg-[#1D2B26] text-[#244235] dark:text-[#D5E3D9] font-medium">
                {internship.category}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#E7EFE7] dark:bg-[#1D2B26] text-[#244235] dark:text-[#D5E3D9] font-medium">
                {internship.work_mode}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#E7EFE7] dark:bg-[#1D2B26] text-[#244235] dark:text-[#D5E3D9] font-medium">
                {formatEligibleYears(internship.eligible_years)}
              </span>
            </div>
          </div>
        </div>

        {/* Middle-right: Stipend + Deadline columns with subtle dividers matching reference */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-4 sm:gap-6 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#E7EFE7] dark:border-[#35483E] shrink-0">
          <div className="lg:border-l lg:border-[#E1E9E1] dark:lg:border-[#35483E] lg:pl-6 min-w-[125px]">
            <p className="text-[11px] italic tracking-wider text-[#627D70] dark:text-[#9DB3A6]">
              Stipend
            </p>
            <p className="mt-0.5 text-sm sm:text-base font-bold text-[#244235] dark:text-[#F8FAF8] tabular-nums">
              {internship.stipend ?? 'Not specified'}
            </p>
          </div>

          <div className="lg:border-l lg:border-[#E1E9E1] dark:lg:border-[#35483E] lg:pl-6 min-w-[110px]">
            <p className="text-[11px] italic tracking-wider text-[#627D70] dark:text-[#9DB3A6]">
              Deadline
            </p>
            <p className="mt-0.5 text-sm sm:text-base font-bold text-[#244235] dark:text-[#F8FAF8] tabular-nums">
              {formatDisplayDate(internship.deadline)}
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 ml-auto sm:ml-0">
            {showViewDetailsAction && (
              <Link
                to={`/internships/${internship.id}`}
                className="px-3.5 py-2 rounded-[9px] bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
              >
                View Details
              </Link>
            )}

            {onRequestRemove ? (
              <button
                type="button"
                onClick={handleBookmarkClick}
                aria-label={`Remove ${internship.title} from saved roles`}
                title="Remove from Saved Roles"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[9px] border border-[#C6D5C8] dark:border-[#35483E] text-[#244235] dark:text-[#F8FAF8] hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26] text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4" />
                <span>Remove</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleBookmarkClick}
                aria-label={saved ? `Unsave ${internship.title}` : `Save ${internship.title}`}
                aria-pressed={saved}
                title={saved ? 'Saved — click to remove' : 'Save internship'}
                className={`p-2.5 rounded-[9px] border transition-colors cursor-pointer ${
                  saved
                    ? 'bg-[#245C45] dark:bg-[#789B83] border-[#245C45] dark:border-[#789B83] text-white dark:text-[#111C19]'
                    : 'bg-transparent border-transparent hover:border-[#B9CCBC] dark:hover:border-[#35483E] text-[#244235] dark:text-[#B8C8BE] hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26]'
                }`}
              >
                <Bookmark
                  className="w-5 h-5"
                  fill={saved ? 'currentColor' : 'none'}
                />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
