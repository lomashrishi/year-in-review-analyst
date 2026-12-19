import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck2,
  Code2,
  FileSearch,
  MessageSquareText,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useYearReview } from '../context/YearReviewContext';
import type { EvidenceCitation, InsightCategory } from '../types';
import { wrapPromptData } from '../utils/sanitizer';
import { EvidenceModal } from './EvidenceModal';
import { InsightCard } from './InsightCard';

export const SynthesisPanel: React.FC = () => {
  const {
    sources,
    report,
    isSynthesizing,
    runSynthesis,
    toggleInsightPrivacy,
    challengeInsight,
    challengingInsightId,
    runActionPlanGeneration,
    isPlanLoading,
    setActiveTab,
  } = useYearReview();

  const [filterCategory, setFilterCategory] = useState<'all' | InsightCategory>('all');
  const [selectedCitation, setSelectedCitation] = useState<EvidenceCitation | null>(null);
  const [showPromptInspector, setShowPromptInspector] = useState(false);

  const inspectedPromptPayload = useMemo(
    () => (showPromptInspector ? wrapPromptData(sources) : ''),
    [showPromptInspector, sources],
  );

  const categoryCounts = useMemo(() => {
    const counts = { pattern: 0, turning_point: 0, blind_spot: 0 };
    if (!report) return counts;
    for (const item of report.insights) {
      counts[item.category] += 1;
    }
    return counts;
  }, [report]);

  const filteredInsights = useMemo(() => {
    if (!report) return [];
    if (filterCategory === 'all') return report.insights;
    return report.insights.filter((i) => i.category === filterCategory);
  }, [report, filterCategory]);

  if (isSynthesizing) {
    return (
      <section aria-label="Synthesizing insights" className="space-y-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 animate-pulse space-y-4">
          <div className="h-6 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 animate-pulse space-y-3"
            >
              <div className="h-5 w-1/4 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-16 w-full rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!report) {
    return (
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
        <FileSearch className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">No Synthesis Report Yet</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto">
          {sources.length > 0
            ? `You have ${sources.length} source(s) ready. Run AI Synthesis to uncover evidence-backed patterns, turning points, and blind spots.`
            : 'Load the sample dataset or upload your own year records in Step 1 first.'}
        </p>
        <div className="flex justify-center gap-3">
          {sources.length > 0 ? (
            <button
              type="button"
              onClick={runSynthesis}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white transition"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Run AI Synthesis</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('ingest')}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Go to Data Ingestion
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="synthesis-heading" className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 px-2.5 py-0.5 text-xs font-bold">
                {report.yearLabel} Synthesis
              </span>
              <span className="rounded-full bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200 px-2.5 py-0.5 text-xs font-semibold">
                Engine: {report.mode === 'gemini' ? 'Gemini Structured JSON' : 'Deterministic Local Preview'}
              </span>
            </div>
            <h2 id="synthesis-heading" className="text-xl font-bold text-slate-900 dark:text-white">
              Honest Executive Reflection
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {report.executiveHonestSummary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={runSynthesis}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 transition"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Re-Synthesize</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 transition"
            >
              <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ask Questions</span>
            </button>
            <button
              type="button"
              onClick={runActionPlanGeneration}
              disabled={isPlanLoading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white shadow-sm transition"
            >
              <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
              <span>{isPlanLoading ? 'Planning...' : 'Generate Next-Year Plan'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('story')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/50 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition"
            >
              <span>Story</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-expanded={showPromptInspector}
              onClick={() => setShowPromptInspector((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 transition"
            >
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showPromptInspector ? 'Hide Prompt & JSON' : 'Inspect Prompt & JSON'}</span>
            </button>
          </div>
        </div>

        {showPromptInspector && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Sanitized Prompt Input (&lt;user_data&gt; XML)
              </p>
              <pre className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 text-[11px] font-mono text-slate-800 dark:text-slate-200 max-h-56 overflow-auto whitespace-pre-wrap">
                {inspectedPromptPayload}
              </pre>
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Validated Structured JSON Output
              </p>
              <pre className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 text-[11px] font-mono text-emerald-900 dark:text-emerald-200 max-h-56 overflow-auto whitespace-pre-wrap">
                {JSON.stringify(
                  {
                    yearLabel: report.yearLabel,
                    mode: report.mode,
                    executiveHonestSummary: report.executiveHonestSummary,
                    insights: report.insights.map((i) => ({
                      category: i.category,
                      title: i.title,
                      confidence: i.confidence,
                      evidenceCount: i.evidence.length,
                    })),
                    evidenceGaps: report.evidenceGaps,
                  },
                  null,
                  2,
                )}
              </pre>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          {report.coverageByQuarter.map((q) => (
            <div
              key={q.quarter}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-3 flex items-center justify-between"
            >
              <div>
                <span className="block text-xs font-bold text-slate-900 dark:text-white">{q.quarter} Coverage</span>
                <span className="text-xs text-slate-600 dark:text-slate-400">{q.recordCount} record(s)</span>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${
                  q.status === 'strong'
                    ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300'
                    : q.status === 'partial'
                    ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
                    : 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-300'
                }`}
              >
                {q.status}
              </span>
            </div>
          ))}
        </div>

        {report.evidenceGaps.length > 0 && (
          <div
            role="region"
            aria-label="Honesty guardrail: identified evidence gaps"
            className="rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 p-4 space-y-2"
          >
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold text-xs uppercase tracking-wide">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Honesty Guardrail — Known Data Gaps &amp; Limits</span>
            </div>
            <ul className="space-y-1 text-xs text-amber-900 dark:text-amber-100 list-disc pl-5">
              {report.evidenceGaps.map((gap, idx) => (
                <li key={idx}>
                  <strong>{gap.area}</strong>
                  {gap.timePeriod ? ` (${gap.timePeriod})` : ''}: {gap.reason}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter insights by category">
        {(
          [
            { id: 'all', label: `All Insights (${report.insights.length})` },
            { id: 'pattern', label: `Patterns (${categoryCounts.pattern})` },
            { id: 'turning_point', label: `Turning Points (${categoryCounts.turning_point})` },
            { id: 'blind_spot', label: `Blind Spots (${categoryCounts.blind_spot})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterCategory(tab.id)}
            aria-pressed={filterCategory === tab.id}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              filterCategory === tab.id
                ? 'bg-emerald-600 text-white'
                : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filteredInsights.map((insight) => (
          <InsightCard
            key={insight.id}
            insight={insight}
            isChallenging={challengingInsightId === insight.id}
            onTogglePrivacy={toggleInsightPrivacy}
            onSelectCitation={setSelectedCitation}
            onChallengeSubmit={challengeInsight}
          />
        ))}
      </div>

      <EvidenceModal
        citation={selectedCitation}
        sources={sources}
        onClose={() => setSelectedCitation(null)}
      />
    </section>
  );
};
