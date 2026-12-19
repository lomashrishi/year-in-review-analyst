import React, { useState } from 'react';
import { KeyRound, LogIn, Moon, Search, Sparkles, Sun, Trash2, UserCheck } from 'lucide-react';
import { useYearReview } from '../context/YearReviewContext';
import { AI_PROVIDER_CATALOG } from '../services/geminiService';

export const Header: React.FC = () => {
  const {
    theme,
    toggleTheme,
    apiKey,
    aiProvider,
    useLocalPreview,
    setIsApiModalOpen,
    currentUser,
    setIsAuthModalOpen,
    clearAllData,
    sources,
    report,
    sendChatQuestion,
    setActiveTab,
  } = useYearReview();

  const [quickQuery, setQuickQuery] = useState('');
  const providerRequiresKey = AI_PROVIDER_CATALOG[aiProvider].requiresKey;
  const isExternalReady = !useLocalPreview && (!providerRequiresKey || Boolean(apiKey.trim()));

  const handleQuickSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickQuery.trim();
    if (!q) return;
    setQuickQuery('');
    setActiveTab('chat');
    await sendChatQuestion(q);
  };

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
      {/* Google 4-color Material accent bar */}
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-[#1a73e8] via-[#d93025] via-[#f9ab00] to-[#1e8e3e]"
      />
      <div className="px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1a73e8] text-white shadow-sm">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Year-in-Review Analyst
              </h1>
              <span className="hidden sm:inline-flex items-center rounded-full bg-blue-50 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-800 dark:text-blue-200">
                Build with AI
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 hidden sm:block">
              Material Reflection Studio &bull; Evidence-Grounded &amp; Privacy-Safe
            </p>
          </div>
        </div>

        {/* Material Outlined Pill Search / Ask Bar */}
        <form onSubmit={handleQuickSearch} className="flex-1 max-w-md hidden md:flex items-center">
          <label htmlFor="top-quick-ask" className="sr-only">
            Ask anything about your year
          </label>
          <div className="relative w-full">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 dark:text-slate-400"
              aria-hidden="true"
            />
            <input
              id="top-quick-ask"
              type="text"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Ask anything about your year (Enter)..."
              className="w-full rounded-full border border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-950 pl-10 pr-4 py-1.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder-slate-500 dark:placeholder-slate-400 focus:bg-white dark:focus:bg-slate-950 focus:border-[#1a73e8]"
            />
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsApiModalOpen(true)}
            aria-label="Configure AI provider, free models, or preview mode"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              isExternalReady
                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100'
                : 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200 hover:bg-blue-100'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isExternalReady ? `${aiProvider.toUpperCase()} Active` : 'Local Preview'}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 transition"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-slate-700" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>

          {(sources.length > 0 || report) && (
            <button
              type="button"
              onClick={clearAllData}
              aria-label="Clear all uploaded data and generated insights"
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 px-3 py-1.5 text-xs font-semibold text-rose-800 dark:text-rose-200 transition"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            aria-label={currentUser ? `Workspace account: ${currentUser.name}` : 'Sign in or switch account'}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition"
          >
            {currentUser ? (
              <>
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{currentUser.name}</span>
              </>
            ) : (
              <>
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign In</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
