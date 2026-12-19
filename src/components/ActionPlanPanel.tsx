import React, { useState } from 'react';
import { ArrowRight, CalendarCheck2, Check, Copy, RefreshCw, Shield, Target } from 'lucide-react';
import { useYearReview } from '../context/YearReviewContext';

export const ActionPlanPanel: React.FC = () => {
  const { report, actionPlan, isPlanLoading, runActionPlanGeneration, setActiveTab } = useYearReview();
  const [copied, setCopied] = useState(false);

  const handleCopyMarkdown = async () => {
    if (!actionPlan) return;
    const md = [
      `# Next-Year Action Plan`,
      `**North Star:** ${actionPlan.northStar}`,
      '',
      ...actionPlan.quarters.flatMap((q) => [
        `## ${q.quarter}: ${q.theme}`,
        `**Measurable Habits:**`,
        ...q.measurableHabits.map((h) => `- ${h}`),
        `**Milestones:**`,
        ...q.milestones.map((m) => `- ${m}`),
        `**Risk Mitigation:** ${q.riskMitigation}`,
        '',
      ]),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (isPlanLoading) {
    return (
      <section aria-label="Generating next-year action plan" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 animate-pulse space-y-3"
          >
            <div className="h-5 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        ))}
      </section>
    );
  }

  if (!report) {
    return (
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
        <CalendarCheck2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Next-Year Action Plan</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
          Complete Step 2 (Evidence Synthesis) first so your Q1–Q4 plan is directly anchored to your verified insights
          and blind spots.
        </p>
        <button
          type="button"
          onClick={() => setActiveTab('insights')}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Go to Evidence Synthesis
        </button>
      </section>
    );
  }

  if (!actionPlan) {
    return (
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
        <Target className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Convert Insights Into Action</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto">
          Generate a realistic Q1–Q4 plan with measurable habits, milestones, and blind-spot risk mitigations based on
          your {report.insights.length} synthesized insights.
        </p>
        <button
          type="button"
          onClick={runActionPlanGeneration}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white transition"
        >
          <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
          <span>Generate Q1–Q4 Action Plan</span>
        </button>
      </section>
    );
  }

  return (
    <section aria-labelledby="plan-heading" className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300 px-2.5 py-0.5 text-xs font-bold">
              <Target className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Realistic Next-Year Roadmap</span>
            </span>
            <h2 id="plan-heading" className="text-xl font-bold text-slate-900 dark:text-white">
              Q1–Q4 Action Plan
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              <strong>North Star:</strong> {actionPlan.northStar}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 transition"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{copied ? 'Copied Markdown!' : 'Copy Plan as Markdown'}</span>
            </button>
            <button
              type="button"
              onClick={runActionPlanGeneration}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white transition"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Regenerate</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('story')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/50 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition"
            >
              <span>Shareable Story</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {actionPlan.quarters.map((q) => (
          <article
            key={q.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white">{q.quarter}</span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex-1">{q.theme}</h3>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Measurable Habits
              </h4>
              <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700 dark:text-slate-300">
                {q.measurableHabits.map((habit, i) => (
                  <li key={i}>{habit}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Concrete Milestones
              </h4>
              <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700 dark:text-slate-300">
                {q.milestones.map((ms, i) => (
                  <li key={i}>{ms}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-amber-300 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2">
              <Shield className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong>Blind-Spot Risk Mitigation:</strong> {q.riskMitigation}
              </div>
            </div>

            {q.linkedInsightTitles.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {q.linkedInsightTitles.map((title, idx) => (
                  <span
                    key={idx}
                    className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300"
                  >
                    Linked: {title}
                  </span>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
};
