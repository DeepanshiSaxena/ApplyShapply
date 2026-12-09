import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Coins,
  Database,
  GraduationCap,
  Laptop,
  LayoutGrid,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sprout,
  X,
} from 'lucide-react';
import { PaperPlaneMotif } from '../components/Illustrations';
import { InternshipCard } from '../components/InternshipCard';
import {
  DEFAULT_FILTERS,
  filterInternships,
  getAvailableFilterOptionsFromList,
} from '../services/internshipService';
import { useApp } from '../context/AppContext';
import {
  InternshipCategory,
  InternshipFilters,
  WorkMode,
} from '../types/models';

const YEAR_LABELS: Record<number, string> = {
  1: '1st Year',
  2: '2nd Year',
  3: '3rd Year',
  4: '4th Year',
  5: '5th Year',
};

function parseFiltersFromSearchParams(params: URLSearchParams): InternshipFilters {
  const years: number[] = [];
  const yearParam = params.get('year');
  if (yearParam) {
    yearParam.split(',').forEach((v) => {
      const n = Number(v);
      if (n >= 1 && n <= 5) years.push(n);
    });
  }

  const workModes: WorkMode[] = [];
  if (params.get('remote') === 'true') {
    workModes.push('Remote');
  }

  const categories: InternshipCategory[] = [];
  const catParam = params.get('category') as InternshipCategory | null;
  if (catParam) {
    categories.push(catParam);
  }

  return {
    ...DEFAULT_FILTERS,
    query: params.get('q') || '',
    location: params.get('location') || '',
    years,
    workModes,
    categories,
    paidFilter: params.get('paid') === 'true' ? 'paid' : 'all',
    beginnerFriendlyOnly: params.get('beginner') === 'true',
  };
}

export function FindInternshipsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    internships,
    internshipsLoading,
    internshipsError,
    refreshInternships,
    isAdmin,
    seedSampleInternships,
    showToast,
  } = useApp();

  const [filters, setFilters] = useState<InternshipFilters>(() =>
    parseFiltersFromSearchParams(searchParams)
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    year: true,
    workMode: true,
    category: true,
    paid: true,
    skills: false,
    location: false,
    deadline: false,
  });

  useEffect(() => {
    setFilters(parseFiltersFromSearchParams(searchParams));
  }, [searchParams]);

  const options = useMemo(
    () => getAvailableFilterOptionsFromList(internships),
    [internships]
  );

  const results = useMemo(
    () => filterInternships(internships, filters),
    [internships, filters]
  );

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleArrayValue = <T,>(list: T[], value: T): T[] =>
    list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

  const clearAllFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSearchParams({});
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await seedSampleInternships();
      showToast(`Seeded ${res.created} sample internships (${res.skipped} skipped)`);
    } catch {
      showToast('Failed to seed sample listings. Ensure you are signed in as admin.');
    } finally {
      setSeeding(false);
    }
  };

  const isAllInternshipsActive =
    filters.years.length === 0 &&
    filters.workModes.length === 0 &&
    filters.categories.length === 0 &&
    filters.skills.length === 0 &&
    filters.paidFilter === 'all' &&
    !filters.beginnerFriendlyOnly &&
    filters.deadlineWindow === 'all' &&
    !filters.query.trim() &&
    !filters.location.trim();

  const activeChips: { key: string; label: string; onRemove: () => void }[] = [];
  if (filters.query.trim()) {
    activeChips.push({
      key: 'query',
      label: `Search: "${filters.query.trim()}"`,
      onRemove: () => setFilters((f) => ({ ...f, query: '' })),
    });
  }
  if (filters.location.trim()) {
    activeChips.push({
      key: 'location',
      label: `Location: ${filters.location.trim()}`,
      onRemove: () => setFilters((f) => ({ ...f, location: '' })),
    });
  }
  filters.years.forEach((y) => {
    activeChips.push({
      key: `year-${y}`,
      label: YEAR_LABELS[y],
      onRemove: () =>
        setFilters((f) => ({ ...f, years: f.years.filter((v) => v !== y) })),
    });
  });
  filters.workModes.forEach((mode) => {
    activeChips.push({
      key: `mode-${mode}`,
      label: mode,
      onRemove: () =>
        setFilters((f) => ({
          ...f,
          workModes: f.workModes.filter((m) => m !== mode),
        })),
    });
  });
  filters.categories.forEach((cat) => {
    activeChips.push({
      key: `cat-${cat}`,
      label: cat,
      onRemove: () =>
        setFilters((f) => ({
          ...f,
          categories: f.categories.filter((c) => c !== cat),
        })),
    });
  });
  filters.skills.forEach((skill) => {
    activeChips.push({
      key: `skill-${skill}`,
      label: `Skill: ${skill}`,
      onRemove: () =>
        setFilters((f) => ({
          ...f,
          skills: f.skills.filter((s) => s !== skill),
        })),
    });
  });
  if (filters.paidFilter !== 'all') {
    activeChips.push({
      key: 'paid',
      label: filters.paidFilter === 'paid' ? 'Paid Only' : 'Unpaid Only',
      onRemove: () => setFilters((f) => ({ ...f, paidFilter: 'all' })),
    });
  }
  if (filters.beginnerFriendlyOnly) {
    activeChips.push({
      key: 'beginner',
      label: 'Beginner Friendly',
      onRemove: () => setFilters((f) => ({ ...f, beginnerFriendlyOnly: false })),
    });
  }
  if (filters.deadlineWindow !== 'all') {
    const map = {
      open: 'Open (Not Expired)',
      '7days': 'Closing in 7 days',
      '30days': 'Closing in 30 days',
    };
    activeChips.push({
      key: 'deadline',
      label: map[filters.deadlineWindow],
      onRemove: () => setFilters((f) => ({ ...f, deadlineWindow: 'all' })),
    });
  }

  const FilterPanelContent = (
    <div className="space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-[#D0DFD1] dark:border-[#35483E]">
        <div className="flex items-center gap-2 text-[#244235] dark:text-[#F8FAF8] font-bold text-lg">
          <SlidersHorizontal className="w-4 h-4 text-[#245C45] dark:text-[#789B83]" />
          <span>Filters</span>
        </div>
        <button
          type="button"
          onClick={clearAllFilters}
          className="text-xs italic font-medium text-[#245C45] dark:text-[#B8C8BE] hover:underline cursor-pointer"
        >
          Clear All
        </button>
      </div>

      {/* Academic Year */}
      <div className="pb-4 border-b border-[#D4E2D5] dark:border-[#35483E]">
        <button
          type="button"
          onClick={() => toggleSection('year')}
          className="w-full flex items-center justify-between text-sm font-bold text-[#244235] dark:text-[#F8FAF8] cursor-pointer"
        >
          <span>Academic Year</span>
          {openSections.year ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {openSections.year && (
          <div className="mt-3 space-y-2">
            {options.years.map((year) => (
              <label key={year} className="flex items-center gap-2.5 text-sm text-[#355245] dark:text-[#D5E3D9] cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.years.includes(year)}
                  onChange={() =>
                    setFilters((f) => ({
                      ...f,
                      years: toggleArrayValue(f.years, year),
                    }))
                  }
                  className="w-4 h-4 rounded accent-[#245C45] dark:accent-[#789B83]"
                />
                <span>{YEAR_LABELS[year]}</span>
              </label>
            ))}
            <p className="pt-1 text-[11px] italic text-[#567063] dark:text-[#9DB3A6]">
              Matches explicit eligibility data only.
            </p>
          </div>
        )}
      </div>

      {/* Work Mode */}
      <div className="pb-4 border-b border-[#D4E2D5] dark:border-[#35483E]">
        <button
          type="button"
          onClick={() => toggleSection('workMode')}
          className="w-full flex items-center justify-between text-sm font-bold text-[#244235] dark:text-[#F8FAF8] cursor-pointer"
        >
          <span>Work Mode</span>
          {openSections.workMode ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {openSections.workMode && (
          <div className="mt-3 space-y-2">
            {options.workModes.map((mode) => (
              <label key={mode} className="flex items-center gap-2.5 text-sm text-[#355245] dark:text-[#D5E3D9] cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.workModes.includes(mode)}
                  onChange={() =>
                    setFilters((f) => ({
                      ...f,
                      workModes: toggleArrayValue(f.workModes, mode),
                    }))
                  }
                  className="w-4 h-4 rounded accent-[#245C45] dark:accent-[#789B83]"
                />
                <span>{mode}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Category */}
      <div className="pb-4 border-b border-[#D4E2D5] dark:border-[#35483E]">
        <button
          type="button"
          onClick={() => toggleSection('category')}
          className="w-full flex items-center justify-between text-sm font-bold text-[#244235] dark:text-[#F8FAF8] cursor-pointer"
        >
          <span>Category</span>
          {openSections.category ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {openSections.category && (
          <div className="mt-3 space-y-2">
            {options.categories.map((cat) => (
              <label key={cat} className="flex items-center gap-2.5 text-sm text-[#355245] dark:text-[#D5E3D9] cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.categories.includes(cat)}
                  onChange={() =>
                    setFilters((f) => ({
                      ...f,
                      categories: toggleArrayValue(f.categories, cat),
                    }))
                  }
                  className="w-4 h-4 rounded accent-[#245C45] dark:accent-[#789B83]"
                />
                <span>{cat}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Internship Type (Paid / Unpaid) */}
      <div className="pb-4 border-b border-[#D4E2D5] dark:border-[#35483E]">
        <button
          type="button"
          onClick={() => toggleSection('paid')}
          className="w-full flex items-center justify-between text-sm font-bold text-[#244235] dark:text-[#F8FAF8] cursor-pointer"
        >
          <span>Stipend / Type</span>
          {openSections.paid ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {openSections.paid && (
          <div className="mt-3 space-y-2">
            {(
              [
                { value: 'all', label: 'All (incl. Not specified)' },
                { value: 'paid', label: 'Verified Paid Stipend' },
                { value: 'unpaid', label: 'Unpaid' },
              ] as const
            ).map((opt) => (
              <label key={opt.value} className="flex items-center gap-2.5 text-sm text-[#355245] dark:text-[#D5E3D9] cursor-pointer">
                <input
                  type="radio"
                  name="paidFilter"
                  checked={filters.paidFilter === opt.value}
                  onChange={() => setFilters((f) => ({ ...f, paidFilter: opt.value }))}
                  className="w-4 h-4 accent-[#245C45] dark:accent-[#789B83]"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Skills */}
      <div className="pb-4 border-b border-[#D4E2D5] dark:border-[#35483E]">
        <button
          type="button"
          onClick={() => toggleSection('skills')}
          className="w-full flex items-center justify-between text-sm font-bold text-[#244235] dark:text-[#F8FAF8] cursor-pointer"
        >
          <span>Skills ({filters.skills.length})</span>
          {openSections.skills ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {openSections.skills && (
          <div className="mt-3 max-h-48 overflow-y-auto space-y-2 pr-1">
            {options.skills.map((skill) => (
              <label key={skill} className="flex items-center gap-2.5 text-sm text-[#355245] dark:text-[#D5E3D9] cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.skills.includes(skill)}
                  onChange={() =>
                    setFilters((f) => ({
                      ...f,
                      skills: toggleArrayValue(f.skills, skill),
                    }))
                  }
                  className="w-4 h-4 rounded accent-[#245C45] dark:accent-[#789B83]"
                />
                <span>{skill}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Location Quick Select */}
      <div className="pb-4 border-b border-[#D4E2D5] dark:border-[#35483E]">
        <button
          type="button"
          onClick={() => toggleSection('location')}
          className="w-full flex items-center justify-between text-sm font-bold text-[#244235] dark:text-[#F8FAF8] cursor-pointer"
        >
          <span>Location</span>
          {openSections.location ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {openSections.location && (
          <div className="mt-3 space-y-2">
            {options.locations.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() =>
                  setFilters((f) => ({
                    ...f,
                    location: f.location === loc ? '' : loc,
                  }))
                }
                className={`block w-full text-left px-2.5 py-1.5 rounded-lg text-sm transition-colors cursor-pointer ${
                  filters.location.toLowerCase() === loc.toLowerCase()
                    ? 'bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] font-medium'
                    : 'text-[#355245] dark:text-[#D5E3D9] hover:bg-white/70 dark:hover:bg-[#263831]'
                }`}
              >
                {loc}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Deadline */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection('deadline')}
          className="w-full flex items-center justify-between text-sm font-bold text-[#244235] dark:text-[#F8FAF8] cursor-pointer"
        >
          <span>Deadline</span>
          {openSections.deadline ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {openSections.deadline && (
          <div className="mt-3 space-y-2">
            {(
              [
                { value: 'all', label: 'Any deadline' },
                { value: 'open', label: 'Open (Not expired)' },
                { value: '7days', label: 'Closing within 7 days' },
                { value: '30days', label: 'Closing within 30 days' },
              ] as const
            ).map((opt) => (
              <label key={opt.value} className="flex items-center gap-2.5 text-sm text-[#355245] dark:text-[#D5E3D9] cursor-pointer">
                <input
                  type="radio"
                  name="deadlineWindow"
                  checked={filters.deadlineWindow === opt.value}
                  onChange={() => setFilters((f) => ({ ...f, deadlineWindow: opt.value }))}
                  className="w-4 h-4 accent-[#245C45] dark:accent-[#789B83]"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-8 space-y-7">
      {/* Page Header + Paper Plane Motif (ONLY on Find Internships) */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-4">
            <span className="text-xs font-semibold tracking-[0.2em] text-[#245C45] dark:text-[#789B83] whitespace-nowrap">
              DISCOVER YOUR NEXT OPPORTUNITY
            </span>
            <span className="h-px flex-1 max-w-xs bg-[#CFDDCF] dark:bg-[#35483E]" aria-hidden="true" />
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold text-[#244235] dark:text-[#F8FAF8] leading-tight">
            Find your kind of internship.
          </h1>
          <p className="text-base sm:text-lg italic text-[#496356] dark:text-[#B8C8BE]">
            The right opportunity is somewhere here. Let&apos;s find it!
          </p>
        </div>

        <PaperPlaneMotif className="hidden md:block w-44 h-24 shrink-0" />
      </section>

      {/* Full-Width Search Bar */}
      <div className="bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] rounded-2xl md:rounded-full shadow-[0_4px_18px_rgba(36,66,53,0.06)] p-2 flex flex-col md:flex-row items-stretch md:items-center gap-2">
        <label className="flex items-center gap-2.5 px-3.5 py-2 flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#245C45] dark:text-[#789B83] shrink-0" />
          <span className="sr-only">Search by role, company, or skill</span>
          <input
            type="text"
            value={filters.query}
            onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
            placeholder="Role, company or skill..."
            className="w-full bg-transparent text-sm sm:text-base text-[#244235] dark:text-[#F8FAF8] placeholder:text-[#6D8578] dark:placeholder:text-[#96ACA0] focus:outline-none"
          />
        </label>

        <span className="hidden md:block h-7 w-px bg-[#DDE6DD] dark:bg-[#35483E]" aria-hidden="true" />

        <label className="flex items-center gap-2.5 px-3.5 py-2 md:w-72 border-t md:border-t-0 border-[#E7EFE7] dark:border-[#35483E]">
          <MapPin className="w-4 h-4 text-[#245C45] dark:text-[#789B83] shrink-0" />
          <span className="sr-only">Location or Remote</span>
          <input
            type="text"
            value={filters.location}
            onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))}
            placeholder="Location / Remote"
            className="w-full bg-transparent text-sm sm:text-base text-[#244235] dark:text-[#F8FAF8] placeholder:text-[#6D8578] dark:placeholder:text-[#96ACA0] focus:outline-none"
          />
        </label>

        <button
          type="button"
          onClick={() => {
            const listEl = document.getElementById('internship-results-list');
            listEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl md:rounded-full bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>Explore</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Explore Opportunities Header + Result Count */}
      <div className="flex flex-wrap items-baseline justify-between gap-3 pt-1">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#244235] dark:text-[#F8FAF8]">
            Explore Opportunities
          </h2>
          <p className="text-xs italic text-[#567063] dark:text-[#B8C8BE] mt-0.5">
            Fetched from Cloud Firestore · Listings marked <span className="not-italic font-semibold">Sample</span> are demo data, not verified live openings · Filters use explicit stored fields
          </p>
        </div>
        <p className="text-base sm:text-lg italic font-semibold text-[#244235] dark:text-[#F8FAF8] tabular-nums">
          {internshipsLoading
            ? 'Loading...'
            : `${results.length} ${results.length === 1 ? 'Opportunity' : 'Opportunities'}`}
        </p>
      </div>

      {/* Quick Filter Chips Bar + Sort + Mobile Filter Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={clearAllFilters}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              isAllInternshipsActive
                ? 'bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19]'
                : 'bg-[#E7EFE7] dark:bg-[#1D2B26] text-[#244235] dark:text-[#F8FAF8] hover:bg-[#DCE7DC] dark:hover:bg-[#263831]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>All Internships</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setFilters((f) => ({ ...f, years: toggleArrayValue(f.years, 1) }))
            }
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filters.years.includes(1)
                ? 'bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19]'
                : 'bg-[#E7EFE7] dark:bg-[#1D2B26] text-[#244235] dark:text-[#F8FAF8] hover:bg-[#DCE7DC] dark:hover:bg-[#263831]'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>First-year Friendly</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setFilters((f) => ({
                ...f,
                workModes: toggleArrayValue(f.workModes, 'Remote'),
              }))
            }
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filters.workModes.includes('Remote')
                ? 'bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19]'
                : 'bg-[#E7EFE7] dark:bg-[#1D2B26] text-[#244235] dark:text-[#F8FAF8] hover:bg-[#DCE7DC] dark:hover:bg-[#263831]'
            }`}
          >
            <Laptop className="w-4 h-4" />
            <span>Remote</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setFilters((f) => ({
                ...f,
                paidFilter: f.paidFilter === 'paid' ? 'all' : 'paid',
              }))
            }
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filters.paidFilter === 'paid'
                ? 'bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19]'
                : 'bg-[#E7EFE7] dark:bg-[#1D2B26] text-[#244235] dark:text-[#F8FAF8] hover:bg-[#DCE7DC] dark:hover:bg-[#263831]'
            }`}
          >
            <Coins className="w-4 h-4" />
            <span>Paid</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setFilters((f) => ({
                ...f,
                beginnerFriendlyOnly: !f.beginnerFriendlyOnly,
              }))
            }
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filters.beginnerFriendlyOnly
                ? 'bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19]'
                : 'bg-[#E7EFE7] dark:bg-[#1D2B26] text-[#244235] dark:text-[#F8FAF8] hover:bg-[#DCE7DC] dark:hover:bg-[#263831]'
            }`}
          >
            <Sprout className="w-4 h-4" />
            <span>Beginner Friendly</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5 ml-auto">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white dark:bg-[#263831] border border-[#C6D5C8] dark:border-[#35483E] text-sm font-semibold text-[#244235] dark:text-[#F8FAF8] cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters{activeChips.length > 0 ? ` (${activeChips.length})` : ''}</span>
          </button>

          <label className="inline-flex items-center gap-2 bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] rounded-full px-3.5 py-2 text-xs sm:text-sm text-[#244235] dark:text-[#F8FAF8]">
            <span className="text-[#567063] dark:text-[#B8C8BE]">Sort:</span>
            <select
              aria-label="Sort internships"
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  sortBy: e.target.value as InternshipFilters['sortBy'],
                }))
              }
              className="bg-transparent font-semibold focus:outline-none cursor-pointer"
            >
              <option value="latest" className="dark:bg-[#263831]">Latest</option>
              <option value="deadline" className="dark:bg-[#263831]">Approaching Deadline</option>
              <option value="stipend" className="dark:bg-[#263831]">Highest Verified Stipend</option>
              <option value="company" className="dark:bg-[#263831]">Company A–Z</option>
            </select>
          </label>
        </div>
      </div>

      {/* Active Filter Chips */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-semibold text-[#567063] dark:text-[#B8C8BE]">
            Active filters:
          </span>
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onRemove}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-[#263831] border border-[#B9CCBC] dark:border-[#35483E] text-xs font-medium text-[#244235] dark:text-[#F8FAF8] hover:border-[#245C45] cursor-pointer"
            >
              <span>{chip.label}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-semibold text-[#245C45] dark:text-[#789B83] hover:underline px-2 cursor-pointer"
          >
            Clear All
          </button>
        </div>
      )}

      {/* Main Content Grid: Left Filter Sidebar + Right Results */}
      <div id="internship-results-list" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-3 rounded-2xl bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#D4E2D5] dark:border-[#35483E] p-5 sticky top-20">
          {FilterPanelContent}
        </aside>

        <div className="lg:col-span-9 space-y-4">
          {internshipsLoading ? (
            <div className="rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] p-12 flex flex-col items-center justify-center gap-3 text-[#496356] dark:text-[#B8C8BE]">
              <Loader2 className="w-6 h-6 animate-spin text-[#245C45] dark:text-[#789B83]" />
              <p className="text-sm italic">Fetching published internships from Firestore...</p>
            </div>
          ) : internshipsError ? (
            <div className="rounded-2xl bg-white dark:bg-[#263831] border border-[#7F2E27] p-8 text-center space-y-3">
              <AlertCircle className="w-7 h-7 mx-auto text-[#7F2E27] dark:text-[#E5B8B3]" />
              <h3 className="text-xl font-bold text-[#244235] dark:text-[#F8FAF8]">
                Could not load internships
              </h3>
              <p className="text-sm text-[#496356] dark:text-[#B8C8BE] max-w-md mx-auto">
                {internshipsError}
              </p>
              <button
                type="button"
                onClick={() => void refreshInternships()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[9px] bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] text-sm font-semibold cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry</span>
              </button>
            </div>
          ) : internships.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] p-10 text-center space-y-4">
              <h3 className="text-2xl font-bold text-[#244235] dark:text-[#F8FAF8]">
                No published internships in Firestore yet
              </h3>
              <p className="text-sm text-[#496356] dark:text-[#B8C8BE] max-w-md mx-auto">
                Your Cloud Firestore database is live and connected! An administrator can seed the 12 clearly labelled sample listings or publish new internships from the Admin Console.
              </p>
              {isAdmin && (
                <button
                  type="button"
                  onClick={handleSeed}
                  disabled={seeding}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[9px] bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] text-white dark:text-[#111C19] text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
                  <span>{seeding ? 'Seeding Firestore...' : 'Seed 12 Sample Internships (Admin)'}</span>
                </button>
              )}
            </div>
          ) : results.length > 0 ? (
            results.map((internship) => (
              <InternshipCard key={internship.id} internship={internship} />
            ))
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] p-10 text-center space-y-3">
              <h3 className="text-2xl font-bold text-[#244235] dark:text-[#F8FAF8]">
                No internships match those exact filters.
              </h3>
              <p className="text-sm text-[#496356] dark:text-[#B8C8BE] max-w-md mx-auto">
                Try broadening your academic year, removing a skill filter, or clearing all filters to browse the full curated board.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-5 py-2.5 rounded-[9px] bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-sm font-semibold transition-colors cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Slide-Over Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex justify-end bg-[#111C19]/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Filter internships"
        >
          <div className="w-full max-w-sm h-full bg-[#F7F9F5] dark:bg-[#1D2B26] border-l border-[#D4E2D5] dark:border-[#35483E] flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-[#D4E2D5] dark:border-[#35483E] flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#244235] dark:text-[#F8FAF8]">
                Refine Results
              </h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters drawer"
                className="p-2 rounded-lg text-[#244235] dark:text-[#F8FAF8] hover:bg-[#E7EFE7] dark:hover:bg-[#263831] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{FilterPanelContent}</div>
            <div className="p-4 border-t border-[#D4E2D5] dark:border-[#35483E] bg-white dark:bg-[#263831]">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full py-2.5 rounded-[9px] bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] text-sm font-semibold cursor-pointer"
              >
                Show {results.length} {results.length === 1 ? 'Opportunity' : 'Opportunities'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
