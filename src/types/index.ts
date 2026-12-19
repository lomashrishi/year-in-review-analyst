export type SourceCategory = 'journal' | 'calendar' | 'expense' | 'project';

export type SourceFormat = 'txt' | 'md' | 'csv' | 'ics' | 'json';

export interface ParsedRecord {
  id: string;
  date: string;
  summary: string;
  rawLine: string;
  category?: string;
  amount?: number;
  durationMinutes?: number;
  moodOrEnergy?: string;
}

export interface DataSource {
  id: string;
  name: string;
  category: SourceCategory;
  format: SourceFormat;
  sizeBytes: number;
  rawContent: string;
  compactSummary: string;
  records: ParsedRecord[];
  isPrivate: boolean;
  uploadedAt: string;
}

export interface EvidenceCitation {
  sourceName: string;
  date: string;
  quote: string;
}

export type InsightCategory = 'pattern' | 'turning_point' | 'blind_spot';

export type ConfidenceLevel = 'high' | 'moderate' | 'insufficient';

export interface ChallengeRecord {
  id: string;
  userContext: string;
  updatedReasoning: string;
  timestamp: string;
}

export interface InsightItem {
  id: string;
  category: InsightCategory;
  title: string;
  summary: string;
  confidence: ConfidenceLevel;
  insufficientReason?: string;
  evidence: EvidenceCitation[];
  isPrivate: boolean;
  challengedHistory: ChallengeRecord[];
  revisedByUserChallenge?: boolean;
}

export interface EvidenceGap {
  area: string;
  reason: string;
  timePeriod?: string;
}

export interface QuarterCoverage {
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  recordCount: number;
  status: 'strong' | 'partial' | 'thin';
}

export interface SynthesisReport {
  generatedAt: string;
  mode: 'gemini' | 'local-preview';
  yearLabel: string;
  executiveHonestSummary: string;
  insights: InsightItem[];
  evidenceGaps: EvidenceGap[];
  coverageByQuarter: QuarterCoverage[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: EvidenceCitation[];
  insufficientEvidence?: boolean;
  isPrivate: boolean;
  timestamp: string;
}

export type ActionQuarter = 'Q1' | 'Q2' | 'Q3' | 'Q4';

export interface ActionPlanQuarter {
  id: string;
  quarter: ActionQuarter;
  theme: string;
  measurableHabits: string[];
  milestones: string[];
  riskMitigation: string;
  linkedInsightTitles: string[];
}

export interface ActionPlan {
  generatedAt: string;
  mode: 'gemini' | 'local-preview';
  northStar: string;
  quarters: ActionPlanQuarter[];
}

export interface StorySlide {
  id: string;
  title: string;
  subtitle: string;
  body: string;
  highlights: string[];
  accent: 'emerald' | 'sky' | 'amber' | 'violet';
}

export interface ShareableStory {
  generatedAt: string;
  title: string;
  redactedCount: number;
  includedSourcesCount: number;
  slides: StorySlide[];
  privacyVerified: boolean;
}

export type ActiveTab = 'ingest' | 'insights' | 'chat' | 'plan' | 'story';

export type ThemeMode = 'dark' | 'light';

export type AIProviderId = 'gemini' | 'groq' | 'openrouter' | 'ollama';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  isDemo?: boolean;
}
