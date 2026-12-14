import { SAMPLE_REQUESTS } from '../data/sampleRequests';

interface Props {
  value: string;
  onChange: (v: string) => void;
  onReview: () => void;
  onClear: () => void;
  onSample: (text: string) => void;
}

export function RequestInput({ value, onChange, onReview, onClear, onSample }: Props) {
  return (
    <div className="panel-card input-card">
      <label htmlFor="request" className="field-label">
        Paste the client’s request
      </label>
      <textarea
        id="request"
        className="request-box"
        value={value}
        placeholder="e.g. Build a modern website quickly."
        rows={7}
        maxLength={8000}
        aria-describedby="request-counter"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') onReview();
        }}
      />
      <div className="request-meta">
        <span className="muted">Your request stays local unless you enable AI extraction.</span>
        <span id="request-counter" className="character-count" aria-live="polite">{value.length.toLocaleString()} / 8,000</span>
      </div>
      <div className="actions">
        <button type="button" className="btn primary" onClick={onReview} disabled={!value.trim()}>
          Review request
        </button>
        <button type="button" className="btn quiet" onClick={onClear} disabled={!value}>
          Clear
        </button>
        <span className="shortcut-hint muted">⌘/Ctrl + Enter</span>
      </div>
      <div className="samples">
        <span className="muted sample-title">Samples</span>
        <ul>
          {SAMPLE_REQUESTS.map((s) => (
            <li key={s.name}>
              <button type="button" className="chip" onClick={() => onSample(s.text)}>
                {s.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
