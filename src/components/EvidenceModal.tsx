import React, { useEffect, useRef } from 'react';
import { FileText, Quote, X } from 'lucide-react';
import type { DataSource, EvidenceCitation } from '../types';
import { formatINR } from '../utils/parsers';

interface EvidenceModalProps {
  citation: EvidenceCitation | null;
  sources: DataSource[];
  onClose: () => void;
}

export const EvidenceModal: React.FC<EvidenceModalProps> = ({ citation, sources, onClose }) => {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!citation) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [citation, onClose]);

  if (!citation) return null;

  const matchedSource = sources.find(
    (s) => s.name.toLowerCase() === citation.sourceName.toLowerCase(),
  );

  const matchingRecords = matchedSource
    ? matchedSource.records.filter((r) => {
        const q = citation.quote.toLowerCase().slice(0, 32);
        return (
          r.date === citation.date ||
          r.summary.toLowerCase().includes(q) ||
          r.rawLine.toLowerCase().includes(q)
        );
      })
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="evidence-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-emerald-600/15 p-2 text-emerald-700 dark:text-emerald-400">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="evidence-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                Grounded Source Evidence
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Source: <span className="font-semibold">{citation.sourceName}</span> &bull; Date:{' '}
                <span className="font-semibold">{citation.date}</span>
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close evidence preview"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-xl border border-emerald-400/50 bg-emerald-50 dark:bg-emerald-950/40 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
            <Quote className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cited Snippet</span>
          </div>
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
            &ldquo;{citation.quote}&rdquo;
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            Matching Source Context ({matchingRecords.length} record{matchingRecords.length === 1 ? '' : 's'})
          </h3>
          {matchedSource ? (
            matchingRecords.length > 0 ? (
              <ul className="space-y-2 max-h-60 overflow-y-auto">
                {matchingRecords.map((rec) => (
                  <li
                    key={rec.id}
                    className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 dark:bg-emerald-950/20 p-3 text-xs font-mono text-slate-800 dark:text-slate-200 space-y-1"
                  >
                    <div className="font-bold text-emerald-700 dark:text-emerald-400">
                      [{rec.date}]{rec.category ? ` [${rec.category}]` : ''}
                      {typeof rec.amount === 'number' ? ` (${formatINR(rec.amount)})` : ''}
                    </div>
                    <div className="whitespace-pre-wrap">{rec.rawLine || rec.summary}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 text-xs font-mono text-slate-700 dark:text-slate-300 max-h-48 overflow-y-auto whitespace-pre-wrap">
                {matchedSource.compactSummary}
              </div>
            )
          ) : (
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Original source file &ldquo;{citation.sourceName}&rdquo; is no longer loaded in the workspace.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
