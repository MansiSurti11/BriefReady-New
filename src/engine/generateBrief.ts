import type { BriefField, ChecklistItem, DecisionKey, Point, ProjectProfile } from '../types/point';
import { DECISION_ORDER, FIELD_LABEL, isApplicable, kindsOf, resolveProfile } from './decisions';

export const TBC = 'To be confirmed';

/** Brief values come ONLY from confirmed points. Everything else is "To be confirmed". */
export function generateBrief(points: Point[], profile: ProjectProfile = 'auto'): BriefField[] {
  const kinds = kindsOf(points);
  const resolved = resolveProfile(profile, points);
  const fields: BriefField[] = [];
  for (const key of DECISION_ORDER) {
    const confirmed = points.filter((p) => p.decisionKey === key && p.label === 'confirmed');
    const unclear = points.filter((p) => p.decisionKey === key && p.label === 'unclear');
    if (key === 'style' && unclear.length === 0 && confirmed.length === 0) continue;
    if (key === 'constraints' && unclear.length === 0 && confirmed.length === 0) continue;
    if (!confirmed.length && !unclear.length && !isApplicable(key, resolved, kinds)) continue;
    fields.push({
      key,
      label: FIELD_LABEL[key],
      value: confirmed.length ? confirmed.map((p) => p.quote!).join(', ') : TBC,
      status: confirmed.length ? 'confirmed' : 'tbc',
      unclearQuotes: unclear.map((p) => p.quote!),
      pointIds: [...confirmed, ...unclear].map((p) => p.id),
    });
  }
  return fields;
}

const DELIVERABLE_KEYS: DecisionKey[] = [
  'deliverable',
  'pages',
  'platforms',
  'features',
  'constraints',
  'formats',
  'mediaSpecs',
  'content',
];

export function generateChecklist(points: Point[], brief: BriefField[]): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  let n = 0;
  for (const p of points) {
    if (p.label === 'confirmed' && DELIVERABLE_KEYS.includes(p.decisionKey)) {
      const prefix = p.decisionKey === 'constraints' ? 'Meet constraint' : 'Deliver';
      items.push({
        id: `c${++n}`,
        text: `${prefix}: ${p.quote}`,
        kind: 'deliver',
        checked: false,
        decisionKey: p.decisionKey,
      });
    }
  }
  for (const f of brief) {
    if (f.status === 'tbc') {
      items.push({
        id: `c${++n}`,
        text: `Confirm with client: ${f.label}`,
        kind: 'confirm',
        checked: false,
        decisionKey: f.key,
      });
    }
  }
  return items;
}
