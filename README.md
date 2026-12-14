# BriefReady

**CodeAstra India 2026 — Final Round (Round 3) Submission — Team CodeCatalysts**

BriefReady turns vague client project requests into editable, quote-verified briefs, deliverables checklists, prioritised client questions, and reconciled client replies. The Studio interface uses a dark, gradient-led AI workspace while keeping the existing React + TypeScript architecture and deterministic requirements engine.

Every Confirmed or Unclear point—whether from the deterministic rules engine, the opt-in AI adapter, or a client's follow-up reply—is enforced by `validateQuotes()`, which drops anything that does not match an exact substring at its character span. Default rules-only analysis runs locally in the browser. Optional built-in AI uses the Vercel serverless endpoint; when enabled, the request text is sent to the configured AI provider. No login is required.

---

## Run & Verify Locally

Use Node.js 22.22.2 or later (or a compatible current Node.js release) for the locked development and test dependencies.

```bash
npm install
npm run dev      # Start local dev server (http://localhost:5173)
npm test         # Run 36 tests across 4 suites (Vitest + Testing Library)
npm run lint     # Run oxlint across 31 files
npm run build    # Type-check (tsc -b) and build production bundle to dist/
```

---

## Product and reliability improvements

1. **Optional Quote-Verified LLM Adapter (`src/llm/adapter.ts`, `src/components/LlmAdapterPanel.tsx`)**
   - Opt-in and **off by default**, with a clear browser privacy notice and session-memory-only key handling (supporting Google Gemini and OpenAI-compatible endpoints).
   - Captures paraphrased, conversational, or Hinglish/mixed-language requirements that deterministic regex rules miss.
   - Resolves exact `[start, end)` spans via `resolveQuoteSpan()` and routes every AI suggestion through `validateQuotes()`—hallucinated or unquoted claims are automatically dropped in code.
2. **Client-Reply Reconciliation (`src/engine/reconcile.ts`, `src/components/ClientReplyPanel.tsx`)**
   - Paste the client's follow-up reply (or test with **Try sample reply**), preview newly extracted quote-verified updates before applying, and click **Apply updates to brief**.
   - Resolves matching `"To be confirmed"` fields, preserves follow-up `replyQuotes` alongside the original request proof, checks off matching `Confirm with client:` checklist items, adds new deliverable tasks, and prunes answered questions.
3. **Domain-Specific Decision Profiles & Structured Export (`src/engine/decisions.ts`, `src/components/ProfileSelector.tsx`, `src/utils/formatText.ts`)**
   - Auto-detects and lets users switch between **Website**, **Mobile App**, **Design & Branding**, and **Content & Media** profiles with domain-specific extractors and missing-decision checks (hosting/domain for websites; iOS/Android & app store/backend for apps; file formats/source files & usage rights for design; duration/aspect ratio for media).
   - Adds **Copy Markdown** (tables + task lists + blockquoted requests) and **Print / Save PDF** (`@media print` layout) alongside **Copy everything**.
4. **Round 2 Bug & Gap Fixes**
   - Added deterministic extraction for technical/platform constraints (`must work on mobile`, `responsive`, `SEO friendly`, `dark mode`, `WCAG`, etc.).
   - Fixed hosting/content overlap matching and added 6th built-in sample (`Promo video`) plus `SAMPLE_CLIENT_REPLY`.

---

## Architecture & Tech Stack

- **Frontend:** React 19 + TypeScript (`~7.0.2`), Vite 8, custom responsive + print CSS (`src/index.css`)
- **Pure Engine (`src/engine/`):** `lexicon.ts`, `extract.ts`, `decisions.ts`, `validateQuotes.ts`, `generateBrief.ts`, `generateQuestions.ts`, `reconcile.ts`, `index.ts`
- **Optional AI Layer (`src/llm/`):** `adapter.ts` (`resolveQuoteSpan`, `parseLlmSuggestions`, `suggestPointsWithLlm`)
- **Testing & Linting:** Vitest 5 (`tests/engine.test.ts`, `tests/validateQuotes.test.ts`, `tests/round3.test.ts`, `tests/app.test.tsx`), Testing Library, jsdom, `oxlint`

---

## Team — CodeCatalysts

- **Mansi Surti** (Team Lead, Engine & UX) — IIIT Vadodara
- **Pawan Kumar** (Frontend, QA & Documentation) — IIIT Vadodara

---

## Built-in AI (no key for visitors)

`api/extract.ts` is a Vercel serverless function. Set these in Vercel → Project → Settings → Environment Variables, then redeploy:

| Variable | Value |
|---|---|
| `LLM_API_KEY` | your secret key (required) |
| `LLM_PROVIDER` | `gemini` (default), `openai` or `anthropic` |
| `LLM_MODEL` | optional (defaults: `gemini-3.5-flash-lite`, `gpt-4o-mini`, `claude-haiku-4-5`) |
| `LLM_ENDPOINT` | optional OpenAI-compatible URL (Groq, OpenRouter, ...) |

In the app choose **Built-in (no key needed)**. Quotes are still verified in the browser by `validateQuotes()`. The endpoint enforces JSON requests, body/request size limits, supported providers, HTTPS for configured OpenAI-compatible endpoints, and a 25-second provider timeout. Configure platform-level rate limiting/WAF rules before exposing the endpoint publicly.


## Studio refresh

- Reworked the visual system into a dark, gradient-led creative AI workspace with responsive hero styling, glass-like panels, higher-contrast form controls, and reduced-motion support.
- Kept the current React 19 + TypeScript + Vite structure and the deterministic quote-verification engine.
- Added stale-response protection: AI results from an older request or profile can no longer overwrite a newer analysis.
- Updated this README to accurately describe the optional server AI path and privacy behavior.
