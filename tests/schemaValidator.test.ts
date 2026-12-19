import { describe, expect, it } from 'vitest';
import { validateSynthesisResponse } from '../src/utils/schemaValidator';

describe('schemaValidator & honesty guardrail', () => {
  it('accepts a well-grounded synthesis response', () => {
    const payload = {
      yearLabel: '2026',
      executiveHonestSummary: 'Balanced year with strong Q3 recovery.',
      insights: [
        {
          category: 'pattern',
          title: 'Deep Work Drives Output',
          summary: 'Protected mornings boosted shipping velocity.',
          confidence: 'high',
          evidence: [
            {
              sourceName: 'journal.md',
              date: '2026-07-14',
              quote: 'Protected deep work mornings restored focus.',
            },
          ],
        },
      ],
      evidenceGaps: [
        {
          area: 'Sleep logs',
          timePeriod: 'Q1-Q4',
          reason: 'No sleep data was uploaded.',
        },
      ],
    };

    const result = validateSynthesisResponse(payload, [], 'gemini');
    expect(result.valid).toBe(true);
    expect(result.report?.insights[0].confidence).toBe('high');
    expect(result.report?.evidenceGaps).toHaveLength(1);
  });

  it('downgrades confidence to insufficient when evidence citations are missing', () => {
    const payload = {
      yearLabel: '2026',
      executiveHonestSummary: 'Test summary.',
      insights: [
        {
          category: 'blind_spot',
          title: 'Ungrounded Claim',
          summary: 'Claims high confidence without quotes.',
          confidence: 'high',
          evidence: [],
        },
      ],
      evidenceGaps: [],
    };

    const result = validateSynthesisResponse(payload, [], 'gemini');
    expect(result.valid).toBe(true);
    expect(result.report?.insights[0].confidence).toBe('insufficient');
    expect(result.report?.insights[0].insufficientReason).toContain('Insufficient Evidence');
  });

  it('rejects malformed payloads missing required fields', () => {
    const result = validateSynthesisResponse({ executiveHonestSummary: '', insights: [] }, [], 'gemini');
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});
