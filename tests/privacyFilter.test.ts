import { describe, expect, it } from 'vitest';
import type { ChatMessage, DataSource, SynthesisReport } from '../src/types';
import { buildPrivacySafeInput, buildShareableStory } from '../src/utils/privacyFilter';

describe('privacyFilter', () => {
  const publicSource: DataSource = {
    id: 'src-pub',
    name: 'project-retro.txt',
    category: 'project',
    format: 'txt',
    sizeBytes: 200,
    rawContent: '2026-10-05: Shipped AI Migration cleanly.',
    compactSummary: '2026-10-05: Shipped AI Migration cleanly.',
    records: [{ id: 'r1', date: '2026-10-05', summary: 'Shipped AI Migration cleanly.', rawLine: '' }],
    isPrivate: false,
    uploadedAt: '2026-12-01T00:00:00Z',
  };

  const privateSource: DataSource = {
    id: 'src-priv',
    name: 'therapy-secret-notes.md',
    category: 'journal',
    format: 'md',
    sizeBytes: 200,
    rawContent: '2026-06-20: Discussed confidential anxiety trigger.',
    compactSummary: '2026-06-20: Discussed confidential anxiety trigger.',
    records: [
      {
        id: 'r2',
        date: '2026-06-20',
        summary: 'Discussed confidential anxiety trigger.',
        rawLine: '',
      },
    ],
    isPrivate: true,
    uploadedAt: '2026-12-01T00:00:00Z',
  };

  const report: SynthesisReport = {
    generatedAt: '2026-12-10T00:00:00Z',
    mode: 'local-preview',
    yearLabel: '2026',
    executiveHonestSummary: 'Public summary.',
    evidenceGaps: [],
    coverageByQuarter: [],
    insights: [
      {
        id: 'ins-pub',
        category: 'pattern',
        title: 'Protected Deep Work Improved Delivery',
        summary: 'Shipping accelerated once focus mornings were protected.',
        confidence: 'high',
        evidence: [{ sourceName: 'project-retro.txt', date: '2026-10-05', quote: 'Shipped AI Migration cleanly.' }],
        isPrivate: false,
        challengedHistory: [],
      },
      {
        id: 'ins-priv-flag',
        category: 'blind_spot',
        title: 'Personal Burnout Therapy Pattern',
        summary: 'Private mental health reflection.',
        confidence: 'moderate',
        evidence: [{ sourceName: 'project-retro.txt', date: '2026-10-05', quote: 'Shipped AI Migration cleanly.' }],
        isPrivate: true,
        challengedHistory: [],
      },
      {
        id: 'ins-derived-priv',
        category: 'turning_point',
        title: 'Confidential Anxiety Shift',
        summary: 'Derived strictly from therapy-secret-notes.md.',
        confidence: 'moderate',
        evidence: [
          {
            sourceName: 'therapy-secret-notes.md',
            date: '2026-06-20',
            quote: 'Discussed confidential anxiety trigger.',
          },
        ],
        isPrivate: false,
        challengedHistory: [],
      },
    ],
  };

  const chatMessages: ChatMessage[] = [
    {
      id: 'c1',
      role: 'user',
      content: 'Public question about Q4?',
      isPrivate: false,
      timestamp: '2026-12-10T00:00:00Z',
    },
    {
      id: 'c2',
      role: 'assistant',
      content: 'Confidential salary and medical note response.',
      isPrivate: true,
      timestamp: '2026-12-10T00:01:00Z',
    },
  ];

  it('strictly excludes private sources, private insights, private-only derived insights, and private chat snippets', () => {
    const safe = buildPrivacySafeInput([publicSource, privateSource], report, chatMessages, null);
    expect(safe.publicSources.map((s) => s.id)).toEqual(['src-pub']);
    expect(safe.publicInsights.map((i) => i.id)).toEqual(['ins-pub']);
    expect(safe.publicChatMessages.map((m) => m.id)).toEqual(['c1']);
    expect(safe.redactedCount).toBe(4);
  });

  it('verifies generated ShareableStory contains zero private terms', () => {
    const story = buildShareableStory([publicSource, privateSource], report, chatMessages, null);
    const serialized = JSON.stringify(story).toLowerCase();

    expect(story.privacyVerified).toBe(true);
    expect(story.redactedCount).toBe(4);
    expect(serialized).not.toContain('therapy-secret-notes');
    expect(serialized).not.toContain('personal burnout therapy pattern');
    expect(serialized).not.toContain('confidential anxiety');
    expect(serialized).not.toContain('confidential salary');
    expect(serialized).toContain('protected deep work improved delivery');
  });
});
