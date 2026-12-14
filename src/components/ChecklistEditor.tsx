import { useState } from 'react';
import type { ChecklistItem } from '../types/point';
import { CopyButton } from './CopyButton';
import { formatChecklist } from '../utils/formatText';

interface Props {
  items: ChecklistItem[];
  onChange: (items: ChecklistItem[]) => void;
}

export function ChecklistEditor({ items, onChange }: Props) {
  const [draft, setDraft] = useState('');

  function update(id: string, patch: Partial<ChecklistItem>) {
    onChange(items.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }
  function add() {
    const text = draft.trim();
    if (!text) return;
    onChange([...items, { id: `u${Date.now()}`, text, kind: 'deliver', checked: false }]);
    setDraft('');
  }

  return (
    <section aria-labelledby="h-check" className="block">
      <div className="block-head">
        <h2 id="h-check">Deliverables checklist</h2>
        <CopyButton label="Copy checklist" getText={() => formatChecklist(items)} disabled={!items.length} />
      </div>
      <ul className="checklist">
        {items.map((i) => (
          <li key={i.id} className={i.checked ? 'done' : ''}>
            <input
              type="checkbox"
              aria-label={`Done: ${i.text}`}
              checked={i.checked}
              onChange={(e) => update(i.id, { checked: e.target.checked })}
            />
            <span className={`check-kind ${i.kind}`}>
              {i.kind === 'deliver' ? 'Scope' : 'Verify'}
            </span>
            <input
              className="plain-input"
              aria-label="Checklist item"
              value={i.text}
              onChange={(e) => update(i.id, { text: e.target.value })}
            />
            <button
              type="button"
              className="btn quiet small"
              aria-label={`Remove: ${i.text}`}
              onClick={() => onChange(items.filter((x) => x.id !== i.id))}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      <div className="add-row">
        <input
          className="plain-input"
          aria-label="New checklist item"
          placeholder="Add an item"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
        />
        <button type="button" className="btn quiet small" onClick={add} disabled={!draft.trim()}>
          Add item
        </button>
      </div>
    </section>
  );
}
