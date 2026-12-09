import { getZoneProximityScore } from '../lib/zones.ts';
import type {
  AgentTraceStep,
  FoundItem,
  LostReport,
  MatchCandidate,
} from '../lib/types.ts';

export interface MatchAgentInput {
  lostReport: LostReport;
  foundItems: FoundItem[];
}

export interface MatchAgentOutput {
  candidates: MatchCandidate[];
  stats: {
    totalCatalog: number;
    categoryMatched: number;
    timeWindowPassed: number;
    scoredAboveThreshold: number;
  };
  trace: AgentTraceStep;
}

const SYNONYM_CANONICAL: Record<string, string> = {
  rip: 'tear',
  ripped: 'tear',
  torn: 'tear',
  tear: 'tear',
  purse: 'wallet',
  billfold: 'wallet',
  wallet: 'wallet',
  flask: 'bottle',
  thermos: 'bottle',
  canteen: 'bottle',
  bottle: 'bottle',
  label: 'sticker',
  decal: 'sticker',
  sticker: 'sticker',
  scuff: 'scratch',
  scuffed: 'scratch',
  scratched: 'scratch',
  scratch: 'scratch',
  case: 'cover',
  sleeve: 'cover',
  cover: 'cover',
  navy: 'blue',
  grey: 'gray',
};

const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'my',
  'on',
  'in',
  'at',
  'to',
  'of',
  'for',
  'with',
  'and',
  'or',
  'is',
  'it',
  'has',
  'have',
  'was',
  'lost',
  'found',
  'item',
  'this',
  'that',
]);

export function tokenizeWithSynonyms(text: string): Set<string> {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
    .map((w) => SYNONYM_CANONICAL[w] ?? w);
  return new Set(cleaned);
}

function jaccardAndRecall(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection++;
  }
  const union = a.size + b.size - intersection;
  const jaccard = union === 0 ? 0 : intersection / union;
  const recall = intersection / Math.min(a.size, b.size);
  return Math.round((jaccard * 0.45 + recall * 0.55) * 100);
}

function computeVisualScore(lost: LostReport, found: FoundItem): {
  score: number;
  sharedColors: string[];
  brandMatch: boolean;
} {
  const lostColors = new Set(lost.vision.colors.map((c) => SYNONYM_CANONICAL[c] ?? c));
  const foundColors = new Set(found.vision.colors.map((c) => SYNONYM_CANONICAL[c] ?? c));
  const sharedColors = Array.from(lostColors).filter((c) => foundColors.has(c));

  const colorUnion = new Set([...lostColors, ...foundColors]).size;
  const colorScore = colorUnion === 0 ? 0 : (sharedColors.length / colorUnion) * 45;

  const lostBrand = lost.vision.brand?.toLowerCase() ?? null;
  const foundBrand = found.vision.brand?.toLowerCase() ?? null;
  const brandMatch = Boolean(lostBrand && foundBrand && lostBrand === foundBrand);
  const brandScore = brandMatch ? 25 : !lostBrand && !foundBrand ? 15 : 0;

  const lostMarks = tokenizeWithSynonyms(lost.vision.visible_marks.join(' '));
  const foundMarks = tokenizeWithSynonyms(found.vision.visible_marks.join(' '));
  let markOverlap = 0;
  for (const t of lostMarks) {
    if (foundMarks.has(t)) markOverlap++;
  }
  const markScore =
    lostMarks.size === 0 && foundMarks.size === 0
      ? 20
      : Math.min(30, (markOverlap / Math.max(1, Math.min(lostMarks.size, foundMarks.size))) * 30);

  return {
    score: Math.min(100, Math.round(colorScore + brandScore + markScore)),
    sharedColors,
    brandMatch,
  };
}

function computeMarksOverlapScore(lost: LostReport, found: FoundItem): {
  score: number;
  matchedMarkTokens: string[];
} {
  const lostPublicTokens = tokenizeWithSynonyms(`${lost.title} ${lost.description}`);
  const foundFeatureTokens = tokenizeWithSynonyms(
    `${found.vision.visible_marks.join(' ')} ${found.vision.brand ?? ''} ${found.vision.colors.join(' ')}`
  );
  if (foundFeatureTokens.size === 0) return { score: 40, matchedMarkTokens: [] };

  const matchedMarkTokens = Array.from(foundFeatureTokens).filter((t) => lostPublicTokens.has(t));
  const ratio = matchedMarkTokens.length / foundFeatureTokens.size;
  return {
    score: Math.min(100, Math.round(ratio * 100)),
    matchedMarkTokens,
  };
}

export function runMatchAgent(input: MatchAgentInput): MatchAgentOutput {
  const { lostReport, foundItems } = input;
  const lostTimeMs = new Date(lostReport.timeLost).getTime();
  const sevenDaysMs = 7 * 24 * 3600 * 1000;

  const activeItems = foundItems.filter((item) => !item.archived);
  const categoryMatched = activeItems.filter((item) => item.category === lostReport.category);

  // Hard filter: found time >= lost time (with 15m clock tolerance) and within 7 days
  const timeFiltered = categoryMatched.filter((item) => {
    const foundTimeMs = new Date(item.timeFound).getTime();
    const diffMs = foundTimeMs - lostTimeMs;
    return diffMs >= -15 * 60 * 1000 && diffMs <= sevenDaysMs;
  });

  const lostTextTokens = tokenizeWithSynonyms(`${lostReport.title} ${lostReport.description}`);
  const scored: MatchCandidate[] = [];

  for (const found of timeFiltered) {
    const visual = computeVisualScore(lostReport, found);
    const foundTextTokens = tokenizeWithSynonyms(`${found.title} ${found.description}`);
    const textScore = jaccardAndRecall(lostTextTokens, foundTextTokens);
    const zoneInfo = getZoneProximityScore(lostReport.zone, found.zone);

    const diffHours = Math.max(
      0,
      (new Date(found.timeFound).getTime() - lostTimeMs) / (3600 * 1000)
    );
    const timeScore = Math.max(0, Math.min(100, Math.round(100 - (diffHours / 24) * 18)));
    const marks = computeMarksOverlapScore(lostReport, found);

    const weightedScore = Math.round(
      visual.score * 0.35 +
        textScore * 0.25 +
        zoneInfo.score * 0.2 +
        timeScore * 0.1 +
        marks.score * 0.1
    );

    if (weightedScore > 40) {
      const reasons: string[] = [];
      if (visual.sharedColors.length > 0) {
        reasons.push(`Same color: ${visual.sharedColors.join(', ')}`);
      }
      if (visual.brandMatch && found.vision.brand) {
        reasons.push(`Matching brand: ${found.vision.brand}`);
      }
      if (zoneInfo.relation === 'same') {
        reasons.push(`Same zone: ${found.zone}`);
      } else if (zoneInfo.relation === 'adjacent') {
        reasons.push(`Adjacent zone: ${found.zone} (near ${lostReport.zone})`);
      } else {
        reasons.push(`Campus zone: ${found.zone}`);
      }

      if (diffHours < 1) {
        reasons.push('Found less than 1 hour after loss');
      } else if (diffHours < 24) {
        reasons.push(`Found ${Math.round(diffHours)} hour${Math.round(diffHours) === 1 ? '' : 's'} after loss`);
      } else {
        const days = Math.round(diffHours / 24);
        reasons.push(`Found ${days} day${days === 1 ? '' : 's'} after loss`);
      }

      if (found.vision.visible_marks.length > 0 && marks.matchedMarkTokens.length > 0) {
        reasons.push(`Matching visible mark: ${found.vision.visible_marks[0]}`);
      }

      scored.push({
        foundItemId: found.id,
        score: weightedScore,
        reasons: reasons.slice(0, 4),
        breakdown: {
          visual: visual.score,
          text: textScore,
          zone: zoneInfo.score,
          time: timeScore,
          marks: marks.score,
        },
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const topCandidates = scored.slice(0, 3);

  return {
    candidates: topCandidates,
    stats: {
      totalCatalog: activeItems.length,
      categoryMatched: categoryMatched.length,
      timeWindowPassed: timeFiltered.length,
      scoredAboveThreshold: topCandidates.length,
    },
    trace: {
      agent: 'MatchAgent',
      summary: `${activeItems.length} active items checked, ${categoryMatched.length} matched category (${lostReport.category}), ${timeFiltered.length} within 7-day window, ${topCandidates.length} scored >40%.`,
      timestamp: new Date().toISOString(),
    },
  };
}
