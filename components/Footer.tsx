import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './Illustrations';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-[#DDE6DD] dark:border-[#263831] bg-[#E7EFE7]/65 dark:bg-[#1D2B26]/70">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[#D1DFD2] dark:border-[#35483E]">
          <div className="md:col-span-5 space-y-3">
            <Link to="/" className="inline-block">
              <BrandLogo className="h-10" />
            </Link>
            <p className="text-sm text-[#496356] dark:text-[#B8C8BE] max-w-sm leading-relaxed">
              A student-friendly internship discovery and personal application tracker built to
              make early-career search clearer. ApplyShapply supports discovery and
              organisation; it does not promise or guarantee selection.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-sm font-bold text-[#244235] dark:text-[#F8FAF8]">
              Explore
            </h3>
            <ul className="space-y-2 text-sm text-[#496356] dark:text-[#B8C8BE]">
              <li>
                <Link to="/internships" className="hover:text-[#245C45] dark:hover:text-[#F8FAF8] transition-colors">
                  Find Internships
                </Link>
              </li>
              <li>
                <Link to="/saved" className="hover:text-[#245C45] dark:hover:text-[#F8FAF8] transition-colors">
                  Saved Roles
                </Link>
              </li>
              <li>
                <Link to="/tracker" className="hover:text-[#245C45] dark:hover:text-[#F8FAF8] transition-colors">
                  Application Tracker
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[#244235] dark:text-[#F8FAF8]">
              Account & Policies
            </h3>
            <ul className="space-y-2 text-sm text-[#496356] dark:text-[#B8C8BE]">
              <li>
                <Link to="/auth" className="hover:text-[#245C45] dark:hover:text-[#F8FAF8] transition-colors">
                  Google Sign-In
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-[#245C45] dark:hover:text-[#F8FAF8] transition-colors">
                  Student Profile Dashboard
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-[#245C45] dark:hover:text-[#F8FAF8] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-[#245C45] dark:hover:text-[#F8FAF8] transition-colors">
                  Terms of Use
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#567063] dark:text-[#B8C8BE]">
          <p>© {new Date().getFullYear()} ApplyShapply. Dhundho. Apply karo. Aage badho.</p>
          <p>Powered by Firebase Authentication, Cloud Firestore &amp; ApplyBuddy AI.</p>
        </div>
      </div>
    </footer>
  );
}
