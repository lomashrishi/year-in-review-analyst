import React, { useCallback, useMemo, useRef } from 'react';
import { BookOpen, CalendarCheck2, FileUp, MessageSquareText, Sparkles } from 'lucide-react';
import { useYearReview } from '../context/YearReviewContext';
import type { ActiveTab } from '../types';

export const TabNavigation: React.FC = () => {
  const { activeTab, setActiveTab, sources, report, chatMessages, actionPlan, shareableStory } = useYearReview();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const tabs = useMemo<
    Array<{
      id: ActiveTab;
      label: string;
      badge?: string;
      icon: React.ReactNode;
    }>
  >(
    () => [
      {
        id: 'ingest',
        label: '1. Data Ingestion',
        badge: sources.length > 0 ? `${sources.length}` : undefined,
        icon: <FileUp className="h-4 w-4" aria-hidden="true" />,
      },
      {
        id: 'insights',
        label: '2. Evidence Synthesis',
        badge: report ? `${report.insights.length}` : undefined,
        icon: <Sparkles className="h-4 w-4" aria-hidden="true" />,
      },
      {
        id: 'chat',
        label: '3. Ask & Challenge',
        badge: chatMessages.length > 0 ? `${chatMessages.length}` : undefined,
        icon: <MessageSquareText className="h-4 w-4" aria-hidden="true" />,
      },
      {
        id: 'plan',
        label: '4. Next-Year Plan',
        badge: actionPlan ? 'Q1–Q4' : undefined,
        icon: <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />,
      },
      {
        id: 'story',
        label: '5. Shareable Story',
        badge: shareableStory.redactedCount > 0 ? `${shareableStory.redactedCount} hidden` : undefined,
        icon: <BookOpen className="h-4 w-4" aria-hidden="true" />,
      },
    ],
    [sources.length, report, chatMessages.length, actionPlan, shareableStory.redactedCount],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      let nextIdx: number | null = null;
      if (e.key === 'ArrowRight') nextIdx = (index + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (index - 1 + tabs.length) % tabs.length;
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
    <nav
      aria-label="Year-in-Review workflows"
      className="no-print border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div role="tablist" aria-label="Workflow steps" className="flex overflow-x-auto gap-1.5 py-2.5">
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
                className={`shrink-0 inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
