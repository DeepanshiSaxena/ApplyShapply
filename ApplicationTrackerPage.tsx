import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Columns3,
  ExternalLink,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Table2,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ALL_APPLICATION_STATUSES,
  ApplicationRecord,
  ApplicationStatus,
  InternshipCategory,
  KANBAN_STATUSES,
  WorkMode,
} from '../types/models';
import { TrackerClipboardIllustration } from '../components/Illustrations';
import {
  ApplicationFormValues,
  ApplicationModal,
} from '../components/ApplicationModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { formatDisplayDate } from '../services/internshipService';
import { getFriendlyErrorMessage } from '../lib/firestoreError';
import { VALID_CATEGORIES } from '../lib/validation';

type TrackerViewMode = 'board' | 'table';
type TrackerSortBy = 'deadline' | 'applied' | 'updated';

function getStatusBadgeClasses(status: ApplicationStatus): string {
  switch (status) {
    case 'Selected':
      return 'bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] border-[#1B4634] dark:border-[#789B83]';
    case 'Offer Received':
      return 'bg-[#DCE8DE] dark:bg-[#2E483C] text-[#1D4B38] dark:text-[#F8FAF8] border-[#789B83] dark:border-[#789B83]';
    case 'Interview':
      return 'bg-[#E7EFE7] dark:bg-[#23372F] text-[#244235] dark:text-[#E7EFE7] border-[#9EB8A5] dark:border-[#4E695B]';
    case 'Assessment':
      return 'bg-[#EDF3ED] dark:bg-[#1F3029] text-[#2D4F3F] dark:text-[#D5E3D9] border-[#B9CCBC] dark:border-[#3E574B]';
    case 'Applied':
      return 'bg-[#F3F7F3] dark:bg-[#1D2B26] text-[#244235] dark:text-[#D5E3D9] border-[#C6D5C8] dark:border-[#35483E]';
    case 'Saved / Interested':
      return 'bg-white dark:bg-[#263831] text-[#496356] dark:text-[#B8C8BE] border-[#B9CCBC] dark:border-[#35483E]';
    case 'Rejected':
    case 'Withdrawn':
      return 'bg-[#EAEFEA] dark:bg-[#192420] text-[#56665E] dark:text-[#9DB3A6] border-[#C7D2C9] dark:border-[#35483E]';
  }
}

export function ApplicationTrackerPage() {
  const {
    applications,
    applicationsLoading,
    addApplication,
    updateApplicationStatus,
    updateApplication,
    deleteApplication,
    showToast,
  } = useApp();

  const [viewMode, setViewMode] = useState<TrackerViewMode>('board');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilters, setStatusFilters] = useState<ApplicationStatus[]>([]);
  const [workModeFilters, setWorkModeFilters] = useState<WorkMode[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<InternshipCategory | ''>('');
  const [sortBy, setSortBy] = useState<TrackerSortBy>('deadline');

  const [modalOpen, setModalOpen] = useState(false);
  const [savingModal, setSavingModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ApplicationRecord | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ApplicationRecord | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<ApplicationStatus | null>(null);

  const summaryStats = useMemo(() => {
    return {
      total: applications.length,
      interviews: applications.filter((a) => a.status === 'Interview').length,
      offers: applications.filter((a) => a.status === 'Offer Received').length,
      selected: applications.filter((a) => a.status === 'Selected').length,
    };
  }, [applications]);

  const nonKanbanCount = useMemo(() => {
    return applications.filter(
      (a) => a.status === 'Saved / Interested' || a.status === 'Withdrawn'
    ).length;
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = applications.filter((app) => {
      if (q) {
        const hay = `${app.role_title} ${app.company} ${app.notes} ${app.next_step}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (statusFilters.length > 0 && !statusFilters.includes(app.status)) {
        return false;
      }
      if (workModeFilters.length > 0 && !workModeFilters.includes(app.work_mode)) {
        return false;
      }
      if (categoryFilter && app.category !== categoryFilter) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'applied') return b.applied_on.localeCompare(a.applied_on);
      if (sortBy === 'updated') return b.updated_at.localeCompare(a.updated_at);
      if (!a.deadline && !b.deadline) return 0;
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return a.deadline.localeCompare(b.deadline);
    });
  }, [applications, searchQuery, statusFilters, workModeFilters, categoryFilter, sortBy]);

  const toggleStatusFilter = (status: ApplicationStatus) => {
    setStatusFilters((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
  };

  const toggleWorkModeFilter = (mode: WorkMode) => {
    setWorkModeFilters((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode]
    );
  };

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilters([]);
    setWorkModeFilters([]);
    setCategoryFilter('');
  };

  const handleOpenAdd = () => {
    setEditingRecord(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (record: ApplicationRecord) => {
    setEditingRecord(record);
    setModalOpen(true);
  };

  const handleSaveModal = async (values: ApplicationFormValues) => {
    setSavingModal(true);
    try {
      if (editingRecord) {
        await updateApplication(editingRecord.id, {
          role_title: values.role_title,
          company: values.company,
          application_url: values.application_url,
          applied_on: values.applied_on,
          deadline: values.deadline || null,
          work_mode: values.work_mode,
          category: values.category,
          status: values.status,
          notes: values.notes,
          next_step: values.next_step,
        });
        showToast('Application updated in Firestore');
      } else {
        await addApplication({
          internship_id: null,
          role_title: values.role_title,
          company: values.company,
          application_url: values.application_url,
          applied_on: values.applied_on,
          deadline: values.deadline || null,
          work_mode: values.work_mode,
          category: values.category,
          status: values.status,
          notes: values.notes,
          next_step: values.next_step,
        });
        showToast('Application saved to Firestore');
      }
      setModalOpen(false);
      setEditingRecord(null);
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'Could not save application.'));
    } finally {
      setSavingModal(false);
    }
  };

  const handleStatusChange = async (id: string, nextStatus: ApplicationStatus) => {
    try {
      await updateApplicationStatus(id, nextStatus);
      showToast(`Status updated to ${nextStatus}`);
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'Could not update status.'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);
    try {
      await deleteApplication(target.id);
      showToast(`Deleted "${target.role_title}" from tracker`);
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'Could not delete application.'));
    }
  };

  const handleDropOnColumn = (targetStatus: ApplicationStatus) => {
    if (!draggedId) return;
    const item = applications.find((a) => a.id === draggedId);
    if (item && item.status !== targetStatus) {
      void handleStatusChange(draggedId, targetStatus);
    }
    setDraggedId(null);
    setDragOverCol(null);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-10 space-y-7">
      {/* Header + Clipboard Checklist Illustration */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-4">
            <span className="text-xs font-semibold tracking-[0.2em] text-[#245C45] dark:text-[#789B83] whitespace-nowrap">
              YOUR APPLICATION DASHBOARD
            </span>
            <span className="h-px flex-1 max-w-xs bg-[#CFDDCF] dark:bg-[#35483E]" aria-hidden="true" />
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold text-[#244235] dark:text-[#F8FAF8] leading-tight">
            Track your internship journey.
          </h1>
          <p className="text-base sm:text-lg italic text-[#496356] dark:text-[#B8C8BE]">
            From applying to acceptance, keep everything organised in one place.
          </p>
        </div>

        <TrackerClipboardIllustration className="hidden md:block w-44 h-28 shrink-0" />
      </section>

      {/* 4 Dynamic Dashboard Summary Cards */}
      <section aria-label="Application summary metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#D4E2D5] dark:border-[#35483E] p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-white dark:bg-[#263831] flex items-center justify-center text-[#245C45] dark:text-[#789B83] shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-bold text-[#244235] dark:text-[#F8FAF8] tabular-nums leading-none">
              {summaryStats.total}
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#496356] dark:text-[#B8C8BE]">
              Total Applications
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#D4E2D5] dark:border-[#35483E] p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-white dark:bg-[#263831] flex items-center justify-center text-[#245C45] dark:text-[#789B83] shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-bold text-[#244235] dark:text-[#F8FAF8] tabular-nums leading-none">
              {summaryStats.interviews}
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#496356] dark:text-[#B8C8BE]">
              Interviews
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#D4E2D5] dark:border-[#35483E] p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-white dark:bg-[#263831] flex items-center justify-center text-[#245C45] dark:text-[#789B83] shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-bold text-[#244235] dark:text-[#F8FAF8] tabular-nums leading-none">
              {summaryStats.offers}
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#496356] dark:text-[#B8C8BE]">
              Offers Received
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#245C45] dark:bg-[#263831] border border-[#1B4634] dark:border-[#789B83] p-5 flex items-center gap-4 text-white">
          <div className="w-11 h-11 rounded-xl bg-white/15 dark:bg-[#1D2B26] flex items-center justify-center text-white dark:text-[#789B83] shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-bold text-white tabular-nums leading-none">
              {summaryStats.selected}
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#DCE8DE] dark:text-[#B8C8BE]">
              Selected
            </p>
          </div>
        </div>
      </section>

      {/* Pipeline Toolbar */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
        <div>
          <h2 className="text-2xl font-bold text-[#244235] dark:text-[#F8FAF8]">
            Application Pipeline
          </h2>
          <p className="text-xs italic text-[#567063] dark:text-[#B8C8BE]">
            Synced privately to your Firestore account · Updating status does not contact employers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Switch tracker view"
            className="inline-flex items-center p-1 rounded-full bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#D4E2D5] dark:border-[#35483E]"
          >
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                viewMode === 'board'
                  ? 'bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19]'
                  : 'text-[#244235] dark:text-[#B8C8BE]'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span>Board</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19]'
                  : 'text-[#244235] dark:text-[#B8C8BE]'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Application</span>
          </button>
        </div>
      </section>

      {/* Search, Work Mode, Category, Status & Sort Filters */}
      <section className="rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] p-4 space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <label className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#DCE6DC] dark:border-[#35483E] flex-1">
            <Search className="w-4 h-4 text-[#245C45] dark:text-[#789B83] shrink-0" />
            <span className="sr-only">Search applications</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by role, company, notes, or next step..."
              className="w-full bg-transparent text-sm text-[#244235] dark:text-[#F8FAF8] placeholder:text-[#6D8578] dark:placeholder:text-[#96ACA0] focus:outline-none"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2">
            {(['Remote', 'On-site', 'Hybrid'] as WorkMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => toggleWorkModeFilter(mode)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  workModeFilters.includes(mode)
                    ? 'bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] border-[#245C45] dark:border-[#789B83]'
                    : 'bg-[#F7F9F5] dark:bg-[#1D2B26] text-[#244235] dark:text-[#B8C8BE] border-[#D4E2D5] dark:border-[#35483E]'
                }`}
              >
                {mode}
              </button>
            ))}

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as InternshipCategory | '')}
              className="px-3 py-2 rounded-lg bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#D4E2D5] dark:border-[#35483E] text-xs font-semibold text-[#244235] dark:text-[#F8FAF8] cursor-pointer"
            >
              <option value="">All Categories</option>
              {VALID_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#D4E2D5] dark:border-[#35483E] text-xs text-[#244235] dark:text-[#F8FAF8]">
              <span className="text-[#567063] dark:text-[#B8C8BE]">Sort:</span>
              <select
                aria-label="Sort applications"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as TrackerSortBy)}
                className="bg-transparent font-semibold focus:outline-none cursor-pointer"
              >
                <option value="deadline" className="dark:bg-[#263831]">Deadline</option>
                <option value="applied" className="dark:bg-[#263831]">Applied Date</option>
                <option value="updated" className="dark:bg-[#263831]">Last Updated</option>
              </select>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E7EFE7] dark:border-[#35483E]">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#567063] dark:text-[#B8C8BE] mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Status:</span>
          </span>
          {ALL_APPLICATION_STATUSES.map((status) => {
            const active = statusFilters.includes(status);
            return (
              <button
                key={status}
                type="button"
                onClick={() => toggleStatusFilter(status)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] border-[#245C45] dark:border-[#789B83]'
                    : 'bg-[#F7F9F5] dark:bg-[#1D2B26] text-[#355245] dark:text-[#D5E3D9] border-[#D4E2D5] dark:border-[#35483E] hover:border-[#789B83]'
                }`}
              >
                {status}
              </button>
            );
          })}
          {(searchQuery || statusFilters.length > 0 || workModeFilters.length > 0 || categoryFilter) && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-[#245C45] dark:text-[#789B83] hover:underline ml-auto cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>
      </section>

      {applicationsLoading ? (
        <div className="rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] p-12 flex flex-col items-center justify-center gap-3 text-[#496356] dark:text-[#B8C8BE]">
          <Loader2 className="w-6 h-6 animate-spin text-[#245C45] dark:text-[#789B83]" />
          <p className="text-sm italic">Loading your applications from Firestore...</p>
        </div>
      ) : viewMode === 'board' ? (
        <section className="space-y-4">
          {nonKanbanCount > 0 && (
            <div className="rounded-xl bg-[#E7EFE7]/80 dark:bg-[#1D2B26] border border-[#D4E2D5] dark:border-[#35483E] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#244235] dark:text-[#D5E3D9]">
              <span>
                You also have <strong className="tabular-nums">{nonKanbanCount}</strong>{' '}
                {nonKanbanCount === 1 ? 'role' : 'roles'} in <strong>Saved / Interested</strong> or{' '}
                <strong>Withdrawn</strong>.
              </span>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className="font-semibold text-[#245C45] dark:text-[#789B83] hover:underline cursor-pointer"
              >
                View all statuses in Table View
              </button>
            </div>
          )}

          <div className="overflow-x-auto pb-3 -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="grid grid-cols-6 gap-4 min-w-[1320px]">
              {KANBAN_STATUSES.map((colStatus) => {
                const colItems = filteredApplications.filter((a) => a.status === colStatus);
                const isDropTarget = dragOverCol === colStatus;
                return (
                  <div
                    key={colStatus}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverCol(colStatus);
                    }}
                    onDragLeave={() => setDragOverCol(null)}
                    onDrop={() => handleDropOnColumn(colStatus)}
                    className={`rounded-2xl bg-[#E7EFE7]/75 dark:bg-[#1D2B26] border transition-colors p-3 flex flex-col min-h-[380px] ${
                      isDropTarget
                        ? 'border-[#245C45] dark:border-[#789B83] bg-[#DCE8DE] dark:bg-[#23372F]'
                        : 'border-[#D4E2D5] dark:border-[#35483E]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 px-2 py-2 mb-2.5 border-b border-[#D0DFD1] dark:border-[#35483E]">
                      <span className="text-sm font-bold text-[#244235] dark:text-[#F8FAF8] flex items-center gap-1.5">
                        {colStatus === 'Selected' && (
                          <CheckCircle2 className="w-4 h-4 text-[#245C45] dark:text-[#789B83]" />
                        )}
                        <span>{colStatus}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white dark:bg-[#263831] text-xs font-bold text-[#244235] dark:text-[#F8FAF8] tabular-nums">
                        {colItems.length}
                      </span>
                    </div>

                    <div className="space-y-3 flex-1">
                      {colItems.length === 0 ? (
                        <p className="text-xs italic text-[#567063] dark:text-[#9DB3A6] text-center py-8 px-2">
                          Drag a card here or change a role&apos;s status.
                        </p>
                      ) : (
                        colItems.map((app) => (
                          <article
                            key={app.id}
                            draggable
                            onDragStart={() => setDraggedId(app.id)}
                            onDragEnd={() => {
                              setDraggedId(null);
                              setDragOverCol(null);
                            }}
                            className="rounded-xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] p-3.5 shadow-[0_2px_8px_rgba(36,66,53,0.04)] space-y-2.5 cursor-grab active:cursor-grabbing"
                          >
                            <div className="flex items-start gap-2.5">
                              <span className="w-8 h-8 rounded-lg bg-[#245C45] dark:bg-[#1D2B26] text-white dark:text-[#E7EFE7] flex items-center justify-center text-sm font-bold font-editorial shrink-0">
                                {app.company_initial}
                              </span>
                              <div className="min-w-0 flex-1">
                                <h3 className="text-sm font-bold text-[#244235] dark:text-[#F8FAF8] leading-snug">
                                  {app.role_title}
                                </h3>
                                <p className="text-xs text-[#496356] dark:text-[#B8C8BE] truncate">
                                  {app.company}
                                </p>
                              </div>
                            </div>

                            <p className="text-[11px] text-[#567063] dark:text-[#9DB3A6] tabular-nums">
                              Applied: {formatDisplayDate(app.applied_on)}
                            </p>

                            {(app.next_step || app.notes) && (
                              <p className="text-xs text-[#355245] dark:text-[#D5E3D9] line-clamp-2 bg-[#F7F9F5] dark:bg-[#1D2B26] rounded-lg px-2.5 py-1.5">
                                {app.next_step || app.notes}
                              </p>
                            )}

                            <div className="pt-2 border-t border-[#E7EFE7] dark:border-[#35483E] flex items-center justify-between gap-2">
                              <select
                                aria-label={`Change status for ${app.role_title}`}
                                value={app.status}
                                onChange={(e) =>
                                  void handleStatusChange(
                                    app.id,
                                    e.target.value as ApplicationStatus
                                  )
                                }
                                className="flex-1 min-w-0 text-[11px] font-semibold bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#D4E2D5] dark:border-[#35483E] rounded-md px-2 py-1 text-[#244235] dark:text-[#F8FAF8] cursor-pointer"
                              >
                                {ALL_APPLICATION_STATUSES.map((s) => (
                                  <option key={s} value={s}>{s}</option>
                                ))}
                              </select>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(app)}
                                  aria-label={`Edit ${app.role_title}`}
                                  className="p-1.5 rounded-md text-[#496356] dark:text-[#B8C8BE] hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26] cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPendingDelete(app)}
                                  aria-label={`Delete ${app.role_title}`}
                                  className="p-1.5 rounded-md text-[#496356] dark:text-[#B8C8BE] hover:text-[#7F2E27] hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </article>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] overflow-hidden shadow-[0_2px_12px_rgba(36,66,53,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="bg-[#E7EFE7] dark:bg-[#1D2B26] border-b border-[#D4E2D5] dark:border-[#35483E] text-xs font-bold text-[#244235] dark:text-[#F8FAF8]">
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Company</th>
                  <th className="py-3.5 px-4">Applied Date</th>
                  <th className="py-3.5 px-4">Deadline</th>
                  <th className="py-3.5 px-4">Work Mode</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Last Updated</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EFE7] dark:divide-[#35483E] text-sm">
                {filteredApplications.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 px-4 text-center text-[#567063] dark:text-[#B8C8BE]">
                      No applications yet or none match your filters. Click &ldquo;Add Application&rdquo; to track a role.
                    </td>
                  </tr>
                ) : (
                  filteredApplications.map((app) => (
                    <tr key={app.id} className="hover:bg-[#F7F9F5] dark:hover:bg-[#1D2B26]/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-lg bg-[#245C45] dark:bg-[#1D2B26] text-white dark:text-[#E7EFE7] flex items-center justify-center text-sm font-bold font-editorial shrink-0">
                            {app.company_initial}
                          </span>
                          <div>
                            <p className="font-bold text-[#244235] dark:text-[#F8FAF8]">
                              {app.role_title}
                            </p>
                            {(app.next_step || app.notes) && (
                              <p className="text-xs text-[#567063] dark:text-[#9DB3A6] line-clamp-1 max-w-xs">
                                {app.next_step || app.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#355245] dark:text-[#D5E3D9] font-medium">
                        {app.company}
                      </td>
                      <td className="py-3.5 px-4 text-[#496356] dark:text-[#B8C8BE] tabular-nums whitespace-nowrap">
                        {formatDisplayDate(app.applied_on)}
                      </td>
                      <td className="py-3.5 px-4 text-[#496356] dark:text-[#B8C8BE] tabular-nums whitespace-nowrap">
                        {formatDisplayDate(app.deadline)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-full bg-[#E7EFE7] dark:bg-[#1D2B26] text-xs font-medium text-[#244235] dark:text-[#D5E3D9] whitespace-nowrap">
                          {app.work_mode}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`Status for ${app.role_title}`}
                          value={app.status}
                          onChange={(e) =>
                            void handleStatusChange(app.id, e.target.value as ApplicationStatus)
                          }
                          className={`text-xs font-semibold px-2.5 py-1.5 rounded-full border cursor-pointer ${getStatusBadgeClasses(app.status)}`}
                        >
                          {ALL_APPLICATION_STATUSES.map((s) => (
                            <option key={s} value={s} className="bg-white dark:bg-[#263831] text-[#244235] dark:text-[#F8FAF8]">
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#567063] dark:text-[#9DB3A6] tabular-nums whitespace-nowrap">
                        {formatDisplayDate(app.updated_at)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {app.application_url && (
                            <a
                              href={app.application_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open application link for ${app.role_title}`}
                              title="Open external link"
                              className="p-2 rounded-lg text-[#496356] dark:text-[#B8C8BE] hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26]"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(app)}
                            aria-label={`Edit ${app.role_title}`}
                            title="Edit"
                            className="p-2 rounded-lg text-[#496356] dark:text-[#B8C8BE] hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(app)}
                            aria-label={`Delete ${app.role_title}`}
                            title="Delete"
                            className="p-2 rounded-lg text-[#496356] dark:text-[#B8C8BE] hover:text-[#7F2E27] hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ApplicationModal
        open={modalOpen}
        editingRecord={editingRecord}
        saving={savingModal}
        onClose={() => {
          setModalOpen(false);
          setEditingRecord(null);
        }}
        onSave={handleSaveModal}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete application record?"
        description={
          pendingDelete
            ? `Are you sure you want to delete "${pendingDelete.role_title}" at ${pendingDelete.company} from your tracker?`
            : ''
        }
        confirmLabel="Delete Application"
        cancelLabel="Cancel"
        destructive
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
