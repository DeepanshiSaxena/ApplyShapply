import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/Illustrations';
import { useApp } from '../context/AppContext';
import { getFriendlyErrorMessage } from '../lib/firestoreError';

export function AuthPage() {
  const { user, authReady, profile, loginWithGoogle, showToast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const rawRedirect = searchParams.get('redirect');
  const safeRedirect =
    rawRedirect && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')
      ? rawRedirect
      : '/';

  useEffect(() => {
    if (!authReady || !user || signingIn) return;
    if (profile && !profile.profile_completed) {
      navigate('/profile/setup', { replace: true });
    } else if (profile?.profile_completed) {
      navigate(safeRedirect, { replace: true });
    }
  }, [authReady, user, profile, signingIn, navigate, safeRedirect]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const { isNewUser } = await loginWithGoogle();
      if (isNewUser) {
        showToast('Welcome to ApplyShapply! Let us complete your student profile.');
        navigate('/profile/setup', { replace: true });
      } else {
        showToast('Signed in with Google');
        navigate(safeRedirect, { replace: true });
      }
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed before completing Google authentication.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Your browser blocked the Google Sign-In popup. Please allow popups and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError('This domain is not yet authorized in Firebase Authentication settings.');
      } else {
        setAuthError(getFriendlyErrorMessage(err, 'Google Sign-In failed. Please try again.'));
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="max-w-lg mx-auto rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] shadow-[0_8px_30px_rgba(36,66,53,0.06)] p-7 sm:p-10 space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <BrandLogo className="h-11" />
          </div>
          <h1 className="text-3xl font-bold text-[#244235] dark:text-[#F8FAF8]">
            Welcome to ApplyShapply
          </h1>
          <p className="text-sm sm:text-base italic text-[#496356] dark:text-[#B8C8BE]">
            Sign in with your Google account to save internships, track applications, and get personalised ApplyBuddy AI insights across devices.
          </p>
        </div>

        {/* Google-Only Authentication Action (No email/password fields) */}
        <div className="space-y-3 pt-1">
          <button
            type="button"
            disabled={signingIn}
            onClick={handleGoogleSignIn}
            className="w-full inline-flex items-center justify-center gap-3 px-5 py-3.5 rounded-[10px] bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-base font-semibold transition-colors cursor-pointer shadow-sm disabled:opacity-60"
          >
            {signingIn ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                <span>Signing in with Google...</span>
              </>
            ) : (
              <>
                {/* Monochrome Google G icon — strictly zero yellow */}
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5 fill-current shrink-0"
                  aria-hidden="true"
                >
                  <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
                </svg>
                <span>Continue with Google</span>
              </>
            )}
          </button>

          <p className="text-xs text-center text-[#567063] dark:text-[#B8C8BE] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#245C45] dark:text-[#789B83]" />
            <span>Firebase Google Sign-In · No separate password required</span>
          </p>
        </div>

        {authError && (
          <div
            role="alert"
            className="rounded-xl bg-[#F4EAE8] dark:bg-[#2F1E1C] border border-[#7F2E27] p-4 flex items-start gap-2.5 text-xs sm:text-sm text-[#7F2E27] dark:text-[#F0C8C3]"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <p>{authError}</p>
          </div>
        )}

        <div className="pt-4 border-t border-[#E1EAE1] dark:border-[#35483E] text-center space-y-2">
          <p className="text-xs text-[#567063] dark:text-[#B8C8BE]">
            New to ApplyShapply? After Google Sign-In, you will complete a quick 30-second student profile so we can match opportunities to your year and skills.
          </p>
          <p className="text-xs text-[#567063] dark:text-[#B8C8BE] pt-1">
            By continuing, you agree to our{' '}
            <Link to="/terms" className="underline hover:text-[#245C45] dark:hover:text-[#F8FAF8]">
              Terms of Use
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="underline hover:text-[#245C45] dark:hover:text-[#F8FAF8]">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
