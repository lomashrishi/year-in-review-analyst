import React, { useEffect, useRef, useState } from 'react';
import { KeyRound, ShieldAlert, X } from 'lucide-react';
import { useYearReview } from '../context/YearReviewContext';

export const ApiKeyModal: React.FC = () => {
  const {
    isApiModalOpen,
    setIsApiModalOpen,
    apiKey,
    setSessionApiKey,
    hasEnvApiKey,
    useLocalPreview,
    setUseLocalPreview,
  } = useYearReview();

  const [draftKey, setDraftKey] = useState(apiKey);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setDraftKey(apiKey);
  }, [apiKey, isApiModalOpen]);

  useEffect(() => {
    if (!isApiModalOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsApiModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isApiModalOpen, setIsApiModalOpen]);

  if (!isApiModalOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSessionApiKey(draftKey);
    if (draftKey.trim()) {
      setUseLocalPreview(false);
    }
    setIsApiModalOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-emerald-600/15 p-2 text-emerald-600 dark:text-emerald-400">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="api-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                Gemini AI &amp; Execution Mode
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Keys stay in your browser session only and are never persisted to disk.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsApiModalOpen(false)}
            aria-label="Close configuration dialog"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label
              htmlFor="gemini-key-input"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Session Gemini API Key (Optional)
            </label>
            <input
              ref={inputRef}
              id="gemini-key-input"
              type="password"
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder={hasEnvApiKey ? 'Loaded from VITE_GEMINI_API_KEY (.env)' : 'AIza...'}
              autoComplete="off"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400"
            />
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5 space-y-2">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Deterministic Local Preview Mode
                </span>
                <span className="block text-xs text-slate-600 dark:text-slate-400">
                  Analyze uploaded records locally without calling external APIs (useful offline or if rate-limited).
                </span>
              </div>
              <input
                type="checkbox"
                checked={useLocalPreview}
                onChange={(e) => setUseLocalPreview(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
            </label>
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 p-3 text-xs text-sky-900 dark:text-sky-200">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Security note: All uploaded data is sanitized client-side and wrapped inside strict XML delimiters before
              being sent to Gemini.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setSessionApiKey('');
                setDraftKey('');
                setUseLocalPreview(true);
              }}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Clear Session Key
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white transition"
            >
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
