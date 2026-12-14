import { useEffect, useRef } from 'react';
import type { Point } from '../types/point';

interface Props {
  text: string;
  points: Point[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onEdit: () => void;
}

/** The client's words, untouched, with each quoted phrase marked in place. */
export function OriginalTextView({ text, points, selectedId, onSelect, onEdit }: Props) {
  const activeRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [selectedId]);

  const marks = points
    .filter((p) => p.span && p.label !== 'missing')
    .sort((a, b) => a.span![0] - b.span![0]);

  const parts: React.ReactNode[] = [];
  let cursor = 0;
  for (const p of marks) {
    const [s, e] = p.span!;
    if (s < cursor) continue; // defensive: engine already removes overlaps
    if (s > cursor) parts.push(text.slice(cursor, s));
    const active = p.id === selectedId;
    parts.push(
      <mark
        key={p.id}
        ref={active ? (el) => { activeRef.current = el; } : undefined}
        className={`${p.label}${active ? ' active' : ''}`}
        title={`${p.label === 'confirmed' ? 'Confirmed' : 'Unclear'}: ${p.title}`}
        tabIndex={0}
        onClick={() => onSelect(active ? null : p.id)}
        onKeyDown={(ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            onSelect(active ? null : p.id);
          }
        }}
      >
        {text.slice(s, e)}
      </mark>,
    );
    cursor = e;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className="panel-card proof-card">
      <div className="field-label row">
        <span className="panel-heading">
          <span className="eyebrow">Source Proof</span>
          <span>The client’s request</span>
        </span>
        <div className="proof-meta">
          <span className="meta-pill">{wordCount} words</span>
          <button type="button" className="btn quiet small" onClick={onEdit}>
            Edit request
          </button>
        </div>
      </div>
      <p className="proof" data-testid="proof">{parts}</p>
      <p className="legend muted">
        <mark className="confirmed static">Confirmed</mark> stated clearly.{' '}
        <mark className="unclear static">Unclear</mark> vague wording. Click any phrase to sync.
      </p>
    </div>
  );
}
