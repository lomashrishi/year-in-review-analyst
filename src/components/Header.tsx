import React from 'react';
import { KeyRound, LogIn, Moon, ShieldCheck, Sparkles, Sun, Trash2, UserCheck } from 'lucide-react';
import { useYearReview } from '../context/YearReviewContext';

export const Header: React.FC = () => {
  const {
    theme,
    toggleTheme,
    apiKey,
    useLocalPreview,
    setIsApiModalOpen,
    currentUser,
    setIsAuthModalOpen,
    clearAllData,
    sources,
    report,
  } = useYearReview();

  const isGeminiReady = Boolean(apiKey.trim()) && !useLocalPreview;

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md shadow-sm">
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-orange-500 via-indigo-500 to-emerald-500"
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 via-indigo-600 to-emerald-600 text-white shadow-md shadow-indigo-600/25">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                Year-in-Review Analyst
              </h1>
              <span className="hidden sm:inline-flex items-center rounded-full bg-gradient-to-r from-orange-500/15 to-emerald-500/15 border border-orange-400/40 dark:border-orange-500/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-800 dark:text-orange-200">
                Build with AI
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Honest AI Reflection &bull; Privacy-Verified Storyteller</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            aria-label={currentUser ? `Workspace account: ${currentUser.name}` : 'Sign in or switch workspace account'}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              currentUser && !currentUser.isDemo
                ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/70 text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/70'
                : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            {currentUser ? (
              <>
                <UserCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>{currentUser.name}</span>
              </>
            ) : (
              <>
                <LogIn className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span>Sign In</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsApiModalOpen(true)}
            aria-label="Configure Gemini API key or preview mode"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              isGeminiReady
                ? 'border-emerald-600/40 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60'
                : 'border-amber-600/40 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/60'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isGeminiReady ? 'Gemini API Active' : 'Local Preview Mode'}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>

          {(sources.length > 0 || report) && (
            <button
              type="button"
              onClick={clearAllData}
              aria-label="Clear all uploaded data and generated insights"
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 px-3 py-1.5 text-xs font-semibold text-rose-800 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear All Data</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
