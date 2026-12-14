// Shared data model. Engine and UI both build against this file.

export type Category =
  | 'deliverable'
  | 'feature'
  | 'constraint'
  | 'date'
  | 'responsibility'
  | 'decision';

export type Label = 'confirmed' | 'unclear' | 'missing';

export type ProjectProfile = 'auto' | 'web' | 'app' | 'design' | 'media';
export type ResolvedProfile = 'web' | 'app' | 'design' | 'media' | 'general';

/** Core + domain-specific decisions every brief should settle. */
export type DecisionKey =
  | 'deliverable'
  | 'pages'
  | 'features'
  | 'style'
  | 'constraints'
  | 'hosting'
  | 'platforms'
  | 'appStore'
  | 'formats'
  | 'usageRights'
  | 'mediaSpecs'
  | 'content'
  | 'deadline'
  | 'budget'
  | 'revisions'
  | 'doneCriteria';

export type Source = 'rule' | 'llm';

export interface Point {
  id: string;
  category: Category;
  decisionKey: DecisionKey;
  label: Label;
  /** Short human-readable heading, e.g. "Deliverable: website". */
  title: string;
  /** Exact phrase from the request. Required for confirmed / unclear. */
  quote?: string;
  /** [start, end) character offsets in the ORIGINAL text. rawRequest.slice(start, end) === quote */
  span?: [number, number];
  /** Why it is unclear, or which decision is missing. */
  note: string;
  source: Source;
}

export interface BriefField {
  key: DecisionKey;
  label: string;
  /** Confirmed quotes joined, or "To be confirmed". */
  value: string;
  status: 'confirmed' | 'tbc';
  /** Vague phrases the client used for this field (shown beside "To be confirmed"). */
  unclearQuotes: string[];
  /** Verified quotes pulled from follow-up client replies. */
  replyQuotes?: string[];
  pointIds: string[];
}

export interface ChecklistItem {
  id: string;
  text: string;
  kind: 'deliver' | 'confirm';
  checked: boolean;
  /** Optional decision key so client replies can auto-resolve matching confirmation items. */
  decisionKey?: DecisionKey;
}

export type QuestionPriority = 'blocker' | 'important' | 'preference';

export interface Question {
  id: string;
  key: DecisionKey;
  text: string;
  priority: QuestionPriority;
  pointIds: string[];
}

export interface Analysis {
  rawRequest: string;
  profile: ProjectProfile;
  resolvedProfile: ResolvedProfile;
  points: Point[];
  brief: BriefField[];
  checklist: ChecklistItem[];
  questions: Question[];
}

export type LlmProvider = 'server' | 'gemini' | 'openai';

export interface LlmConfig {
  enabled: boolean;
  provider: LlmProvider;
  apiKey: string;
  model: string;
  endpoint?: string;
}

export interface ReplyFieldUpdate {
  key: DecisionKey;
  label: string;
  previousValue: string;
  nextValue: string;
  quotes: string[];
  unclearQuotes: string[];
  willResolveTbc: boolean;
  source: Source;
}

export interface ReplyReconciliationPreview {
  replyText: string;
  points: Point[];
  fieldUpdates: ReplyFieldUpdate[];
  resolvedQuestionIds: string[];
  resolvedChecklistIds: string[];
  newChecklistItems: ChecklistItem[];
}
