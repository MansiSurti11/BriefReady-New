import type {
  BriefField,
  ChecklistItem,
  DecisionKey,
  Point,
  Question,
  ReplyFieldUpdate,
  ReplyReconciliationPreview,
} from '../types/point';
import { DECISION_ORDER, FIELD_LABEL } from './decisions';
import { extract, resolveOverlaps, type Candidate } from './extract';
import { TBC } from './generateBrief';
import { validateQuotes } from './validateQuotes';

const DELIVERABLE_KEYS = new Set<DecisionKey>([
  'deliverable',
  'pages',
  'platforms',
  'features',
  'constraints',
  'formats',
  'mediaSpecs',
  'content',
]);

function splitCsv(val: string): string[] {
  return val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Analyse a follow-up client reply and preview verified updates without mutating state. */
export function reconcileReply(
  replyText: string,
  currentBrief: BriefField[],
  currentChecklist: ChecklistItem[],
  currentQuestions: Question[],
  extraReplyCandidates: Candidate[] = [],
): ReplyReconciliationPreview {
  if (replyText.trim().length === 0) {
    return {
      replyText,
      points: [],
      fieldUpdates: [],
      resolvedQuestionIds: [],
      resolvedChecklistIds: [],
      newChecklistItems: [],
    };
  }

  const combined = resolveOverlaps([
    ...extract(replyText),
    ...extraReplyCandidates.filter((c) => c.span),
  ]);
  const withIds: Point[] = combined.map((c, i) => ({ ...c, id: `r${i + 1}` }));
  const points = validateQuotes(withIds, replyText);

  const briefByKey = new Map(currentBrief.map((f) => [f.key, f]));
  const fieldUpdates: ReplyFieldUpdate[] = [];
  const resolvedQuestionIds = new Set<string>();
  const resolvedChecklistIds = new Set<string>();
  const newChecklistItems: ChecklistItem[] = [];
  const existingChecklistTexts = new Set(currentChecklist.map((c) => c.text.toLowerCase()));

  let addCounter = 0;
  for (const key of DECISION_ORDER) {
    const keyPoints = points.filter((p) => p.decisionKey === key);
    if (keyPoints.length === 0) continue;

    const confirmed = keyPoints.filter((p) => p.label === 'confirmed');
    const unclear = keyPoints.filter((p) => p.label === 'unclear');
    const confirmedQuotes = confirmed.map((p) => p.quote!);
    const unclearQuotes = unclear.map((p) => p.quote!);

    const existing = briefByKey.get(key);
    const previousValue = existing?.value ?? TBC;
    const isTbc = !existing || existing.status === 'tbc' || previousValue.trim() === '' || previousValue === TBC;

    let nextValue = previousValue;
    let willResolveTbc = false;

    if (confirmedQuotes.length > 0) {
      if (isTbc) {
        nextValue = confirmedQuotes.join(', ');
        willResolveTbc = true;
      } else {
        const existingParts = splitCsv(previousValue);
        const lowerExisting = new Set(existingParts.map((s) => s.toLowerCase()));
        const additions = confirmedQuotes.filter((q) => !lowerExisting.has(q.toLowerCase()));
        if (additions.length > 0) {
          nextValue = [...existingParts, ...additions].join(', ');
        }
      }
    }

    const hasChange =
      confirmedQuotes.length > 0 && (willResolveTbc || nextValue !== previousValue || !existing);
    const hasNewUnclear = unclearQuotes.length > 0 && confirmedQuotes.length === 0 && isTbc;

    if (hasChange || hasNewUnclear) {
      fieldUpdates.push({
        key,
        label: existing?.label ?? FIELD_LABEL[key],
        previousValue,
        nextValue,
        quotes: confirmedQuotes,
        unclearQuotes,
        willResolveTbc,
        source: keyPoints.some((p) => p.source === 'llm') ? 'llm' : 'rule',
      });
    }

    if (confirmedQuotes.length > 0) {
      for (const q of currentQuestions) {
        if (q.key === key) resolvedQuestionIds.add(q.id);
      }
      const confirmLabel = `confirm with client: ${(existing?.label ?? FIELD_LABEL[key]).toLowerCase()}`;
      for (const item of currentChecklist) {
        if (
          item.kind === 'confirm' &&
          !item.checked &&
          (item.decisionKey === key || item.text.toLowerCase() === confirmLabel)
        ) {
          resolvedChecklistIds.add(item.id);
        }
      }
      for (const p of confirmed) {
        if (!DELIVERABLE_KEYS.has(p.decisionKey)) continue;
        const prefix = p.decisionKey === 'constraints' ? 'Meet constraint' : 'Deliver';
        const text = `${prefix}: ${p.quote}`;
        if (!existingChecklistTexts.has(text.toLowerCase())) {
          existingChecklistTexts.add(text.toLowerCase());
          newChecklistItems.push({
            id: `rc${++addCounter}-${p.id}`,
            text,
            kind: 'deliver',
            checked: false,
            decisionKey: p.decisionKey,
          });
        }
      }
    }
  }

  return {
    replyText,
    points,
    fieldUpdates,
    resolvedQuestionIds: [...resolvedQuestionIds],
    resolvedChecklistIds: [...resolvedChecklistIds],
    newChecklistItems,
  };
}

/** Apply a previewed reconciliation to the user's editable brief, checklist, and questions. */
export function applyReplyReconciliation(
  preview: ReplyReconciliationPreview,
  currentBrief: BriefField[],
  currentChecklist: ChecklistItem[],
  currentQuestions: Question[],
): { brief: BriefField[]; checklist: ChecklistItem[]; questions: Question[] } {
  const updatesByKey = new Map(preview.fieldUpdates.map((u) => [u.key, u]));
  const seenKeys = new Set<DecisionKey>();

  const brief: BriefField[] = currentBrief.map((f) => {
    seenKeys.add(f.key);
    const u = updatesByKey.get(f.key);
    if (!u) return f;
    const existingReplyQuotes = f.replyQuotes ?? [];
    const mergedReplyQuotes = [
      ...existingReplyQuotes,
      ...u.quotes.filter((q) => !existingReplyQuotes.includes(q)),
    ];
    if (u.quotes.length > 0) {
      return {
        ...f,
        value: u.nextValue,
        status: 'confirmed',
        unclearQuotes: [],
        replyQuotes: mergedReplyQuotes,
      };
    }
    return {
      ...f,
      unclearQuotes: [...new Set([...f.unclearQuotes, ...u.unclearQuotes])],
    };
  });

  // Insert any newly revealed fields (e.g. constraints mentioned in the reply) in DECISION_ORDER.
  for (const u of preview.fieldUpdates) {
    if (seenKeys.has(u.key)) continue;
    brief.push({
      key: u.key,
      label: u.label,
      value: u.quotes.length ? u.nextValue : TBC,
      status: u.quotes.length ? 'confirmed' : 'tbc',
      unclearQuotes: u.quotes.length ? [] : u.unclearQuotes,
      replyQuotes: u.quotes,
      pointIds: [],
    });
  }
  brief.sort((a, b) => DECISION_ORDER.indexOf(a.key) - DECISION_ORDER.indexOf(b.key));

  const resolvedChecklistSet = new Set(preview.resolvedChecklistIds);
  const checklist: ChecklistItem[] = [
    ...currentChecklist.map((c) => (resolvedChecklistSet.has(c.id) ? { ...c, checked: true } : c)),
    ...preview.newChecklistItems,
  ];

  const resolvedQSet = new Set(preview.resolvedQuestionIds);
  const questions = currentQuestions.filter((q) => !resolvedQSet.has(q.id));

  return { brief, checklist, questions };
}
