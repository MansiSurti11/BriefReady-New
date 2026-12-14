import type { BriefField } from '../types/point';
import { TBC } from '../engine/generateBrief';
import { CopyButton } from './CopyButton';
import { formatBrief } from '../utils/formatText';

interface Props {
  fields: BriefField[];
  onChange: (key: BriefField['key'], value: string) => void;
  onReset: () => void;
}

export function BriefEditor({ fields, onChange, onReset }: Props) {
  return (
    <section aria-labelledby="h-brief" className="block">
      <div className="block-head">
        <h2 id="h-brief">Draft brief</h2>
        <div className="actions no-print">
          <button type="button" className="btn quiet small" onClick={onReset}>
            Reset
          </button>
          <CopyButton label="Copy brief" getText={() => formatBrief(fields)} />
        </div>
      </div>
      <dl className="brief">
        {fields.map((f) => {
          const tbc = f.value.trim() === '' || f.value === TBC;
          return (
            <div key={f.key} className={`brief-row${tbc ? ' is-tbc' : ' is-ok'}`}>
              <dt>
                <label htmlFor={`brief-${f.key}`}>{f.label}</label>
                <span className={`field-dot ${tbc ? 'tbc' : 'ok'}`} title={tbc ? 'To be confirmed' : 'Confirmed'}>
                  {tbc ? 'TBC' : 'Confirmed'}
                </span>
              </dt>
              <dd>
                <input
                  id={`brief-${f.key}`}
                  className={`brief-input${tbc ? ' tbc' : ''}`}
                  value={f.value}
                  onChange={(e) => onChange(f.key, e.target.value)}
                  onBlur={() => f.value.trim() === '' && onChange(f.key, TBC)}
                />
                {tbc && f.unclearQuotes.length > 0 && (
                  <span className="hint-line muted">
                    Client wrote {f.unclearQuotes.map((q) => `“${q}”`).join(', ')}
                  </span>
                )}
                {!tbc && f.replyQuotes && f.replyQuotes.length > 0 && (
                  <span className="hint-line reply-proof">
                    From reply: {f.replyQuotes.map((q) => `“${q}”`).join(', ')}
                  </span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
