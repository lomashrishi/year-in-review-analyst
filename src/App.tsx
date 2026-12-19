import React from 'react';
import { AlertCircle, X } from 'lucide-react';
import { ActionPlanPanel } from './components/ActionPlanPanel';
import { ApiKeyModal } from './components/ApiKeyModal';
import { DataIngestionPanel } from './components/DataIngestionPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { ReflectionChatPanel } from './components/ReflectionChatPanel';
import { ShareableStoryPanel } from './components/ShareableStoryPanel';
import { SynthesisPanel } from './components/SynthesisPanel';
import { TabNavigation } from './components/TabNavigation';
import { YearReviewProvider, useYearReview } from './context/YearReviewContext';

const WorkspaceShell: React.FC = () => {
  const { activeTab, statusAnnouncement, errorBanner, clearErrorBanner } = useYearReview();

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-emerald-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <Header />
      <TabNavigation />

      <main id="main-content" className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {/* Live polite announcer for WCAG 2.1 AA async updates */}
        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {statusAnnouncement}
        </div>

        {errorBanner && (
          <div
            role="status"
            className="no-print flex items-start justify-between gap-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-4 py-3 text-xs sm:text-sm text-amber-950 dark:text-amber-100"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" aria-hidden="true" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={clearErrorBanner}
              aria-label="Dismiss notification"
              className="rounded p-1 hover:bg-amber-200/60 dark:hover:bg-amber-900/60"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {activeTab === 'ingest' && <DataIngestionPanel />}
        {activeTab === 'insights' && <SynthesisPanel />}
        {activeTab === 'chat' && <ReflectionChatPanel />}
        {activeTab === 'plan' && <ActionPlanPanel />}
        {activeTab === 'story' && <ShareableStoryPanel />}
      </main>

      <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-4 text-center text-xs text-slate-600 dark:text-slate-400">
        Year-in-Review Analyst &bull; Client-side privacy filtering &bull; Evidence-grounded AI synthesis
      </footer>

      <ApiKeyModal />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <YearReviewProvider>
        <WorkspaceShell />
      </YearReviewProvider>
    </ErrorBoundary>
  );
};

export default App;
