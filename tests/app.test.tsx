// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from '../src/App';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function reviewText(t: string) {
  render(<App />);
  fireEvent.change(screen.getByLabelText(/paste the client/i), { target: { value: t } });
  fireEvent.click(screen.getByRole('button', { name: /review request/i }));
}

describe('core workflow', () => {
  it('paste, review: shows the three groups, brief, checklist and questions', () => {
    reviewText('Build a modern website quickly.');
    expect(screen.getByRole('heading', { name: /what the request says/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /draft brief/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /deliverables checklist/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /questions for the client/i })).toBeTruthy();
    expect((screen.getByLabelText('Deliverable') as HTMLInputElement).value).toBe('website');
    expect((screen.getByLabelText('Pages') as HTMLInputElement).value).toBe('To be confirmed');
  });

  it('marks the quoted phrases in the original text', () => {
    reviewText('Build a modern website quickly.');
    const proof = screen.getByTestId('proof');
    expect(proof.textContent).toBe('Build a modern website quickly.');
    expect(within(proof).getAllByText(/website|modern|quickly/).length).toBe(3);
  });

  it('lets the user edit the brief and clears unclear hint once resolved', () => {
    reviewText('Build a modern website quickly.');
    const pages = screen.getByLabelText('Pages') as HTMLInputElement;
    fireEvent.change(pages, { target: { value: 'Home, About, Contact' } });
    expect(pages.value).toBe('Home, About, Contact');

    expect(screen.getByText(/Client wrote “modern”/i)).toBeTruthy();
    const style = screen.getByLabelText('Style / look') as HTMLInputElement;
    fireEvent.change(style, { target: { value: 'Clean SaaS style with light theme' } });
    expect(screen.queryByText(/Client wrote “modern”/i)).toBeNull();
  });

  it('samples run the review in one click', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /fairly clear shop/i }));
    expect((screen.getByLabelText('Budget') as HTMLInputElement).value).toBe('₹40000');
  });

  it('clear returns to the empty state', () => {
    reviewText('Build a modern website quickly.');
    fireEvent.click(screen.getByRole('button', { name: /start a new request/i }));
    expect(screen.getByText(/your brief will appear here/i)).toBeTruthy();
  });

  it('switches domain profiles and adapts brief fields live', () => {
    reviewText('Build a modern website quickly.');
    fireEvent.click(screen.getByRole('button', { name: 'Mobile App' }));
    expect(screen.getByLabelText('Target platforms')).toBeTruthy();
    expect(screen.queryByLabelText('Pages')).toBeNull();
  });

  it('previews and applies a client follow-up reply to resolve TBC fields', () => {
    reviewText('Build a modern website quickly.');
    expect(screen.getByText(/brief readiness/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /try sample reply/i }));
    expect(screen.getByText(/proposed updates/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /apply updates to brief/i }));

    expect((screen.getByLabelText('Budget') as HTMLInputElement).value).toBe('₹25,000');
    expect((screen.getByLabelText('Deadline') as HTMLInputElement).value).toBe('by 20 December');
    expect(screen.getByText(/1 reply applied/i)).toBeTruthy();
    expect(screen.getByText(/\(82%\)/)).toBeTruthy();
    const readiness = screen.getByLabelText('Brief readiness summary');
    expect(within(readiness).getByText('9 Confirmed')).toBeTruthy();
    expect(within(readiness).getByText('1 Unclear')).toBeTruthy();
    expect(within(readiness).getByText('1 Missing')).toBeTruthy();
    expect(within(readiness).getByRole('img', { name: '9 confirmed, 1 unclear, 1 missing' })).toBeTruthy();
  });

  it('keeps readiness bar counts in sync with brief fields across multiple features and manual edits', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /fairly clear shop/i }));

    const readiness = screen.getByLabelText('Brief readiness summary');
    expect(readiness.textContent).toContain('7 of 9 brief fields confirmed (78%)');
    expect(within(readiness).getByText('7 Confirmed')).toBeTruthy();
    expect(within(readiness).getByText('0 Unclear')).toBeTruthy();
    expect(within(readiness).getByText('2 Missing')).toBeTruthy();

    const hosting = screen.getByLabelText('Hosting & domain') as HTMLInputElement;
    fireEvent.change(hosting, { target: { value: 'Client owns Vercel + GoDaddy' } });

    expect(readiness.textContent).toContain('8 of 9 brief fields confirmed (89%)');
    expect(within(readiness).getByText('8 Confirmed')).toBeTruthy();
    expect(within(readiness).getByText('1 Missing')).toBeTruthy();
  });

  it('supports opt-in AI enhancement gated by quote validation', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify([
                    {
                      category: 'feature',
                      decisionKey: 'features',
                      label: 'confirmed',
                      title: 'Feature: slot booking',
                      quote: 'slots book kar sakein',
                      note: 'Paraphrased booking need.',
                    },
                    {
                      category: 'constraint',
                      decisionKey: 'budget',
                      label: 'confirmed',
                      title: 'Budget',
                      quote: '₹99,999',
                      note: 'Hallucinated quote that must be dropped.',
                    },
                  ]),
                },
              ],
            },
          },
        ],
      }),
    } as Response);

    reviewText('Website chahiye jisme log slots book kar sakein.');
    fireEvent.click(screen.getByText(/optional ai paraphrase extraction/i));
    fireEvent.click(screen.getByLabelText(/enable quote-verified ai extraction/i));
    fireEvent.change(screen.getByLabelText(/api key/i), { target: { value: 'demo-key' } });
    fireEvent.click(screen.getByRole('button', { name: /enhance current request with ai/i }));

    await waitFor(() => {
      expect(screen.getByText(/Added 1 quote-verified AI point \(1 unquoted claim dropped by quote validator\)/i)).toBeTruthy();
    });
    expect((screen.getByLabelText('Features') as HTMLInputElement).value).toBe('slots book kar sakein');
    expect((screen.getByLabelText('Budget') as HTMLInputElement).value).toBe('To be confirmed');
  });
});
