import type { DataSource, ParsedRecord, QuarterCoverage, SourceCategory, SourceFormat } from '../types';
import { sanitizeTextInput } from './sanitizer';

export interface ParseOutcome {
  records: ParsedRecord[];
  compactSummary: string;
  error?: string;
}

const MAX_COMPACT_LINES = 90;

/**
 * Formats numeric amounts in Indian Rupees (INR) using en-IN digit grouping.
 */
export function formatINR(amount: number, decimals = 2): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

/**
 * Parses a single CSV line respecting double-quoted values and escaped quotes ("").
 */
export function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }

  result.push(current.trim());
  return result;
}

function normalizeIsoDate(rawDate: string): string {
  const cleaned = rawDate.trim();
  // Match YYYY-MM-DD
  const isoMatch = cleaned.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  // Match ICS compact date YYYYMMDD or YYYYMMDDTHHMMSS
  const icsMatch = cleaned.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/);
  if (icsMatch) {
    const [, y, m, d] = icsMatch;
    return `${y}-${m}-${d}`;
  }
  return cleaned || 'Undated';
}

function parseIcsTimestampToMinutes(raw: string): number | null {
  const match = raw.trim().match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/);
  if (!match) return null;
  const [, y, m, d, hh, mm] = match;
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm)));
  return Math.floor(date.getTime() / 60000);
}

/**
 * Parses CSV logs (expenses, activities, calendar exports, project rows).
 */
export function parseCsvContent(rawText: string, sourceName: string): ParseOutcome {
  const sanitized = sanitizeTextInput(rawText);
  const lines = sanitized
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { records: [], compactSummary: '', error: `CSV "${sourceName}" has no rows.` };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const hasHeader = headers.some((h) =>
    ['date', 'time', 'timestamp', 'amount', 'cost', 'category', 'title', 'summary', 'description', 'event', 'note', 'mood', 'energy'].some((k) =>
      h.includes(k),
    ),
  );

  const dataLines = hasHeader ? lines.slice(1) : lines;
  if (dataLines.length === 0) {
    return { records: [], compactSummary: '', error: `CSV "${sourceName}" only contains a header row.` };
  }

  const findCol = (keywords: string[]): number =>
    headers.findIndex((h) => keywords.some((kw) => h.includes(kw)));

  const dateIdx = hasHeader ? findCol(['date', 'day', 'start', 'timestamp', 'time']) : 0;
  const amountIdx = hasHeader ? findCol(['amount', 'cost', 'spend', 'price', 'total', 'inr', 'rs', 'rupee', 'usd']) : -1;
  const catIdx = hasHeader ? findCol(['category', 'type', 'tag', 'project']) : -1;
  const moodIdx = hasHeader ? findCol(['mood', 'energy', 'rating', 'sentiment', 'feeling']) : -1;
  const summaryIdx = hasHeader
    ? findCol(['summary', 'description', 'title', 'event', 'item', 'merchant', 'note', 'activity', 'task'])
    : 1;

  const records: ParsedRecord[] = [];
  let totalSpend = 0;
  const categoryTotals = new Map<string, number>();
  const sampleLines: string[] = [];

  // Single-pass parse + aggregation + compact summary generation
  for (let index = 0; index < dataLines.length; index += 1) {
    const line = dataLines[index];
    const cols = splitCsvLine(line);
    const dateVal = dateIdx >= 0 && cols[dateIdx] ? normalizeIsoDate(cols[dateIdx]) : 'Undated';
    const rawAmount = amountIdx >= 0 && cols[amountIdx] ? Number(cols[amountIdx].replace(/[^0-9.-]/g, '')) : NaN;
    const amount = Number.isFinite(rawAmount) ? rawAmount : undefined;
    const category = catIdx >= 0 && cols[catIdx] ? cols[catIdx] : undefined;
    const moodOrEnergy = moodIdx >= 0 && cols[moodIdx] ? cols[moodIdx] : undefined;

    const mainSummary =
      summaryIdx >= 0 && cols[summaryIdx]
        ? cols[summaryIdx]
        : cols.filter((_, idx) => idx !== dateIdx).join(' | ') || line;

    if (typeof amount === 'number') {
      totalSpend += amount;
    }
    if (category) {
      categoryTotals.set(category, (categoryTotals.get(category) ?? 0) + (amount ?? 1));
    }

    const record: ParsedRecord = {
      id: `${sourceName}-csv-${index + 1}`,
      date: dateVal,
      summary: mainSummary,
      rawLine: line,
      category,
      amount,
      moodOrEnergy,
    };
    records.push(record);

    if (sampleLines.length < MAX_COMPACT_LINES) {
      const extras = [
        category ? `[${category}]` : '',
        typeof amount === 'number' ? `(${formatINR(amount)})` : '',
        moodOrEnergy ? `{${moodOrEnergy}}` : '',
      ]
        .filter(Boolean)
        .join(' ');
      sampleLines.push(`- ${dateVal}: ${mainSummary}${extras ? ` ${extras}` : ''}`);
    }
  }

  const statParts: string[] = [`Total rows: ${records.length}`];
  if (totalSpend > 0) {
    statParts.push(`Sum of numeric amounts: ${totalSpend.toFixed(2)}`);
  }
  if (categoryTotals.size > 0) {
    const topCats = [...categoryTotals.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([k, v]) => `${k}: ${Number.isInteger(v) ? v : v.toFixed(2)}`)
      .join(', ');
    statParts.push(`Top categories: ${topCats}`);
  }

  const truncatedNote =
    records.length > MAX_COMPACT_LINES
      ? `\n... (${records.length - MAX_COMPACT_LINES} additional rows summarized in totals above)`
      : '';

  return {
    records,
    compactSummary: `${statParts.join(' | ')}\n${sampleLines.join('\n')}${truncatedNote}`,
  };
}

/**
 * Parses iCalendar (.ics) exports by unfolding RFC 5545 lines and extracting VEVENT blocks.
 */
export function parseIcsContent(rawText: string, sourceName: string): ParseOutcome {
  const sanitized = sanitizeTextInput(rawText);
  // RFC 5545 line unfolding: CRLF/LF followed by a single space or tab
  const unfolded = sanitized.replace(/\r?\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const records: ParsedRecord[] = [];
  let inEvent = false;
  let current: Record<string, string> = {};

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line === 'BEGIN:VEVENT') {
      inEvent = true;
      current = {};
      continue;
    }
    if (line === 'END:VEVENT' && inEvent) {
      inEvent = false;
      const dtStart = current.DTSTART || '';
      const dtEnd = current.DTEND || '';
      const date = normalizeIsoDate(dtStart);
      const summary = (current.SUMMARY || 'Untitled Calendar Event').replace(/\\,/g, ',').replace(/\\n/g, ' ');
      const desc = (current.DESCRIPTION || '').replace(/\\,/g, ',').replace(/\\n/g, ' ').slice(0, 140);
      const category = current.CATEGORIES || undefined;

      const startMins = parseIcsTimestampToMinutes(dtStart);
      const endMins = parseIcsTimestampToMinutes(dtEnd);
      const durationMinutes =
        startMins !== null && endMins !== null && endMins >= startMins ? endMins - startMins : undefined;

      const rawSummary = desc ? `${summary} — ${desc}` : summary;
      records.push({
        id: `${sourceName}-ics-${records.length + 1}`,
        date,
        summary: rawSummary,
        rawLine: `${date} | ${summary}${durationMinutes ? ` (${durationMinutes}m)` : ''}`,
        category,
        durationMinutes,
      });
      continue;
    }
    if (inEvent) {
      const colonIdx = line.indexOf(':');
      if (colonIdx > 0) {
        const keyPart = line.slice(0, colonIdx).split(';')[0].toUpperCase();
        const valuePart = line.slice(colonIdx + 1).trim();
        current[keyPart] = valuePart;
      }
    }
  }

  if (records.length === 0) {
    return { records: [], compactSummary: '', error: `ICS "${sourceName}" contained no VEVENT entries.` };
  }

  const totalMinutes = records.reduce((acc, r) => acc + (r.durationMinutes ?? 0), 0);
  const monthlyCounts = new Map<string, number>();
  for (const r of records) {
    const month = r.date.length >= 7 ? r.date.slice(0, 7) : 'Undated';
    monthlyCounts.set(month, (monthlyCounts.get(month) ?? 0) + 1);
  }
  const monthDist = [...monthlyCounts.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([m, c]) => `${m}:${c}`)
    .join(', ');

  const header = `Calendar events: ${records.length} | Tracked duration: ${(totalMinutes / 60).toFixed(1)}h | Monthly density: ${monthDist}`;
  const eventLines = records
    .slice(0, MAX_COMPACT_LINES)
    .map((r) => `- ${r.date}: ${r.summary}${r.durationMinutes ? ` (${r.durationMinutes}m)` : ''}${r.category ? ` [${r.category}]` : ''}`);

  return {
    records,
    compactSummary: `${header}\n${eventLines.join('\n')}`,
  };
}

/**
 * Parses JSON logs/arrays into structured records.
 */
export function parseJsonContent(rawText: string, sourceName: string): ParseOutcome {
  const sanitized = sanitizeTextInput(rawText);
  let parsed: unknown;
  try {
    // Strip prototype-pollution keys during JSON parsing
    parsed = JSON.parse(sanitized, (key, value) =>
      key === '__proto__' || key === 'constructor' || key === 'prototype' ? undefined : value,
    );
  } catch {
    return { records: [], compactSummary: '', error: `Invalid JSON in "${sourceName}".` };
  }

  let items: unknown[] = [];
  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    const arrayField = Object.values(obj).find((v) => Array.isArray(v));
    if (Array.isArray(arrayField)) {
      items = arrayField;
    } else {
      items = [obj];
    }
  }

  if (items.length === 0) {
    return { records: [], compactSummary: '', error: `JSON "${sourceName}" contains no records.` };
  }

  const records: ParsedRecord[] = items.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      const str = String(item);
      return {
        id: `${sourceName}-json-${idx + 1}`,
        date: 'Undated',
        summary: str,
        rawLine: str,
      };
    }
    const rec = item as Record<string, unknown>;
    const rawDate = String(rec.date ?? rec.timestamp ?? rec.createdAt ?? rec.day ?? 'Undated');
    const date = normalizeIsoDate(rawDate);
    const amountRaw = rec.amount ?? rec.cost ?? rec.spend ?? rec.value;
    const amount = typeof amountRaw === 'number' && Number.isFinite(amountRaw) ? amountRaw : undefined;
    const category = rec.category ? String(rec.category) : rec.type ? String(rec.type) : undefined;
    const moodOrEnergy = rec.mood ? String(rec.mood) : rec.energy ? String(rec.energy) : undefined;
    const summaryText = String(
      rec.summary ?? rec.title ?? rec.description ?? rec.note ?? rec.event ?? rec.activity ?? JSON.stringify(rec),
    );

    return {
      id: `${sourceName}-json-${idx + 1}`,
      date,
      summary: summaryText,
      rawLine: JSON.stringify(rec),
      category,
      amount,
      moodOrEnergy,
    };
  });

  const compactLines = records
    .slice(0, MAX_COMPACT_LINES)
    .map(
      (r) =>
        `- ${r.date}: ${r.summary}${r.category ? ` [${r.category}]` : ''}${typeof r.amount === 'number' ? ` (${formatINR(r.amount)})` : ''}`,
    );

  return {
    records,
    compactSummary: `JSON records: ${records.length}\n${compactLines.join('\n')}`,
  };
}

/**
 * Parses Markdown or plain text journals and project retrospectives into dated or sectioned records.
 */
export function parseJournalOrLogContent(rawText: string, sourceName: string): ParseOutcome {
  const sanitized = sanitizeTextInput(rawText);
  const lines = sanitized.split(/\r?\n/);

  const records: ParsedRecord[] = [];
  let currentDate = 'Undated';
  let buffer: string[] = [];

  const flushBuffer = () => {
    const text = buffer.join(' ').trim();
    if (text) {
      records.push({
        id: `${sourceName}-txt-${records.length + 1}`,
        date: currentDate,
        summary: text,
        rawLine: `${currentDate}: ${text}`,
      });
    }
    buffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (buffer.length > 0) flushBuffer();
      continue;
    }

    const headingOrDate = line.match(
      /^(?:#{1,4}\s*)?(\d{4}-\d{2}-\d{2}|Q[1-4]\s*\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}(?:,?\s*\d{4})?)\b[:\s-]*(.*)$/i,
    );

    if (headingOrDate) {
      flushBuffer();
      currentDate = normalizeIsoDate(headingOrDate[1]);
      if (headingOrDate[2]) {
        buffer.push(headingOrDate[2].trim());
      }
    } else if (line.startsWith('#')) {
      flushBuffer();
      buffer.push(line.replace(/^#+\s*/, ''));
    } else {
      buffer.push(line.replace(/^[-*]\s+/, ''));
    }
  }
  flushBuffer();

  if (records.length === 0) {
    return { records: [], compactSummary: '', error: `Text file "${sourceName}" has no readable entries.` };
  }

  const compactLines = records
    .slice(0, MAX_COMPACT_LINES)
    .map((r) => `- ${r.date}: ${r.summary.slice(0, 260)}`);

  return {
    records,
    compactSummary: `Text/Markdown entries: ${records.length}\n${compactLines.join('\n')}`,
  };
}

/**
 * Dispatches content parsing based on format.
 */
export function parseSourceContent(
  name: string,
  _category: SourceCategory,
  format: SourceFormat,
  rawText: string,
): ParseOutcome {
  switch (format) {
    case 'csv':
      return parseCsvContent(rawText, name);
    case 'ics':
      return parseIcsContent(rawText, name);
    case 'json':
      return parseJsonContent(rawText, name);
    case 'md':
    case 'txt':
    default:
      return parseJournalOrLogContent(rawText, name);
  }
}

/**
 * Computes quarterly record coverage across all uploaded sources to help detect thin/missing periods.
 */
export function computeQuarterCoverage(sources: DataSource[]): QuarterCoverage[] {
  const counts: Record<'Q1' | 'Q2' | 'Q3' | 'Q4', number> = {
    Q1: 0,
    Q2: 0,
    Q3: 0,
    Q4: 0,
  };

  for (const source of sources) {
    for (const rec of source.records) {
      const monthMatch = rec.date.match(/^\d{4}-(\d{2})-/);
      if (monthMatch) {
        const month = Number(monthMatch[1]);
        if (month >= 1 && month <= 3) counts.Q1 += 1;
        else if (month >= 4 && month <= 6) counts.Q2 += 1;
        else if (month >= 7 && month <= 9) counts.Q3 += 1;
        else if (month >= 10 && month <= 12) counts.Q4 += 1;
      } else if (/Q1/i.test(rec.date) || /\b(Jan|Feb|Mar)\b/i.test(rec.date)) {
        counts.Q1 += 1;
      } else if (/Q2/i.test(rec.date) || /\b(Apr|May|Jun)\b/i.test(rec.date)) {
        counts.Q2 += 1;
      } else if (/Q3/i.test(rec.date) || /\b(Jul|Aug|Sep)\b/i.test(rec.date)) {
        counts.Q3 += 1;
      } else if (/Q4/i.test(rec.date) || /\b(Oct|Nov|Dec)\b/i.test(rec.date)) {
        counts.Q4 += 1;
      }
    }
  }

  return (['Q1', 'Q2', 'Q3', 'Q4'] as const).map((quarter) => {
    const recordCount = counts[quarter];
    const status = recordCount >= 5 ? 'strong' : recordCount >= 2 ? 'partial' : 'thin';
    return { quarter, recordCount, status };
  });
}
