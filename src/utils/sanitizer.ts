import type { DataSource, SourceFormat } from '../types';

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_EXTENSIONS: readonly SourceFormat[] = ['txt', 'md', 'csv', 'ics', 'json'];

export interface FileValidationResult {
  valid: boolean;
  format?: SourceFormat;
  error?: string;
}

/**
 * Validates file extension and size before reading/parsing.
 */
export function validateFileInput(fileName: string, sizeBytes: number): FileValidationResult {
  const trimmedName = fileName.trim();
  if (!trimmedName) {
    return { valid: false, error: 'File name cannot be empty.' };
  }

  if (sizeBytes <= 0) {
    return { valid: false, error: `"${trimmedName}" is empty.` };
  }

  if (sizeBytes > MAX_FILE_SIZE_BYTES) {
    const mb = (sizeBytes / (1024 * 1024)).toFixed(2);
    return {
      valid: false,
      error: `"${trimmedName}" (${mb} MB) exceeds the 5 MB per-file limit.`,
    };
  }

  const parts = trimmedName.toLowerCase().split('.');
  const ext = parts.length > 1 ? parts[parts.length - 1] : '';
  if (!ALLOWED_EXTENSIONS.includes(ext as SourceFormat)) {
    return {
      valid: false,
      error: `Unsupported file type ".${ext || 'unknown'}". Allowed: .txt, .md, .csv, .ics, .json.`,
    };
  }

  return { valid: true, format: ext as SourceFormat };
}

/**
 * Sanitizes user-supplied text to prevent XSS and prompt-delimiter breakout.
 * Preserves readable punctuation and quotes for accurate evidence citations.
 */
export function sanitizeTextInput(raw: string): string {
  if (!raw) return '';

  return raw
    // Strip ASCII control characters except newline, carriage return, and tab
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    // Remove script/style/iframe blocks
    .replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '[removed-unsafe-tag]')
    .replace(/<\s*(script|style|iframe|object|embed)[^>]*\/?\s*>/gi, '[removed-unsafe-tag]')
    // Neutralize inline event handlers and javascript: URIs
    .replace(/\bon\w+\s*=\s*(['"])[\s\S]*?\1/gi, '')
    .replace(/javascript\s*:/gi, 'blocked-uri:')
    // Prevent prompt-injection attempts from closing or spoofing <user_data> tags
    .replace(/<\s*\/?\s*user_data\s*>/gi, '[user_data_tag]')
    .replace(/<\s*\/?\s*system_instruction\s*>/gi, '[system_tag]')
    .trim();
}

/**
 * Wraps compacted, sanitized user data inside strict XML delimiters for LLM consumption.
 */
export function wrapPromptData(sources: DataSource[]): string {
  if (sources.length === 0) {
    return '<user_data>\n  <empty>No data sources provided.</empty>\n</user_data>';
  }

  const serializedSources = sources
    .map((source) => {
      const safeName = sanitizeTextInput(source.name).replace(/["<>]/g, '');
      const safeSummary = sanitizeTextInput(source.compactSummary);
      return [
        `  <source name="${safeName}" category="${source.category}" format="${source.format}" recordCount="${source.records.length}">`,
        safeSummary,
        '  </source>',
      ].join('\n');
    })
    .join('\n');

  return `<user_data>\n${serializedSources}\n</user_data>`;
}
