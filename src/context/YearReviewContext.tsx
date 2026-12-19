import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AI_PROVIDER_CATALOG,
  askYearQuestion,
  challengeInsightWithAI,
  clearGeminiCache,
  generateNextYearPlan,
  generateYearSynthesis,
  resolveSafeModel,
  resolveSafeProvider,
} from '../services/geminiService';
import type {
  ActionPlan,
  ActiveTab,
  AIProviderId,
  AuthUser,
  ChatMessage,
  DataSource,
  ShareableStory,
  SourceCategory,
  SourceFormat,
  SynthesisReport,
  ThemeMode,
} from '../types';
import {
  authenticateAccount,
  getActiveUserSession,
  getWorkspaceStorageKey,
  loginDemoAccount,
  registerAccount,
  setActiveUserSession,
} from '../utils/auth';
import { parseSourceContent } from '../utils/parsers';
import { buildShareableStory } from '../utils/privacyFilter';
import { sanitizeTextInput, validateFileInput } from '../utils/sanitizer';

const SESSION_API_KEY = 'yira_session_gemini_key';
const SESSION_PROVIDER_KEY = 'yira_session_provider';
const SESSION_MODEL_KEY = 'yira_session_model';
const VALID_TABS: readonly ActiveTab[] = ['ingest', 'insights', 'chat', 'plan', 'story'];

function getTabFromHash(): ActiveTab {
  if (typeof window === 'undefined') return 'ingest';
  const cleaned = window.location.hash.replace(/^#\/?/, '').toLowerCase() as ActiveTab;
  return VALID_TABS.includes(cleaned) ? cleaned : 'ingest';
}

interface PersistedWorkspace {
  sources: DataSource[];
  report: SynthesisReport | null;
  chatMessages: ChatMessage[];
  actionPlan: ActionPlan | null;
  theme: ThemeMode;
  useLocalPreview: boolean;
}

interface YearReviewContextValue {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  apiKey: string;
  setSessionApiKey: (key: string) => void;
  aiProvider: AIProviderId;
  aiModel: string;
  setAiProviderAndModel: (provider: AIProviderId, model: string) => void;
  hasEnvApiKey: boolean;
  useLocalPreview: boolean;
  setUseLocalPreview: (val: boolean) => void;
  isApiModalOpen: boolean;
  setIsApiModalOpen: (open: boolean) => void;
  currentUser: AuthUser | null;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  signInUser: (email: string, password: string) => Promise<string | null>;
  registerUser: (name: string, email: string, password: string) => Promise<string | null>;
  signInDemo: () => void;
  signOutUser: () => void;
  sources: DataSource[];
  report: SynthesisReport | null;
  chatMessages: ChatMessage[];
  actionPlan: ActionPlan | null;
  shareableStory: ShareableStory;
  isSynthesizing: boolean;
  isChatLoading: boolean;
  isPlanLoading: boolean;
  challengingInsightId: string | null;
  statusAnnouncement: string;
  errorBanner: string | null;
  clearErrorBanner: () => void;
  addFiles: (files: FileList | File[], categoryOverride?: SourceCategory) => Promise<string[]>;
  addPastedSource: (name: string, category: SourceCategory, format: SourceFormat, content: string) => string | null;
  loadSampleDataset: () => Promise<void>;
  removeSource: (id: string) => void;
  toggleSourcePrivacy: (id: string) => void;
  toggleInsightPrivacy: (id: string) => void;
  toggleChatPrivacy: (id: string) => void;
  runSynthesis: () => Promise<void>;
  sendChatQuestion: (question: string) => Promise<void>;
  challengeInsight: (insightId: string, counterContext: string) => Promise<void>;
  runActionPlanGeneration: () => Promise<void>;
  clearAllData: () => void;
}

const YearReviewContext = createContext<YearReviewContextValue | null>(null);

function inferCategoryFromFilename(name: string, format: SourceFormat): SourceCategory {
  const lower = name.toLowerCase();
  if (format === 'ics' || lower.includes('calendar') || lower.includes('cal')) return 'calendar';
  if (lower.includes('expense') || lower.includes('spend') || lower.includes('budget')) return 'expense';
  if (lower.includes('project') || lower.includes('retro') || lower.includes('sprint')) return 'project';
  return 'journal';
}

function loadWorkspaceForKey(storageKey: string): PersistedWorkspace {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
      return {
        sources: Array.isArray(parsed.sources) ? parsed.sources : [],
        report: parsed.report ?? null,
        chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : [],
        actionPlan: parsed.actionPlan ?? null,
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        useLocalPreview: typeof parsed.useLocalPreview === 'boolean' ? parsed.useLocalPreview : false,
      };
    }
  } catch {
    // Ignore corrupt localStorage
  }
  return {
    sources: [],
    report: null,
    chatMessages: [],
    actionPlan: null,
    theme: 'dark',
    useLocalPreview: false,
  };
}

export const YearReviewProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const envApiKey = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim() ?? '';
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => getActiveUserSession());
  const storageKey = useMemo(() => getWorkspaceStorageKey(currentUser), [currentUser]);
  const initial = useMemo(() => loadWorkspaceForKey(storageKey), [storageKey]);

  const [activeTab, setActiveTabState] = useState<ActiveTab>(() => getTabFromHash());
  const setActiveTab = useCallback((tab: ActiveTab) => {
    setActiveTabState(tab);
    if (typeof window !== 'undefined') {
      const targetHash = `#/${tab}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!window.location.hash) {
      window.location.hash = `#/${activeTab}`;
    }
    const onHashChange = () => {
      setActiveTabState(getTabFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [activeTab]);
  const [theme, setTheme] = useState<ThemeMode>(initial.theme);
  const [sessionKey, setSessionKeyState] = useState<string>(() => {
    try {
      return sessionStorage.getItem(SESSION_API_KEY) || '';
    } catch {
      return '';
    }
  });
  const [aiProvider, setAiProviderState] = useState<AIProviderId>(() => {
    try {
      return resolveSafeProvider(sessionStorage.getItem(SESSION_PROVIDER_KEY) as AIProviderId | undefined);
    } catch {
      return 'gemini';
    }
  });
  const [aiModel, setAiModelState] = useState<string>(() => {
    try {
      const prov = resolveSafeProvider(sessionStorage.getItem(SESSION_PROVIDER_KEY) as AIProviderId | undefined);
      return resolveSafeModel(prov, sessionStorage.getItem(SESSION_MODEL_KEY) || undefined);
    } catch {
      return AI_PROVIDER_CATALOG.gemini.models[0].id;
    }
  });
  const [useLocalPreview, setUseLocalPreview] = useState<boolean>(
    initial.useLocalPreview || (!envApiKey && !sessionStorage.getItem(SESSION_API_KEY)),
  );
  const [isApiModalOpen, setIsApiModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const [sources, setSources] = useState<DataSource[]>(initial.sources);
  const [report, setReport] = useState<SynthesisReport | null>(initial.report);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(initial.chatMessages);
  const [actionPlan, setActionPlan] = useState<ActionPlan | null>(initial.actionPlan);

  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isPlanLoading, setIsPlanLoading] = useState(false);
  const [challengingInsightId, setChallengingInsightId] = useState<string | null>(null);
  const [statusAnnouncement, setStatusAnnouncement] = useState('');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const effectiveApiKey = sessionKey || envApiKey;

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        // Keep persisted rawContent compact so large uploads never exceed browser localStorage quota
        const compactSources = sources.map((s) =>
          s.rawContent.length > 32768 ? { ...s, rawContent: s.compactSummary } : s,
        );
        const payload: PersistedWorkspace = {
          sources: compactSources,
          report,
          chatMessages,
          actionPlan,
          theme,
          useLocalPreview,
        };
        localStorage.setItem(storageKey, JSON.stringify(payload));
      } catch {
        // Ignore storage quota errors cleanly
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [storageKey, sources, report, chatMessages, actionPlan, theme, useLocalPreview]);

  const applyWorkspaceForUser = useCallback((user: AuthUser | null) => {
    clearGeminiCache();
    const nextKey = getWorkspaceStorageKey(user);
    const loaded = loadWorkspaceForKey(nextKey);
    setCurrentUser(user);
    setSources(loaded.sources);
    setReport(loaded.report);
    setChatMessages(loaded.chatMessages);
    setActionPlan(loaded.actionPlan);
    setActiveTab('ingest');
    setErrorBanner(null);
  }, []);

  const signInUser = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      const res = await authenticateAccount(email, password);
      if (!res.ok || !res.user) {
        return res.error || 'Sign-in failed.';
      }
      applyWorkspaceForUser(res.user);
      setStatusAnnouncement(`Signed in as ${res.user.name}.`);
      return null;
    },
    [applyWorkspaceForUser],
  );

  const registerUser = useCallback(
    async (name: string, email: string, password: string): Promise<string | null> => {
      const res = await registerAccount(name, email, password);
      if (!res.ok || !res.user) {
        return res.error || 'Registration failed.';
      }
      applyWorkspaceForUser(res.user);
      setStatusAnnouncement(`Created workspace account for ${res.user.name}.`);
      return null;
    },
    [applyWorkspaceForUser],
  );

  const signInDemo = useCallback(() => {
    const demo = loginDemoAccount();
    applyWorkspaceForUser(demo);
    setStatusAnnouncement('Switched to Demo Analyst workspace.');
  }, [applyWorkspaceForUser]);

  const signOutUser = useCallback(() => {
    setActiveUserSession(null);
    applyWorkspaceForUser(null);
    setStatusAnnouncement('Signed out to Guest workspace.');
  }, [applyWorkspaceForUser]);

  const setSessionApiKey = useCallback((key: string) => {
    const trimmed = key.trim();
    setSessionKeyState(trimmed);
    try {
      if (trimmed) {
        sessionStorage.setItem(SESSION_API_KEY, trimmed);
        setUseLocalPreview(false);
      } else {
        sessionStorage.removeItem(SESSION_API_KEY);
      }
    } catch {
      // Ignore sessionStorage error
    }
  }, []);

  const setAiProviderAndModel = useCallback((provider: AIProviderId, model: string) => {
    const safeProv = resolveSafeProvider(provider);
    const safeMod = resolveSafeModel(safeProv, model);
    setAiProviderState(safeProv);
    setAiModelState(safeMod);
    try {
      sessionStorage.setItem(SESSION_PROVIDER_KEY, safeProv);
      sessionStorage.setItem(SESSION_MODEL_KEY, safeMod);
    } catch {
      // Ignore sessionStorage error
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const clearErrorBanner = useCallback(() => setErrorBanner(null), []);

  const createSourceFromRaw = useCallback(
    (name: string, category: SourceCategory, format: SourceFormat, rawText: string, defaultPrivate = false): { source?: DataSource; error?: string } => {
      const sanitized = sanitizeTextInput(rawText);
      const parsed = parseSourceContent(name, category, format, sanitized);
      if (parsed.error) {
        return { error: parsed.error };
      }

      const source: DataSource = {
        id: `src-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: sanitizeTextInput(name),
        category,
        format,
        sizeBytes: new Blob([sanitized]).size,
        rawContent: sanitized,
        compactSummary: parsed.compactSummary,
        records: parsed.records,
        isPrivate: defaultPrivate,
        uploadedAt: new Date().toISOString(),
      };
      return { source };
    },
    [],
  );

  const addFiles = useCallback(
    async (files: FileList | File[], categoryOverride?: SourceCategory): Promise<string[]> => {
      const fileArray = Array.from(files);
      const errors: string[] = [];
      const newSources: DataSource[] = [];

      for (const file of fileArray) {
        const validation = validateFileInput(file.name, file.size);
        if (!validation.valid || !validation.format) {
          errors.push(validation.error || `Invalid file: ${file.name}`);
          continue;
        }
        try {
          const text = await file.text();
          const category = categoryOverride ?? inferCategoryFromFilename(file.name, validation.format);
          const result = createSourceFromRaw(file.name, category, validation.format, text);
          if (result.error) {
            errors.push(result.error);
          } else if (result.source) {
            newSources.push(result.source);
          }
        } catch {
          errors.push(`Failed to read "${file.name}".`);
        }
      }

      if (newSources.length > 0) {
        setSources((prev) => [...prev, ...newSources]);
        setStatusAnnouncement(`Added ${newSources.length} data source(s).`);
      }
      if (errors.length > 0) {
        setErrorBanner(errors.join(' '));
      }
      return errors;
    },
    [createSourceFromRaw],
  );

  const addPastedSource = useCallback(
    (name: string, category: SourceCategory, format: SourceFormat, content: string): string | null => {
      const cleanName = name.trim() || `pasted-${category}.${format}`;
      const byteSize = new Blob([content]).size;
      const validation = validateFileInput(
        cleanName.includes('.') ? cleanName : `${cleanName}.${format}`,
        byteSize,
      );
      if (!validation.valid) {
        return validation.error || 'Invalid pasted content.';
      }
      const result = createSourceFromRaw(cleanName, category, format, content);
      if (result.error || !result.source) {
        return result.error || 'Unable to parse pasted content.';
      }
      setSources((prev) => [...prev, result.source!]);
      setStatusAnnouncement(`Added pasted source "${result.source.name}".`);
      setErrorBanner(null);
      return null;
    },
    [createSourceFromRaw],
  );

  const loadSampleDataset = useCallback(async () => {
    const { SAMPLE_YEAR_FILES } = await import('../data/sampleYearDataset');
    const loaded: DataSource[] = [];
    for (const spec of SAMPLE_YEAR_FILES) {
      const res = createSourceFromRaw(spec.name, spec.category, spec.format, spec.content, Boolean(spec.defaultPrivate));
      if (res.source) loaded.push(res.source);
    }
    setSources(loaded);
    setReport(null);
    setChatMessages([]);
    setActionPlan(null);
    setErrorBanner(null);
    setStatusAnnouncement('Loaded 4 realistic sample Q1–Q4 sources ready for AI synthesis.');
  }, [createSourceFromRaw]);

  const removeSource = useCallback((id: string) => {
    setSources((prev) => prev.filter((s) => s.id !== id));
    setStatusAnnouncement('Removed data source.');
  }, []);

  const toggleSourcePrivacy = useCallback((id: string) => {
    setSources((prev) => prev.map((s) => (s.id === id ? { ...s, isPrivate: !s.isPrivate } : s)));
  }, []);

  const toggleInsightPrivacy = useCallback((id: string) => {
    setReport((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        insights: prev.insights.map((ins) => (ins.id === id ? { ...ins, isPrivate: !ins.isPrivate } : ins)),
      };
    });
  }, []);

  const toggleChatPrivacy = useCallback((id: string) => {
    setChatMessages((prev) => prev.map((m) => (m.id === id ? { ...m, isPrivate: !m.isPrivate } : m)));
  }, []);

  const runSynthesis = useCallback(async () => {
    if (sources.length === 0) {
      setErrorBanner('Upload at least one source or click "Load Sample Year Dataset" before synthesizing.');
      return;
    }

    setIsSynthesizing(true);
    setErrorBanner(null);
    setStatusAnnouncement('Analyzing your year-in-review sources and grounding citations...');

    try {
      const { report: nextReport, fallbackNotice } = await generateYearSynthesis(
        sources,
        { apiKey: effectiveApiKey, provider: aiProvider, model: aiModel },
        useLocalPreview,
      );
      setReport(nextReport);
      setActiveTab('insights');
      if (fallbackNotice) {
        setErrorBanner(fallbackNotice);
      }
      setStatusAnnouncement(
        `Synthesis complete: ${nextReport.insights.length} insights generated in ${
          nextReport.mode === 'gemini' ? `${AI_PROVIDER_CATALOG[aiProvider].label}` : 'Local Preview'
        } mode.`,
      );
    } finally {
      setIsSynthesizing(false);
    }
  }, [sources, effectiveApiKey, aiProvider, aiModel, useLocalPreview, setActiveTab]);

  const sendChatQuestion = useCallback(
    async (question: string) => {
      const trimmed = question.trim();
      if (!trimmed) return;
      if (sources.length === 0) {
        setErrorBanner('Please load or upload data sources before asking questions.');
        return;
      }

      const userMsg: ChatMessage = {
        id: `chat-u-${Date.now()}`,
        role: 'user',
        content: sanitizeTextInput(trimmed),
        isPrivate: false,
        timestamp: new Date().toISOString(),
      };

      setChatMessages((prev) => [...prev, userMsg]);
      setIsChatLoading(true);
      setErrorBanner(null);
      setStatusAnnouncement('Searching your year records to answer your question...');

      try {
        const res = await askYearQuestion(
          trimmed,
          sources,
          report,
          [...chatMessages, userMsg],
          { apiKey: effectiveApiKey, provider: aiProvider, model: aiModel },
          useLocalPreview,
        );

        const aiMsg: ChatMessage = {
          id: `chat-a-${Date.now()}`,
          role: 'assistant',
          content: res.answer,
          citations: res.citations,
          insufficientEvidence: res.insufficientEvidence,
          isPrivate: false,
          timestamp: new Date().toISOString(),
        };

        setChatMessages((prev) => [...prev, aiMsg]);
        if (res.fallbackNotice) setErrorBanner(res.fallbackNotice);
        setStatusAnnouncement('Answer ready.');
      } finally {
        setIsChatLoading(false);
      }
    },
    [sources, report, chatMessages, effectiveApiKey, aiProvider, aiModel, useLocalPreview],
  );

  const challengeInsight = useCallback(
    async (insightId: string, counterContext: string) => {
      if (!report || !counterContext.trim()) return;
      const target = report.insights.find((i) => i.id === insightId);
      if (!target) return;

      setChallengingInsightId(insightId);
      setErrorBanner(null);
      setStatusAnnouncement(`Re-evaluating insight "${target.title}" with your counter-context...`);

      try {
        const updated = await challengeInsightWithAI(
          target,
          counterContext,
          sources,
          { apiKey: effectiveApiKey, provider: aiProvider, model: aiModel },
          useLocalPreview,
        );

        setReport((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            insights: prev.insights.map((ins) => {
              if (ins.id !== insightId) return ins;
              return {
                ...ins,
                title: updated.updatedTitle,
                summary: updated.updatedSummary,
                confidence: updated.updatedConfidence,
                revisedByUserChallenge: true,
                challengedHistory: [
                  ...ins.challengedHistory,
                  {
                    id: `chal-${Date.now()}`,
                    userContext: sanitizeTextInput(counterContext),
                    updatedReasoning: updated.updatedReasoning,
                    timestamp: new Date().toISOString(),
                  },
                ],
              };
            }),
          };
        });

        if (updated.fallbackNotice) setErrorBanner(updated.fallbackNotice);
        setStatusAnnouncement(`Updated insight "${updated.updatedTitle}".`);
      } finally {
        setChallengingInsightId(null);
      }
    },
    [report, sources, effectiveApiKey, aiProvider, aiModel, useLocalPreview],
  );

  const runActionPlanGeneration = useCallback(async () => {
    if (!report) {
      setErrorBanner('Run AI Synthesis first so the Action Plan is grounded in your validated insights.');
      return;
    }

    setIsPlanLoading(true);
    setErrorBanner(null);
    setStatusAnnouncement('Building your realistic Q1–Q4 next-year action plan...');

    try {
      const { plan, fallbackNotice } = await generateNextYearPlan(
        report,
        sources,
        { apiKey: effectiveApiKey, provider: aiProvider, model: aiModel },
        useLocalPreview,
      );
      setActionPlan(plan);
      setActiveTab('plan');
      if (fallbackNotice) setErrorBanner(fallbackNotice);
      setStatusAnnouncement('Next-Year Q1–Q4 Action Plan generated.');
    } finally {
      setIsPlanLoading(false);
    }
  }, [report, sources, effectiveApiKey, aiProvider, aiModel, useLocalPreview, setActiveTab]);

  const clearAllData = useCallback(() => {
    setSources([]);
    setReport(null);
    setChatMessages([]);
    setActionPlan(null);
    setErrorBanner(null);
    clearGeminiCache();
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Ignore
    }
    setActiveTab('ingest');
    setStatusAnnouncement('Cleared all uploaded data, insights, chat history, and action plan.');
  }, [storageKey]);

  const shareableStory = useMemo(
    () => buildShareableStory(sources, report, chatMessages, actionPlan),
    [sources, report, chatMessages, actionPlan],
  );

  const value: YearReviewContextValue = useMemo(
    () => ({
      activeTab,
      setActiveTab,
      theme,
      toggleTheme,
      apiKey: effectiveApiKey,
      setSessionApiKey,
      aiProvider,
      aiModel,
      setAiProviderAndModel,
      hasEnvApiKey: Boolean(envApiKey),
      useLocalPreview,
      setUseLocalPreview,
      isApiModalOpen,
      setIsApiModalOpen,
      currentUser,
      isAuthModalOpen,
      setIsAuthModalOpen,
      signInUser,
      registerUser,
      signInDemo,
      signOutUser,
      sources,
      report,
      chatMessages,
      actionPlan,
      shareableStory,
      isSynthesizing,
      isChatLoading,
      isPlanLoading,
      challengingInsightId,
      statusAnnouncement,
      errorBanner,
      clearErrorBanner,
      addFiles,
      addPastedSource,
      loadSampleDataset,
      removeSource,
      toggleSourcePrivacy,
      toggleInsightPrivacy,
      toggleChatPrivacy,
      runSynthesis,
      sendChatQuestion,
      challengeInsight,
      runActionPlanGeneration,
      clearAllData,
    }),
    [
      activeTab,
      theme,
      toggleTheme,
      effectiveApiKey,
      setSessionApiKey,
      aiProvider,
      aiModel,
      setAiProviderAndModel,
      envApiKey,
      useLocalPreview,
      isApiModalOpen,
      currentUser,
      isAuthModalOpen,
      signInUser,
      registerUser,
      signInDemo,
      signOutUser,
      sources,
      report,
      chatMessages,
      actionPlan,
      shareableStory,
      isSynthesizing,
      isChatLoading,
      isPlanLoading,
      challengingInsightId,
      statusAnnouncement,
      errorBanner,
      clearErrorBanner,
      addFiles,
      addPastedSource,
      loadSampleDataset,
      removeSource,
      toggleSourcePrivacy,
      toggleInsightPrivacy,
      toggleChatPrivacy,
      runSynthesis,
      sendChatQuestion,
      challengeInsight,
      runActionPlanGeneration,
      clearAllData,
    ],
  );

  return <YearReviewContext.Provider value={value}>{children}</YearReviewContext.Provider>;
};

export function useYearReview(): YearReviewContextValue {
  const ctx = useContext(YearReviewContext);
  if (!ctx) {
    throw new Error('useYearReview must be used within a YearReviewProvider.');
  }
  return ctx;
}
