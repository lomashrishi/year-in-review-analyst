import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Lock,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { useYearReview } from '../context/YearReviewContext';
import type { StorySlide } from '../types';
import { PrivacyManager } from './PrivacyManager';

const ACCENT_STYLES: Record<StorySlide['accent'], string> = {
  emerald:
    'from-emerald-600/20 via-emerald-500/5 to-transparent border-emerald-500/40 dark:border-emerald-500/40',
  sky: 'from-sky-600/20 via-sky-500/5 to-transparent border-sky-500/40 dark:border-sky-500/40',
  amber: 'from-amber-600/20 via-amber-500/5 to-transparent border-amber-500/40 dark:border-amber-500/40',
  violet: 'from-violet-600/20 via-violet-500/5 to-transparent border-violet-500/40 dark:border-violet-500/40',
};

export const ShareableStoryPanel: React.FC = () => {
  const { shareableStory, sources, report, chatMessages } = useYearReview();
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const { privateSourcesCount, privateInsightsCount, privateChatsCount } = useMemo(
    () => ({
      privateSourcesCount: sources.filter((s) => s.isPrivate).length,
      privateInsightsCount: report?.insights.filter((i) => i.isPrivate).length ?? 0,
      privateChatsCount: chatMessages.filter((m) => m.isPrivate).length,
    }),
    [sources, report, chatMessages],
  );

  const currentSlide = shareableStory.slides[activeSlideIdx] ?? shareableStory.slides[0];

  const handleCopyStory = async () => {
    const text = [
      `# ${shareableStory.title}`,
      `Privacy Verified: ${shareableStory.privacyVerified ? 'Yes' : 'No'} (${shareableStory.redactedCount} private item(s) excluded)`,
      '',
      ...shareableStory.slides.flatMap((s, idx) => [
        `## Slide ${idx + 1}: ${s.title} — ${s.subtitle}`,
        s.body,
        ...s.highlights.map((h) => `- ${h}`),
        '',
      ]),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(shareableStory, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'year-in-review-story-public.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section aria-labelledby="story-heading" className="space-y-6">
      {/* Privacy Audit & Export Controls */}
      <div className="no-print rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  shareableStory.privacyVerified
                    ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {shareableStory.privacyVerified ? 'Privacy Filter Verified' : 'Privacy Check Attention Needed'}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 px-2.5 py-0.5 text-xs font-semibold">
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>{shareableStory.redactedCount} Private Item(s) Strictly Excluded</span>
              </span>
            </div>
            <h2 id="story-heading" className="text-xl font-bold text-slate-900 dark:text-white">
              Privacy-Safe Shareable Year-in-Review Story
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Excluded automatically before rendering: {privateSourcesCount} private source(s), {privateInsightsCount}{' '}
              private insight(s), {privateChatsCount} private chat snippet(s).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyStory}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 transition"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{copied ? 'Copied Story!' : 'Copy Story Text'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 transition"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white transition"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Featured Interactive Slide Card */}
      {currentSlide && (
        <div className="no-print space-y-4">
          <div
            className={`rounded-3xl border bg-gradient-to-br ${ACCENT_STYLES[currentSlide.accent]} bg-white dark:bg-slate-900 p-8 shadow-lg space-y-5`}
          >
            <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              <span>
                Slide {activeSlideIdx + 1} of {shareableStory.slides.length}
              </span>
              <span>Public Safe Edition</span>
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                {currentSlide.title}
              </h3>
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">{currentSlide.subtitle}</p>
            </div>

            <p className="text-base text-slate-800 dark:text-slate-200 leading-relaxed max-w-3xl">
              {currentSlide.body}
            </p>

            {currentSlide.highlights.length > 0 && (
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
                {currentSlide.highlights.map((item, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/70 px-4 py-3 text-sm font-semibold text-slate-900 dark:text-slate-100"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-slate-200/70 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setActiveSlideIdx((prev) => Math.max(0, prev - 1))}
                disabled={activeSlideIdx === 0}
                aria-label="Previous story slide"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </button>

              <div className="flex items-center gap-1.5">
                {shareableStory.slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Jump to slide ${idx + 1}: ${s.title}`}
                    aria-current={idx === activeSlideIdx ? 'true' : undefined}
                    onClick={() => setActiveSlideIdx(idx)}
                    className={`h-2.5 rounded-full transition ${
                      idx === activeSlideIdx ? 'w-6 bg-emerald-600' : 'w-2.5 bg-slate-300 dark:bg-slate-700'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  setActiveSlideIdx((prev) => Math.min(shareableStory.slides.length - 1, prev + 1))
                }
                disabled={activeSlideIdx === shareableStory.slides.length - 1}
                aria-label="Next story slide"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Story Overview Grid (also used for Print/PDF export) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {shareableStory.slides.map((slide, idx) => (
          <article
            key={slide.id}
            className="print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2.5"
          >
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Card {idx + 1} &bull; {slide.subtitle}
            </div>
            <h4 className="text-lg font-bold text-slate-900 dark:text-white">{slide.title}</h4>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{slide.body}</p>
            {slide.highlights.length > 0 && (
              <ul className="list-disc pl-5 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                {slide.highlights.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>

      <PrivacyManager />
    </section>
  );
};
