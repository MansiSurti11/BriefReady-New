# BriefReady improvement plan

## Product direction

Keep the existing React 19 + TypeScript + Vite application and its deterministic, quote-verified requirements engine. Evolve the product into a dark, gradient-led creative AI workspace without replacing the core extraction and reconciliation behavior.

## Changes applied in this update

### Experience and interface
- Added a product hero with a gradient headline and subtle floating AI motif.
- Reworked the visual theme with deep navy surfaces, violet/cyan gradients, glass-like panels, higher-contrast controls, rounded cards, and updated responsive breakpoints.
- Added reduced-motion handling so decorative animation respects the operating-system accessibility preference.
- Added a request character counter and an 8,000-character input limit aligned with the server AI endpoint.
- Clarified that request text remains in the browser unless the user enables AI extraction.

### Reliability
- Added request-generation tracking in the React app. Late AI responses are ignored after a newer request is typed, a new analysis starts, the profile changes, the AI configuration changes, or the user clears/edits the current request. This prevents stale AI results from replacing newer work.
- Preserved the deterministic engine, quote span resolution, `validateQuotes()` enforcement, client-reply reconciliation, and current export paths.

### Server AI endpoint
- Requires JSON content type.
- Rejects declared request bodies above 16 KiB and request text above 8,000 characters.
- Validates the configured provider against the supported provider list.
- Requires HTTPS for an OpenAI-compatible configured endpoint and rejects embedded URL credentials.
- Adds a 25-second upstream timeout and a clearer timeout response.
- Keeps the API key on the server and preserves browser-side quote verification of returned suggestions.

## Recommended next phases

1. **Automated verification:** run `npm ci`, `npm test`, `npm run lint`, and `npm run build` in CI using Node.js 22.22.2+ (or a compatible current Node release). Add a browser smoke test for desktop and mobile layouts.
2. **AI quality:** add provider contract tests, malformed-output tests, multilingual/Hinglish fixtures, retry/backoff for transient upstream failures, and a clear distinction between deterministic and AI-suggested findings. Keep exact-quote validation mandatory.
3. **Abuse protection:** configure Vercel Firewall/WAF rate limits and request quotas for `/api/extract`; in-memory serverless rate limiting is not a dependable global control. Add monitoring for provider failures and spend.
4. **Privacy and persistence:** if users need saved projects/history, implement explicit opt-in local saving or authenticated storage with retention and delete controls. Do not silently persist client briefs because they may contain confidential material.
5. **Accessibility and polish:** test keyboard-only workflows, screen-reader labels, contrast, reduced motion, print output, and small-screen editing.
6. **Deployment:** configure `LLM_API_KEY`, `LLM_PROVIDER`, and optional `LLM_MODEL`/`LLM_ENDPOINT` in Vercel environment variables; never commit secrets. Deploy a preview, test the server AI endpoint, then promote to production.

## Verification status

The source changes are saved in this project. Automated build, test, and lint verification could not be completed in this execution environment: `npm ci` could not fetch dependencies from the npm registry (`EAI_AGAIN` DNS/network failure), and the partial install therefore did not contain the TypeScript/Vite binaries. Run the commands above on a machine with npm registry access before deploying. No claim of zero bugs or successful test execution is made.
