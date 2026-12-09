import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Internship, WorkMode } from '../types/models';
import { InternshipCard } from '../components/InternshipCard';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SavedBookmarkIllustration } from '../components/Illustrations';

type SavedFilterTab = 'All' | WorkMode;
type SavedSortOption = 'deadline' | 'recent';

export function SavedRolesPage() {
  const {
    internships,
    internshipsLoading,
    savedRoles,
    savedRolesLoading,
    unsaveRole,
    showToast,
  } = useApp();
  const [activeTab, setActiveTab] = useState<SavedFilterTab>('All');
  const [sortBy, setSortBy] = useState<SavedSortOption>('deadline');
  const [pendingRemoval, setPendingRemoval] = useState<Internship | null>(null);

  const savedEntries = useMemo(() => {
    const map = new Map(internships.map((item) => [item.id, item]));
    return savedRoles
      .map((rec) => {
        const internship = map.get(rec.internship_id);
        return internship ? { internship, saved_at: rec.saved_at } : null;
      })
      .filter(
        (entry): entry is { internship: Internship; saved_at: string } =>
          entry !== null
      );
  }, [internships, savedRoles]);

  const counts = useMemo(() => {
    return {
      All: savedEntries.length,
      Remote: savedEntries.filter((e) => e.internship.work_mode === 'Remote').length,
      'On-site': savedEntries.filter((e) => e.internship.work_mode === 'On-site').length,
      Hybrid: savedEntries.filter((e) => e.internship.work_mode === 'Hybrid').length,
    };
  }, [savedEntries]);

  const filteredSorted = useMemo(() => {
    const subset =
      activeTab === 'All'
        ? savedEntries
        : savedEntries.filter((e) => e.internship.work_mode === activeTab);

    return [...subset].sort((a, b) => {
      if (sortBy === 'recent') {
        return b.saved_at.localeCompare(a.saved_at);
      }
      const da = a.internship.deadline;
      const db = b.internship.deadline;
      if (!da && !db) return 0;
      if (!da) return 1;
      if (!db) return -1;
      return da.localeCompare(db);
    });
  }, [savedEntries, activeTab, sortBy]);

  const confirmRemove = async () => {
    if (!pendingRemoval) return;
    const role = pendingRemoval;
    setPendingRemoval(null);
    await unsaveRole(role.id);
    showToast(`Removed "${role.title}" from Saved Roles`);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-10 space-y-7">
      <section className="space-y-2">
        <div className="flex items-center gap-4">
          <span className="text-xs font-semibold tracking-[0.2em] text-[#245C45] dark:text-[#789B83] whitespace-nowrap">
            YOUR SHORTLIST
          </span>
          <span className="h-px flex-1 max-w-xs bg-[#CFDDCF] dark:bg-[#35483E]" aria-hidden="true" />
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#244235] dark:text-[#F8FAF8]">
          Saved Roles
        </h1>
        <p className="text-base sm:text-lg italic text-[#496356] dark:text-[#B8C8BE]">
          Synced securely to your Firestore account — compare deadlines before applying.
        </p>
      </section>

      {savedRolesLoading || internshipsLoading ? (
        <div className="rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] p-12 flex flex-col items-center justify-center gap-3 text-[#496356] dark:text-[#B8C8BE]">
          <Loader2 className="w-6 h-6 animate-spin text-[#245C45] dark:text-[#789B83]" />
          <p className="text-sm italic">Loading your saved roles from Firestore...</p>
        </div>
      ) : savedEntries.length === 0 ? (
        <section className="rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] px-6 py-14 text-center space-y-4">
          <SavedBookmarkIllustration className="w-36 h-32 mx-auto" />
          <h2 className="text-2xl sm:text-3xl font-bold text-[#244235] dark:text-[#F8FAF8]">
            Nothing saved just yet!
          </h2>
          <p className="text-sm sm:text-base text-[#496356] dark:text-[#B8C8BE] max-w-md mx-auto">
            Bookmark internships while browsing so you can compare required skills, eligibility,
            and deadlines before submitting applications.
          </p>
          <div className="pt-2">
            <Link
              to="/internships"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-[10px] bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-sm sm:text-base font-semibold transition-colors"
            >
              <span>Explore Internships</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'All', label: 'All Saved' },
                  { id: 'Remote', label: 'Remote' },
                  { id: 'On-site', label: 'On-site' },
                  { id: 'Hybrid', label: 'Hybrid' },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19]'
                        : 'bg-[#E7EFE7] dark:bg-[#1D2B26] text-[#244235] dark:text-[#F8FAF8] hover:bg-[#DCE7DC] dark:hover:bg-[#263831]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="tabular-nums opacity-80">({counts[tab.id]})</span>
                  </button>
                );
              })}
            </div>

            <label className="inline-flex items-center gap-2 bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] rounded-full px-4 py-2 text-xs sm:text-sm text-[#244235] dark:text-[#F8FAF8] self-start sm:self-auto">
              <span className="text-[#567063] dark:text-[#B8C8BE]">Sort:</span>
              <select
                aria-label="Sort saved roles"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SavedSortOption)}
                className="bg-transparent font-semibold focus:outline-none cursor-pointer"
              >
                <option value="deadline" className="dark:bg-[#263831]">Closest Deadline</option>
                <option value="recent" className="dark:bg-[#263831]">Recently Saved</option>
              </select>
            </label>
          </div>

          {filteredSorted.length > 0 ? (
            <div className="space-y-4">
              {filteredSorted.map(({ internship }) => (
                <InternshipCard
                  key={internship.id}
                  internship={internship}
                  showViewDetailsAction
                  onRequestRemove={(role) => setPendingRemoval(role)}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] p-8 text-center space-y-2">
              <p className="text-lg font-bold text-[#244235] dark:text-[#F8FAF8]">
                No saved {activeTab.toLowerCase()} roles.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('All')}
                className="text-sm font-semibold text-[#245C45] dark:text-[#789B83] hover:underline cursor-pointer"
              >
                Show All Saved ({counts.All})
              </button>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={pendingRemoval !== null}
        title="Remove saved role?"
        description={
          pendingRemoval
            ? `Are you sure you want to remove "${pendingRemoval.title}" at ${pendingRemoval.company} from your Saved Roles shortlist?`
            : ''
        }
        confirmLabel="Remove Role"
        cancelLabel="Keep Saved"
        destructive
        onConfirm={() => void confirmRemove()}
        onCancel={() => setPendingRemoval(null)}
      />
    </div>
  );
}
