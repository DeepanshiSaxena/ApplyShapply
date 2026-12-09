import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  ALL_APPLICATION_STATUSES,
  ApplicationRecord,
  ApplicationStatus,
  InternshipCategory,
  WorkMode,
} from '../types/models';
import { VALID_CATEGORIES } from '../lib/validation';

export interface ApplicationFormValues {
  role_title: string;
  company: string;
  application_url: string;
  applied_on: string;
  deadline: string;
  work_mode: WorkMode;
  category: InternshipCategory | null;
  status: ApplicationStatus;
  notes: string;
  next_step: string;
}

interface ApplicationModalProps {
  open: boolean;
  editingRecord?: ApplicationRecord | null;
  saving?: boolean;
  onClose: () => void;
  onSave: (values: ApplicationFormValues) => void | Promise<void>;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function ApplicationModal({
  open,
  editingRecord,
  saving = false,
  onClose,
  onSave,
}: ApplicationModalProps) {
  const [roleTitle, setRoleTitle] = useState('');
  const [company, setCompany] = useState('');
  const [applicationUrl, setApplicationUrl] = useState('');
  const [appliedOn, setAppliedOn] = useState(todayIso());
  const [deadline, setDeadline] = useState('');
  const [workMode, setWorkMode] = useState<WorkMode>('Remote');
  const [category, setCategory] = useState<InternshipCategory | ''>('');
  const [status, setStatus] = useState<ApplicationStatus>('Applied');
  const [nextStep, setNextStep] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingRecord) {
      setRoleTitle(editingRecord.role_title);
      setCompany(editingRecord.company);
      setApplicationUrl(editingRecord.application_url || '');
      setAppliedOn(editingRecord.applied_on || todayIso());
      setDeadline(editingRecord.deadline || '');
      setWorkMode(editingRecord.work_mode);
      setCategory(editingRecord.category || '');
      setStatus(editingRecord.status);
      setNextStep(editingRecord.next_step || '');
      setNotes(editingRecord.notes || '');
    } else {
      setRoleTitle('');
      setCompany('');
      setApplicationUrl('');
      setAppliedOn(todayIso());
      setDeadline('');
      setWorkMode('Remote');
      setCategory('');
      setStatus('Applied');
      setNextStep('');
      setNotes('');
    }
  }, [open, editingRecord]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleTitle.trim() || !company.trim()) {
      setError('Please enter both the internship role and company name.');
      return;
    }
    if (applicationUrl.trim()) {
      try {
        const parsed = new URL(applicationUrl.trim());
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setError('Application URL must start with http:// or https://');
          return;
        }
      } catch {
        setError('Please enter a valid Application URL (starting with https://).');
        return;
      }
    }

    void onSave({
      role_title: roleTitle.trim(),
      company: company.trim(),
      application_url: applicationUrl.trim(),
      applied_on: appliedOn || todayIso(),
      deadline: deadline.trim(),
      work_mode: workMode,
      category: category || null,
      status,
      next_step: nextStep.trim(),
      notes: notes.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111C19]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-modal-title"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#263831] border border-[#DDE6DD] dark:border-[#35483E] shadow-2xl p-6">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E7EFE7] dark:border-[#35483E]">
          <div>
            <h2
              id="app-modal-title"
              className="text-2xl font-bold text-[#244235] dark:text-[#F8FAF8]"
            >
              {editingRecord ? 'Edit Application' : 'Add Application'}
            </h2>
            <p className="text-xs italic text-[#567063] dark:text-[#B8C8BE] mt-0.5">
              Saved privately to your Cloud Firestore tracker.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close application form"
            className="p-1.5 rounded-lg text-[#567063] dark:text-[#B8C8BE] hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-xl bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#7F2E27] px-3.5 py-2.5 text-xs font-medium text-[#7F2E27] dark:text-[#F8FAF8]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="app-role" className="block text-xs font-semibold text-[#244235] dark:text-[#F8FAF8] mb-1.5">
                Internship / Role *
              </label>
              <input
                id="app-role"
                type="text"
                required
                maxLength={160}
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g. Frontend Web Intern"
                className="w-full px-3.5 py-2.5 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
              />
            </div>

            <div>
              <label htmlFor="app-company" className="block text-xs font-semibold text-[#244235] dark:text-[#F8FAF8] mb-1.5">
                Company *
              </label>
              <input
                id="app-company"
                type="text"
                required
                maxLength={120}
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. KathaLab Digital"
                className="w-full px-3.5 py-2.5 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="app-url" className="block text-xs font-semibold text-[#244235] dark:text-[#F8FAF8] mb-1.5">
              Application URL
            </label>
            <input
              id="app-url"
              type="url"
              maxLength={1000}
              value={applicationUrl}
              onChange={(e) => setApplicationUrl(e.target.value)}
              placeholder="https://company.com/careers/internship"
              className="w-full px-3.5 py-2.5 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="app-date" className="block text-xs font-semibold text-[#244235] dark:text-[#F8FAF8] mb-1.5">
                Applied Date
              </label>
              <input
                id="app-date"
                type="date"
                value={appliedOn}
                onChange={(e) => setAppliedOn(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
              />
            </div>

            <div>
              <label htmlFor="app-deadline" className="block text-xs font-semibold text-[#244235] dark:text-[#F8FAF8] mb-1.5">
                Deadline
              </label>
              <input
                id="app-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="app-mode" className="block text-xs font-semibold text-[#244235] dark:text-[#F8FAF8] mb-1.5">
                Work Mode
              </label>
              <select
                id="app-mode"
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                className="w-full px-3 py-2.5 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
              >
                <option value="Remote">Remote</option>
                <option value="On-site">On-site</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>

            <div>
              <label htmlFor="app-category" className="block text-xs font-semibold text-[#244235] dark:text-[#F8FAF8] mb-1.5">
                Category
              </label>
              <select
                id="app-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as InternshipCategory | '')}
                className="w-full px-3 py-2.5 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
              >
                <option value="">Not specified</option>
                {VALID_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="app-status" className="block text-xs font-semibold text-[#244235] dark:text-[#F8FAF8] mb-1.5">
                Current Status
              </label>
              <select
                id="app-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                className="w-full px-3 py-2.5 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
              >
                {ALL_APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="app-next-step" className="block text-xs font-semibold text-[#244235] dark:text-[#F8FAF8] mb-1.5">
              Next Step
            </label>
            <input
              id="app-next-step"
              type="text"
              maxLength={300}
              value={nextStep}
              onChange={(e) => setNextStep(e.target.value)}
              placeholder="e.g. Portfolio review call on Friday 4 PM"
              className="w-full px-3.5 py-2.5 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
            />
          </div>

          <div>
            <label htmlFor="app-notes" className="block text-xs font-semibold text-[#244235] dark:text-[#F8FAF8] mb-1.5">
              Notes
            </label>
            <textarea
              id="app-notes"
              rows={3}
              maxLength={2000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any details, contact names, or assignment reminders..."
              className="w-full px-3.5 py-2.5 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#E7EFE7] dark:border-[#35483E]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-[9px] border border-[#B9CCBC] dark:border-[#35483E] text-sm font-medium text-[#244235] dark:text-[#F8FAF8] hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-[9px] bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingRecord ? 'Save Changes' : 'Add to Tracker'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
