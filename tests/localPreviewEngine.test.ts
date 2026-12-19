import { describe, expect, it } from 'vitest';
import { SAMPLE_YEAR_FILES } from '../src/data/sampleYearDataset';
import {
  runLocalActionPlan,
  runLocalChallengeUpdate,
  runLocalChatAnswer,
  runLocalSynthesis,
} from '../src/services/localPreviewEngine';
import type { DataSource } from '../src/types';
import { parseSourceContent } from '../src/utils/parsers';

function buildSampleSources(): DataSource[] {
  return SAMPLE_YEAR_FILES.map((spec, idx) => {
    const parsed = parseSourceContent(spec.name, spec.category, spec.format, spec.content);
    return {
      id: `sample-${idx}`,
      name: spec.name,
      category: spec.category,
      format: spec.format,
      sizeBytes: spec.content.length,
      rawContent: spec.content,
      compactSummary: parsed.compactSummary,
      records: parsed.records,
      isPrivate: false,
      uploadedAt: '2026-12-19T00:00:00Z',
    };
  });
}

describe('localPreviewEngine end-to-end workflows', () => {
  it('synthesizes sample dataset with grounded citations and honest August/sleep gap', () => {
    const sources = buildSampleSources();
    const report = runLocalSynthesis(sources);

    expect(report.insights.length).toBeGreaterThanOrEqual(4);
    expect(report.insights.some((i) => i.confidence === 'insufficient')).toBe(true);
    expect(report.evidenceGaps.some((g) => g.timePeriod?.includes('Aug'))).toBe(true);
    for (const insight of report.insights) {
      if (insight.confidence !== 'insufficient') {
        expect(insight.evidence.length).toBeGreaterThan(0);
      }
    }
  });

  it('answers drained-month and missing-August questions with citations or insufficient badge', () => {
    const sources = buildSampleSources();
    const report = runLocalSynthesis(sources);

    const drained = runLocalChatAnswer('Which months drained me most, and why?', sources, report);
    expect(drained.insufficientEvidence).toBe(false);
    expect(drained.citations?.length).toBeGreaterThan(0);

    const august = runLocalChatAnswer('What happened in August with my sleep?', sources, report);
    expect(august.insufficientEvidence).toBe(true);

    const fitness = runLocalChatAnswer('How much did I spend on fitness?', sources, report);
    expect(fitness.insufficientEvidence).toBe(false);
    expect(fitness.content).toContain('4,800.00');
  });

  it('updates an insight when challenged and builds a Q1-Q4 action plan', () => {
    const sources = buildSampleSources();
    const report = runLocalSynthesis(sources);
    const first = report.insights[0];

    const challenged = runLocalChallengeUpdate(first, 'May overtime was a planned launch sprint.');
    expect(challenged.updatedSummary).toContain('May overtime was a planned launch sprint.');

    const plan = runLocalActionPlan(report);
    expect(plan.quarters).toHaveLength(4);
    expect(plan.quarters.map((q) => q.quarter)).toEqual(['Q1', 'Q2', 'Q3', 'Q4']);
  });
});
