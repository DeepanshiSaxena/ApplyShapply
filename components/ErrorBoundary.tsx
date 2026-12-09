import React from 'react';
import { getFriendlyErrorMessage } from '../lib/firestoreError';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: getFriendlyErrorMessage(error, 'An unexpected error occurred.'),
    };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7F9F5] dark:bg-[#111C19] p-6">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#263831] border border-[#DCE6DC] dark:border-[#35483E] p-7 text-center space-y-4">
            <h1 className="text-2xl font-bold text-[#244235] dark:text-[#F8FAF8]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#496356] dark:text-[#B8C8BE]">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="px-5 py-2.5 rounded-[9px] bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] text-sm font-semibold cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
