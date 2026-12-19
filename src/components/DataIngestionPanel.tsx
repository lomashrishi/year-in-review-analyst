import React, { useRef, useState } from 'react';
import {
  Calendar,
  Database,
  DollarSign,
  FileText,
  FolderGit2,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { useYearReview } from '../context/YearReviewContext';
import type { SourceCategory, SourceFormat } from '../types';

const CATEGORY_META: Record<SourceCategory, { label: string; icon: React.ReactNode }> = {
  journal: { label: 'Journal / Notes', icon: <FileText className="h-4 w-4" aria-hidden="true" /> },
  calendar: { label: 'Calendar Export', icon: <Calendar className="h-4 w-4" aria-hidden="true" /> },
  expense: { label: 'Expenses / Activity', icon: <DollarSign className="h-4 w-4" aria-hidden="true" /> },
  project: { label: 'Project / Retro Log', icon: <FolderGit2 className="h-4 w-4" aria-hidden="true" /> },
};

export const DataIngestionPanel: React.FC = () => {
  const {
    sources,
    addFiles,
    addPastedSource,
    loadSampleDataset,
    removeSource,
    toggleSourcePrivacy,
    runSynthesis,
    isSynthesizing,
  } = useYearReview();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pasteName, setPasteName] = useState('');
  const [pasteCategory, setPasteCategory] = useState<SourceCategory>('journal');
  const [pasteFormat, setPasteFormat] = useState<SourceFormat>('md');
  const [pasteContent, setPasteContent] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    await addFiles(files);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await addFiles(e.dataTransfer.files);
    }
  };

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pasteContent.trim()) {
      setPasteError('Please paste some notes or log rows before adding.');
      return;
    }
    const err = addPastedSource(pasteName, pasteCategory, pasteFormat, pasteContent);
    if (err) {
      setPasteError(err);
      return;
    }
    setPasteError(null);
    setPasteName('');
    setPasteContent('');
  };

  return (
    <section aria-labelledby="ingest-heading" className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 id="ingest-heading" className="text-xl font-bold text-slate-900 dark:text-white">
              Bring Your Year&apos;s Data Together
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              Upload or paste multiple sources simultaneously—journal notes (<code>.txt</code>, <code>.md</code>),
              calendar exports (<code>.ics</code>, <code>.csv</code>), expense logs (<code>.csv</code>,{' '}
              <code>.json</code>), and project retrospectives. Files are parsed locally into compact summaries before AI
              analysis.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={loadSampleDataset}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/60 px-4 py-2.5 text-sm font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/70 transition"
            >
              <Database className="h-4 w-4" aria-hidden="true" />
              <span>Load Sample Year Dataset</span>
            </button>
            <button
              type="button"
              onClick={runSynthesis}
              disabled={sources.length === 0 || isSynthesizing}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{isSynthesizing ? 'Synthesizing...' : 'Synthesize Year with AI'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Multi-file Dropzone */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Upload Multiple Files</h3>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-xl border-2 border-dashed p-8 text-center transition ${
              isDragging
                ? 'border-emerald-500 bg-emerald-500/10'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/50'
            }`}
          >
            <Upload className="mx-auto h-8 w-8 text-emerald-600 dark:text-emerald-400 mb-3" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Drag &amp; drop files here, or browse from disk
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Supports <code>.txt</code>, <code>.md</code>, <code>.csv</code>, <code>.ics</code>, <code>.json</code>{' '}
              (max 5 MB per file)
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".txt,.md,.csv,.ics,.json"
              aria-label="Upload year-in-review files"
              onChange={(e) => handleFilesSelected(e.target.files)}
              className="sr-only"
              id="multi-file-upload"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 px-4 py-2 text-xs font-semibold text-white transition"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Select Files</span>
            </button>
          </div>
        </div>

        {/* Paste Text / CSV / Markdown */}
        <form
          onSubmit={handlePasteSubmit}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4"
        >
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Paste Notes, CSV, or Logs Directly</h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="paste-name"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Source Label
              </label>
              <input
                id="paste-name"
                type="text"
                value={pasteName}
                onChange={(e) => setPasteName(e.target.value)}
                placeholder="e.g. q3-journal.md"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="paste-category"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Category
              </label>
              <select
                id="paste-category"
                value={pasteCategory}
                onChange={(e) => setPasteCategory(e.target.value as SourceCategory)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="journal">Journal / Notes</option>
                <option value="calendar">Calendar Export</option>
                <option value="expense">Expense / Activity</option>
                <option value="project">Project / Retro</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="paste-format"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Format
              </label>
              <select
                id="paste-format"
                value={pasteFormat}
                onChange={(e) => setPasteFormat(e.target.value as SourceFormat)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="md">Markdown (.md)</option>
                <option value="txt">Plain Text (.txt)</option>
                <option value="csv">CSV (.csv)</option>
                <option value="ics">iCalendar (.ics)</option>
                <option value="json">JSON (.json)</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="paste-content"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Raw Content
            </label>
            <textarea
              id="paste-content"
              rows={4}
              value={pasteContent}
              onChange={(e) => setPasteContent(e.target.value)}
              placeholder="2026-04-12: Felt energized after protecting morning deep work blocks..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
            />
          </div>

          {pasteError && (
            <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              {pasteError}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 px-4 py-2 text-xs font-semibold text-white transition"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Pasted Source</span>
            </button>
          </div>
        </form>
      </div>

      {/* Uploaded Sources Inventory */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Ingested Sources ({sources.length})
          </h3>
          {sources.length > 0 && (
            <span className="text-xs text-slate-600 dark:text-slate-400">
              Toggle &ldquo;Mark as Private&rdquo; on any source to strictly exclude it from your Shareable Story.
            </span>
          )}
        </div>

        {sources.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-8 text-center text-sm text-slate-600 dark:text-slate-400">
            No sources loaded yet. Upload your files above or click{' '}
            <strong className="text-emerald-700 dark:text-emerald-400">Load Sample Year Dataset</strong> to test every
            workflow immediately.
          </div>
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sources.map((src) => {
              const meta = CATEGORY_META[src.category];
              return (
                <li
                  key={src.id}
                  className={`rounded-xl border p-4 space-y-3 transition ${
                    src.isPrivate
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
                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{src.name}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {meta.label} &bull; <code>.{src.format}</code> &bull; {src.records.length} record(s) &bull;{' '}
                          {(src.sizeBytes / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeSource(src.id)}
                      aria-label={`Remove ${src.name}`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 transition"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 text-xs font-mono text-slate-700 dark:text-slate-300 max-h-24 overflow-y-auto whitespace-pre-wrap">
                    {src.compactSummary.split('\n').slice(0, 4).join('\n')}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={src.isPrivate}
                      aria-label={`Mark ${src.name} as private`}
                      onClick={() => toggleSourcePrivacy(src.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                        src.isPrivate
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-200 text-slate-800 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {src.isPrivate ? (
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
            })}
          </ul>
        )}
      </div>
    </section>
  );
};
