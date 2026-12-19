import type {
  ConfidenceLevel,
  DataSource,
  EvidenceCitation,
  EvidenceGap,
  InsightCategory,
  InsightItem,
  SynthesisReport,
} from '../types';
import { computeQuarterCoverage } from './parsers';

export interface RawInsightPayload {
  category?: unknown;
  title?: unknown;
  summary?: unknown;
  confidence?: unknown;
  insufficientReason?: unknown;
  evidence?: unknown;
}

export interface RawSynthesisPayload {
  yearLabel?: unknown;
  executiveHonestSummary?: unknown;
  insights?: unknown;
  evidenceGaps?: unknown;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  report?: SynthesisReport;
}

const VALID_CATEGORIES: InsightCategory[] = ['pattern', 'turning_point', 'blind_spot'];
const VALID_CONFIDENCES: ConfidenceLevel[] = ['high', 'moderate', 'insufficient'];

function sanitizeCitations(rawEvidence: unknown): EvidenceCitation[] {
  if (!Array.isArray(rawEvidence)) return [];
  const citations: EvidenceCitation[] = [];

  for (const item of rawEvidence) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const sourceName = typeof obj.sourceName === 'string' ? obj.sourceName.trim() : '';
    const date = typeof obj.date === 'string' ? obj.date.trim() : 'Undated';
    const quote = typeof obj.quote === 'string' ? obj.quote.trim() : '';

    if (sourceName && quote) {
      citations.push({ sourceName, date: date || 'Undated', quote });
    }
  }
  return citations;
}

/**
 * Validates and normalizes AI synthesis JSON output against our strict Evidence Grounding schema.
 * Enforces the Honesty Guardrail: any insight claiming high/moderate confidence without valid
 * evidence citations is automatically downgraded to "insufficient".
 */
export function validateSynthesisResponse(
  payload: unknown,
  sources: DataSource[],
  mode: 'gemini' | 'local-preview',
): ValidationResult {
  const errors: string[] = [];

  if (!payload || typeof payload !== 'object') {
    return { valid: false, errors: ['AI response payload must be a JSON object.'] };
  }

  const raw = payload as RawSynthesisPayload;
  const executiveHonestSummary =
    typeof raw.executiveHonestSummary === 'string' ? raw.executiveHonestSummary.trim() : '';

  if (!executiveHonestSummary) {
    errors.push('Missing or empty "executiveHonestSummary".');
  }

  if (!Array.isArray(raw.insights) || raw.insights.length === 0) {
    errors.push('Missing or empty "insights" array.');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const rawInsights = raw.insights as RawInsightPayload[];
  const insights: InsightItem[] = [];

  rawInsights.forEach((item, index) => {
    if (!item || typeof item !== 'object') {
      errors.push(`Insight at index ${index} is not an object.`);
      return;
    }

    const category = VALID_CATEGORIES.includes(item.category as InsightCategory)
      ? (item.category as InsightCategory)
      : 'pattern';

    const title = typeof item.title === 'string' ? item.title.trim() : '';
    const summary = typeof item.summary === 'string' ? item.summary.trim() : '';

    if (!title || !summary) {
      errors.push(`Insight at index ${index} is missing title or summary.`);
      return;
    }

    let confidence: ConfidenceLevel = VALID_CONFIDENCES.includes(item.confidence as ConfidenceLevel)
      ? (item.confidence as ConfidenceLevel)
      : 'insufficient';

    const evidence = sanitizeCitations(item.evidence);
    let insufficientReason =
      typeof item.insufficientReason === 'string' ? item.insufficientReason.trim() : undefined;

    // Programmatic Honesty Guardrail: no ungrounded claims allowed
    if (evidence.length === 0 && confidence !== 'insufficient') {
      confidence = 'insufficient';
      insufficientReason =
        insufficientReason ||
        'Downgraded to Insufficient Evidence: no verifiable source quote was attached.';
    }

    if (confidence === 'insufficient' && !insufficientReason) {
      insufficientReason = 'Available records are too sparse or ambiguous to confirm this pattern.';
    }

    insights.push({
      id: `insight-${index + 1}-${category}`,
      category,
      title,
      summary,
      confidence,
      insufficientReason,
      evidence,
      isPrivate: false,
      challengedHistory: [],
    });
  });

  if (insights.length === 0) {
    return { valid: false, errors: [...errors, 'No valid insights remained after schema validation.'] };
  }

  const evidenceGaps: EvidenceGap[] = [];
  if (Array.isArray(raw.evidenceGaps)) {
    for (const gap of raw.evidenceGaps) {
      if (!gap || typeof gap !== 'object') continue;
      const g = gap as Record<string, unknown>;
      const area = typeof g.area === 'string' ? g.area.trim() : '';
      const reason = typeof g.reason === 'string' ? g.reason.trim() : '';
      const timePeriod = typeof g.timePeriod === 'string' ? g.timePeriod.trim() : undefined;
      if (area && reason) {
        evidenceGaps.push({ area, reason, timePeriod });
      }
    }
  }

  const yearLabel =
    typeof raw.yearLabel === 'string' && raw.yearLabel.trim() ? raw.yearLabel.trim() : '2026';

  return {
    valid: true,
    errors,
    report: {
      generatedAt: new Date().toISOString(),
      mode,
      yearLabel,
      executiveHonestSummary,
      insights,
      evidenceGaps,
      coverageByQuarter: computeQuarterCoverage(sources),
    },
  };
}
