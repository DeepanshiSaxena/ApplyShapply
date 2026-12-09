import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Moon, Shield, Sun, User, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './Illustrations';

const NAV_ITEMS = [
  { to: '/internships', label: 'Find Internships' },
  { to: '/saved', label: 'Saved Roles' },
  { to: '/tracker', label: 'Tracker' },
];

export function Navbar() {
  const { theme, toggleTheme, user, isAdmin, savedRoles, applications } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-[#F7F9F5]/95 dark:bg-[#111C19]/95 backdrop-blur-md border-b border-[#E1EAE1] dark:border-[#263831]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Approved Brand Logo */}
        <Link
          to="/"
          className="inline-flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 rounded-lg"
          onClick={() => setMobileMenuOpen(false)}
        >
          <BrandLogo className="h-9 sm:h-10" />
        </Link>

        {/* Zone 2: Primary Nav Links (Desktop) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-8"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `py-1 text-base font-semibold whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  isActive
                    ? 'text-[#245C45] dark:text-[#F8FAF8] border-[#245C45] dark:border-[#789B83]'
                    : 'text-[#244235] dark:text-[#B8C8BE] border-transparent hover:text-[#245C45] dark:hover:text-[#F8FAF8]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `py-1 text-base font-semibold whitespace-nowrap shrink-0 transition-colors border-b-2 inline-flex items-center gap-1.5 ${
                  isActive
                    ? 'text-[#245C45] dark:text-[#F8FAF8] border-[#245C45] dark:border-[#789B83]'
                    : 'text-[#244235] dark:text-[#B8C8BE] border-transparent hover:text-[#245C45] dark:hover:text-[#F8FAF8]'
                }`
              }
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin</span>
            </NavLink>
          )}
        </nav>

        {/* Zone 3: Theme Toggle + Login / Profile */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            className="w-10 h-10 rounded-[10px] inline-flex items-center justify-center text-[#244235] dark:text-[#F8FAF8] hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26] transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5" />
            ) : (
              <Moon className="w-5 h-5" />
            )}
          </button>

          <span
            className="hidden sm:block h-5 w-px bg-[#C7D6C9] dark:bg-[#35483E]"
            aria-hidden="true"
          />

          {user ? (
            <Link
              to="/profile"
              aria-label="Open Profile Dashboard"
              title={user.displayName || user.email || 'Profile'}
              className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-[#E7EFE7] dark:bg-[#263831] border border-[#B9CCBC] dark:border-[#35483E] text-[#244235] dark:text-[#F8FAF8] hover:border-[#245C45] dark:hover:border-[#789B83] transition-colors max-w-[170px]"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Profile'}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover shrink-0"
                />
              ) : (
                <span className="w-7 h-7 rounded-full bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] flex items-center justify-center shrink-0">
                  <User className="w-3.5 h-3.5" />
                </span>
              )}
              <span className="text-xs font-semibold truncate">
                {user.displayName?.split(' ')[0] || 'Profile'}
              </span>
            </Link>
          ) : (
            <Link
              to="/auth"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-[9px] bg-[#245C45] hover:bg-[#1C4A37] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <User className="w-4 h-4" />
              <span>Sign In</span>
            </Link>
          )}

          {/* Mobile Hamburger Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden w-10 h-10 rounded-[10px] inline-flex items-center justify-center text-[#244235] dark:text-[#F8FAF8] hover:bg-[#E7EFE7] dark:hover:bg-[#1D2B26] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#DDE6DD] dark:border-[#35483E] bg-[#F7F9F5] dark:bg-[#111C19] px-4 py-4 space-y-2 shadow-lg">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between px-3.5 py-2.5 rounded-[10px] text-base font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#E7EFE7] dark:bg-[#1D2B26] text-[#245C45] dark:text-[#F8FAF8]'
                    : 'text-[#244235] dark:text-[#B8C8BE] hover:bg-[#E7EFE7]/60 dark:hover:bg-[#1D2B26]/60'
                }`
              }
            >
              <span>{item.label}</span>
              {user && item.to === '/saved' && (
                <span className="text-xs font-medium text-[#567063] dark:text-[#B8C8BE] tabular-nums">
                  {savedRoles.length}
                </span>
              )}
              {user && item.to === '/tracker' && (
                <span className="text-xs font-medium text-[#567063] dark:text-[#B8C8BE] tabular-nums">
                  {applications.length}
                </span>
              )}
            </NavLink>
          ))}

          {isAdmin && (
            <NavLink
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3.5 py-2.5 rounded-[10px] text-base font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#E7EFE7] dark:bg-[#1D2B26] text-[#245C45] dark:text-[#F8FAF8]'
                    : 'text-[#244235] dark:text-[#B8C8BE] hover:bg-[#E7EFE7]/60 dark:hover:bg-[#1D2B26]/60'
                }`
              }
            >
              <Shield className="w-4 h-4" />
              <span>Admin Console</span>
            </NavLink>
          )}

          <div className="pt-2 mt-2 border-t border-[#DDE6DD] dark:border-[#35483E] flex items-center gap-2">
            {user ? (
              <Link
                to="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center px-4 py-2.5 rounded-[9px] bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] text-sm font-medium"
              >
                My Profile ({user.displayName?.split(' ')[0] || 'Account'})
              </Link>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center px-4 py-2.5 rounded-[9px] bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] text-sm font-medium"
              >
                Continue with Google
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
