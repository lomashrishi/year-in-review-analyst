import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Compass,
  EyeOff,
  Lock,
  MessageSquareWarning,
  TrendingUp,
  Unlock,
} from 'lucide-react';
import type { EvidenceCitation, InsightCategory, InsightItem } from '../types';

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

interface InsightCardProps {
  insight: InsightItem;
  isChallenging: boolean;
  onTogglePrivacy: (id: string) => void;
  onSelectCitation: (citation: EvidenceCitation) => void;
  onChallengeSubmit: (insightId: string, counterContext: string) => Promise<void>;
}

export const InsightCard: React.FC<InsightCardProps> = React.memo(
  ({ insight, isChallenging, onTogglePrivacy, onSelectCitation, onChallengeSubmit }) => {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [challengeInput, setChallengeInput] = useState('');

    const cat = CATEGORY_BADGE[insight.category];
    const isInsufficient = insight.confidence === 'insufficient';

    const handleSubmit = async () => {
      if (!challengeInput.trim()) return;
      await onChallengeSubmit(insight.id, challengeInput);
      setChallengeInput('');
      setIsFormOpen(false);
    };

    return (
      <article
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
              onClick={() => onTogglePrivacy(insight.id)}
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
                      onClick={() => onSelectCitation(ev)}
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

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
          {!isFormOpen ? (
            <button
              type="button"
              onClick={() => {
                setIsFormOpen(true);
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
                  onClick={() => setIsFormOpen(false)}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!challengeInput.trim() || isChallenging}
                  onClick={handleSubmit}
                  className="rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3.5 py-1.5 text-xs font-semibold text-white transition"
                >
                  {isChallenging ? 'Re-evaluating...' : 'Update Insight'}
                </button>
              </div>
            </div>
          )}
        </div>
      </article>
    );
  },
);

InsightCard.displayName = 'InsightCard';
