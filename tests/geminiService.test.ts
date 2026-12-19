import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  askYearQuestion,
  challengeInsightWithAI,
  clearGeminiCache,
  generateNextYearPlan,
  generateYearSynthesis,
} from '../src/services/geminiService';
import type { DataSource } from '../src/types';

const sampleSources: DataSource[] = [
  {
    id: 's1',
    name: 'journal.md',
    category: 'journal',
    format: 'md',
    sizeBytes: 120,
    rawContent: '2026-05-20: Exhausted after back-to-back syncs.',
    compactSummary: '- 2026-05-20: Exhausted after back-to-back syncs.',
    records: [
      {
        id: 'r1',
        date: '2026-05-20',
        summary: 'Exhausted after back-to-back syncs.',
        rawLine: '2026-05-20: Exhausted after back-to-back syncs.',
      },
    ],
    isPrivate: false,
    uploadedAt: '2026-12-19T00:00:00Z',
  },
];

describe('geminiService structured JSON, retry, caching, and fallback', () => {
  beforeEach(() => {
    clearGeminiCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('calls Gemini structured endpoint, validates output, and caches repeat synthesis calls', async () => {
    const geminiPayload = {
      yearLabel: '2026',
      executiveHonestSummary: 'Meeting overload drove May exhaustion.',
      insights: [
        {
          category: 'pattern',
          title: 'Back-to-Back Sync Fatigue',
          summary: 'Consecutive meetings depleted energy.',
          confidence: 'high',
          evidence: [
            {
              sourceName: 'journal.md',
              date: '2026-05-20',
              quote: 'Exhausted after back-to-back syncs.',
            },
          ],
        },
      ],
      evidenceGaps: [],
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: JSON.stringify(geminiPayload) }] } }],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const first = await generateYearSynthesis(sampleSources, { apiKey: 'test-key' }, false);
    const second = await generateYearSynthesis(sampleSources, { apiKey: 'test-key' }, false);

    expect(first.report.mode).toBe('gemini');
    expect(first.report.insights[0].title).toBe('Back-to-Back Sync Fatigue');
    expect(second.report.insights[0].title).toBe('Back-to-Back Sync Fatigue');
    // Second call served from in-memory cache
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('retries transient 429 errors once and falls back gracefully on persistent failure', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ error: { message: 'Quota exceeded' } }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await generateYearSynthesis(sampleSources, { apiKey: 'test-key' }, false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.report.mode).toBe('local-preview');
    expect(result.fallbackNotice).toContain('Quota exceeded');
  });

  it('enforces safe Gemini model allowlist in endpoint URL', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    answer: 'May drained you due to syncs.',
                    insufficientEvidence: false,
                    citations: [{ sourceName: 'journal.md', date: '2026-05-20', quote: 'Exhausted' }],
                  }),
                },
              ],
            },
          },
        ],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await askYearQuestion(
      'Which month drained me?',
      sampleSources,
      null,
      [],
      { apiKey: 'test-key', model: '../../evil-path' },
      false,
    );

    const calledUrl = String(fetchMock.mock.calls[0][0]);
    expect(calledUrl).toContain('/models/gemini-2.5-flash:generateContent');
    expect(calledUrl).not.toContain('evil-path');
  });

  it('handles challenge updates and action plan generation cleanly in local preview mode', async () => {
    const { report } = await generateYearSynthesis(sampleSources, { apiKey: '' }, true);
    const challenged = await challengeInsightWithAI(
      report.insights[0],
      'That sprint was intentional.',
      sampleSources,
      { apiKey: '' },
      true,
    );
    expect(challenged.updatedSummary).toContain('That sprint was intentional.');

    const { plan } = await generateNextYearPlan(report, sampleSources, { apiKey: '' }, true);
    expect(plan.quarters).toHaveLength(4);
  });

  it('supports free open-source providers (OpenRouter, Groq, Ollama) with JSON fence stripping', async () => {
    const payload = {
      yearLabel: '2026',
      executiveHonestSummary: 'Open-source model synthesis.',
      insights: [
        {
          category: 'pattern',
          title: 'Sync Fatigue',
          summary: 'Meetings caused fatigue.',
          confidence: 'high',
          evidence: [{ sourceName: 'journal.md', date: '2026-05-20', quote: 'Exhausted after back-to-back syncs.' }],
        },
      ],
      evidenceGaps: [],
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: '```json\n' + JSON.stringify(payload) + '\n```' } }],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const openRouterRes = await generateYearSynthesis(
      sampleSources,
      { apiKey: 'or-key', provider: 'openrouter', model: 'meta-llama/llama-3.3-70b-instruct:free' },
      false,
    );
    expect(openRouterRes.report.insights[0].title).toBe('Sync Fatigue');
    expect(String(fetchMock.mock.calls[0][0])).toBe('https://openrouter.ai/api/v1/chat/completions');

    // Ollama works locally without an API key
    const ollamaRes = await generateYearSynthesis(
      sampleSources,
      { apiKey: '', provider: 'ollama', model: 'llama3.2' },
      false,
    );
    expect(ollamaRes.report.insights[0].title).toBe('Sync Fatigue');
    expect(String(fetchMock.mock.calls[1][0])).toBe('http://localhost:11434/v1/chat/completions');
  });
});
