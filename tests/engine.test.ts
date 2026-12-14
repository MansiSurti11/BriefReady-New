import { describe, expect, it } from 'vitest';
import { analyse } from '../src/engine';
import { SAMPLE_REQUESTS } from '../src/data/sampleRequests';
import { formatAll, formatMarkdown } from '../src/utils/formatText';

const by = (a: ReturnType<typeof analyse>, label: string) =>
  a.points.filter((p) => p.label === label);

describe('worked example from the Round 1 PDF', () => {
  const a = analyse('Build a modern website quickly.');

  it('confirms only the website', () => {
    expect(by(a, 'confirmed').map((p) => p.quote)).toEqual(['website']);
  });
  it('flags modern and quickly as unclear', () => {
    expect(by(a, 'unclear').map((p) => p.quote)).toEqual(['modern', 'quickly']);
  });
  it('lists missing decisions', () => {
    const keys = by(a, 'missing').map((p) => p.decisionKey);
    expect(keys).toEqual(expect.arrayContaining(['pages', 'features', 'content', 'doneCriteria']));
    expect(keys).not.toContain('deadline'); // "quickly" already touches the deadline
  });
  it('never invents a value in the brief', () => {
    const get = (k: string) => a.brief.find((f) => f.key === k)!;
    expect(get('deliverable').value).toBe('website');
    for (const k of ['pages', 'features', 'content', 'deadline', 'doneCriteria']) {
      expect(get(k).value).toBe('To be confirmed');
    }
  });
  it('asks blockers before preferences', () => {
    const p = a.questions.map((q) => q.priority);
    expect(p.indexOf('preference')).toBeGreaterThan(p.lastIndexOf('blocker'));
  });
});

describe('a fairly clear request', () => {
  const a = analyse(SAMPLE_REQUESTS[1].text);
  it('confirms the stated details', () => {
    const quotes = by(a, 'confirmed').map((p) => p.quote);
    expect(quotes).toEqual(
      expect.arrayContaining(['e-commerce website', '5 pages', 'login', 'payment', '₹40000', 'by 15 March', '2 rounds of revisions']),
    );
  });
  it('flags missing domain-aware decisions (hosting and definition of done)', () => {
    expect(a.resolvedProfile).toBe('web');
    expect(by(a, 'missing').map((p) => p.decisionKey)).toEqual(['hosting', 'doneCriteria']);
  });
  it('has no unclear points', () => {
    expect(by(a, 'unclear')).toHaveLength(0);
  });
});

describe('quote guarantee', () => {
  it('every confirmed/unclear quote sits at its span in the original text', () => {
    for (const s of SAMPLE_REQUESTS) {
      const a = analyse(s.text);
      for (const p of a.points.filter((x) => x.label !== 'missing')) {
        expect(s.text.slice(p.span![0], p.span![1])).toBe(p.quote);
      }
    }
  });
});

describe('edge cases', () => {
  it('empty and whitespace input gives an empty analysis', () => {
    for (const t of ['', '   \n  ']) {
      const a = analyse(t);
      expect(a.points).toHaveLength(0);
      expect(a.questions).toHaveLength(0);
    }
  });
  it('input with no recognisable content asks what is to be delivered', () => {
    const a = analyse('please help me with my thing');
    expect(by(a, 'missing').map((p) => p.decisionKey)).toContain('deliverable');
  });
  it('does not ask for pages when the deliverable is a logo', () => {
    const a = analyse('We need a professional logo.');
    expect(a.brief.map((f) => f.key)).not.toContain('pages');
  });
  it('treats HTML-like text as plain text', () => {
    const a = analyse('<script>alert(1)</script> build a website');
    expect(by(a, 'confirmed').map((p) => p.quote)).toContain('website');
  });
  it('is deterministic', () => {
    const t = SAMPLE_REQUESTS[2].text;
    expect(analyse(t)).toEqual(analyse(t));
  });
  it('copy text includes the original request in quotes', () => {
    expect(formatAll(analyse('Build a modern website quickly.'))).toContain('“Build a modern website quickly.”');
  });
});

describe('domain profiles, constraints and markdown export', () => {
  it('auto-detects mobile app profile and checks platforms and store/backend', () => {
    const a = analyse(SAMPLE_REQUESTS[4].text);
    expect(a.resolvedProfile).toBe('app');
    const missing = by(a, 'missing').map((p) => p.decisionKey);
    expect(missing).toEqual(expect.arrayContaining(['platforms', 'appStore']));
    expect(missing).not.toContain('pages');
  });

  it('auto-detects design profile and extracts file formats', () => {
    const a = analyse('We need a logo in SVG and PNG for commercial use.');
    expect(a.resolvedProfile).toBe('design');
    expect(by(a, 'confirmed').map((p) => p.quote)).toEqual(
      expect.arrayContaining(['logo', 'SVG', 'PNG', 'commercial use']),
    );
    expect(a.brief.map((f) => f.key)).not.toContain('pages');
  });

  it('auto-detects media profile and extracts duration & aspect ratio', () => {
    const a = analyse(SAMPLE_REQUESTS[5].text);
    expect(a.resolvedProfile).toBe('media');
    expect(by(a, 'confirmed').map((p) => p.quote)).toEqual(
      expect.arrayContaining(['promo video', '60 seconds', '9:16 vertical', '$500']),
    );
  });

  it('allows manual profile override and extracts technical constraints', () => {
    const a = analyse('Build a website. Must work on mobile and SEO friendly.', { profile: 'web' });
    expect(a.resolvedProfile).toBe('web');
    expect(by(a, 'confirmed').map((p) => p.quote)).toEqual(
      expect.arrayContaining(['website', 'Must work on mobile', 'SEO friendly']),
    );
  });

  it('exports structured Markdown with table, checklist, and questions', () => {
    const md = formatMarkdown(analyse('Build a modern website quickly.'), ['Budget is ₹25,000.']);
    expect(md).toContain('# Project Brief (Draft)');
    expect(md).toContain('## Client Follow-Up Reply');
    expect(md).toContain('| Field | Value | Status |');
    expect(md).toContain('- [ ] Deliver: website');
    expect(md).toContain('**[Ask first]**');
  });
});
