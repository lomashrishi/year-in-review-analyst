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
    <header className="no-print sticky top-0 z-30 bg-orange-700 text-white shadow-md">
      <div className="px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
              Year-in-Review Analyst
            </h1>
            <p className="text-[11px] text-orange-100 hidden sm:block">
              Evidence-Grounded GenAI Reflection &amp; Privacy-Safe Studio
            </p>
          </div>
        </div>

        {/* Vibrant Top Search / Ask Bar */}
        <form onSubmit={handleQuickSearch} className="flex-1 max-w-md hidden md:flex items-center">
          <label htmlFor="top-quick-ask" className="sr-only">
            Ask anything about your year
          </label>
          <div className="relative w-full">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-orange-100"
              aria-hidden="true"
            />
            <input
              id="top-quick-ask"
              type="text"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Ask anything about your year (press Enter)..."
              className="w-full rounded-full border border-white/40 bg-white/10 pl-9 pr-4 py-1.5 text-xs sm:text-sm text-white placeholder-orange-100 focus:bg-white/20 focus:border-white"
            />
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsApiModalOpen(true)}
            aria-label="Configure Gemini API key or preview mode"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-semibold text-white transition"
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isExternalReady ? `${aiProvider.toUpperCase()} Active` : 'Local Preview'}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-semibold text-white transition"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>

          {(sources.length > 0 || report) && (
            <button
              type="button"
              onClick={clearAllData}
              aria-label="Clear all uploaded data and generated insights"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-slate-900/40 hover:bg-slate-900/60 px-3 py-1.5 text-xs font-semibold text-white transition"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            aria-label={currentUser ? `Workspace account: ${currentUser.name}` : 'Sign in or switch account'}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 hover:bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition"
          >
            {currentUser ? (
              <>
                <UserCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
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
