import React, { useEffect, useRef, useState } from 'react';
import { Cpu, KeyRound, ShieldAlert, X } from 'lucide-react';
import { useYearReview } from '../context/YearReviewContext';
import { AI_PROVIDER_CATALOG } from '../services/geminiService';
import type { AIProviderId } from '../types';

export const ApiKeyModal: React.FC = () => {
  const {
    isApiModalOpen,
    setIsApiModalOpen,
    apiKey,
    setSessionApiKey,
    aiProvider,
    aiModel,
    setAiProviderAndModel,
    hasEnvApiKey,
    useLocalPreview,
    setUseLocalPreview,
  } = useYearReview();

  const [draftProvider, setDraftProvider] = useState<AIProviderId>(aiProvider);
  const [draftModel, setDraftModel] = useState<string>(aiModel);
  const [draftKey, setDraftKey] = useState(apiKey);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setDraftProvider(aiProvider);
    setDraftModel(aiModel);
    setDraftKey(apiKey);
  }, [aiProvider, aiModel, apiKey, isApiModalOpen]);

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

  const providerSpec = AI_PROVIDER_CATALOG[draftProvider];

  const handleProviderChange = (nextProvider: AIProviderId) => {
    setDraftProvider(nextProvider);
    setDraftModel(AI_PROVIDER_CATALOG[nextProvider].models[0].id);
    if (!AI_PROVIDER_CATALOG[nextProvider].requiresKey) {
      setUseLocalPreview(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setAiProviderAndModel(draftProvider, draftModel);
    setSessionApiKey(draftKey);
    if (draftKey.trim() || !providerSpec.requiresKey) {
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
      onClick={() => setIsApiModalOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-orange-600/15 p-2 text-orange-600 dark:text-orange-400">
              <Cpu className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="api-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                AI Engine &amp; Free / Open-Source Models
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Choose Google Gemini, Groq, OpenRouter (:free), Local Ollama, or Built-in Preview.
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ai-provider-select"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300 mb-1.5"
              >
                AI Provider
              </label>
              <select
                id="ai-provider-select"
                value={draftProvider}
                onChange={(e) => handleProviderChange(e.target.value as AIProviderId)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {Object.values(AI_PROVIDER_CATALOG).map((prov) => (
                  <option key={prov.id} value={prov.id}>
                    {prov.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ai-model-select"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Model
              </label>
              <select
                id="ai-model-select"
                value={draftModel}
                onChange={(e) => setDraftModel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {providerSpec.models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="gemini-key-input"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300 mb-1.5"
            >
              <span className="inline-flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {providerSpec.requiresKey
                    ? `${providerSpec.label} Session API Key`
                    : 'API Key Not Required for Local Ollama'}
                </span>
              </span>
            </label>
            <input
              ref={inputRef}
              id="gemini-key-input"
              type="password"
              disabled={!providerSpec.requiresKey}
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder={
                draftProvider === 'gemini' && hasEnvApiKey
                  ? 'Loaded from VITE_GEMINI_API_KEY (.env)'
                  : providerSpec.keyPlaceholder
              }
              autoComplete="off"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 disabled:opacity-60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400"
            />
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5 space-y-2">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Deterministic Local Preview Mode
                </span>
                <span className="block text-xs text-slate-600 dark:text-slate-400">
                  Built-in offline engine with zero external API calls (also activates automatically on rate limits).
                </span>
              </div>
              <input
                type="checkbox"
                checked={useLocalPreview}
                onChange={(e) => setUseLocalPreview(e.target.checked)}
                className="h-4 w-4 accent-orange-600"
              />
            </label>
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 p-3 text-xs text-sky-900 dark:text-sky-200">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Security note: Keys stay in <code>sessionStorage</code> only. Uploaded data is sanitized and wrapped
              inside <code>&lt;user_data&gt;</code> XML delimiters before reaching any model.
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
              className="rounded-full bg-[#1a73e8] hover:bg-[#1557b0] px-5 py-2 text-xs font-semibold text-white transition"
            >
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
