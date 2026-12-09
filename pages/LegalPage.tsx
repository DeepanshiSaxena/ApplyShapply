import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function LegalPage({ type }: { type: 'privacy' | 'terms' }) {
  const isPrivacy = type === 'privacy';

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 pt-8 pb-12 space-y-6">
      <Link
        to="/profile"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#496356] dark:text-[#B8C8BE] hover:text-[#245C45] dark:hover:text-[#F8FAF8]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Profile</span>
      </Link>

      <article className="rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] p-6 sm:p-10 space-y-5">
        <div className="space-y-1.5 border-b border-[#E7EFE7] dark:border-[#35483E] pb-4">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#245C45] dark:text-[#789B83]">
            APPLYSHAPPLY POLICIES
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#244235] dark:text-[#F8FAF8]">
            {isPrivacy ? 'Privacy Policy' : 'Terms of Use'}
          </h1>
        </div>

        {isPrivacy ? (
          <div className="space-y-4 text-sm sm:text-base text-[#355245] dark:text-[#D5E3D9] leading-relaxed">
            <p>
              ApplyShapply collects only the minimum student information required to personalise
              internship discovery and maintain your personal shortlist and application tracker:
              your Google display details (name, email, and profile photo), academic year, course,
              optional college, skills, and interests.
            </p>
            <h2 className="text-xl font-bold text-[#244235] dark:text-[#F8FAF8] pt-2">
              Cloud Storage &amp; Deletion
            </h2>
            <p>
              Your student profile, saved roles, and application tracker entries are stored
              privately in Cloud Firestore under your authenticated Firebase user ID, protected by
              strict user-scoped security rules. Your light/dark theme preference is kept locally
              in your browser. You can permanently erase all of your stored Firestore records at
              any time via the Delete Account Data button on your Profile Dashboard.
            </p>
            <h2 className="text-xl font-bold text-[#244235] dark:text-[#F8FAF8] pt-2">
              Data Ownership
            </h2>
            <p>
              Saved roles and application tracker records belong privately to the student account
              that created them. ApplyShapply never shares your private application tracker with
              employers.
            </p>
          </div>
        ) : (
          <div className="space-y-4 text-sm sm:text-base text-[#355245] dark:text-[#D5E3D9] leading-relaxed">
            <p>
              ApplyShapply is a discovery and personal organisation platform for students exploring
              internship opportunities.
            </p>
            <h2 className="text-xl font-bold text-[#244235] dark:text-[#F8FAF8] pt-2">
              External Listings &amp; No Guarantees
            </h2>
            <p>
              ApplyShapply links out to original external source URLs and does not own or control
              third-party employer recruitment portals. ApplyShapply does not submit applications on
              your behalf and never promises or guarantees interviews, shortlisting, or selection.
            </p>
            <h2 className="text-xl font-bold text-[#244235] dark:text-[#F8FAF8] pt-2">
              ApplyBuddy AI Assistant
            </h2>
            <p>
              ApplyBuddy AI uses Google Gemini on our secure server-side backend to explain
              internship details, compare your saved profile skills against role requirements, and
              suggest interview preparation topics. Always verify eligibility, stipends, and
              deadlines directly on the original employer source page.
            </p>
          </div>
        )}
      </article>
    </div>
  );
}
