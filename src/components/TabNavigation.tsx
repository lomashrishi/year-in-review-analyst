import React, { useCallback, useMemo, useRef } from 'react';
import {
  BookOpen,
  CalendarCheck2,
  ChevronRight,
  FileUp,
  KeyRound,
  LogIn,
  MessageSquareText,
  Sparkles,
  User,
} from 'lucide-react';
import { useYearReview } from '../context/YearReviewContext';
import { AI_PROVIDER_CATALOG } from '../services/geminiService';
import type { ActiveTab } from '../types';

export const TabNavigation: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    sources,
    report,
    chatMessages,
    actionPlan,
    shareableStory,
    currentUser,
    setIsAuthModalOpen,
    setIsApiModalOpen,
    apiKey,
    aiProvider,
    useLocalPreview,
  } = useYearReview();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const providerRequiresKey = AI_PROVIDER_CATALOG[aiProvider].requiresKey;
  const isExternalReady = !useLocalPreview && (!providerRequiresKey || Boolean(apiKey.trim()));

  const tabs = useMemo<
    Array<{
      id: ActiveTab;
      step: number;
      label: string;
      badge?: string;
      icon: React.ReactNode;
    }>
  >(
    () => [
      {
        id: 'ingest',
        step: 1,
        label: 'Data Ingestion',
        badge: sources.length > 0 ? `${sources.length}` : undefined,
        icon: <FileUp className="h-4 w-4" aria-hidden="true" />,
      },
      {
        id: 'insights',
        step: 2,
        label: 'Evidence Synthesis',
        badge: report ? `${report.insights.length}` : undefined,
        icon: <Sparkles className="h-4 w-4" aria-hidden="true" />,
      },
      {
        id: 'chat',
        step: 3,
        label: 'Ask & Challenge',
        badge: chatMessages.length > 0 ? `${chatMessages.length}` : undefined,
        icon: <MessageSquareText className="h-4 w-4" aria-hidden="true" />,
      },
      {
        id: 'plan',
        step: 4,
        label: 'Next-Year Plan',
        badge: actionPlan ? 'Q1–Q4' : undefined,
        icon: <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />,
      },
      {
        id: 'story',
        step: 5,
        label: 'Shareable Story',
        badge: shareableStory.redactedCount > 0 ? `${shareableStory.redactedCount}` : undefined,
        icon: <BookOpen className="h-4 w-4" aria-hidden="true" />,
      },
    ],
    [sources.length, report, chatMessages.length, actionPlan, shareableStory.redactedCount],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      let nextIdx: number | null = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (index + 1) % tabs.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (index - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;

      if (nextIdx !== null) {
        e.preventDefault();
        const target = tabs[nextIdx];
        setActiveTab(target.id);
        tabRefs.current[nextIdx]?.focus();
      }
    },
    [tabs, setActiveTab],
  );

  return (
    <aside
      aria-label="Workspace navigation sidebar"
      className="no-print w-full lg:w-64 shrink-0 bg-[#263238] text-slate-100 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800 lg:sticky lg:top-0 lg:h-screen"
    >
      <div>
        {/* User Avatar Header inside Dark Charcoal Sidebar (compact on mobile, full on desktop) */}
        <div className="px-4 py-3 lg:p-5 border-b border-slate-700/70 flex lg:flex-col items-center justify-between lg:justify-center gap-3 text-left lg:text-center">
          <div className="flex lg:flex-col items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsAuthModalOpen(true)}
              aria-label="Open workspace account profile"
              className="flex h-10 w-10 lg:h-14 lg:w-14 shrink-0 items-center justify-center rounded-full bg-orange-600 text-white shadow-md ring-2 lg:ring-4 ring-orange-600/25 hover:bg-orange-500 transition"
            >
              <User className="h-5 w-5 lg:h-7 lg:w-7" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-xs sm:text-sm font-bold text-white">
                @{currentUser ? currentUser.name.replace(/\s+/g, '_') : 'Guest_Analyst'}
              </p>
              <p className="truncate text-[11px] text-slate-300">
                {currentUser ? currentUser.email : 'Click avatar to Sign In'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsApiModalOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1.5 text-[11px] font-semibold text-slate-100"
          >
            <KeyRound className="h-3 w-3 text-amber-400" aria-hidden="true" />
            <span>{isExternalReady ? aiProvider.toUpperCase() : 'Preview'}</span>
          </button>
        </div>

        {/* Responsive Stepper Navigation: wraps cleanly on mobile, full-width rows on desktop */}
        <nav aria-label="Year-in-Review workflows" className="p-2 lg:p-0 lg:py-2">
          <div
            role="tablist"
            aria-label="Workflow steps"
            aria-orientation="vertical"
            className="flex flex-wrap lg:flex-col gap-1.5 lg:gap-0"
          >
            {tabs.map((tab, index) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`tab-${tab.id}`}
                  type="button"
                  role="tab"
                  tabIndex={isActive ? 0 : -1}
                  aria-selected={isActive}
                  aria-controls={`panel-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  className={`inline-flex lg:flex items-center justify-between gap-2 rounded-lg lg:rounded-none px-3 py-2 lg:px-4 lg:py-3 text-xs sm:text-sm font-semibold lg:border-b lg:border-slate-700/40 transition ${
                    isActive
                      ? 'bg-orange-700 text-white shadow-inner'
                      : 'bg-slate-800/50 lg:bg-transparent text-slate-200 hover:bg-slate-800/80'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {tab.icon}
                    <span className="truncate">{tab.label}</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {tab.badge && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          isActive ? 'bg-white/25 text-white' : 'bg-slate-700 text-slate-100'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                    <ChevronRight className="h-3.5 w-3.5 opacity-80 hidden lg:inline" aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Sidebar Bottom Quick Actions */}
      <div className="hidden lg:block p-4 border-t border-slate-700/70 space-y-2">
        <button
          type="button"
          onClick={() => setIsApiModalOpen(true)}
          className="w-full flex items-center justify-between rounded-lg bg-slate-800/90 hover:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100 transition"
        >
          <span className="inline-flex items-center gap-2">
            <KeyRound className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            <span>{isExternalReady ? `${aiProvider.toUpperCase()} Model Active` : 'Local Preview Mode'}</span>
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setIsAuthModalOpen(true)}
          className="w-full flex items-center justify-between rounded-lg bg-slate-800/90 hover:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100 transition"
        >
          <span className="inline-flex items-center gap-2">
            <LogIn className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
            <span>{currentUser ? 'Switch / Sign Out' : 'Sign In / Register'}</span>
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
};
