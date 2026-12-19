import React from 'react';
import { Calendar, DollarSign, FileText, FolderGit2, Lock, Trash2, Unlock } from 'lucide-react';
import type { DataSource, SourceCategory } from '../types';

const CATEGORY_META: Record<SourceCategory, { label: string; icon: React.ReactNode }> = {
  journal: { label: 'Journal / Notes', icon: <FileText className="h-4 w-4" aria-hidden="true" /> },
  calendar: { label: 'Calendar Export', icon: <Calendar className="h-4 w-4" aria-hidden="true" /> },
  expense: { label: 'Expenses / Activity', icon: <DollarSign className="h-4 w-4" aria-hidden="true" /> },
  project: { label: 'Project / Retro Log', icon: <FolderGit2 className="h-4 w-4" aria-hidden="true" /> },
};

interface SourceCardProps {
  source: DataSource;
  onRemove: (id: string) => void;
  onTogglePrivacy: (id: string) => void;
}

export const SourceCard: React.FC<SourceCardProps> = React.memo(({ source, onRemove, onTogglePrivacy }) => {
  const meta = CATEGORY_META[source.category];
  const previewText = source.compactSummary.split('\n').slice(0, 4).join('\n');

  return (
    <li
      className={`rounded-xl border p-4 space-y-3 transition ${
        source.isPrivate
          ? 'border-amber-500/50 bg-amber-50/40 dark:bg-amber-950/20'
          : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="mt-0.5 rounded-lg bg-slate-200 dark:bg-slate-800 p-2 text-slate-700 dark:text-slate-200">
            {meta.icon}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{source.name}</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {meta.label} &bull; <code>.{source.format}</code> &bull; {source.records.length} record(s) &bull;{' '}
              {(source.sizeBytes / 1024).toFixed(1)} KB
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRemove(source.id)}
          aria-label={`Remove ${source.name}`}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 transition"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 text-xs font-mono text-slate-700 dark:text-slate-300 max-h-24 overflow-y-auto whitespace-pre-wrap">
        {previewText}
      </div>

      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          role="switch"
          aria-checked={source.isPrivate}
          aria-label={`Mark ${source.name} as private`}
          onClick={() => onTogglePrivacy(source.id)}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
            source.isPrivate
              ? 'bg-amber-600 text-white'
              : 'bg-slate-200 text-slate-800 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          {source.isPrivate ? (
            <>
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Private (Excluded from Story)</span>
            </>
          ) : (
            <>
              <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mark as Private</span>
            </>
          )}
        </button>
      </div>
    </li>
  );
});

SourceCard.displayName = 'SourceCard';
