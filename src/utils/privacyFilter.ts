import type {
  ActionPlan,
  ChatMessage,
  DataSource,
  InsightItem,
  ShareableStory,
  StorySlide,
  SynthesisReport,
} from '../types';

export interface PublicStoryInput {
  publicSources: DataSource[];
  publicInsights: InsightItem[];
  publicChatMessages: ChatMessage[];
  actionPlan: ActionPlan | null;
  redactedCount: number;
  privateTerms: string[];
}

/**
 * Filters out all user-marked private sources, insights, private-source citations,
 * private chat messages, and private-linked action plan references before story generation or export.
 */
export function buildPrivacySafeInput(
  sources: DataSource[],
  report: SynthesisReport | null,
  chatMessages: ChatMessage[],
  actionPlan: ActionPlan | null,
): PublicStoryInput {
  const privateSources = sources.filter((s) => s.isPrivate);
  const privateSourceNames = new Set(privateSources.map((s) => s.name.toLowerCase()));
  const publicSources = sources.filter((s) => !s.isPrivate);

  const rawInsights = report?.insights ?? [];
  const privateInsights = rawInsights.filter((i) => i.isPrivate);
  const privateInsightTitleSet = new Set(privateInsights.map((i) => i.title.toLowerCase()));

  const publicInsights: InsightItem[] = [];
  let hiddenInsightsCount = privateInsights.length;

  for (const insight of rawInsights) {
    if (insight.isPrivate) continue;

    const safeCitations = insight.evidence.filter(
      (ev) => !privateSourceNames.has(ev.sourceName.toLowerCase()),
    );

    if (insight.evidence.length > 0 && safeCitations.length === 0) {
      hiddenInsightsCount += 1;
      privateInsightTitleSet.add(insight.title.toLowerCase());
      continue;
    }

    publicInsights.push({
      ...insight,
      evidence: safeCitations,
    });
  }

  const privateChats = chatMessages.filter((m) => m.isPrivate);
  const publicChatMessages = chatMessages.filter((m) => !m.isPrivate);

  const safeActionPlan: ActionPlan | null = actionPlan
    ? {
        ...actionPlan,
        quarters: actionPlan.quarters.map((q) => ({
          ...q,
          linkedInsightTitles: q.linkedInsightTitles.filter(
            (t) => !privateInsightTitleSet.has(t.toLowerCase()),
          ),
        })),
      }
    : null;

  // Deduplicate sensitive terms once for O(1)-regex-compile story verification
  const termSet = new Set<string>();
  for (const src of privateSources) {
    const trimmedName = src.name.trim();
    if (trimmedName.length >= 4) termSet.add(trimmedName);
    for (const rec of src.records) {
      const trimmedSummary = rec.summary.trim();
      if (trimmedSummary.length >= 12) termSet.add(trimmedSummary);
    }
  }
  for (const ins of privateInsights) {
    const trimmedTitle = ins.title.trim();
    if (trimmedTitle.length >= 6) termSet.add(trimmedTitle);
  }
  for (const msg of privateChats) {
    const trimmedContent = msg.content.trim();
    if (trimmedContent.length >= 10) termSet.add(trimmedContent);
  }

  return {
    publicSources,
    publicInsights,
    publicChatMessages,
    actionPlan: safeActionPlan,
    redactedCount: privateSources.length + hiddenInsightsCount + privateChats.length,
    privateTerms: Array.from(termSet),
  };
}

/**
 * Verifies in a single compiled regex pass that no private source names,
 * private insight titles, or private snippets exist in the final ShareableStory slides.
 */
export function verifyStoryPrivacy(story: ShareableStory, privateTerms: string[]): ShareableStory {
  if (privateTerms.length === 0) {
    return { ...story, privacyVerified: true };
  }

  // Sort longest-first so longer phrases match before substrings
  const sortedEscaped = [...privateTerms]
    .sort((a, b) => b.length - a.length)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  const combinedPattern = new RegExp(sortedEscaped.join('|'), 'gi');
  const normalizedTerms = privateTerms.map((t) => t.toLowerCase());

  const containsPrivateTerm = (text: string): boolean => {
    const lower = text.toLowerCase();
    return normalizedTerms.some((term) => lower.includes(term));
  };

  const scrubText = (text: string): string => text.replace(combinedPattern, '[Redacted]');

  const sanitizedSlides: StorySlide[] = story.slides.map((slide) => ({
    ...slide,
    title: scrubText(slide.title),
    subtitle: scrubText(slide.subtitle),
    body: scrubText(slide.body),
    highlights: slide.highlights.filter((h) => !containsPrivateTerm(h)),
  }));

  const stillLeaks = sanitizedSlides.some(
    (s) =>
      containsPrivateTerm(s.title) ||
      containsPrivateTerm(s.subtitle) ||
      containsPrivateTerm(s.body) ||
      s.highlights.some((h) => containsPrivateTerm(h)),
  );

  return {
    ...story,
    slides: sanitizedSlides,
    privacyVerified: !stillLeaks,
  };
}

/**
 * Deterministically generates a privacy-safe Shareable Year-in-Review Story
 * from already-redacted public inputs.
 */
export function buildShareableStory(
  sources: DataSource[],
  report: SynthesisReport | null,
  chatMessages: ChatMessage[],
  actionPlan: ActionPlan | null,
): ShareableStory {
  const safe = buildPrivacySafeInput(sources, report, chatMessages, actionPlan);
  const yearLabel = report?.yearLabel || '2026';

  const patterns = safe.publicInsights.filter((i) => i.category === 'pattern');
  const turningPoints = safe.publicInsights.filter((i) => i.category === 'turning_point');
  const blindSpots = safe.publicInsights.filter((i) => i.category === 'blind_spot');

  const slides: StorySlide[] = [
    {
      id: 'slide-overview',
      title: `${yearLabel} Year in Review`,
      subtitle: 'Evidence-Backed Reflection',
      body:
        report && safe.publicInsights.length > 0
          ? `Synthesized across ${safe.publicSources.length} public source(s) into ${safe.publicInsights.length} shareable insight(s). ${
              safe.redactedCount > 0
                ? `${safe.redactedCount} private item(s) were strictly excluded.`
                : 'No private items were present.'
            }`
          : `Prepared from ${safe.publicSources.length} public source(s). Run AI Synthesis to populate full year highlights.`,
      highlights: [
        `${patterns.length} Core Pattern(s)`,
        `${turningPoints.length} Turning Point(s)`,
        `${blindSpots.length} Honest Blind Spot(s)`,
      ],
      accent: 'emerald',
    },
    {
      id: 'slide-patterns',
      title: 'Rhythms & Patterns',
      subtitle: 'How energy, habits, and focus moved',
      body:
        patterns.length > 0
          ? patterns[0].summary
          : 'No public pattern insights available yet (either none generated or marked private).',
      highlights: patterns
        .slice(0, 3)
        .map((p) => `${p.title}${p.confidence === 'insufficient' ? ' (Insufficient Evidence)' : ''}`),
      accent: 'sky',
    },
    {
      id: 'slide-turning-points',
      title: 'Defining Turning Points',
      subtitle: 'Decisions and events that shifted trajectory',
      body:
        turningPoints.length > 0
          ? turningPoints[0].summary
          : 'No public turning points available yet (either none generated or marked private).',
      highlights: turningPoints.slice(0, 3).map((t) => t.title),
      accent: 'amber',
    },
    {
      id: 'slide-forward',
      title: 'Honest Growth & Next Year',
      subtitle: safe.actionPlan ? safe.actionPlan.northStar : 'Looking Ahead with Clarity',
      body:
        blindSpots.length > 0
          ? `Key lesson: ${blindSpots[0].title} — ${blindSpots[0].summary}`
          : 'Clear-eyed reflection sets up sustainable momentum for the coming year.',
      highlights: safe.actionPlan
        ? safe.actionPlan.quarters.map((q) => `${q.quarter}: ${q.theme}`)
        : blindSpots.slice(0, 2).map((b) => `Watchout: ${b.title}`),
      accent: 'violet',
    },
  ];

  const rawStory: ShareableStory = {
    generatedAt: new Date().toISOString(),
    title: `${yearLabel} Year-in-Review Story`,
    redactedCount: safe.redactedCount,
    includedSourcesCount: safe.publicSources.length,
    slides,
    privacyVerified: false,
  };

  return verifyStoryPrivacy(rawStory, safe.privateTerms);
}
