import type { DecisionKey, Point } from '../types/point';
import {
  APP_STORE_TERMS,
  CONSTRAINTS,
  DELIVERABLES,
  DESIGN_FORMATS,
  FEATURES,
  PLATFORMS,
  VAGUE,
  VAGUE_KIND_INFO,
} from './lexicon';

/** A point before ids are assigned. */
export type Candidate = Omit<Point, 'id'>;

interface Hit {
  text: string;
  start: number;
  end: number;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function termRegex(terms: string[]): RegExp {
  const alt = [...terms]
    .sort((a, b) => b.length - a.length)
    .map((t) => esc(t).replace(/\s+/g, '\\s+'))
    .join('|');
  return new RegExp(`\\b(?:${alt})\\b`, 'gi');
}

/** All matches of a global regex, trimmed so quote === text.slice(start, end). */
function scan(text: string, re: RegExp): Hit[] {
  const hits: Hit[] = [];
  re.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m[0].length === 0) {
      re.lastIndex++;
      continue;
    }
    const lead = m[0].length - m[0].trimStart().length;
    const trimmed = m[0].trim();
    if (trimmed.length === 0) continue;
    const start = m.index + lead;
    hits.push({ text: trimmed, start, end: start + trimmed.length });
  }
  return hits;
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ');

// ---------- regexes ----------
const MONTH =
  '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const PREP = '(?:(?:by|before|on|until|till)\\s+)?';
const WEEKDAY = '(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)';

const DATE_PATTERNS: RegExp[] = [
  new RegExp(`\\b${PREP}\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}\\b(?:\\s+\\d{4})?`, 'gi'),
  new RegExp(`\\b${PREP}${MONTH}\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?:,?\\s+\\d{4})?`, 'gi'),
  new RegExp(`\\b${PREP}\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{2,4}\\b`, 'gi'),
  /\b(?:within|in)\s+(?:\d+|a|an|one|two|three|four|five|six|seven|ten)\s*(?:hours?|days?|weeks?|months?)\b/gi,
];

const RELATIVE_DATE = new RegExp(
  `\\b(?:(?:by|before|on)\\s+)?(?:tomorrow|today|tonight|next\\s+(?:week|month|weekend|${WEEKDAY})|this\\s+(?:week|month|weekend)|end\\s+of\\s+(?:the\\s+)?(?:day|week|month|year)|${WEEKDAY})\\b`,
  'gi',
);

const NUM_WORD = '(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty)';
const PAGE_NAME =
  '(?:home|about(?:\\s+us)?|contact(?:\\s+us)?|pricing|services?|gallery|faq|shop|products?|portfolio|blog|team|testimonials?|menu|order)';

const PAGES_COUNT = new RegExp(`\\b${NUM_WORD}[- ](?:\\w+[- ])?(?:pages?|screens?)\\b`, 'gi');
const PAGES_SINGLE = /\b(?:single|one)[- ]page\b/gi;
const PAGES_NAMED = new RegExp(
  `\\b(?:${PAGE_NAME}\\s*(?:,|and|&)\\s*(?:and\\s+)?)*${PAGE_NAME}\\s+pages?\\b`,
  'gi',
);
const PAGES_LIST = new RegExp(
  `\\b${NUM_WORD}\\s+pages?\\s*\\((?:[^)]{2,80})\\)`,
  'gi',
);

const BUDGET_SYMBOL = /(?:₹|\brs\.?|\binr\b|\$|\busd\b|€|£)\s?\d+(?:,\d{2,3})*(?:\.\d+)?(?:\s?(?:k|lakhs?|lacs?|thousand)\b)?/gi;
const BUDGET_WORD = /\b\d+(?:,\d{2,3})*(?:\.\d+)?\s?(?:k\s+)?(?:rupees|inr|usd|dollars|euros)\b/gi;
const BUDGET_SHORT_K = /\b(?:budget(?:\s+is)?|around|under|max)\s+\d+(?:\.\d+)?k\b/gi;

const CONTENT_WORDS =
  '(?:content|text|copy|images?|photos?|logo|assets|branding|material|data|script|voiceover|footage)';
const CONTENT_OWNER_1 = new RegExp(
  `\\b(?:you|i|we|client|they)\\s*(?:will|shall|can|'ll)\\s+(?:provide|supply|send|share|give|write|record)\\s+(?:\\w+\\s+){0,3}?${CONTENT_WORDS}(?:\\s+(?:and|&)\\s+(?:the\\s+)?${CONTENT_WORDS})*`,
  'gi',
);
const CONTENT_OWNER_2 = new RegExp(
  `\\b${CONTENT_WORDS}\\s+(?:is|are|will\\s+be)\\s+(?:provided|supplied|ready|available)(?:\\s+by\\s+(?:me|us|you|the\\s+client|them))?`,
  'gi',
);

const DONE_1 = /\b(?:done|complete|completed|finished|accepted|approved|ready)\s+(?:when|once|if|after)\b[^.!?;\n]{0,60}/gi;
const DONE_2 = /\b(?:acceptance\s+criteria|sign[- ]off|definition\s+of\s+done|user\s+acceptance)\b/gi;

const REVISIONS = new RegExp(
  `\\b(?:${NUM_WORD}|unlimited)\\s+(?:rounds?\\s+of\\s+)?(?:revisions?|changes|edits|iterations)\\b`,
  'gi',
);

const HOSTING_1 =
  /\b(?:you|i|we|client|they)\s*(?:will|shall|can|'ll|already)?\s*(?:have|own|provide|handle|manage|buy|set\s*up|deploy)\s+(?:the\s+|our\s+|my\s+)?(?:domain(?:\s+and\s+hosting)?|hosting(?:\s+and\s+domain)?|server|vercel|netlify|wordpress|shopify)\b/gi;
const HOSTING_2 = /\b(?:host(?:ed|ing)?\s+on\s+(?:vercel|netlify|aws|wordpress|shopify|godaddy|hostinger)|(?:domain\s+and\s+hosting|hosting\s+and\s+domain)(?:\s+(?:is|are)\s+(?:included|provided|ready|with\s+us))?)\b/gi;

const USAGE_RIGHTS =
  /\b(?:commercial\s+(?:use|rights|license)|full\s+(?:rights|ownership|copyright)|(?:print|social\s+media|billboard|merchandise)\s+use|\d{2,4}\s*[x×]\s*\d{2,4}(?:\s*px)?|\ba[345]\s+size)\b/gi;

const MEDIA_SPECS =
  /\b(?:\d+(?:\.\d+)?\s*(?:seconds?|secs?|minutes?|mins?|words?|slides?)|(?:16:9|9:16|1:1|4:5)\s*(?:aspect\s*ratio|vertical|square|landscape)?|(?:1080p|4k|hd|mp4|mov)(?:\s+video)?)\b/gi;

const SIZE_VAGUE =
  /\b(?:a\s+few|a\s+couple\s+of|some|several|many|multiple|a\s+lot\s+of)\s+(?:\w+\s+)?(?:pages|screens|sections|features|products|items|languages|slides)\b/gi;

// ---------- extraction ----------
function confirmed(
  category: Candidate['category'],
  key: DecisionKey,
  titlePrefix: string,
  h: Hit,
  note: string,
): Candidate {
  return {
    category,
    decisionKey: key,
    label: 'confirmed',
    title: `${titlePrefix}: ${h.text}`,
    quote: h.text,
    span: [h.start, h.end],
    note,
    source: 'rule',
  };
}

function unclear(
  category: Candidate['category'],
  key: DecisionKey,
  title: string,
  h: Hit,
  note: string,
): Candidate {
  return {
    category,
    decisionKey: key,
    label: 'unclear',
    title: `${title}: ${h.text}`,
    quote: h.text,
    span: [h.start, h.end],
    note,
    source: 'rule',
  };
}

export function extract(text: string): Candidate[] {
  const out: Candidate[] = [];

  for (const h of scan(text, termRegex(Object.keys(DELIVERABLES)))) {
    out.push(confirmed('deliverable', 'deliverable', 'Deliverable', h, 'Stated explicitly.'));
  }

  for (const h of scan(text, termRegex(FEATURES))) {
    out.push(
      confirmed('feature', 'features', 'Feature', h, 'Stated explicitly. How it should work is not specified.'),
    );
  }

  for (const h of scan(text, termRegex(CONSTRAINTS))) {
    out.push(confirmed('constraint', 'constraints', 'Constraint', h, 'Technical or quality constraint stated explicitly.'));
  }

  for (const h of scan(text, termRegex(PLATFORMS))) {
    out.push(confirmed('constraint', 'platforms', 'Platform', h, 'Target platform stated explicitly.'));
  }

  for (const h of scan(text, termRegex(APP_STORE_TERMS))) {
    out.push(confirmed('constraint', 'appStore', 'Store / backend', h, 'App store or backend detail stated.'));
  }

  for (const h of scan(text, termRegex(DESIGN_FORMATS))) {
    out.push(confirmed('constraint', 'formats', 'Format', h, 'Deliverable file format stated explicitly.'));
  }

  for (const h of scan(text, USAGE_RIGHTS)) {
    out.push(confirmed('constraint', 'usageRights', 'Dimensions / rights', h, 'Size or usage rights stated explicitly.'));
  }

  for (const h of scan(text, MEDIA_SPECS)) {
    out.push(confirmed('constraint', 'mediaSpecs', 'Media spec', h, 'Length, resolution or aspect ratio stated.'));
  }

  for (const re of [HOSTING_1, HOSTING_2]) {
    for (const h of scan(text, re)) {
      out.push(confirmed('responsibility', 'hosting', 'Hosting / domain', h, 'Hosting or domain ownership stated.'));
    }
  }

  const vagueByTerm = new Map(VAGUE.map((v) => [v.term, v]));
  for (const h of scan(text, termRegex(VAGUE.map((v) => v.term)))) {
    const v = vagueByTerm.get(norm(h.text));
    if (!v) continue;
    const info = VAGUE_KIND_INFO[v.kind];
    out.push(unclear('constraint', info.key, info.title, h, v.why));
  }

  for (const h of scan(text, SIZE_VAGUE)) {
    const key: DecisionKey = /pages|screens|sections/i.test(h.text)
      ? 'pages'
      : /slides/i.test(h.text)
        ? 'mediaSpecs'
        : 'features';
    out.push(unclear('constraint', key, 'Amount', h, 'Vague quantity: the exact number or list is not given.'));
  }

  for (const re of DATE_PATTERNS) {
    for (const h of scan(text, re)) {
      out.push(confirmed('date', 'deadline', 'Deadline', h, 'A specific date or duration is stated.'));
    }
  }
  for (const h of scan(text, RELATIVE_DATE)) {
    out.push(
      unclear('date', 'deadline', 'Timing', h, 'Relative date: confirm the exact calendar date.'),
    );
  }

  for (const re of [PAGES_LIST, PAGES_COUNT, PAGES_SINGLE, PAGES_NAMED]) {
    for (const h of scan(text, re)) {
      out.push(confirmed('constraint', 'pages', 'Pages', h, 'Stated explicitly.'));
    }
  }

  for (const re of [BUDGET_SYMBOL, BUDGET_WORD, BUDGET_SHORT_K]) {
    for (const h of scan(text, re)) {
      out.push(confirmed('constraint', 'budget', 'Budget', h, 'An amount is stated.'));
    }
  }

  for (const re of [CONTENT_OWNER_1, CONTENT_OWNER_2]) {
    for (const h of scan(text, re)) {
      out.push(confirmed('responsibility', 'content', 'Content', h, 'Who supplies content is stated.'));
    }
  }

  for (const re of [DONE_1, DONE_2]) {
    for (const h of scan(text, re)) {
      out.push(confirmed('constraint', 'doneCriteria', 'Definition of done', h, 'Stated explicitly.'));
    }
  }

  for (const h of scan(text, REVISIONS)) {
    out.push(confirmed('constraint', 'revisions', 'Revisions', h, 'Stated explicitly.'));
  }

  return out;
}

/** Longest match wins on overlap; repeated mentions of the same thing are kept once. */
export function resolveOverlaps(cands: Candidate[]): Candidate[] {
  const bySize = [...cands].sort(
    (a, b) => b.span![1] - b.span![0] - (a.span![1] - a.span![0]) || a.span![0] - b.span![0],
  );
  const kept: Candidate[] = [];
  for (const c of bySize) {
    const [s, e] = c.span!;
    if (kept.some((k) => s < k.span![1] && k.span![0] < e)) continue;
    kept.push(c);
  }
  kept.sort((a, b) => a.span![0] - b.span![0]);
  const seen = new Set<string>();
  return kept.filter((c) => {
    const id = `${c.decisionKey}|${c.label}|${norm(c.quote!)}`;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}
