import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Compass,
  EyeOff,
  FileSearch,
  Lock,
  MessageSquareText,
  MessageSquareWarning,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Unlock,
} from 'lucide-react';
import { useYearReview } from '../context/YearReviewContext';
import type { EvidenceCitation, InsightCategory, InsightItem } from '../types';
import { EvidenceModal } from './EvidenceModal';

const CATEGORY_BADGE: Record<InsightCategory, { label: string; classes: string; icon: React.ReactNode }> = {
  pattern: {
    label: 'Pattern',
    classes: 'bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950/70 dark:text-sky-200 dark:border-sky-800',
    icon: <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  turning_point: {
    label: 'Turning Point',
    classes:
      'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-800',
    icon: <Compass className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  blind_spot: {
    label: 'Blind Spot',
    classes:
      'bg-violet-100 text-violet-900 border-violet-300 dark:bg-violet-950/70 dark:text-violet-200 dark:border-violet-800',
    icon: <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />,
  },
};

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
  const [openChallengeId, setOpenChallengeId] = useState<string | null>(null);
  const [challengeInput, setChallengeInput] = useState('');
  const [selectedCitation, setSelectedCitation] = useState<EvidenceCitation | null>(null);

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

  const submitChallenge = async (insight: InsightItem) => {
    if (!challengeInput.trim()) return;
    await challengeInsight(insight.id, challengeInput);
    setChallengeInput('');
    setOpenChallengeId(null);
  };

  return (
    <section aria-labelledby="synthesis-heading" className="space-y-6">
      {/* Executive Summary & Coverage */}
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
          </div>
        </div>

        {/* Quarterly Evidence Coverage */}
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

        {/* Explicit Evidence Gaps Box */}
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

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter insights by category">
        {(
          [
            { id: 'all', label: `All Insights (${report.insights.length})` },
            {
              id: 'pattern',
              label: `Patterns (${report.insights.filter((i) => i.category === 'pattern').length})`,
            },
            {
              id: 'turning_point',
              label: `Turning Points (${report.insights.filter((i) => i.category === 'turning_point').length})`,
            },
            {
              id: 'blind_spot',
              label: `Blind Spots (${report.insights.filter((i) => i.category === 'blind_spot').length})`,
            },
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

      {/* Insight Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filteredInsights.map((insight) => {
          const cat = CATEGORY_BADGE[insight.category];
          const isInsufficient = insight.confidence === 'insufficient';
          const isChallengingThis = challengingInsightId === insight.id;
          const isFormOpen = openChallengeId === insight.id;

          return (
            <article
              key={insight.id}
              className={`rounded-2xl border p-5 shadow-sm flex flex-col justify-between space-y-4 transition ${
                insight.isPrivate
                  ? 'border-amber-500/50 bg-amber-50/40 dark:bg-amber-950/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${cat.classes}`}
                    >
                      {cat.icon}
                      <span>{cat.label}</span>
                    </span>

                    {isInsufficient ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-400 bg-rose-100 text-rose-900 dark:border-rose-700 dark:bg-rose-950/80 dark:text-rose-200 px-2.5 py-0.5 text-xs font-bold">
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Insufficient Evidence</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        <span className="capitalize">{insight.confidence} confidence</span>
                      </span>
                    )}

                    {insight.revisedByUserChallenge && (
                      <span className="rounded-full bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200 border border-indigo-300 dark:border-indigo-800 px-2.5 py-0.5 text-xs font-semibold">
                        User-Refined
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={insight.isPrivate}
                    aria-label={`Mark insight "${insight.title}" as private`}
                    onClick={() => toggleInsightPrivacy(insight.id)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                      insight.isPrivate
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {insight.isPrivate ? (
                      <>
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        <span>Private</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="h-3 w-3" aria-hidden="true" />
                        <span>Mark Private</span>
                      </>
                    )}
                  </button>
                </div>

                <h3 className="text-base font-bold text-slate-900 dark:text-white">{insight.title}</h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{insight.summary}</p>

                {isInsufficient && insight.insufficientReason && (
                  <div className="rounded-lg border border-rose-300 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-900 dark:text-rose-200 flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <strong>Limitation Admission:</strong> {insight.insufficientReason}
                    </div>
                  </div>
                )}

                {/* Grounded Evidence Citations */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Grounded Evidence ({insight.evidence.length})
                  </p>
                  {insight.evidence.length === 0 ? (
                    <p className="text-xs italic text-slate-500 dark:text-slate-400">
                      No supporting quotes found in uploaded sources.
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {insight.evidence.map((ev, idx) => (
                        <li key={idx} className="text-xs text-slate-700 dark:text-slate-300">
                          <button
                            type="button"
                            onClick={() => setSelectedCitation(ev)}
                            aria-label={`Inspect source snippet from ${ev.sourceName} on ${ev.date}`}
                            className="text-left hover:bg-emerald-500/10 rounded px-1.5 py-1 -mx-1.5 transition w-full"
                          >
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400 underline decoration-emerald-500/40 underline-offset-2">
                              {ev.sourceName}
                            </span>{' '}
                            <span className="text-slate-500 dark:text-slate-400">({ev.date})</span>: &ldquo;
                            {ev.quote}&rdquo;
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Challenge Audit History */}
                {insight.challengedHistory.length > 0 && (
                  <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/70 dark:bg-indigo-950/30 p-3 space-y-1.5 text-xs">
                    <p className="font-bold text-indigo-900 dark:text-indigo-200">Challenge &amp; Re-evaluation Log</p>
                    {insight.challengedHistory.map((ch) => (
                      <div key={ch.id} className="space-y-0.5 text-indigo-950 dark:text-indigo-100">
                        <p>
                          <strong>Your context:</strong> &ldquo;{ch.userContext}&rdquo;
                        </p>
                        <p className="text-indigo-800 dark:text-indigo-300">
                          <strong>Updated reasoning:</strong> {ch.updatedReasoning}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Challenge / Disagree Action */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                {!isFormOpen ? (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenChallengeId(insight.id);
                      setChallengeInput('');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  >
                    <MessageSquareWarning className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    <span>Challenge / Disagree</span>
                  </button>
                ) : (
                  <div className="space-y-2.5">
                    <label
                      htmlFor={`challenge-input-${insight.id}`}
                      className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      Provide counter-context so AI can re-evaluate this conclusion:
                    </label>
                    <textarea
                      id={`challenge-input-${insight.id}`}
                      rows={2}
                      value={challengeInput}
                      onChange={(e) => setChallengeInput(e.target.value)}
                      placeholder="e.g., May's overtime was a planned launch sprint, not poor boundary setting..."
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setOpenChallengeId(null)}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={!challengeInput.trim() || isChallengingThis}
                        onClick={() => submitChallenge(insight)}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3.5 py-1.5 text-xs font-semibold text-white transition"
                      >
                        {isChallengingThis ? 'Re-evaluating...' : 'Update Insight'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <EvidenceModal
        citation={selectedCitation}
        sources={sources}
        onClose={() => setSelectedCitation(null)}
      />
    </section>
  );
};
