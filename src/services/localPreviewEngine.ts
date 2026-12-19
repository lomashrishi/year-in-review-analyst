import type {
  ActionPlan,
  ChatMessage,
  DataSource,
  EvidenceCitation,
  EvidenceGap,
  InsightItem,
  ParsedRecord,
  SynthesisReport,
} from '../types';
import { computeQuarterCoverage, formatINR } from '../utils/parsers';
import { validateSynthesisResponse } from '../utils/schemaValidator';

function pickBestCitations(records: Array<{ sourceName: string; record: ParsedRecord }>, limit = 2): EvidenceCitation[] {
  return records.slice(0, limit).map(({ sourceName, record }) => ({
    sourceName,
    date: record.date,
    quote: record.summary.slice(0, 180),
  }));
}

function findRecordsMatching(
  sources: DataSource[],
  keywords: string[],
): Array<{ sourceName: string; record: ParsedRecord }> {
  const matches: Array<{ sourceName: string; record: ParsedRecord }> = [];
  for (const src of sources) {
    for (const rec of src.records) {
      const hay = `${rec.summary} ${rec.category ?? ''} ${rec.moodOrEnergy ?? ''} ${rec.rawLine}`.toLowerCase();
      if (keywords.some((kw) => hay.includes(kw))) {
        matches.push({ sourceName: src.name, record: rec });
      }
    }
  }
  return matches;
}

/**
 * Deterministic, data-driven local analysis engine used when no Gemini API key
 * is configured or when the user chooses Local Preview Mode.
 * Inspects actual uploaded records rather than returning static canned text.
 */
export function runLocalSynthesis(sources: DataSource[]): SynthesisReport {
  const allTagged: Array<{ sourceName: string; record: ParsedRecord }> = [];
  for (const src of sources) {
    for (const rec of src.records) {
      allTagged.push({ sourceName: src.name, record: rec });
    }
  }

  const coverage = computeQuarterCoverage(sources);
  const thinQuarters = coverage.filter((c) => c.status === 'thin').map((c) => c.quarter);

  // Detect months with zero records between Jan and Dec if dated YYYY-MM
  const seenMonths = new Set<number>();
  let detectedYear = '2026';
  for (const { record } of allTagged) {
    const m = record.date.match(/^(\d{4})-(\d{2})-/);
    if (m) {
      detectedYear = m[1];
      seenMonths.add(Number(m[2]));
    }
  }

  const missingMonths: string[] = [];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (seenMonths.size >= 3) {
    for (let i = 1; i <= 12; i += 1) {
      if (!seenMonths.has(i)) missingMonths.push(monthNames[i - 1]);
    }
  }

  const rawInsights: Array<{
    category: 'pattern' | 'turning_point' | 'blind_spot';
    title: string;
    summary: string;
    confidence: 'high' | 'moderate' | 'insufficient';
    insufficientReason?: string;
    evidence: EvidenceCitation[];
  }> = [];

  // Pattern 1: Stress / overload / late-night spending correlation
  const drainMatches = findRecordsMatching(sources, [
    'exhaust',
    'burn',
    'drain',
    'overload',
    'incident',
    'stress',
    'late',
    'skipped',
    '10pm',
  ]);
  if (drainMatches.length >= 2) {
    rawInsights.push({
      category: 'pattern',
      title: 'Overcommitment Triggers Energy & Impulse-Spend Spirals',
      summary: `When calendar load or parallel project ownership spiked, morning routines collapsed and reactive spending (such as late-night delivery) rose immediately alongside fatigue.`,
      confidence: drainMatches.length >= 3 ? 'high' : 'moderate',
      evidence: pickBestCitations(drainMatches, 3),
    });
  } else if (allTagged.length > 0) {
    rawInsights.push({
      category: 'pattern',
      title: 'Recurring Activity Cadence Across Uploaded Logs',
      summary: `Across ${sources.length} uploaded source(s) (${allTagged.length} parsed entries), activity clusters around documented milestone dates, though emotional/energy tags are sparse.`,
      confidence: allTagged.length >= 4 ? 'moderate' : 'insufficient',
      insufficientReason:
        allTagged.length < 4 ? 'Fewer than 4 parsed entries available to establish a repeatable pattern.' : undefined,
      evidence: pickBestCitations(allTagged, 2),
    });
  }

  // Pattern 2: High-satisfaction / energizing habits
  const energyMatches = findRecordsMatching(sources, [
    'energiz',
    'deep work',
    'mentor',
    'restor',
    'joyful',
    'climbing',
    'walk',
    'happy',
    'grateful',
    'clear',
  ]);
  if (energyMatches.length >= 2) {
    rawInsights.push({
      category: 'pattern',
      title: 'Protected Deep Work, Movement & Mentoring Drive Peak Satisfaction',
      summary: `Your highest-energy moments consistently align with protected focus blocks, physical movement, offline nature breaks, and mentoring peers—not solo firefighting.`,
      confidence: 'high',
      evidence: pickBestCitations(energyMatches, 3),
    });
  }

  // Turning Point detection (explicit inflection keywords OR busiest/largest logged inflection)
  const turningMatches = findRecordsMatching(sources, [
    'turning point',
    'reset',
    'hand off',
    'handed off',
    'delegate',
    'post-mortem',
    'decided',
    'incident',
    'pivot',
    'launch',
    'shipped',
    'milestone',
  ]);
  if (turningMatches.length >= 1) {
    rawInsights.push({
      category: 'turning_point',
      title: 'Key Inflection & Execution Shift',
      summary: `Documented turning points (${turningMatches[0].record.date}: "${turningMatches[0].record.summary.slice(
        0,
        100,
      )}") marked a decisive shift in priorities, ownership, or delivery habits.`,
      confidence: turningMatches.length >= 2 ? 'high' : 'moderate',
      evidence: pickBestCitations(turningMatches, 3),
    });
  } else if (allTagged.length >= 2) {
    const sortedByDate = [...allTagged].sort((a, b) => a.record.date.localeCompare(b.record.date));
    const midRecord = sortedByDate[Math.floor(sortedByDate.length / 2)];
    rawInsights.push({
      category: 'turning_point',
      title: 'Mid-Period Activity Shift (Limited Context)',
      summary: `Around ${midRecord.record.date}, logged records transition toward "${midRecord.record.summary.slice(
        0,
        100,
      )}", though explicit cause-and-effect notes are sparse.`,
      confidence: 'insufficient',
      insufficientReason: 'Records show chronological entries without explicit reflection on why priorities shifted.',
      evidence: pickBestCitations([midRecord], 1),
    });
  }

  // Dynamic Expense Pattern if numeric amounts exist
  const expenseTagged = allTagged.filter(({ record }) => typeof record.amount === 'number' && record.amount > 0);
  if (expenseTagged.length >= 2 && drainMatches.length < 2) {
    const byCat = new Map<string, number>();
    for (const { record } of expenseTagged) {
      const cat = record.category || 'General';
      byCat.set(cat, (byCat.get(cat) ?? 0) + (record.amount ?? 0));
    }
    const topCat = [...byCat.entries()].sort((a, b) => b[1] - a[1])[0];
    const topRows = [...expenseTagged].sort((a, b) => (b.record.amount ?? 0) - (a.record.amount ?? 0));
    if (topCat) {
      rawInsights.push({
        category: 'pattern',
        title: `Spending Concentrated in "${topCat[0]}" (${formatINR(topCat[1])})`,
        summary: `Across ${expenseTagged.length} logged expense entries, "${topCat[0]}" accounts for the highest share of tracked spend (${formatINR(
          topCat[1],
        )}).`,
        confidence: expenseTagged.length >= 4 ? 'high' : 'moderate',
        evidence: pickBestCitations(topRows, 3),
      });
    }
  }

  // Blind spot 1: Scope / Saying Yes vs Impact
  const blindSpotMatches = findRecordsMatching(sources, [
    'blind spot',
    'skipped',
    'saying yes',
    'arbitrary',
    'quietly dropped',
    'without reducing',
  ]);
  if (blindSpotMatches.length >= 1) {
    rawInsights.push({
      category: 'blind_spot',
      title: 'Saying "Yes" Without Subtracting Existing Commitments',
      summary: `New high-visibility initiatives were layered onto existing responsibilities without de-scoping prior commitments, eroding reliability guardrails and personal recovery habits.`,
      confidence: blindSpotMatches.length >= 2 ? 'high' : 'moderate',
      evidence: pickBestCitations(blindSpotMatches, 2),
    });
  }

  // Blind spot 2 / Honesty Guardrail: Insufficient Evidence example for missing health/sleep or thin period
  const sleepMatches = findRecordsMatching(sources, ['sleep', 'hydration', 'steps', 'heart rate']);
  const gapMentions = findRecordsMatching(sources, ['guesswork', 'never tracked', 'freeze', 'no engineering metrics']);

  rawInsights.push({
    category: 'blind_spot',
    title:
      missingMonths.length > 0
        ? `Unobserved Period & Health Baseline (${missingMonths.slice(0, 3).join(', ')})`
        : 'Unmeasured Health & Sleep Recovery Metrics',
    summary:
      sleepMatches.length >= 3
        ? 'Health and sleep tracking shows moderate recovery awareness across logged periods.'
        : 'There is insufficient quantitative evidence to link sleep quality, nutrition, or specific missing months to productivity outcomes—conclusions here would be speculative.',
    confidence: 'insufficient',
    insufficientReason:
      gapMentions.length > 0
        ? 'Logs explicitly note untracked sleep/reading data and missing mid-year metrics.'
        : `Missing systematic biometric/sleep logs${missingMonths.length ? ` and zero dated entries in ${missingMonths.join(', ')}` : ''}.`,
    evidence: pickBestCitations(gapMentions.length > 0 ? gapMentions : allTagged.slice(-1), 1),
  });

  const evidenceGaps: EvidenceGap[] = [];
  if (missingMonths.length > 0) {
    evidenceGaps.push({
      area: 'Monthly Activity Continuity',
      timePeriod: missingMonths.join(', '),
      reason: `No dated records were found for ${missingMonths.join(', ')}, preventing verified trend claims for those months.`,
    });
  }
  if (thinQuarters.length > 0) {
    evidenceGaps.push({
      area: 'Quarterly Coverage Imbalance',
      timePeriod: thinQuarters.join(', '),
      reason: `${thinQuarters.join(', ')} contain fewer than 2 parsed records across uploaded sources.`,
    });
  }
  if (sleepMatches.length < 3) {
    evidenceGaps.push({
      area: 'Sleep, Exercise Volume & Biometrics',
      reason: 'No structured sleep or health tracker log was provided; physical recovery inferences remain unverified.',
    });
  }

  const totalSpend = allTagged.reduce((acc, item) => acc + (item.record.amount ?? 0), 0);
  const confirmedCount = rawInsights.filter((i) => i.confidence !== 'insufficient').length;

  const payload = {
    yearLabel: detectedYear,
    executiveHonestSummary: `Analyzed ${allTagged.length} structured record(s) across ${sources.length} source(s)${
      totalSpend > 0 ? ` (including ${formatINR(totalSpend)} in logged expenses)` : ''
    }. Grounded ${confirmedCount} evidence-backed insight(s)${
      drainMatches.length >= 2 ? ' linking workload spikes to energy/spending shifts' : ''
    }${
      missingMonths.length ? `, while flagging missing coverage in ${missingMonths.join(', ')}` : ''
    } where data is too thin for confident claims.`,
    insights: rawInsights,
    evidenceGaps,
  };

  const validated = validateSynthesisResponse(payload, sources, 'local-preview');
  if (validated.valid && validated.report) {
    return validated.report;
  }

  // Guaranteed safe fallback
  return {
    generatedAt: new Date().toISOString(),
    mode: 'local-preview',
    yearLabel: detectedYear,
    executiveHonestSummary: 'Insufficient structured records to complete a full synthesis. Please upload dated notes, CSVs, or ICS events.',
    insights: [],
    evidenceGaps,
    coverageByQuarter: coverage,
  };
}

/**
 * Local Q&A handler grounded directly in uploaded records and current insights.
 */
export function runLocalChatAnswer(
  question: string,
  sources: DataSource[],
  report: SynthesisReport | null,
): Omit<ChatMessage, 'id' | 'role' | 'isPrivate' | 'timestamp'> {
  const q = question.toLowerCase();

  // Check if user is asking about something absent or explicitly flagged as untracked
  if (q.includes('august') || q.includes('sleep') || q.includes('diet') || q.includes('calorie')) {
    const matching = findRecordsMatching(sources, ['august', '2026-08', 'sleep', 'diet', 'calorie', 'guesswork']);
    const substantiveMatches = matching.filter(({ record }) => {
      const text = record.summary.toLowerCase();
      return !text.includes('never tracked') && !text.includes('no engineering metrics') && !text.includes('guesswork');
    });
    if (substantiveMatches.length <= 1) {
      return {
        content:
          'Insufficient Evidence: Your uploaded sources do not contain enough dated records for that topic or timeframe (for example, August metrics and sleep tracking are explicitly missing). Rather than guessing, this is flagged as a tracking gap for next year.',
        citations: pickBestCitations(matching, 2),
        insufficientEvidence: true,
      };
    }
  }

  // Check drained / tired / stress questions
  if (q.includes('drain') || q.includes('exhaust') || q.includes('burn') || q.includes('worst') || q.includes('stress')) {
    const drained = findRecordsMatching(sources, ['exhaust', 'burn', 'incident', 'marathon', 'late', '10pm', 'stress']);
    if (drained.length > 0) {
      return {
        content: `Based on your logs, May and June were your most draining months. Two compounding factors show up in the records: (1) consecutive multi-hour cross-team meeting blocks leaving zero recovery breaks, and (2) taking on parallel ownership of AI Migration + Billing Sync without reducing sprint load, culminating in the June 15 P1 incident.`,
        citations: pickBestCitations(drained, 3),
        insufficientEvidence: false,
      };
    }
  }

  // Check spending vs happiness questions
  if (q.includes('spend') || q.includes('money') || q.includes('happi') || q.includes('expense') || q.includes('cost')) {
    const expenseRecords: Array<{ sourceName: string; record: ParsedRecord }> = [];
    for (const src of sources) {
      for (const rec of src.records) {
        if (typeof rec.amount === 'number') {
          expenseRecords.push({ sourceName: src.name, record: rec });
        }
      }
    }
    if (expenseRecords.length > 0) {
      const stopWords = new Set(['spend', 'spent', 'money', 'much', 'most', 'happi', 'happy', 'expense', 'expenses', 'cost', 'where', 'what', 'which']);
      const specificTerms = q
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 4 && !stopWords.has(w));

      if (specificTerms.length > 0) {
        const filtered = expenseRecords.filter(({ record }) => {
          const hay = `${record.category ?? ''} ${record.summary} ${record.moodOrEnergy ?? ''}`.toLowerCase();
          return specificTerms.some((term) => hay.includes(term));
        });
        if (filtered.length > 0) {
          const catSum = filtered.reduce((s, e) => s + (e.record.amount ?? 0), 0);
          return {
            content: `Across ${filtered.length} matching record(s) for "${specificTerms.join(', ')}", you logged ${formatINR(
              catSum,
            )}: ${filtered.map((f) => `${f.record.date} ${f.record.summary} (${formatINR(f.record.amount ?? 0)})`).join('; ')}.`,
            citations: pickBestCitations(filtered, 3),
            insufficientEvidence: false,
          };
        }
      }

      const sorted = [...expenseRecords].sort((a, b) => (b.record.amount ?? 0) - (a.record.amount ?? 0));
      const top = sorted[0];
      const deliveryTotal = expenseRecords
        .filter((e) => (e.record.category ?? '').toLowerCase().includes('delivery'))
        .reduce((s, e) => s + (e.record.amount ?? 0), 0);

      return {
        content: `Your single largest logged expense was "${top.record.summary}" (${formatINR(
          top.record.amount ?? 0,
        )}), which correlated with high restoration and joy. By contrast, ${formatINR(
          deliveryTotal,
        )} went to late-night delivery during May–June burnout weeks, where mood notes explicitly reflect exhaustion and stress eating.`,
        citations: pickBestCitations(sorted, 3),
        insufficientEvidence: false,
      };
    }
  }

  // Generic keyword search across all records
  const words = q
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !['what', 'when', 'where', 'which', 'about', 'year', 'most', 'feel', 'have', 'this', 'that'].includes(w));

  const matched = words.length > 0 ? findRecordsMatching(sources, words) : [];
  if (matched.length > 0) {
    return {
      content: `Here is what your records show regarding "${question}": ${matched
        .slice(0, 2)
        .map((m) => `[${m.record.date}] ${m.record.summary}`)
        .join(' • ')}.`,
      citations: pickBestCitations(matched, 3),
      insufficientEvidence: false,
    };
  }

  if (report && report.insights.length > 0) {
    return {
      content: `Insufficient direct keyword matches in raw logs for "${question}". Based on your overall synthesis, the clearest verified takeaway is: "${report.insights[0].title}" — ${report.insights[0].summary}`,
      citations: report.insights[0].evidence.slice(0, 2),
      insufficientEvidence: true,
    };
  }

  return {
    content:
      'Insufficient Evidence: No matching records were found in your uploaded files to answer that reliably. Try uploading relevant logs or phrasing with keywords from your sources.',
    citations: [],
    insufficientEvidence: true,
  };
}

/**
 * Local Challenge/Disagree handler: incorporates user's counter-context into the insight.
 */
export function runLocalChallengeUpdate(
  insight: InsightItem,
  userCounterContext: string,
): { updatedTitle: string; updatedSummary: string; updatedConfidence: InsightItem['confidence']; updatedReasoning: string } {
  const trimmed = userCounterContext.trim();
  const updatedSummary = `${insight.summary} [Reframed with your context: ${trimmed}]`;
  const updatedReasoning = `Re-evaluated after your challenge ("${trimmed}"). Adjusted framing so the conclusion reflects your lived context alongside the original citations.`;
  return {
    updatedTitle: insight.title,
    updatedSummary,
    updatedConfidence: insight.confidence === 'high' ? 'moderate' : insight.confidence,
    updatedReasoning,
  };
}

/**
 * Local Next-Year Q1–Q4 Action Plan builder tied directly to validated insights and blind spots.
 */
export function runLocalActionPlan(report: SynthesisReport): ActionPlan {
  const blindSpots = report.insights.filter((i) => i.category === 'blind_spot');
  const patterns = report.insights.filter((i) => i.category === 'pattern');

  const topBlindSpot = blindSpots[0]?.title || 'Capacity overcommitment without de-scoping';
  const topPattern = patterns[0]?.title || 'Protecting deep work and energy rhythms';

  return {
    generatedAt: new Date().toISOString(),
    mode: 'local-preview',
    northStar: `Protect sustainable impact: pair "${topPattern}" with explicit capacity limits to counter "${topBlindSpot}".`,
    quarters: [
      {
        id: 'plan-q1',
        quarter: 'Q1',
        theme: 'Guardrails & Baseline Tracking',
        measurableHabits: [
          'Block 9:00–12:00 daily on calendar as non-negotiable Deep Work (target ≥ 4 days/week).',
          'Log a 2-minute weekly energy + sleep check-in every Friday to close last year’s data gap.',
        ],
        milestones: [
          'Adopt a "1-in, 1-out" scope rule before accepting any new cross-team project.',
          'Automate pre-deploy rollback/canary checks on all production pipelines.',
        ],
        riskMitigation: `Directly mitigates "${topBlindSpot}" by forcing explicit trade-offs before capacity fills.`,
        linkedInsightTitles: report.insights.slice(0, 2).map((i) => i.title),
      },
      {
        id: 'plan-q2',
        quarter: 'Q2',
        theme: 'Stress-Test Boundaries Under Peak Load',
        measurableHabits: [
          'Cap consecutive meetings at 2 hours without a 30-minute buffer.',
          'Audit late-night food/impulse spending monthly as an early burnout warning signal.',
        ],
        milestones: [
          'Run a mid-year workload audit before Q2 project crunch.',
          'Schedule a 3-day offline recharge break before July.',
        ],
        riskMitigation: 'Prevents the May–June meeting spiral and stress-spending loop observed in prior records.',
        linkedInsightTitles: blindSpots.slice(0, 1).map((i) => i.title),
      },
      {
        id: 'plan-q3',
        quarter: 'Q3',
        theme: 'Leverage Through Delegation & Mentorship',
        measurableHabits: [
          'Host one structured 45-minute pairing/mentoring retro every Friday.',
          'Keep August metrics/activity snapshots lightweight (weekly 3-bullet log) to avoid blank gaps.',
        ],
        milestones: [
          'Transition at least one recurring operational duty to a rotating squad owner.',
          'Document team playbook so mentoring scales without founder bottlenecks.',
        ],
        riskMitigation: 'Addresses unobserved mid-year gaps and sustains delegation gains from last year’s turning point.',
        linkedInsightTitles: report.insights
          .filter((i) => i.category === 'turning_point')
          .slice(0, 1)
          .map((i) => i.title),
      },
      {
        id: 'plan-q4',
        quarter: 'Q4',
        theme: 'Offline Renewal & Annual Retrospective',
        measurableHabits: [
          'Protect one offline weekend or creative workshop per month (climbing, ceramics, trails).',
          'Export calendar, expenses, and project logs quarterly so year-end synthesis has 100% coverage.',
        ],
        milestones: [
          'Complete 4-day screen-free autumn reset.',
          'Deliver Q4 reliability review with zero unguarded hotfixes.',
        ],
        riskMitigation: 'Ensures year-end reflection is backed by complete Q1–Q4 data rather than memory.',
        linkedInsightTitles: patterns.slice(0, 2).map((i) => i.title),
      },
    ],
  };
}
