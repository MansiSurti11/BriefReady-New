import type { Point } from '../types/point';

/**
 * The trust guarantee. A confirmed/unclear point survives only if its quote
 * exists, word for word, at its stored position in the original request.
 * Anything else (including LLM suggestions) is dropped and never shown.
 */
export function validateQuotes(points: Point[], rawRequest: string): Point[] {
  return points.filter((p) => {
    if (p.label === 'missing') return true; // nothing was said, so no quote
    if (!p.quote || !p.span) return false;
    const [start, end] = p.span;
    if (!Number.isInteger(start) || !Number.isInteger(end)) return false;
    if (start < 0 || end > rawRequest.length || start >= end) return false;
    return rawRequest.slice(start, end) === p.quote;
  });
}
