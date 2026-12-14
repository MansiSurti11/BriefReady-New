// Vercel serverless function: keeps the LLM key on the server so visitors need no key.
// Env vars (Vercel -> Project -> Settings -> Environment Variables):
//   LLM_PROVIDER = gemini | openai | anthropic   (default: gemini)
//   LLM_API_KEY  = your secret key
//   LLM_MODEL    = optional (defaults below)
//   LLM_ENDPOINT = optional, OpenAI-compatible URL (Groq, OpenRouter, ...)

const MAX_CHARS = 8000;
const MAX_BODY_BYTES = 16_384;
const PROVIDERS = new Set(['gemini', 'openai', 'anthropic']);

const DEFAULT_MODEL: Record<string, string> = {
  gemini: 'gemini-3.5-flash-lite',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-haiku-4-5',
};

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

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export async function POST(request: Request): Promise<Response> {
  const contentType = request.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return json({ error: 'Content-Type must be application/json.' }, 415);
  }
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return json({ error: 'Request body is too large.' }, 413);
  }

  const key = process.env.LLM_API_KEY;
  if (!key) return json({ error: 'Server AI is not configured (missing LLM_API_KEY).' }, 503);

  let rawRequest = '';
  try {
    const body = (await request.json()) as { rawRequest?: unknown };
    rawRequest = typeof body.rawRequest === 'string' ? body.rawRequest : '';
  } catch {
    return json({ error: 'Invalid JSON body.' }, 400);
  }
  if (!rawRequest.trim()) return json({ text: '[]' });
  if (rawRequest.length > MAX_CHARS) {
    return json({ error: `Request too long (max ${MAX_CHARS} characters).` }, 413);
  }

  const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();
  if (!PROVIDERS.has(provider)) return json({ error: 'Unsupported server AI provider configuration.' }, 500);
  const model = process.env.LLM_MODEL || DEFAULT_MODEL[provider] || DEFAULT_MODEL.gemini;
  const prompt = buildPrompt(rawRequest);

  try {
    let text = '[]';

    if (provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const res = await fetch(url, {
        method: 'POST',
        signal: AbortSignal.timeout(25_000),
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1 },
        }),
      });
      if (!res.ok) return json({ error: `Gemini error (${res.status}).` }, 502);
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '[]';
    } else if (provider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: AbortSignal.timeout(25_000),
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          max_tokens: 2000,
          temperature: 0.1,
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      if (!res.ok) return json({ error: `Anthropic error (${res.status}).` }, 502);
      const data = (await res.json()) as { content?: { type: string; text?: string }[] };
      text = data.content?.find((b) => b.type === 'text')?.text ?? '[]';
    } else {
      const endpoint = process.env.LLM_ENDPOINT || 'https://api.openai.com/v1/chat/completions';
      let endpointUrl: URL;
      try { endpointUrl = new URL(endpoint); } catch { return json({ error: 'LLM_ENDPOINT must be a valid HTTPS URL.' }, 500); }
      if (endpointUrl.protocol !== 'https:' || endpointUrl.username || endpointUrl.password) {
        return json({ error: 'LLM_ENDPOINT must use HTTPS and cannot contain embedded credentials.' }, 500);
      }
      const res = await fetch(endpointUrl, {
        method: 'POST',
        signal: AbortSignal.timeout(25_000),
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model,
          temperature: 0.1,
          messages: [
            { role: 'system', content: 'You extract exact-quote JSON points from project requests.' },
            { role: 'user', content: prompt },
          ],
        }),
      });
      if (!res.ok) return json({ error: `LLM error (${res.status}).` }, 502);
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      text = data.choices?.[0]?.message?.content ?? '[]';
    }

    // The browser still runs parseLlmSuggestions() + validateQuotes() on this text.
    return json({ text });
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      return json({ error: 'The AI provider took too long to respond. Please try again.' }, 504);
    }
    return json({ error: 'Could not reach the AI provider.' }, 502);
  }
}
