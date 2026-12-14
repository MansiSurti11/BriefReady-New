import type { Category, DecisionKey, LlmConfig, LlmProvider, Point } from '../types/point';
import type { Candidate } from '../engine/extract';
import { DECISION_ORDER } from '../engine/decisions';
import { validateQuotes } from '../engine/validateQuotes';

export const DEFAULT_MODEL: Record<LlmProvider, string> = {
  server: '',
  gemini: 'gemini-3.5-flash-lite',
  openai: 'gpt-4o-mini',
};

export const DEFAULT_LLM_CONFIG: LlmConfig = {
  enabled: false,
  provider: 'gemini',
  apiKey: '',
  model: DEFAULT_MODEL.gemini,
  endpoint: '',
};

const VALID_CATEGORIES = new Set<Category>([
  'deliverable',
  'feature',
  'constraint',
  'date',
  'responsibility',
]);
const VALID_DECISIONS = new Set<DecisionKey>(DECISION_ORDER);

interface RawSuggestion {
  category?: unknown;
  decisionKey?: unknown;
  label?: unknown;
  title?: unknown;
  quote?: unknown;
  note?: unknown;
}

/** Finds an unused exact span in rawText so rawText.slice(start, end) === quote holds strictly. */
export function resolveQuoteSpan(
  quote: string,
  rawText: string,
  usedSpans: [number, number][],
): { quote: string; span: [number, number] } | null {
  const clean = quote.trim();
  if (!clean) return null;

  const overlaps = (s: number, e: number) => usedSpans.some(([us, ue]) => s < ue && us < e);

  let from = 0;
  while (from <= rawText.length - clean.length) {
    const idx = rawText.indexOf(clean, from);
    if (idx === -1) break;
    const end = idx + clean.length;
    if (!overlaps(idx, end)) {
      return { quote: rawText.slice(idx, end), span: [idx, end] };
    }
    from = idx + 1;
  }

  // Case-insensitive fallback that slices the original text verbatim.
  const lowerRaw = rawText.toLowerCase();
  const lowerQuote = clean.toLowerCase();
  from = 0;
  while (from <= lowerRaw.length - lowerQuote.length) {
    const idx = lowerRaw.indexOf(lowerQuote, from);
    if (idx === -1) break;
    const end = idx + clean.length;
    if (!overlaps(idx, end)) {
      return { quote: rawText.slice(idx, end), span: [idx, end] };
    }
    from = idx + 1;
  }

  return null;
}

function extractJsonArray(text: string): unknown[] {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('[');
  const end = candidate.lastIndexOf(']');
  if (start === -1 || end <= start) return [];
  const parsed: unknown = JSON.parse(candidate.slice(start, end + 1));
  return Array.isArray(parsed) ? parsed : [];
}

/** Parses LLM JSON output and forces every point through validateQuotes(). */
export function parseLlmSuggestions(
  rawJsonText: string,
  rawRequest: string,
): { candidates: Candidate[]; totalProposed: number; droppedCount: number } {
  let items: unknown[] = [];
  try {
    items = extractJsonArray(rawJsonText);
  } catch {
    return { candidates: [], totalProposed: 0, droppedCount: 0 };
  }

  const usedSpans: [number, number][] = [];
  const rawPoints: Point[] = [];

  items.forEach((entry, i) => {
    if (!entry || typeof entry !== 'object') return;
    const r = entry as RawSuggestion;
    const label = r.label === 'confirmed' || r.label === 'unclear' ? r.label : null;
    const category = typeof r.category === 'string' && VALID_CATEGORIES.has(r.category as Category)
      ? (r.category as Category)
      : 'constraint';
    const decisionKey = typeof r.decisionKey === 'string' && VALID_DECISIONS.has(r.decisionKey as DecisionKey)
      ? (r.decisionKey as DecisionKey)
      : null;
    const quote = typeof r.quote === 'string' ? r.quote : '';
    const title = typeof r.title === 'string' && r.title.trim() ? r.title.trim() : 'AI extracted detail';
    const note = typeof r.note === 'string' && r.note.trim()
      ? r.note.trim()
      : 'Detected from paraphrased or conversational wording.';

    if (!label || !decisionKey) return;

    const matched = resolveQuoteSpan(quote, rawRequest, usedSpans);
    if (matched) usedSpans.push(matched.span);

    rawPoints.push({
      id: `llm-${i}`,
      category,
      decisionKey,
      label,
      title: title.includes(':') ? title : `${title}: ${matched?.quote ?? quote}`,
      quote: matched ? matched.quote : quote,
      span: matched?.span,
      note,
      source: 'llm',
    });
  });

  const verified = validateQuotes(rawPoints, rawRequest);
  const candidates: Candidate[] = verified.map(({ id: _id, ...rest }) => rest);
  return {
    candidates,
    totalProposed: items.length,
    droppedCount: Math.max(0, items.length - candidates.length),
  };
}

function buildPrompt(rawRequest: string): string {
  return [
    'Extract project requirements or vague phrases from the client request below, especially paraphrased, conversational, or Hinglish/mixed-language wording.',
    'Rules:',
    '1. Return ONLY a JSON array (no markdown prose).',
    '2. Every item MUST contain: category ("deliverable"|"feature"|"constraint"|"date"|"responsibility"), decisionKey ("deliverable"|"pages"|"platforms"|"features"|"constraints"|"style"|"formats"|"usageRights"|"mediaSpecs"|"content"|"hosting"|"appStore"|"deadline"|"budget"|"revisions"|"doneCriteria"), label ("confirmed"|"unclear"), title (short heading), quote (EXACT verbatim substring from the request), note (brief reason).',
    '3. Never paraphrase or invent a quote. If a detail is not explicitly written, omit it.',
    '',
    'Client request:',
    rawRequest,
  ].join('\n');
}

export async function suggestPointsWithLlm(
  rawRequest: string,
  config: LlmConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<{ candidates: Candidate[]; totalProposed: number; droppedCount: number }> {
  if (!config.enabled || rawRequest.trim().length === 0) {
    return { candidates: [], totalProposed: 0, droppedCount: 0 };
  }

  if (config.provider === 'server') {
    const res = await fetchImpl('/api/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rawRequest }),
    });
    if (!res.ok) {
      let msg = `Built-in AI error (${res.status}).`;
      try {
        const err = (await res.json()) as { error?: string };
        if (err.error) msg = err.error;
      } catch {
        /* keep default message */
      }
      throw new Error(msg);
    }
    const data = (await res.json()) as { text?: string };
    return parseLlmSuggestions(data.text ?? '[]', rawRequest);
  }

  const model = config.model.trim() || DEFAULT_MODEL[config.provider];
  const prompt = buildPrompt(rawRequest);

  if (config.provider === 'gemini') {
    if (!config.apiKey.trim()) throw new Error('Enter a Gemini API key to run AI extraction.');
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(config.apiKey.trim())}`;
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.1 },
      }),
    });
    if (!res.ok) throw new Error(`Gemini API error (${res.status}). Check your key or model.`);
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '[]';
    return parseLlmSuggestions(text, rawRequest);
  }

  const endpoint = config.endpoint?.trim() || 'https://api.openai.com/v1/chat/completions';
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.apiKey.trim()) headers.Authorization = `Bearer ${config.apiKey.trim()}`;
  const res = await fetchImpl(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      temperature: 0.1,
      messages: [
        { role: 'system', content: 'You extract exact-quote JSON points from project requests.' },
        { role: 'user', content: prompt },
      ],
    }),
  });
  if (!res.ok) throw new Error(`LLM API error (${res.status}). Check your key, model or endpoint.`);
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content ?? '[]';
  return parseLlmSuggestions(text, rawRequest);
}
