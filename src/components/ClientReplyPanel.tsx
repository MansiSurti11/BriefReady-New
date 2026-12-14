import { useState } from 'react';
import { SAMPLE_CLIENT_REPLY } from '../data/sampleRequests';
import type { ReplyReconciliationPreview } from '../types/point';

interface Props {
  preview: ReplyReconciliationPreview | null;
  appliedCount: number;
  appliedReplies: string[];
  onPreview: (replyText: string) => void;
  onApply: () => void;
  onClearPreview: () => void;
}

export function ClientReplyPanel({
  preview,
  appliedCount,
  appliedReplies,
  onPreview,
  onApply,
  onClearPreview,
}: Props) {
  const [replyText, setReplyText] = useState('');

  function runPreview(text: string) {
    setReplyText(text);
    onPreview(text);
  }

  return (
    <section aria-labelledby="h-reply" className="block no-print">
      <div className="block-head">
        <h2 id="h-reply">Client reply</h2>
        {appliedCount > 0 && (
          <span className="reply-badge">
            {appliedCount} {appliedCount === 1 ? 'reply' : 'replies'} applied
          </span>
        )}
      </div>

      <label htmlFor="client-reply" className="sr-only">
        Client follow-up reply
      </label>
      <textarea
        id="client-reply"
        className="reply-box"
        rows={3}
        placeholder="Paste the client's answers here to update open fields…"
        value={replyText}
        onChange={(e) => setReplyText(e.target.value)}
      />

      <div className="actions">
        <button
          type="button"
          className="btn primary small"
          onClick={() => onPreview(replyText)}
          disabled={!replyText.trim()}
        >
          Preview updates
        </button>
        <button
          type="button"
          className="btn quiet small"
          onClick={() => runPreview(SAMPLE_CLIENT_REPLY)}
        >
          Try sample reply
        </button>
        {(replyText || preview) && (
          <button
            type="button"
            className="btn quiet small"
            onClick={() => {
              setReplyText('');
              onClearPreview();
            }}
          >
            Clear
          </button>
        )}
      </div>

      {preview && (
        <div className="reply-preview" aria-live="polite">
          {preview.fieldUpdates.length === 0 ? (
            <p className="muted">No new details detected in this reply. Edit any field above manually.</p>
          ) : (
            <>
              <h3>Proposed updates ({preview.fieldUpdates.length})</h3>
              <ul className="reply-list">
                {preview.fieldUpdates.map((u) => (
                  <li key={u.key}>
                    <strong>{u.label}:</strong>{' '}
                    <span className="muted">{u.previousValue}</span> →{' '}
                    <span className="reply-next">{u.nextValue}</span>
                    {u.quotes.length > 0 && (
                      <span className="reply-quote">
                        {' '}
                        ({u.quotes.map((q) => `“${q}”`).join(', ')})
                      </span>
                    )}
                    {u.quotes.length === 0 && u.unclearQuotes.length > 0 && (
                      <span className="reply-unclear">
                        {' '}
                        (still unclear: {u.unclearQuotes.map((q) => `“${q}”`).join(', ')})
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <p className="muted reply-meta">
                Checks {preview.resolvedChecklistIds.length} item(s) · Adds {preview.newChecklistItems.length} task(s) · Resolves {preview.resolvedQuestionIds.length} question(s)
              </p>
              <div className="actions">
                <button
                  type="button"
                  className="btn primary small"
                  onClick={() => {
                    onApply();
                    setReplyText('');
                  }}
                >
                  Apply updates to brief
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {appliedReplies.length > 0 && (
        <div className="reply-history">
          {appliedReplies.map((r, i) => (
            <blockquote key={i}>“{r}”</blockquote>
          ))}
        </div>
      )}
    </section>
  );
}
