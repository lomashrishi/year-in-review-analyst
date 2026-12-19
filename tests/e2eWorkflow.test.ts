import { describe, expect, it } from 'vitest';
import { SAMPLE_YEAR_FILES } from '../src/data/sampleYearDataset';
import {
  runLocalActionPlan,
  runLocalChallengeUpdate,
  runLocalChatAnswer,
  runLocalSynthesis,
} from '../src/services/localPreviewEngine';
import type { ChatMessage, DataSource } from '../src/types';
import { parseSourceContent } from '../src/utils/parsers';
import { buildShareableStory } from '../src/utils/privacyFilter';
import { sanitizeTextInput, validateFileInput, wrapPromptData } from '../src/utils/sanitizer';
import { validateSynthesisResponse } from '../src/utils/schemaValidator';

describe('end-to-end connected 5-step workflow verification', () => {
  it('connects Ingestion -> Synthesis -> Challenge -> Chat -> Action Plan -> Privacy-Safe Story', () => {
    // Step 1: Multi-format ingestion + privacy toggle on journal
    const sources: DataSource[] = SAMPLE_YEAR_FILES.map((spec, idx) => {
      const check = validateFileInput(spec.name, spec.content.length);
      expect(check.valid).toBe(true);
      const clean = sanitizeTextInput(spec.content);
      const parsed = parseSourceContent(spec.name, spec.category, spec.format, clean);
      expect(parsed.error).toBeUndefined();
      expect(parsed.records.length).toBeGreaterThan(0);

      return {
        id: `src-${idx}`,
        name: spec.name,
        category: spec.category,
        format: spec.format,
        sizeBytes: clean.length,
        rawContent: clean,
        compactSummary: parsed.compactSummary,
        records: parsed.records,
        isPrivate: spec.name === 'journal-notes-2026.md',
        uploadedAt: '2026-12-19T00:00:00Z',
      };
    });

    // Step 2: Prompt wrapping + Synthesis + Honesty Guardrail validation
    const wrapped = wrapPromptData(sources);
    expect(wrapped).toContain('<user_data>');
    expect(wrapped).toContain('</user_data>');

    const report = runLocalSynthesis(sources);
    const revalidated = validateSynthesisResponse(report, sources, 'local-preview');
    expect(revalidated.valid).toBe(true);
    expect(report.insights.some((i) => i.confidence === 'insufficient')).toBe(true);

    // Step 3: Challenge an insight & Ask Anything
    const target = report.insights[0];
    const challenge = runLocalChallengeUpdate(target, 'May overtime was a planned launch sprint');
    target.summary = challenge.updatedSummary;
    target.revisedByUserChallenge = true;

    const drainedAns = runLocalChatAnswer('Which months drained me most, and why?', sources, report);
    expect(drainedAns.insufficientEvidence).toBe(false);
    expect(drainedAns.citations?.length).toBeGreaterThan(0);

    const augustAns = runLocalChatAnswer('What happened in August and how was my sleep?', sources, report);
    expect(augustAns.insufficientEvidence).toBe(true);

    const chatMessages: ChatMessage[] = [
      {
        id: 'm1',
        role: 'user',
        content: 'Confidential salary reflection should not be shared.',
        isPrivate: true,
        timestamp: '2026-12-19T00:00:00Z',
      },
      {
        id: 'm2',
        role: 'assistant',
        content: drainedAns.content,
        citations: drainedAns.citations,
        insufficientEvidence: drainedAns.insufficientEvidence,
        isPrivate: false,
        timestamp: '2026-12-19T00:01:00Z',
      },
    ];

    // Step 4: Q1-Q4 Next-Year Action Plan
    const plan = runLocalActionPlan(report);
    expect(plan.quarters).toHaveLength(4);
    expect(plan.quarters.every((q) => q.measurableHabits.length >= 2 && q.milestones.length >= 2)).toBe(true);

    // Step 5: Privacy-Safe Shareable Story strictly excludes private journal & private chat
    const story = buildShareableStory(sources, report, chatMessages, plan);
    const storyJson = JSON.stringify(story).toLowerCase();

    expect(story.privacyVerified).toBe(true);
    expect(story.redactedCount).toBeGreaterThanOrEqual(2);
    expect(storyJson).not.toContain('journal-notes-2026.md');
    expect(storyJson).not.toContain('confidential salary reflection');
  });
});
