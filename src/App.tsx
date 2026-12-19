import React, { Suspense, lazy } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { AnalyticsWidgets } from './components/AnalyticsWidgets';
import { DataIngestionPanel } from './components/DataIngestionPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { TabNavigation } from './components/TabNavigation';
import { YearReviewProvider, useYearReview } from './context/YearReviewContext';

const SynthesisPanel = lazy(() =>
  import('./components/SynthesisPanel').then((m) => ({ default: m.SynthesisPanel })),
);
const ReflectionChatPanel = lazy(() =>
  import('./components/ReflectionChatPanel').then((m) => ({ default: m.ReflectionChatPanel })),
);
const ActionPlanPanel = lazy(() =>
  import('./components/ActionPlanPanel').then((m) => ({ default: m.ActionPlanPanel })),
);
const ShareableStoryPanel = lazy(() =>
  import('./components/ShareableStoryPanel').then((m) => ({ default: m.ShareableStoryPanel })),
);
const ApiKeyModal = lazy(() =>
  import('./components/ApiKeyModal').then((m) => ({ default: m.ApiKeyModal })),
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal })),
);

const PanelFallback: React.FC = () => (
  <div
    role="status"
    aria-label="Loading workflow panel"
    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 animate-pulse space-y-3"
  >
    <div className="h-5 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
    <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
  </div>
);

const WorkspaceShell: React.FC = () => {
  const { activeTab, statusAnnouncement, errorBanner, clearErrorBanner, sources, report } = useYearReview();

  return (
    <div className="min-h-screen overflow-x-hidden flex flex-col lg:flex-row bg-[#e8f1f8] dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-orange-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <TabNavigation />

      <div className="flex-1 flex flex-col min-w-0">
        <Header />

        <main id="main-content" className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-5">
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

          <AnalyticsWidgets sources={sources} report={report} />

          <div role="tabpanel" id={`panel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
            {activeTab === 'ingest' && <DataIngestionPanel />}
            <Suspense fallback={<PanelFallback />}>
              {activeTab === 'insights' && <SynthesisPanel />}
              {activeTab === 'chat' && <ReflectionChatPanel />}
              {activeTab === 'plan' && <ActionPlanPanel />}
              {activeTab === 'story' && <ShareableStoryPanel />}
            </Suspense>
          </div>
        </main>

        <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950 py-3.5 text-center text-xs text-slate-600 dark:text-slate-400">
          Year-in-Review Analyst &bull; Client-side privacy filtering &bull; Evidence-grounded AI synthesis
        </footer>
      </div>

      <Suspense fallback={null}>
        <ApiKeyModal />
        <AuthModal />
      </Suspense>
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
