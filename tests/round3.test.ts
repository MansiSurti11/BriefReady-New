import { describe, expect, it, vi } from 'vitest';
import { analyse, applyReplyReconciliation, reconcileReply } from '../src/engine';
import { SAMPLE_CLIENT_REPLY } from '../src/data/sampleRequests';
import { DEFAULT_LLM_CONFIG, parseLlmSuggestions, suggestPointsWithLlm } from '../src/llm/adapter';

describe('optional quote-verified LLM adapter', () => {
  it('keeps exact quotes from paraphrased/Hinglish text and drops hallucinated quotes', () => {
    const raw = 'Bhai website chahiye jisme log slots book kar sakein, live before Diwali.';
    const llmJson = JSON.stringify([
      {
        category: 'feature',
        decisionKey: 'features',
        label: 'confirmed',
        title: 'Feature: slot booking',
        quote: 'slots book kar sakein',
        note: 'Client wants slot booking.',
      },
      {
        category: 'date',
        decisionKey: 'deadline',
        label: 'unclear',
        title: 'Timing: festival target',
        quote: 'before Diwali',
        note: 'Holiday target without calendar date.',
      },
      {
        category: 'constraint',
        decisionKey: 'budget',
        label: 'confirmed',
        title: 'Budget',
        quote: '₹50,000', // Hallucinated: not in raw text!
        note: 'Invented by model.',
      },
    ]);

    const res = parseLlmSuggestions(llmJson, raw);
    expect(res.totalProposed).toBe(3);
    expect(res.droppedCount).toBe(1);
    expect(res.candidates).toHaveLength(2);
    expect(res.candidates.map((c) => c.quote)).toEqual(['slots book kar sakein', 'before Diwali']);

    const merged = analyse(raw, { extraCandidates: res.candidates });
    expect(merged.points.some((p) => p.source === 'llm' && p.quote === 'slots book kar sakein')).toBe(true);
    expect(merged.brief.find((f) => f.key === 'features')?.value).toBe('slots book kar sakein');
    expect(merged.points.some((p) => p.quote === '₹50,000')).toBe(false);
  });

  it('makes no network calls when disabled and surfaces API responses when enabled', async () => {
    const fetchSpy = vi.fn();
    const disabledRes = await suggestPointsWithLlm('Need a site', DEFAULT_LLM_CONFIG, fetchSpy);
    expect(disabledRes.candidates).toHaveLength(0);
    expect(fetchSpy).not.toHaveBeenCalled();

    const okFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: '[{"category":"feature","decisionKey":"features","label":"confirmed","title":"Feature","quote":"book slots online","note":"Paraphrased booking feature"}]',
                },
              ],
            },
          },
        ],
      }),
    });

    const enabledRes = await suggestPointsWithLlm(
      'I want people to book slots online.',
      { ...DEFAULT_LLM_CONFIG, enabled: true, apiKey: 'test-key' },
      okFetch as unknown as typeof fetch,
    );
    expect(okFetch).toHaveBeenCalledTimes(1);
    expect(enabledRes.candidates).toHaveLength(1);
    expect(enabledRes.candidates[0].quote).toBe('book slots online');
  });
});

describe('client-reply reconciliation', () => {
  it('resolves To be confirmed brief fields, checks confirmations, and prunes answered questions', () => {
    const initial = analyse('Build a modern website quickly.');
    const preview = reconcileReply(
      SAMPLE_CLIENT_REPLY,
      initial.brief,
      initial.checklist,
      initial.questions,
    );

    const resolvedKeys = preview.fieldUpdates.map((u) => u.key);
    expect(resolvedKeys).toEqual(
      expect.arrayContaining(['pages', 'constraints', 'content', 'hosting', 'deadline', 'budget', 'revisions', 'doneCriteria']),
    );
    expect(preview.resolvedQuestionIds.length).toBeGreaterThanOrEqual(5);

    const applied = applyReplyReconciliation(
      preview,
      initial.brief,
      initial.checklist,
      initial.questions,
    );
    const get = (k: string) => applied.brief.find((f) => f.key === k)!;
    expect(get('budget').value).toBe('₹25,000');
    expect(get('budget').status).toBe('confirmed');
    expect(get('budget').replyQuotes).toEqual(['₹25,000']);
    expect(get('deadline').value).toBe('by 20 December');
    expect(get('hosting').value).toContain('domain and hosting');
    expect(get('constraints').value).toBe('must work on mobile');

    // Open questions for resolved decisions are removed, while unresolved ones (features, style) stay.
    const remainingKeys = applied.questions.map((q) => q.key);
    expect(remainingKeys).not.toContain('budget');
    expect(remainingKeys).not.toContain('deadline');
    expect(remainingKeys).toContain('features');

    // Confirmation checklist items for resolved decisions are checked off.
    const budgetCheck = applied.checklist.find((c) => c.decisionKey === 'budget' && c.kind === 'confirm');
    expect(budgetCheck?.checked).toBe(true);
  });
});

describe('built-in server provider', () => {
  it('calls /api/extract without a key and still verifies quotes', async () => {
    const raw = 'Need slots book kar sakein on the site';
    const fakeFetch = (async (url: string, init?: RequestInit) => {
      expect(url).toBe('/api/extract');
      expect(JSON.parse(String(init?.body))).toEqual({ rawRequest: raw });
      const text = JSON.stringify([
        { category: 'feature', decisionKey: 'features', label: 'confirmed', title: 'Booking', quote: 'slots book kar sakein', note: 'n' },
        { category: 'feature', decisionKey: 'features', label: 'confirmed', title: 'Fake', quote: 'invented quote', note: 'n' },
      ]);
      return new Response(JSON.stringify({ text }), { status: 200 });
    }) as unknown as typeof fetch;

    const res = await suggestPointsWithLlm(
      raw,
      { enabled: true, provider: 'server', apiKey: '', model: '' },
      fakeFetch,
    );
    expect(res.candidates.some((c) => c.quote === 'slots book kar sakein')).toBe(true);
    expect(res.candidates.some((c) => c.quote === 'invented quote')).toBe(false);
  });
});
