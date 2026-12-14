import { DEFAULT_MODEL } from '../llm/adapter';
import type { LlmConfig, LlmProvider } from '../types/point';

interface Props {
  config: LlmConfig;
  onChange: (next: LlmConfig) => void;
  hasRequest: boolean;
  busy: boolean;
  statusMessage: string | null;
  errorMessage: string | null;
  onRunEnhance: () => void;
}

export function LlmAdapterPanel({
  config,
  onChange,
  hasRequest,
  busy,
  statusMessage,
  errorMessage,
  onRunEnhance,
}: Props) {
  function setProvider(provider: LlmProvider) {
    onChange({
      ...config,
      provider,
      model: DEFAULT_MODEL[provider],
    });
  }

  return (
    <details className="adapter-box no-print" open={config.enabled}>
      <summary className="adapter-summary">
        <span>Optional AI paraphrase extraction</span>
        <span className={`adapter-pill${config.enabled ? ' on' : ''}`}>
          {config.enabled ? 'On' : 'Off'}
        </span>
      </summary>

      <div className="adapter-body">
        <label className="adapter-toggle">
          <input
            type="checkbox"
            checked={config.enabled}
            onChange={(e) => onChange({ ...config, enabled: e.target.checked })}
          />
          <span>Enable quote-verified AI extraction</span>
        </label>

        <p className="muted adapter-note">
          {config.provider === 'server' ? 'Keys stay on the server.' : 'Uses your own API key in memory only.'}{' '}
          Every suggestion must match an exact quote in the request.
        </p>

        {config.enabled && (
          <div className="adapter-fields">
            <div className="adapter-grid">
              <label>
                <span>Provider</span>
                <select
                  className="plain-input adapter-input"
                  value={config.provider}
                  onChange={(e) => setProvider(e.target.value as LlmProvider)}
                >
                  <option value="server">Built-in (no key needed)</option>
                  <option value="gemini">Google Gemini</option>
                  <option value="openai">OpenAI-compatible</option>
                </select>
              </label>

              {config.provider !== 'server' && (
              <label>
                <span>Model</span>
                <input
                  className="plain-input adapter-input"
                  value={config.model}
                  onChange={(e) => onChange({ ...config, model: e.target.value })}
                  placeholder={DEFAULT_MODEL[config.provider]}
                />
              </label>
              )}
            </div>

            {config.provider !== 'server' && (
            <label>
              <span>API key</span>
              <input
                type="password"
                className="plain-input adapter-input"
                value={config.apiKey}
                onChange={(e) => onChange({ ...config, apiKey: e.target.value })}
                placeholder={config.provider === 'gemini' ? 'AIza...' : 'sk-...'}
              />
            </label>
            )}

            {config.provider === 'server' && (
              <p className="muted adapter-note">
                Runs through this site&apos;s own server, so no key is needed. Your request text is sent to the
                AI provider the site owner configured.
              </p>
            )}

            {config.provider === 'openai' && (
              <label>
                <span>Endpoint URL</span>
                <input
                  className="plain-input adapter-input"
                  value={config.endpoint ?? ''}
                  onChange={(e) => onChange({ ...config, endpoint: e.target.value })}
                  placeholder="https://api.openai.com/v1/chat/completions"
                />
              </label>
            )}

            {hasRequest && (
              <div className="actions">
                <button
                  type="button"
                  className="btn quiet small"
                  onClick={onRunEnhance}
                  disabled={busy}
                >
                  {busy ? 'Running AI check…' : 'Enhance current request with AI'}
                </button>
              </div>
            )}
          </div>
        )}

        {statusMessage && <p className="adapter-status">{statusMessage}</p>}
        {errorMessage && <p className="adapter-error">{errorMessage}</p>}
      </div>
    </details>
  );
}
