import type { Analysis, Point, ProjectProfile } from '../types/point';
import { checkDecisions, resolveProfile } from './decisions';
import { extract, resolveOverlaps, type Candidate } from './extract';
import { generateBrief, generateChecklist } from './generateBrief';
import { generateQuestions } from './generateQuestions';
import { validateQuotes } from './validateQuotes';

const GROUP = { confirmed: 0, unclear: 1, missing: 2 } as const;

export interface AnalyseOptions {
  profile?: ProjectProfile;
  extraCandidates?: Candidate[];
}

/** Build a complete verified Analysis from raw text plus rule/LLM candidates. */
export function buildAnalysis(
  rawRequest: string,
  baseCandidates: Candidate[],
  profile: ProjectProfile = 'auto',
): Analysis {
  if (rawRequest.trim().length === 0) {
    return {
      rawRequest,
      profile,
      resolvedProfile: profile === 'auto' ? 'general' : profile,
      points: [],
      brief: [],
      checklist: [],
      questions: [],
    };
  }

  // Validate quotes on candidate points first so invalid spans never suppress Missing checks.
  const preIds: Point[] = baseCandidates.map((c, i) => ({ ...c, id: `pre${i}` }));
  const verifiedBase = validateQuotes(preIds, rawRequest);
  const resolvedProfile = resolveProfile(profile, verifiedBase);
  const missing = checkDecisions(verifiedBase, profile);
  const all: Candidate[] = [...verifiedBase, ...missing];

  // confirmed first, then unclear, then missing; by position inside a group
  all.sort((a, b) => GROUP[a.label] - GROUP[b.label] || (a.span?.[0] ?? 0) - (b.span?.[0] ?? 0));
  const withIds: Point[] = all.map((c, i) => ({ ...c, id: `p${i + 1}` }));

  const points = validateQuotes(withIds, rawRequest);
  const brief = generateBrief(points, profile);
  return {
    rawRequest,
    profile,
    resolvedProfile,
    points,
    brief,
    checklist: generateChecklist(points, brief),
    questions: generateQuestions(points),
  };
}

/** Pure function: same text + profile in, same analysis out. No UI, no network. */
export function analyse(rawRequest: string, options: AnalyseOptions = {}): Analysis {
  const profile = options.profile ?? 'auto';
  if (rawRequest.trim().length === 0) {
    return buildAnalysis(rawRequest, [], profile);
  }

  const ruleFound = extract(rawRequest);
  const combined = options.extraCandidates
    ? resolveOverlaps([...ruleFound, ...options.extraCandidates.filter((c) => c.span)])
    : resolveOverlaps(ruleFound);

  return buildAnalysis(rawRequest, combined, profile);
}

export { validateQuotes } from './validateQuotes';
export { reconcileReply, applyReplyReconciliation } from './reconcile';
