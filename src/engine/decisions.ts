import type { Candidate } from './extract';
import type { DecisionKey, Point, ProjectProfile, ResolvedProfile } from '../types/point';
import { DELIVERABLES, type DeliverableKind } from './lexicon';

export const DECISION_ORDER: DecisionKey[] = [
  'deliverable',
  'pages',
  'platforms',
  'features',
  'constraints',
  'style',
  'formats',
  'usageRights',
  'mediaSpecs',
  'content',
  'hosting',
  'appStore',
  'deadline',
  'budget',
  'revisions',
  'doneCriteria',
];

export const FIELD_LABEL: Record<DecisionKey, string> = {
  deliverable: 'Deliverable',
  pages: 'Pages',
  platforms: 'Target platforms',
  features: 'Features',
  constraints: 'Technical constraints',
  style: 'Style / look',
  formats: 'File formats & source',
  usageRights: 'Dimensions & usage rights',
  mediaSpecs: 'Duration & format',
  content: 'Content provided by',
  hosting: 'Hosting & domain',
  appStore: 'Store & backend',
  deadline: 'Deadline',
  budget: 'Budget',
  revisions: 'Revisions',
  doneCriteria: 'Definition of done',
};

const MISSING_TITLE: Record<DecisionKey, string> = {
  deliverable: 'What is to be delivered',
  pages: 'Number and names of pages',
  platforms: 'Target platforms (iOS / Android)',
  features: 'Required features',
  constraints: 'Technical constraints',
  style: 'Visual style',
  formats: 'Deliverable file formats & source files',
  usageRights: 'Dimensions & usage rights',
  mediaSpecs: 'Duration / length, resolution & aspect ratio',
  content: 'Content provider (text, images, logo)',
  hosting: 'Hosting & domain ownership',
  appStore: 'App store publishing & backend API',
  deadline: 'Deadline',
  budget: 'Budget',
  revisions: 'Rounds of revisions',
  doneCriteria: 'Definition of done',
};

export const PROFILE_LABEL: Record<ResolvedProfile, string> = {
  web: 'Website',
  app: 'Mobile App',
  design: 'Design & Branding',
  media: 'Content & Media',
  general: 'General',
};

export function kindsOf(points: Pick<Point, 'category' | 'label' | 'quote'>[]): Set<DeliverableKind> {
  const kinds = new Set<DeliverableKind>();
  for (const p of points) {
    if (p.category === 'deliverable' && p.label === 'confirmed' && p.quote) {
      const k = DELIVERABLES[p.quote.toLowerCase().replace(/\s+/g, ' ')];
      if (k) kinds.add(k);
    }
  }
  return kinds;
}

/** Auto-detects the domain profile from confirmed deliverables (or falls back to 'general'). */
export function resolveProfile(
  profile: ProjectProfile,
  points: Pick<Point, 'category' | 'label' | 'quote' | 'decisionKey'>[],
): ResolvedProfile {
  if (profile !== 'auto') return profile;
  const kinds = kindsOf(points);
  if (kinds.has('web')) return 'web';
  if (kinds.has('app')) return 'app';
  if (kinds.has('design')) return 'design';
  if (kinds.has('media') || kinds.has('doc')) return 'media';
  if (points.some((p) => p.decisionKey === 'platforms' || p.decisionKey === 'appStore')) return 'app';
  if (points.some((p) => p.decisionKey === 'formats' || p.decisionKey === 'usageRights')) return 'design';
  if (points.some((p) => p.decisionKey === 'mediaSpecs')) return 'media';
  return 'general';
}

/** Controls which decision rows & missing checks apply to the active domain profile. */
export function isApplicable(
  key: DecisionKey,
  resolvedProfile: ResolvedProfile,
  _kinds: Set<DeliverableKind>,
): boolean {
  if (key === 'pages' || key === 'hosting') return resolvedProfile === 'web';
  if (key === 'platforms' || key === 'appStore') return resolvedProfile === 'app';
  if (key === 'formats' || key === 'usageRights') return resolvedProfile === 'design';
  if (key === 'mediaSpecs') return resolvedProfile === 'media';
  if (key === 'features') {
    return resolvedProfile === 'web' || resolvedProfile === 'app' || resolvedProfile === 'general';
  }
  return true;
}

/** Optional keys are only shown when explicitly stated or flagged by extracted points. */
const OPTIONAL_KEYS = new Set<DecisionKey>(['style', 'constraints']);

/** Any applicable decision not touched by a confirmed or unclear point becomes Missing. */
export function checkDecisions(
  points: Pick<Point, 'category' | 'label' | 'quote' | 'decisionKey'>[],
  profile: ProjectProfile = 'auto',
): Candidate[] {
  const kinds = kindsOf(points);
  const resolved = resolveProfile(profile, points);
  const touched = new Set(points.map((p) => p.decisionKey));
  const missing: Candidate[] = [];
  for (const key of DECISION_ORDER) {
    if (OPTIONAL_KEYS.has(key)) continue;
    if (touched.has(key) || !isApplicable(key, resolved, kinds)) continue;
    missing.push({
      category: 'decision',
      decisionKey: key,
      label: 'missing',
      title: MISSING_TITLE[key],
      note: 'Not mentioned.',
      source: 'rule',
    });
  }
  return missing;
}
