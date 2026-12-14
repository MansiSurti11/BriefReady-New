import { PROFILE_LABEL } from '../engine/decisions';
import type { Analysis, BriefField, ChecklistItem, Question, QuestionPriority } from '../types/point';

export function formatBrief(brief: BriefField[]): string {
  return brief
    .map((f) => {
      const hint =
        f.status === 'tbc' && f.unclearQuotes.length
          ? ` (client wrote: ${f.unclearQuotes.map((q) => `“${q}”`).join(', ')})`
          : '';
      return `${f.label}: ${f.value}${hint}`;
    })
    .join('\n');
}

export function formatChecklist(items: ChecklistItem[]): string {
  return items.map((i) => `${i.checked ? '[x]' : '[ ]'} ${i.text}`).join('\n');
}

export function formatQuestions(questions: Question[]): string {
  return questions.map((q, i) => `${i + 1}. ${q.text}`).join('\n');
}

/** Full plain-text brief, ready to paste into chat or email. */
export function formatAll(a: Analysis, replyTexts: string[] = []): string {
  const parts = [
    `PROJECT BRIEF (draft · ${PROFILE_LABEL[a.resolvedProfile]})`,
    '',
    'Original request:',
    `“${a.rawRequest.trim()}”`,
  ];

  for (const r of replyTexts) {
    if (r.trim()) {
      parts.push('', 'Client follow-up reply:', `“${r.trim()}”`);
    }
  }

  parts.push(
    '',
    'Brief',
    formatBrief(a.brief),
    '',
    'Deliverables checklist',
    formatChecklist(a.checklist),
    '',
    'Questions for the client',
    formatQuestions(a.questions),
  );

  return parts.join('\n');
}

const PRIO_TAG: Record<QuestionPriority, string> = {
  blocker: 'Ask first',
  important: 'Important',
  preference: 'Nice to know',
};

const mdCell = (s: string) => s.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');

/** Clean GitHub/Notion/Linear-ready Markdown export. */
export function formatMarkdown(a: Analysis, replyTexts: string[] = []): string {
  const lines: string[] = [
    `# Project Brief (Draft)`,
    '',
    `**Profile:** ${PROFILE_LABEL[a.resolvedProfile]}`,
    '',
    '## Original Request',
    ...a.rawRequest
      .trim()
      .split(/\r?\n/)
      .map((l) => `> ${l}`),
  ];

  for (const r of replyTexts) {
    if (!r.trim()) continue;
    lines.push('', '## Client Follow-Up Reply', ...r.trim().split(/\r?\n/).map((l) => `> ${l}`));
  }

  lines.push(
    '',
    '## Brief Summary',
    '| Field | Value | Status |',
    '| --- | --- | --- |',
    ...a.brief.map((f) => {
      const status = f.status === 'confirmed' ? 'Confirmed' : 'To be confirmed';
      const note =
        f.status === 'tbc' && f.unclearQuotes.length
          ? ` (client wrote: ${f.unclearQuotes.map((q) => `“${q}”`).join(', ')})`
          : '';
      return `| ${mdCell(f.label)} | ${mdCell(f.value + note)} | ${status} |`;
    }),
    '',
    '## Deliverables Checklist',
    ...(a.checklist.length
      ? a.checklist.map((i) => `- [${i.checked ? 'x' : ' '}] ${i.text}`)
      : ['- _No checklist items._']),
    '',
    '## Questions for the Client',
    ...(a.questions.length
      ? a.questions.map((q, idx) => `${idx + 1}. **[${PRIO_TAG[q.priority]}]** ${q.text}`)
      : ['_No open questions. Every decision was confirmed._']),
  );

  return lines.join('\n');
}
