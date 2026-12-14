import type { Label, Point } from '../types/point';

interface Props {
  points: Point[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

const GROUPS: { label: Label; title: string; hint: string }[] = [
  { label: 'confirmed', title: 'Confirmed', hint: 'Stated by the client. Used in the brief.' },
  { label: 'unclear', title: 'Unclear', hint: 'Mentioned, but too vague to build from.' },
  { label: 'missing', title: 'Missing', hint: 'Not mentioned at all. Ask the client.' },
];

export function ReviewPanel({ points, selectedId, onSelect }: Props) {
  return (
    <section aria-labelledby="h-review" className="block">
      <h2 id="h-review">What the request says</h2>
      {GROUPS.map((g) => {
        const items = points.filter((p) => p.label === g.label);
        return (
          <div key={g.label} className="group">
            <h3>
              <span className={`badge ${g.label}`}>{g.title}</span>
              <span className="count">{items.length}</span>
              <span className="muted hint">{g.hint}</span>
            </h3>
            {items.length === 0 ? (
              <p className="muted none">Nothing here.</p>
            ) : (
              <ul className="points">
                {items.map((p) => {
                  const clickable = p.label !== 'missing';
                  const body = (
                    <>
                      <span className="p-title">
                        {p.title}
                        {p.source === 'llm' && (
                          <span className="ai-tag">AI · quote-verified</span>
                        )}
                      </span>
                      {p.quote && <span className="p-quote">“{p.quote}”</span>}
                      <span className="p-note muted">{p.note}</span>
                    </>
                  );
                  return (
                    <li key={p.id} className={p.id === selectedId ? 'selected' : ''}>
                      {clickable ? (
                        <button
                          type="button"
                          className="point-btn"
                          aria-pressed={p.id === selectedId}
                          onClick={() => onSelect(p.id === selectedId ? null : p.id)}
                        >
                          {body}
                        </button>
                      ) : (
                        <div className="point-static">{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </section>
  );
}
