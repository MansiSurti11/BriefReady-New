import type { DecisionKey, Point, Question, QuestionPriority } from '../types/point';
import { DECISION_ORDER } from './decisions';

const PRIORITY: Record<DecisionKey, QuestionPriority> = {
  deliverable: 'blocker',
  pages: 'blocker',
  platforms: 'blocker',
  features: 'blocker',
  formats: 'blocker',
  mediaSpecs: 'blocker',
  deadline: 'blocker',
  doneCriteria: 'blocker',
  content: 'important',
  hosting: 'important',
  appStore: 'important',
  usageRights: 'important',
  budget: 'important',
  revisions: 'important',
  constraints: 'important',
  style: 'preference',
};
const RANK: Record<QuestionPriority, number> = { blocker: 0, important: 1, preference: 2 };

const WHEN_MISSING: Record<DecisionKey, string> = {
  deliverable: 'What exactly do you need delivered (for example a website, an app or a logo)?',
  pages: 'Which pages do you need, and roughly how many?',
  platforms: 'Which platforms should the app support (iOS, Android, or both)?',
  features: 'What should visitors or users be able to do (for example log in, pay, book or contact you)?',
  constraints: 'Are there any technical constraints (such as mobile responsiveness, SEO or accessibility)?',
  style: 'Can you share one or two examples of designs you like?',
  formats: 'Which file formats do you need (for example SVG, PNG, print-ready PDF), and do you need editable source files?',
  usageRights: 'What dimensions or sizes are needed, and where will the design be used (digital, print, commercial)?',
  mediaSpecs: 'What duration, word count or dimensions/aspect ratio do you need (for example 60s 9:16 reel or 16:9 HD)?',
  content: 'Who will provide the text, images and logo, and by when?',
  hosting: 'Do you already have a domain and hosting provider, or should we set that up?',
  appStore: 'Who will provide the backend/API, and which app store accounts should this be published under?',
  deadline: 'What date do you need it by?',
  budget: 'What budget range do you have in mind?',
  revisions: 'How many rounds of changes should be included?',
  doneCriteria: 'How will we know the work is complete and accepted?',
};

const WHEN_UNCLEAR: Record<DecisionKey, (q: string) => string> = {
  deliverable: (q) => `You wrote ${q}. What exactly should be delivered?`,
  pages: (q) => `You wrote ${q}. Which pages do you need, and how many?`,
  platforms: (q) => `You wrote ${q}. Which exact platforms (iOS / Android) are required?`,
  features: (q) => `You wrote ${q}. Which exact features do you need?`,
  constraints: (q) => `You wrote ${q}. What specific technical requirements should we meet?`,
  style: (q) => `Can you share one or two examples you like, so we understand ${q}?`,
  formats: (q) => `You wrote ${q}. Which exact export and source file formats do you need?`,
  usageRights: (q) => `You wrote ${q}. What dimensions and usage rights are required?`,
  mediaSpecs: (q) => `You wrote ${q}. What exact duration/length and aspect ratio do you need?`,
  content: (q) => `You wrote ${q}. Who exactly will provide the content?`,
  hosting: (q) => `You wrote ${q}. Who will manage the domain and hosting?`,
  appStore: (q) => `You wrote ${q}. Who handles the backend API and store accounts?`,
  deadline: (q) => `You wrote ${q}. What exact date do you need it by?`,
  budget: (q) => `You wrote ${q}. What budget range do you have in mind?`,
  revisions: (q) => `You wrote ${q}. How many rounds of changes should be included?`,
  doneCriteria: (q) => `You wrote ${q}. How will we judge the work as good enough to accept?`,
};

function quoteList(quotes: string[]): string {
  const q = quotes.map((x) => `“${x}”`);
  if (q.length <= 1) return q.join('');
  return `${q.slice(0, -1).join(', ')} and ${q[q.length - 1]}`;
}

/** One question per unresolved decision, blockers first, preferences last. */
export function generateQuestions(points: Point[]): Question[] {
  const questions: Question[] = [];
  for (const key of DECISION_ORDER) {
    const unclear = points.filter((p) => p.decisionKey === key && p.label === 'unclear');
    const missing = points.filter((p) => p.decisionKey === key && p.label === 'missing');
    if (!unclear.length && !missing.length) continue;
    const text = unclear.length
      ? WHEN_UNCLEAR[key](quoteList(unclear.map((p) => p.quote!)))
      : WHEN_MISSING[key];
    questions.push({
      id: '',
      key,
      text,
      priority: PRIORITY[key],
      pointIds: [...unclear, ...missing].map((p) => p.id),
    });
  }
  questions.sort((a, b) => RANK[a.priority] - RANK[b.priority]); // stable: keeps DECISION_ORDER inside a tier
  return questions.map((q, i) => ({ ...q, id: `q${i + 1}` }));
}
