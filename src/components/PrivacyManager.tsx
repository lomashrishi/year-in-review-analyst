import React from 'react';
import { Lock, ShieldCheck, Unlock } from 'lucide-react';
import { useYearReview } from '../context/YearReviewContext';

export const PrivacyManager: React.FC = () => {
  const {
    sources,
    report,
    chatMessages,
    toggleSourcePrivacy,
    toggleInsightPrivacy,
    toggleChatPrivacy,
  } = useYearReview();

  const totalItems = sources.length + (report?.insights.length ?? 0) + chatMessages.length;

  return (
    <div className="no-print rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Privacy Manager (Pre-Export Controls)
          </h3>
        </div>
        <span className="text-xs text-slate-600 dark:text-slate-400">
          Toggle any source, insight, or chat snippet to hide it from the Shareable Story immediately.
        </span>
      </div>

      {totalItems === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          No sources, insights, or chat messages in workspace yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Sources */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-3 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Sources ({sources.length})
            </h4>
            <ul className="space-y-1.5 max-h-44 overflow-y-auto">
              {sources.map((src) => (
                <li key={src.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-slate-800 dark:text-slate-200">{src.name}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={src.isPrivate}
                    aria-label={`Toggle privacy for source ${src.name}`}
                    onClick={() => toggleSourcePrivacy(src.id)}
                    className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      src.isPrivate
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {src.isPrivate ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                    <span>{src.isPrivate ? 'Private' : 'Public'}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Insights */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-3 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Insights ({report?.insights.length ?? 0})
            </h4>
            <ul className="space-y-1.5 max-h-44 overflow-y-auto">
              {(report?.insights ?? []).map((ins) => (
                <li key={ins.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-slate-800 dark:text-slate-200">{ins.title}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={ins.isPrivate}
                    aria-label={`Toggle privacy for insight ${ins.title}`}
                    onClick={() => toggleInsightPrivacy(ins.id)}
                    className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      ins.isPrivate
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {ins.isPrivate ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                    <span>{ins.isPrivate ? 'Private' : 'Public'}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Chat Snippets */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-3 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Chat Snippets ({chatMessages.length})
            </h4>
            {chatMessages.length === 0 ? (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">No chat messages yet.</p>
            ) : (
              <ul className="space-y-1.5 max-h-44 overflow-y-auto">
                {chatMessages.map((msg) => (
                  <li key={msg.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-slate-800 dark:text-slate-200">
                      [{msg.role}] {msg.content}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={msg.isPrivate}
                      aria-label={`Toggle privacy for chat message`}
                      onClick={() => toggleChatPrivacy(msg.id)}
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        msg.isPrivate
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {msg.isPrivate ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                      <span>{msg.isPrivate ? 'Private' : 'Public'}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
