import { useState } from 'react';
import type { Question, QuestionPriority } from '../types/point';
import { CopyButton } from './CopyButton';
import { formatQuestions } from '../utils/formatText';

interface Props {
  questions: Question[];
  onChange: (q: Question[]) => void;
}

const PRIORITY_LABEL: Record<QuestionPriority, string> = {
  blocker: 'Ask first',
  important: 'Important',
  preference: 'Nice to know',
};

export function QuestionList({ questions, onChange }: Props) {
  const [draft, setDraft] = useState('');

  function add() {
    const text = draft.trim();
    if (!text) return;
    onChange([
      ...questions,
      { id: `uq${Date.now()}`, key: 'deliverable', text, priority: 'important', pointIds: [] },
    ]);
    setDraft('');
  }

  return (
    <section aria-labelledby="h-q" className="block">
      <div className="block-head">
        <h2 id="h-q">Questions for the client</h2>
        <CopyButton label="Copy all questions" getText={() => formatQuestions(questions)} disabled={!questions.length} />
      </div>
      {questions.length === 0 && <p className="muted">No open questions. Every decision was confirmed.</p>}
      <ol className="questions">
        {questions.map((q) => (
          <li key={q.id}>
            <span className={`prio ${q.priority}`}>{PRIORITY_LABEL[q.priority]}</span>
            <textarea
              className="plain-input q-text"
              aria-label="Question"
              rows={2}
              value={q.text}
              onChange={(e) => onChange(questions.map((x) => (x.id === q.id ? { ...x, text: e.target.value } : x)))}
            />
            <div className="q-actions">
              <CopyButton label="Copy" getText={() => q.text} />
              <button
                type="button"
                className="btn quiet small"
                onClick={() => onChange(questions.filter((x) => x.id !== q.id))}
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ol>
      <div className="add-row">
        <input
          className="plain-input"
          aria-label="New question"
          placeholder="Add your own question"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
        />
        <button type="button" className="btn quiet small" onClick={add} disabled={!draft.trim()}>
          Add question
        </button>
      </div>
    </section>
  );
}
