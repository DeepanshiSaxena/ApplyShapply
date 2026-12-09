import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export function ProtectedRoute({
  children,
  requireAdmin = false,
}: ProtectedRouteProps) {
  const { user, authReady, isAdmin } = useApp();
  const location = useLocation();

  if (!authReady) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-20 flex flex-col items-center justify-center gap-3 text-[#496356] dark:text-[#B8C8BE]">
        <Loader2 className="w-6 h-6 animate-spin text-[#245C45] dark:text-[#789B83]" />
        <p className="text-sm italic">Checking your Google session...</p>
      </div>
    );
  }

  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/auth?redirect=${redirect}`} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-16 text-center space-y-3">
        <h1 className="text-3xl font-bold text-[#244235] dark:text-[#F8FAF8]">
          Admin access required
        </h1>
        <p className="text-sm text-[#496356] dark:text-[#B8C8BE]">
          Your account ({user.email}) does not have verified administrator privileges to manage official internship listings.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
