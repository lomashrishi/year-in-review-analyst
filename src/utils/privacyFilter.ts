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
 * and private chat messages before story generation or export.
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

  // Strip citations pointing to private sources; if an insight only cited private sources, exclude it.
  const publicInsights: InsightItem[] = [];
  let hiddenInsightsCount = privateInsights.length;

  for (const insight of rawInsights) {
    if (insight.isPrivate) continue;

    const safeCitations = insight.evidence.filter(
      (ev) => !privateSourceNames.has(ev.sourceName.toLowerCase()),
    );

    if (insight.evidence.length > 0 && safeCitations.length === 0) {
      hiddenInsightsCount += 1;
      continue;
    }

    publicInsights.push({
      ...insight,
      evidence: safeCitations,
    });
  }

  const privateChats = chatMessages.filter((m) => m.isPrivate);
  const publicChatMessages = chatMessages.filter((m) => !m.isPrivate);

  // Collect sensitive terms (length >= 6) to double-check rendered story output
  const privateTerms: string[] = [];
  for (const src of privateSources) {
    if (src.name.trim().length >= 4) privateTerms.push(src.name.trim());
    for (const rec of src.records) {
      if (rec.summary.trim().length >= 12) privateTerms.push(rec.summary.trim());
    }
  }
  for (const ins of privateInsights) {
    if (ins.title.trim().length >= 6) privateTerms.push(ins.title.trim());
  }
  for (const msg of privateChats) {
    if (msg.content.trim().length >= 10) privateTerms.push(msg.content.trim());
  }

  return {
    publicSources,
    publicInsights,
    publicChatMessages,
    actionPlan,
    redactedCount: privateSources.length + hiddenInsightsCount + privateChats.length,
    privateTerms,
  };
}

/**
 * Verifies that no private source names, private insight titles, or private snippets
 * exist in the final ShareableStory slides.
 */
export function verifyStoryPrivacy(story: ShareableStory, privateTerms: string[]): ShareableStory {
  if (privateTerms.length === 0) {
    return { ...story, privacyVerified: true };
  }

  const normalizedTerms = privateTerms.map((t) => t.toLowerCase());

  const containsPrivateTerm = (text: string): boolean => {
    const lower = text.toLowerCase();
    return normalizedTerms.some((term) => lower.includes(term));
  };

  const scrubText = (text: string): string => {
    let result = text;
    for (const term of privateTerms) {
      if (result.toLowerCase().includes(term.toLowerCase())) {
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        result = result.replace(new RegExp(escaped, 'gi'), '[Redacted]');
      }
    }
    return result;
  };

  const sanitizedSlides: StorySlide[] = story.slides.map((slide) => {
    const cleanHighlights = slide.highlights.filter((h) => !containsPrivateTerm(h));
    return {
      ...slide,
      title: scrubText(slide.title),
      subtitle: scrubText(slide.subtitle),
      body: scrubText(slide.body),
      highlights: cleanHighlights,
    };
  });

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
      highlights: patterns.slice(0, 3).map((p) => `${p.title}${p.confidence === 'insufficient' ? ' (Insufficient Evidence)' : ''}`),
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
      subtitle: actionPlan ? actionPlan.northStar : 'Looking Ahead with Clarity',
      body:
        blindSpots.length > 0
          ? `Key lesson: ${blindSpots[0].title} — ${blindSpots[0].summary}`
          : 'Clear-eyed reflection sets up sustainable momentum for the coming year.',
      highlights: actionPlan
        ? actionPlan.quarters.map((q) => `${q.quarter}: ${q.theme}`)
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
