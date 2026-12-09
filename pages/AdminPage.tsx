import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Database,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Search,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  createInternshipAdmin,
  deleteInternshipAdmin,
  fetchAllInternshipsForAdmin,
  InternshipWriteInput,
  togglePublishInternshipAdmin,
  updateInternshipAdmin,
} from '../services/firestoreInternshipService';
import { Internship, InternshipCategory, WorkMode } from '../types/models';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { getFriendlyErrorMessage } from '../lib/firestoreError';
import { formatDisplayDate, formatEligibleYears } from '../services/internshipService';

const CATEGORIES: InternshipCategory[] = [
  'Technology',
  'Design',
  'Marketing',
  'Business',
  'Architecture',
  'Research',
];

const WORK_MODES: WorkMode[] = ['Remote', 'Hybrid', 'On-site'];

interface FormState {
  title: string;
  company: string;
  location: string;
  workMode: WorkMode;
  category: InternshipCategory;
  eligibleYears: number[];
  requiredSkillsText: string;
  stipend: string;
  stipendAmount: string;
  paidOption: 'paid' | 'unpaid' | 'unspecified';
  deadline: string;
  sourceUrl: string;
  description: string;
  responsibilitiesText: string;
  eligibilityText: string;
  learningOutcomesText: string;
  beginnerFriendly: boolean;
  featured: boolean;
  isPublished: boolean;
  isSample: boolean;
}

const EMPTY_FORM: FormState = {
  title: '',
  company: '',
  location: 'Remote',
  workMode: 'Remote',
  category: 'Technology',
  eligibleYears: [1, 2, 3],
  requiredSkillsText: '',
  stipend: '₹10,000 / month',
  stipendAmount: '10000',
  paidOption: 'paid',
  deadline: '',
  sourceUrl: 'https://',
  description: '',
  responsibilitiesText: '',
  eligibilityText: '',
  learningOutcomesText: '',
  beginnerFriendly: true,
  featured: false,
  isPublished: true,
  isSample: false,
};

function internshipToForm(item: Internship): FormState {
  return {
    title: item.title,
    company: item.company,
    location: item.location,
    workMode: item.work_mode,
    category: item.category,
    eligibleYears: item.eligible_years,
    requiredSkillsText: item.required_skills.join(', '),
    stipend: item.stipend ?? '',
    stipendAmount: item.stipend_amount != null ? String(item.stipend_amount) : '',
    paidOption: item.paid === true ? 'paid' : item.paid === false ? 'unpaid' : 'unspecified',
    deadline: item.deadline ?? '',
    sourceUrl: item.source_url,
    description: item.description,
    responsibilitiesText: item.responsibilities.join('\n'),
    eligibilityText: item.eligibility_notes.join('\n'),
    learningOutcomesText: item.learning_outcomes.join('\n'),
    beginnerFriendly: item.beginner_friendly,
    featured: Boolean(item.featured),
    isPublished: item.isPublished !== false,
    isSample: Boolean(item.is_sample_data),
  };
}

export function AdminPage() {
  const { user, refreshInternships, seedSampleInternships, showToast } = useApp();
  const [items, setItems] = useState<Internship[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [seeding, setSeeding] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Internship | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<Internship | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAllInternshipsForAdmin();
      setItems(list);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Failed to load internship listings.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const stats = useMemo(() => {
    const published = items.filter((i) => i.isPublished !== false).length;
    const drafts = items.length - published;
    const samples = items.filter((i) => i.is_sample_data).length;
    return { total: items.length, published, drafts, samples };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.company.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.location.toLowerCase().includes(q)
    );
  }, [items, search]);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: Internship) => {
    setEditingItem(item);
    setForm(internshipToForm(item));
    setFormError(null);
    setModalOpen(true);
  };

  const toggleYear = (yr: number) => {
    setForm((prev) => ({
      ...prev,
      eligibleYears: prev.eligibleYears.includes(yr)
        ? prev.eligibleYears.filter((y) => y !== yr)
        : [...prev.eligibleYears, yr].sort((a, b) => a - b),
    }));
  };

  const handleSeedSamples = async () => {
    setSeeding(true);
    try {
      const res = await seedSampleInternships();
      await loadAll();
      showToast(
        `Seeded ${res.created} sample internships (${res.skipped} already existed)`
      );
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'Failed to seed sample internships.'));
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveInternship = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedStipendAmount =
      form.stipendAmount.trim() !== '' && !Number.isNaN(Number(form.stipendAmount))
        ? Number(form.stipendAmount)
        : null;

    const payload: InternshipWriteInput = {
      title: form.title.trim(),
      company: form.company.trim(),
      location: form.location.trim(),
      workMode: form.workMode,
      category: form.category,
      eligibleYears: form.eligibleYears,
      requiredSkills: form.requiredSkillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      stipend: form.stipend.trim() || null,
      stipendAmount: parsedStipendAmount,
      paid:
        form.paidOption === 'paid'
          ? true
          : form.paidOption === 'unpaid'
          ? false
          : null,
      deadline: form.deadline.trim() || null,
      sourceUrl: form.sourceUrl.trim(),
      description: form.description.trim(),
      responsibilities: form.responsibilitiesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      eligibility: form.eligibilityText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      learningOutcomes: form.learningOutcomesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      beginnerFriendly: form.beginnerFriendly,
      featured: form.featured,
      isPublished: form.isPublished,
      isSample: form.isSample,
    };

    setSaving(true);
    try {
      if (editingItem) {
        await updateInternshipAdmin(editingItem.id, payload);
        showToast('Internship updated in Firestore');
      } else {
        await createInternshipAdmin(payload);
        showToast('Internship created in Firestore');
      }
      setModalOpen(false);
      await Promise.all([loadAll(), refreshInternships()]);
    } catch (err) {
      setFormError(getFriendlyErrorMessage(err, 'Could not save internship.'));
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (item: Internship) => {
    const nextState = item.isPublished === false;
    setBusyId(item.id);
    try {
      await togglePublishInternshipAdmin(item.id, nextState);
      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, isPublished: nextState } : row
        )
      );
      await refreshInternships();
      showToast(nextState ? 'Listing published' : 'Listing moved to Draft');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'Could not update publish status.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setBusyId(pendingDelete.id);
    try {
      await deleteInternshipAdmin(pendingDelete.id);
      setItems((prev) => prev.filter((row) => row.id !== pendingDelete.id));
      await refreshInternships();
      showToast('Internship deleted from Firestore');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'Could not delete internship.'));
    } finally {
      setBusyId(null);
      setPendingDelete(null);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-12 space-y-7">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.2em] text-[#245C45] dark:text-[#789B83]">
              <Shield className="w-3.5 h-3.5" />
              ADMIN INTERNSHIP MANAGEMENT
            </span>
            <span className="h-px w-24 bg-[#CFDDCF] dark:bg-[#35483E]" aria-hidden="true" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#244235] dark:text-[#F8FAF8]">
            Manage Internships
          </h1>
          <p className="text-sm sm:text-base italic text-[#496356] dark:text-[#B8C8BE]">
            Signed in as verified admin ({user?.email}). Create, edit, publish, or remove listings in Cloud Firestore.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedSamples}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[9px] border border-[#B9CCBC] dark:border-[#35483E] bg-[#E7EFE7] dark:bg-[#1D2B26] text-xs sm:text-sm font-semibold text-[#244235] dark:text-[#F8FAF8] hover:border-[#245C45] cursor-pointer disabled:opacity-60"
          >
            {seeding ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Database className="w-4 h-4 text-[#245C45] dark:text-[#789B83]" />
            )}
            <span>{seeding ? 'Seeding...' : 'Seed 12 Sample Internships'}</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[9px] bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Internship</span>
          </button>
        </div>
      </section>

      {/* Stats Strip */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Listings', value: stats.total },
          { label: 'Published', value: stats.published },
          { label: 'Drafts', value: stats.drafts },
          { label: 'Sample Records', value: stats.samples },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#D4E2D5] dark:border-[#35483E] p-4"
          >
            <p className="text-xs font-semibold text-[#496356] dark:text-[#B8C8BE]">
              {stat.label}
            </p>
            <p className="mt-1 text-2xl sm:text-3xl font-bold text-[#244235] dark:text-[#F8FAF8] tabular-nums">
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      {/* Search */}
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] max-w-md">
        <Search className="w-4 h-4 text-[#245C45] dark:text-[#789B83] shrink-0" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search listings by title, company, or category..."
          className="w-full bg-transparent text-sm text-[#244235] dark:text-[#F8FAF8] placeholder:text-[#6D8578] focus:outline-none"
        />
      </div>

      {/* Listings Table / Cards */}
      {loading ? (
        <div className="rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] py-16 flex flex-col items-center justify-center gap-3 text-[#496356] dark:text-[#B8C8BE]">
          <Loader2 className="w-6 h-6 animate-spin text-[#245C45] dark:text-[#789B83]" />
          <p className="text-sm italic">Loading internships from Firestore...</p>
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-[#F4EAE8] dark:bg-[#2F1E1C] border border-[#7F2E27] p-6 text-sm text-[#7F2E27] dark:text-[#F0C8C3]">
          {error}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] p-10 text-center space-y-4">
          <h2 className="text-xl font-bold text-[#244235] dark:text-[#F8FAF8]">
            No internships found
          </h2>
          <p className="text-sm text-[#496356] dark:text-[#B8C8BE] max-w-md mx-auto">
            Click &ldquo;Seed 12 Sample Internships&rdquo; to populate clearly labelled sample listings in Firestore, or add a real listing manually.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const isPub = item.isPublished !== false;
            const isBusy = busyId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-[#244235] dark:text-[#F8FAF8]">
                      {item.title}
                    </h2>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        isPub
                          ? 'bg-[#E7EFE7] dark:bg-[#1D2B26] text-[#245C45] dark:text-[#B8C8BE]'
                          : 'bg-[#E8ECE9] dark:bg-[#1D2B26] text-[#567063] dark:text-[#9DB3A6]'
                      }`}
                    >
                      {isPub ? 'Published' : 'Draft'}
                    </span>
                    {item.is_sample_data && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium border border-[#C6D5C8] dark:border-[#35483E] text-[#496356] dark:text-[#B8C8BE]">
                        Sample
                      </span>
                    )}
                    {item.featured && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19]">
                        Featured
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#496356] dark:text-[#B8C8BE]">
                    {item.company} · {item.location} ({item.work_mode}) · {item.category} ·{' '}
                    {formatEligibleYears(item.eligible_years)} · Deadline:{' '}
                    {formatDisplayDate(item.deadline)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleTogglePublish(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] border border-[#C6D5C8] dark:border-[#35483E] text-xs font-semibold text-[#244235] dark:text-[#F8FAF8] hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26] cursor-pointer disabled:opacity-50"
                  >
                    {isPub ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{isPub ? 'Unpublish' : 'Publish'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openEditModal(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] border border-[#C6D5C8] dark:border-[#35483E] text-xs font-semibold text-[#244235] dark:text-[#F8FAF8] hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26] cursor-pointer disabled:opacity-50"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setPendingDelete(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] border border-[#7F2E27]/40 text-xs font-semibold text-[#7F2E27] dark:text-[#E5B8B3] hover:bg-[#7F2E27] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 overflow-y-auto"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#E7EFE7] dark:border-[#35483E]">
              <h2
                id="admin-modal-title"
                className="text-2xl font-bold text-[#244235] dark:text-[#F8FAF8]"
              >
                {editingItem ? 'Edit Internship' : 'Add New Internship'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="rounded-xl bg-[#F4EAE8] dark:bg-[#2F1E1C] border border-[#7F2E27] px-4 py-2.5 text-xs font-semibold text-[#7F2E27] dark:text-[#F0C8C3]">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveInternship} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Role Title *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Frontend Developer Intern"
                    className="w-full px-3 py-2 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Company *</label>
                  <input
                    type="text"
                    required
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    placeholder="e.g. Acenzo Architects"
                    className="w-full px-3 py-2 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Location *</label>
                  <input
                    type="text"
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="e.g. Gurugram or Remote"
                    className="w-full px-3 py-2 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Work Mode *</label>
                  <select
                    value={form.workMode}
                    onChange={(e) => setForm({ ...form, workMode: e.target.value as WorkMode })}
                    className="w-full px-3 py-2 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm"
                  >
                    {WORK_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as InternshipCategory })
                    }
                    className="w-full px-3 py-2 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Stipend Label</label>
                  <input
                    type="text"
                    value={form.stipend}
                    onChange={(e) => setForm({ ...form, stipend: e.target.value })}
                    placeholder="₹15,000 / month"
                    className="w-full px-3 py-2 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Numeric Stipend (INR)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.stipendAmount}
                    onChange={(e) => setForm({ ...form, stipendAmount: e.target.value })}
                    placeholder="15000"
                    className="w-full px-3 py-2 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Paid Status</label>
                  <select
                    value={form.paidOption}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        paidOption: e.target.value as 'paid' | 'unpaid' | 'unspecified',
                      })
                    }
                    className="w-full px-3 py-2 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm"
                  >
                    <option value="paid">Paid</option>
                    <option value="unpaid">Unpaid</option>
                    <option value="unspecified">Not specified</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Application Deadline (YYYY-MM-DD)</label>
                  <input
                    type="date"
                    value={form.deadline}
                    onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                    className="w-full px-3 py-2 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">External Apply Source URL *</label>
                  <input
                    type="url"
                    required
                    value={form.sourceUrl}
                    onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })}
                    placeholder="https://company.com/careers/intern"
                    className="w-full px-3 py-2 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-bold mb-1.5">Eligible Academic Years</p>
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 3, 4, 5].map((yr) => {
                    const active = form.eligibleYears.includes(yr);
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => toggleYear(yr)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                          active
                            ? 'bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] border-[#245C45]'
                            : 'bg-[#F7F9F5] dark:bg-[#1D2B26] border-[#C6D5C8] dark:border-[#35483E]'
                        }`}
                      >
                        Year {yr}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Required Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.requiredSkillsText}
                  onChange={(e) => setForm({ ...form, requiredSkillsText: e.target.value })}
                  placeholder="React, TypeScript, Figma, Git"
                  className="w-full px-3 py-2 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">About the Internship *</label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the role, team, and day-to-day work..."
                  className="w-full px-3 py-2 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Key Responsibilities (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={form.responsibilitiesText}
                    onChange={(e) =>
                      setForm({ ...form, responsibilitiesText: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Eligibility Notes (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={form.eligibilityText}
                    onChange={(e) => setForm({ ...form, eligibilityText: e.target.value })}
                    className="w-full px-3 py-2 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Learning Outcomes (one per line)
                </label>
                <textarea
                  rows={2}
                  value={form.learningOutcomesText}
                  onChange={(e) =>
                    setForm({ ...form, learningOutcomesText: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.beginnerFriendly}
                    onChange={(e) =>
                      setForm({ ...form, beginnerFriendly: e.target.checked })
                    }
                    className="accent-[#245C45]"
                  />
                  Beginner Friendly
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="accent-[#245C45]"
                  />
                  Featured on Homepage
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                    className="accent-[#245C45]"
                  />
                  Published (Visible to Students)
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isSample}
                    onChange={(e) => setForm({ ...form, isSample: e.target.checked })}
                    className="accent-[#245C45]"
                  />
                  Mark as Sample Data
                </label>
              </div>

              <div className="pt-4 border-t border-[#E7EFE7] dark:border-[#35483E] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-[9px] border border-[#B9CCBC] dark:border-[#35483E] text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-[9px] bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] text-white dark:text-[#111C19] text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {saving
                      ? 'Saving...'
                      : editingItem
                      ? 'Update Internship'
                      : 'Create Internship'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete internship listing?"
        description={
          pendingDelete
            ? `Permanently delete "${pendingDelete.title}" at ${pendingDelete.company} from Cloud Firestore?`
            : ''
        }
        confirmLabel="Delete Listing"
        cancelLabel="Cancel"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
