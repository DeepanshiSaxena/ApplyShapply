import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart2,
  Briefcase,
  Coins,
  Database,
  GraduationCap,
  Laptop,
  Loader2,
  MapPin,
  Monitor,
  Palette,
  Search,
  Sprout,
} from 'lucide-react';
import { StudentLaptopIllustration } from '../components/Illustrations';
import { InternshipCard } from '../components/InternshipCard';
import { ApplyBuddyPanel } from '../components/ApplyBuddyPanel';
import { getFeaturedInternshipsFromList } from '../services/internshipService';
import { useApp } from '../context/AppContext';

const QUICK_FILTERS = [
  {
    label: 'First-year friendly',
    icon: GraduationCap,
    to: '/internships?year=1',
  },
  {
    label: 'Remote roles',
    icon: Laptop,
    to: '/internships?remote=true',
  },
  {
    label: 'Beginner friendly',
    icon: Sprout,
    to: '/internships?beginner=true',
  },
  {
    label: 'Paid internships',
    icon: Coins,
    to: '/internships?paid=true',
  },
];

const POPULAR_CATEGORIES = [
  {
    label: 'Technology',
    icon: Monitor,
    to: '/internships?category=Technology',
  },
  {
    label: 'Design',
    icon: Palette,
    to: '/internships?category=Design',
  },
  {
    label: 'Marketing',
    icon: BarChart2,
    to: '/internships?category=Marketing',
  },
  {
    label: 'Business',
    icon: Briefcase,
    to: '/internships?category=Business',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    num: '1',
    title: 'Discover',
    desc: 'Filter beginner-friendly, remote, and eligible opportunities.',
  },
  {
    num: '2',
    title: 'Save',
    desc: 'Shortlist your favourite roles and review deadlines calmly.',
  },
  {
    num: '3',
    title: 'Track',
    desc: 'Organise every application stage from Applied to Selected.',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const { internships, internshipsLoading, isAdmin, seedSampleInternships, showToast } = useApp();
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [seeding, setSeeding] = useState(false);

  const featuredInternships = useMemo(
    () => getFeaturedInternshipsFromList(internships),
    [internships]
  );

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await seedSampleInternships();
      showToast(`Seeded ${res.created} sample internships (${res.skipped} already existed)`);
    } catch {
      showToast('Could not seed internships — admin access required.');
    } finally {
      setSeeding(false);
    }
  };

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (location.trim()) params.set('location', location.trim());
    const qs = params.toString();
    navigate(qs ? `/internships?${qs}` : '/internships');
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-6 space-y-12 sm:space-y-16">
      {/* HERO SECTION (Matches approved homepage reference) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
        <div className="lg:col-span-7 space-y-5">
          {/* Editorial Kicker + Rule */}
          <div className="flex items-center gap-4">
            <span className="text-xs font-semibold tracking-[0.22em] text-[#245C45] dark:text-[#789B83] whitespace-nowrap">
              DISCOVER · APPLY · TRACK
            </span>
            <span
              className="h-px flex-1 bg-[#CFDDCF] dark:bg-[#35483E]"
              aria-hidden="true"
            />
          </div>

          {/* Main Heading with Organic Forest Brush Underline under "hain!" */}
          <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-bold leading-[1.08] tracking-tight text-[#244235] dark:text-[#F8FAF8]">
            Internship ka scene
            <br />
            set karte{' '}
            <span className="relative inline-block">
              hain!
              <svg
                viewBox="0 0 180 18"
                fill="none"
                aria-hidden="true"
                className="absolute -bottom-2 left-0 w-full h-3.5 text-[#245C45] dark:text-[#789B83]"
              >
                <path
                  d="M4 12.5C44 5.5 112 3.5 176 9.5"
                  stroke="currentColor"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>

          {/* Supporting Copy (Explicitly per Master Prompt) */}
          <p className="text-lg sm:text-xl italic text-[#3C594B] dark:text-[#B8C8BE] max-w-xl leading-relaxed pt-1">
            Skills hain? Ambition hai? Ab ek opportunity bhi dhoondh lete hain.
          </p>

          {/* Hero Search Bar */}
          <form
            onSubmit={handleHeroSearch}
            className="mt-4 bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] rounded-2xl md:rounded-full shadow-[0_6px_24px_rgba(36,66,53,0.07)] p-2 flex flex-col md:flex-row items-stretch md:items-center gap-2"
          >
            <label className="flex items-center gap-2.5 px-3.5 py-2 flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#245C45] dark:text-[#789B83] shrink-0" />
              <span className="sr-only">Search by role, skill, or company</span>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Role, skill or company..."
                className="w-full bg-transparent text-sm sm:text-base text-[#244235] dark:text-[#F8FAF8] placeholder:text-[#6D8578] dark:placeholder:text-[#96ACA0] focus:outline-none"
              />
            </label>

            <span
              className="hidden md:block h-7 w-px bg-[#DDE6DD] dark:bg-[#35483E]"
              aria-hidden="true"
            />

            <label className="flex items-center gap-2.5 px-3.5 py-2 md:w-56 border-t md:border-t-0 border-[#E7EFE7] dark:border-[#35483E]">
              <MapPin className="w-4 h-4 text-[#245C45] dark:text-[#789B83] shrink-0" />
              <span className="sr-only">Location or Remote</span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location / Remote"
                className="w-full bg-transparent text-sm sm:text-base text-[#244235] dark:text-[#F8FAF8] placeholder:text-[#6D8578] dark:placeholder:text-[#96ACA0] focus:outline-none"
              />
            </label>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl md:rounded-full bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-sm sm:text-base font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Explore</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Right Hero Illustration — Student with Laptop (Homepage Hero ONLY) */}
        <div className="lg:col-span-5 flex justify-center lg:justify-end">
          <StudentLaptopIllustration className="w-full max-w-[440px] h-auto" />
        </div>
      </section>

      {/* QUICK FILTERS & POPULAR CATEGORIES ROW (Matches reference split layout) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-0 items-start">
        {/* Quick Filters */}
        <div className="lg:col-span-6 lg:pr-8 space-y-4">
          <div className="flex items-center gap-4">
            <h2 className="text-xl sm:text-2xl font-bold text-[#244235] dark:text-[#F8FAF8] whitespace-nowrap">
              Apna scene choose karo
            </h2>
            <span
              className="h-px flex-1 bg-[#D2DED3] dark:bg-[#35483E]"
              aria-hidden="true"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {QUICK_FILTERS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  className="group flex items-center gap-2.5 p-3.5 rounded-xl bg-[#E7EFE7] dark:bg-[#1D2B26] border border-transparent hover:border-[#789B83] dark:hover:border-[#789B83] transition-all"
                >
                  <Icon className="w-5 h-5 text-[#245C45] dark:text-[#789B83] shrink-0" />
                  <span className="text-xs sm:text-sm font-semibold text-[#244235] dark:text-[#F8FAF8] leading-tight">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Popular Categories */}
        <div className="lg:col-span-6 lg:pl-8 lg:border-l lg:border-[#D2DED3] dark:lg:border-[#35483E] space-y-4">
          <div className="flex items-center gap-4">
            <h2 className="text-xl sm:text-2xl font-bold text-[#244235] dark:text-[#F8FAF8] whitespace-nowrap">
              Kis field mein jaana hai?
            </h2>
            <span
              className="h-px flex-1 bg-[#D2DED3] dark:bg-[#35483E]"
              aria-hidden="true"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {POPULAR_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.label}
                  to={cat.to}
                  className="group flex flex-col items-center justify-center text-center gap-2 p-3.5 rounded-xl bg-[#E7EFE7] dark:bg-[#1D2B26] border border-transparent hover:border-[#789B83] dark:hover:border-[#789B83] transition-all"
                >
                  <Icon className="w-5 h-5 text-[#245C45] dark:text-[#789B83]" />
                  <span className="text-xs sm:text-sm font-semibold text-[#244235] dark:text-[#F8FAF8]">
                    {cat.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* FEATURED INTERNSHIPS */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1 min-w-[240px]">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#244235] dark:text-[#F8FAF8] whitespace-nowrap">
              Featured Internships
            </h2>
            <span
              className="hidden sm:block h-px flex-1 bg-[#D2DED3] dark:bg-[#35483E]"
              aria-hidden="true"
            />
          </div>
          <Link
            to="/internships"
            className="inline-flex items-center gap-1.5 text-sm sm:text-base font-semibold text-[#245C45] dark:text-[#B8C8BE] hover:underline whitespace-nowrap"
          >
            <span>View All Opportunities</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <p className="text-xs italic text-[#567063] dark:text-[#B8C8BE]">
          Fetched from Cloud Firestore · Listings marked <span className="not-italic font-semibold">Sample</span> are demonstration data, not verified live openings. Click any role to inspect eligibility, required skills, and ApplyBuddy AI insights.
        </p>

        {internshipsLoading ? (
          <div className="rounded-2xl bg-white dark:bg-[#263831] border border-[#E1E9E1] dark:border-[#35483E] py-12 flex flex-col items-center justify-center gap-3 text-[#496356] dark:text-[#B8C8BE]">
            <Loader2 className="w-6 h-6 animate-spin text-[#245C45] dark:text-[#789B83]" />
            <p className="text-sm italic">Loading featured internships from Firestore...</p>
          </div>
        ) : featuredInternships.length > 0 ? (
          <div className="space-y-4">
            {featuredInternships.map((internship) => (
              <InternshipCard key={internship.id} internship={internship} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-[#263831] border border-[#E1E9E1] dark:border-[#35483E] p-8 text-center space-y-3">
            <p className="text-base font-bold text-[#244235] dark:text-[#F8FAF8]">
              No published internships in Firestore yet
            </p>
            <p className="text-sm text-[#496356] dark:text-[#B8C8BE] max-w-md mx-auto">
              {isAdmin
                ? 'As a verified admin, you can populate the 12 clearly labelled sample listings right now or add custom listings in the Admin Portal.'
                : 'Sign in with a verified admin account to seed or publish internships.'}
            </p>
            {isAdmin && (
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleSeed}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[9px] bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] text-white dark:text-[#111C19] text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {seeding ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Database className="w-4 h-4" />
                  )}
                  <span>{seeding ? 'Seeding...' : 'Seed 12 Sample Internships'}</span>
                </button>
                <Link
                  to="/admin"
                  className="px-4 py-2.5 rounded-[9px] border border-[#B9CCBC] dark:border-[#35483E] text-sm font-semibold text-[#244235] dark:text-[#F8FAF8]"
                >
                  Open Admin Portal
                </Link>
              </div>
            )}
          </div>
        )}
      </section>

      {/* HOW IT WORKS STRIP (Vertical on mobile, horizontal editorial band on desktop) */}
      <section
        aria-label="How ApplyShapply Works"
        className="rounded-2xl bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#D4E2D5] dark:border-[#35483E] px-6 py-7 sm:px-8 sm:py-8"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-4">
            <h2 className="text-2xl sm:text-3xl font-bold italic text-[#244235] dark:text-[#F8FAF8] leading-snug">
              Teen steps. Bas itna sa scene!
            </h2>
            <p className="mt-1.5 text-sm text-[#496356] dark:text-[#B8C8BE]">
              From finding beginner-friendly listings to keeping your tracker tidy.
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-0">
            {HOW_IT_WORKS_STEPS.map((step, index) => (
              <div
                key={step.num}
                className={`flex items-start gap-3.5 ${
                  index > 0
                    ? 'md:pl-6 md:border-l md:border-[#C5D6C7] dark:md:border-[#35483E]'
                    : 'md:pr-4'
                } ${index === 1 ? 'md:pr-4' : ''}`}
              >
                <span className="w-9 h-9 rounded-full bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] flex items-center justify-center text-base font-bold shrink-0 tabular-nums">
                  {step.num}
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#244235] dark:text-[#F8FAF8]">
                    {step.title}
                  </h3>
                  <p className="mt-0.5 text-xs sm:text-sm text-[#496356] dark:text-[#B8C8BE] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* APPLYBUDDY DEMO ASSISTANT SECTION */}
      <ApplyBuddyPanel />

      {/* FINAL CTA SECTION */}
      <section className="rounded-2xl bg-[#245C45] dark:bg-[#263831] border border-[#1B4634] dark:border-[#35483E] px-6 py-10 sm:px-10 sm:py-12 text-center text-white">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#B9CCBC]">
          DHUNDHO · APPLY KARO · AAGE BADHO
        </p>
        <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-white max-w-2xl mx-auto">
          Ready to shortlist opportunities that actually fit your year?
        </h2>
        <p className="mt-3 text-sm sm:text-base italic text-[#DCE8DE] max-w-xl mx-auto">
          Filter transparently by academic year, work mode, and skills — then keep every
          application neatly tracked in one place.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
          <Link
            to="/internships"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-[10px] bg-white text-[#244235] hover:bg-[#E7EFE7] text-sm sm:text-base font-semibold transition-colors whitespace-nowrap"
          >
            <span>Explore Internships</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/tracker"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-[10px] border border-[#B9CCBC] text-white hover:bg-[#1D4B38] dark:hover:bg-[#1D2B26] text-sm sm:text-base font-semibold transition-colors whitespace-nowrap"
          >
            <span>Open Application Tracker</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
