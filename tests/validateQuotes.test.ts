import { describe, expect, it } from 'vitest';
import { validateQuotes } from '../src/engine';
import type { Point } from '../src/types/point';

const base: Point = {
  id: 'x', category: 'feature', decisionKey: 'features', label: 'confirmed',
  title: 't', note: '', source: 'llm',
};
const raw = 'I need a login page';

describe('validateQuotes', () => {
  it('keeps a quote that matches at its span', () => {
    const p = { ...base, quote: 'login', span: [9, 14] as [number, number] };
    expect(validateQuotes([p], raw)).toHaveLength(1);
  });
  it('drops an invented quote (e.g. from an LLM)', () => {
    const p = { ...base, quote: 'payment gateway', span: [0, 15] as [number, number] };
    expect(validateQuotes([p], raw)).toHaveLength(0);
  });
  it('drops a quote that exists but at the wrong position', () => {
    const p = { ...base, quote: 'login', span: [0, 5] as [number, number] };
    expect(validateQuotes([p], raw)).toHaveLength(0);
  });
  it('drops confirmed points with no quote or span, and out-of-range spans', () => {
    expect(validateQuotes([{ ...base }], raw)).toHaveLength(0);
    expect(validateQuotes([{ ...base, quote: 'login', span: [9, 999] as [number, number] }], raw)).toHaveLength(0);
  });
  it('keeps missing points, which need no quote', () => {
    expect(validateQuotes([{ ...base, label: 'missing' }], raw)).toHaveLength(1);
  });
});
