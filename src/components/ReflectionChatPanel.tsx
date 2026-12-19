import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, Lock, MessageSquareText, Send, Sparkles, Unlock } from 'lucide-react';
import { useYearReview } from '../context/YearReviewContext';
import type { EvidenceCitation } from '../types';
import { EvidenceModal } from './EvidenceModal';

const SUGGESTED_QUESTIONS = [
  'Which months drained me most, and why?',
  'Where did I spend most vs. feel happiest?',
  'What was my biggest turning point this year?',
  'What happened in August and how was my sleep?',
];

export const ReflectionChatPanel: React.FC = () => {
  const { sources, chatMessages, isChatLoading, sendChatQuestion, toggleChatPrivacy, setActiveTab } =
    useYearReview();
  const [input, setInput] = useState('');
  const [selectedCitation, setSelectedCitation] = useState<EvidenceCitation | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isChatLoading) return;
    const question = input;
    setInput('');
    await sendChatQuestion(question);
  };

  if (sources.length === 0) {
    return (
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
        <MessageSquareText className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Ask Anything About Your Year</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
          Upload your files or load the Sample Year Dataset first to ask evidence-grounded questions.
        </p>
        <button
          type="button"
          onClick={() => setActiveTab('ingest')}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Go to Data Ingestion
        </button>
      </section>
    );
  }

  return (
    <section aria-labelledby="chat-heading" className="space-y-5">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div>
          <h2 id="chat-heading" className="text-xl font-bold text-slate-900 dark:text-white">
            Interactive Reflection Chat (&ldquo;Ask Anything&rdquo;)
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Ask natural language questions across all ingested sources. Every answer cites specific records—or honestly
            admits when evidence is insufficient. Toggle &ldquo;Mark Private&rdquo; on any snippet to exclude it from
            your story.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Suggested reflection questions">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={isChatLoading}
              onClick={() => sendChatQuestion(q)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:border-emerald-500/50 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 transition"
            >
              <Sparkles className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>{q}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Conversation Thread */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div className="space-y-4 max-h-[520px] overflow-y-auto pr-1" aria-live="polite">
          {chatMessages.length === 0 ? (
            <p className="text-sm text-center text-slate-500 dark:text-slate-400 py-8">
              Click a suggested prompt above or type your own question below to begin.
            </p>
          ) : (
            chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-xl border p-4 space-y-2.5 ${
                  msg.role === 'user'
                    ? 'ml-auto max-w-2xl border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40'
                    : 'mr-auto max-w-3xl border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    {msg.role === 'user' ? 'You' : 'Year-in-Review Analyst'}
                  </span>

                  <div className="flex items-center gap-2">
                    {msg.insufficientEvidence && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200 border border-rose-300 dark:border-rose-800 px-2 py-0.5 text-[11px] font-bold">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        <span>Insufficient Evidence</span>
                      </span>
                    )}

                    <button
                      type="button"
                      role="switch"
                      aria-checked={msg.isPrivate}
                      aria-label="Mark chat snippet as private"
                      onClick={() => toggleChatPrivacy(msg.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                        msg.isPrivate
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {msg.isPrivate ? (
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
                </div>

                <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed whitespace-pre-wrap">
                  {msg.content}
                </p>

                {msg.citations && msg.citations.length > 0 && (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1">
                    <p className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Citations
                    </p>
                    <ul className="space-y-1">
                      {msg.citations.map((c, idx) => (
                        <li key={idx} className="text-xs text-slate-700 dark:text-slate-300">
                          <button
                            type="button"
                            onClick={() => setSelectedCitation(c)}
                            aria-label={`Inspect source snippet from ${c.sourceName} on ${c.date}`}
                            className="text-left hover:bg-emerald-500/10 rounded px-1.5 py-0.5 -mx-1.5 transition w-full"
                          >
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400 underline decoration-emerald-500/40 underline-offset-2">
                              {c.sourceName}
                            </span>{' '}
                            ({c.date}): &ldquo;{c.quote}&rdquo;
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))
          )}

          {isChatLoading && (
            <div className="mr-auto max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 animate-pulse space-y-2">
              <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <label htmlFor="reflection-question-input" className="sr-only">
            Ask a question about your year
          </label>
          <input
            id="reflection-question-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about your year (e.g., What habits correlated with high energy?)..."
            className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={!input.trim() || isChatLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-5 py-2.5 text-sm font-semibold text-white transition"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>Ask Analyst</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
          <span className="text-slate-600 dark:text-slate-400">
            Ready to turn your findings into a roadmap or shareable story?
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('plan')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <span>Next: Q1–Q4 Action Plan</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('story')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition"
            >
              <span>View Shareable Story</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <EvidenceModal
        citation={selectedCitation}
        sources={sources}
        onClose={() => setSelectedCitation(null)}
      />
    </section>
  );
};
