# RetroScope

> Turn a person's or a team's year into honest, evidence-backed reflection: findings you can
> question and overrule, a realistic plan for next year, and stories that never include what
> you mark private.

**Live app:** https://retroscope-sigma.vercel.app · **Try it:** pick a profile → "Load sample year" → "Analyse my year"

## The problem

People and teams scatter their year across journals, calendars, spreadsheets, project logs and
retros. Looking back is usually shallow, biased toward recent events, unsupported by data, and
hard to share safely. RetroScope uses Gemini to make sense of all of it, ties every insight to
specific evidence, and says plainly when the evidence is thin.

## How each requirement is met

| Requirement (from the problem statement) | How RetroScope meets it | Where |
|---|---|---|
| Person's **or team's** year | Four profiles (`personal`, `work`, `team`, `money`); every evidence item has an author | `src/profiles/`, `src/types/index.ts` |
| Whatever the user brings: journals, calendars, CSVs, project logs, retros | Parsers for `.md`/`.txt`, `.ics` and `.csv` with date detection and IDs `E1`, `E2`… | `src/parsers/` |
| GenAI is the engine | Gemini finds patterns, turning points, blind spots, broken promises, disagreements, and checks claims | `src/ai/prompts.ts`, `src/ai/storyPrompts.ts`, `api/gemini.ts` |
| Every insight tied to specific evidence | Findings and claims cite evidence IDs; code removes unknown IDs and drops unsupported findings | `src/ai/validate.ts`, `src/components/findings/ClaimsPanel.tsx` |
| Plain admission when evidence is thin | Fewer than 3 evidence items forces `"thin"` with a caveat; claims with 0 items force `"no_evidence"` | `src/ai/validate.ts`, `src/ai/prompts.ts` |
| Challenge or reshape conclusions | Analyst and Skeptic re-examine a finding: revised or defended, with version history; team voting | `src/components/findings/`, `src/ai/challenge.ts`, `shared/schemas.ts` |
| Realistic plan for the year ahead | Goal audit, Promise Tracker, goals sized to last year's capacity, early warnings, pre-mortem | `src/components/plan/`, `src/metrics/promises.ts` |
| Shareable story that leaves out private items | Private items filtered before the prompt, then a second AI pass audits for leaks | `src/privacy/`, `src/components/stories/` |

## How it works

```mermaid
flowchart LR
  U[Upload files + authors] --> P[Parsers → evidence E1…En]
  P --> M[Metrics: computed in code]
  P --> S[(IndexedDB)]
  M --> A[/api/gemini<br/>validation · rate limit · key on server/]
  P --> A
  A --> G[(Gemini<br/>primary → fallback)]
  G --> V[validate.ts<br/>citations · thin rule]
  V --> F[Findings · Challenge · Plan]
  F --> R[filterPublic → Story → Leak audit]
```

**Design principle: the AI interprets, the code computes.** Every number (meeting hours, spend,
income, incidents, negative-word counts) comes from tested functions in `src/metrics/`. Gemini
receives them as computed facts and is told not to do arithmetic.

## Gemini usage

| Feature | Technique |
|---|---|
| Findings, challenge, plan, claims, audit | Structured output with response schemas (`shared/schemas.ts`, `shared/geminiSchemas.ts`) |
| Challenge | Analyst and Skeptic roles in one structured call (`src/ai/prompts.ts`, `src/ai/challenge.ts`) |
| Stories | Generation with public-only filtering, then a second audit pass for privacy leaks |
| Reliability | Fallback model (`MODEL_FALLBACK`); results cached by SHA-256 of the input; labelled Demo mode; optional user key/model in Settings |

## Security

- The Gemini key exists only in the server environment and `api/gemini.ts`; no `VITE_` key.
- `api/gemini.ts`: POST and JSON only, origin allowlist, `.strict()` zod validation, task and schema allowlists (the client sends a schema name, never a raw config), 400,000-char prompt size cap, per-IP rate limit (20 req/min), 30 s timeout, generic error messages.
- Prompt injection: uploaded content is wrapped in `<evidence>` tags and marked untrusted in the system instruction.
- Security headers in `vercel.json` (CSP, `nosniff`, `DENY` frame options, referrer and permissions policy).
- AI output is rendered as text or safe React markdown elements (`src/components/stories/SafeMarkdown.tsx`), never raw HTML.
- `npm audit`: 15 vulnerabilities (0 low, 7 moderate, 6 high, 2 critical; all in transitive dependencies requiring breaking major upgrades).

## Privacy

- Items that look sensitive (health, money amounts, salary, emails) are suggested as private; the user decides.
- Data stays in the browser (IndexedDB). Only the evidence needed for a request is sent to the proxy.
- Non-private stories use only non-private items, then an audit pass removes any sentence that matches a private item.

## Efficiency

- IndexedDB instead of `localStorage`, with 300 ms debounced writes and visible save errors.
- Each file is parsed once; only parsed evidence is stored.
- AI results cached by SHA-256 content hash, so repeat views cost no API calls.
- Screens are lazy-loaded (`React.lazy` + `Suspense`); metrics are memoised; upload limits in `src/config.ts`.

## Accessibility

- Semantic structure, skip link, `tablist` pattern with arrow keys, focus moves to each screen heading.
- `aria-live="polite"` regions for AI results, `role="alert"` for errors, visible `<label>` on every input.
- Confidence and status use text and colour; `:focus-visible` and `prefers-reduced-motion` styles in `src/index.css`.
- Automated `vitest-axe` checks across screens: 0 violations.

## Testing

- 51 tests across 29 test files, 82.05% overall statement/line coverage (`npm run test:coverage`).
- Covered: parsers (`.md`/`.txt`, `.ics`, `.csv`), metrics (`monthly.ts`, `promises.ts`), citation/thin-evidence/claims/challenge validation, privacy filter and leak removal, proxy (`405`/`415`/`403`/`400`/`429`/fallback/streaming), storage quota errors, and `vitest-axe` checks across screens.
- CI workflow in `.github/workflows/ci.yml` (runs `lint`, `typecheck`, `test`, and `build` on push/PR).

## Run it yourself

```bash
npm install
cp .env.example .env   # set GEMINI_API_KEY, MODEL_PRIMARY, MODEL_FALLBACK
npx vercel dev         # runs the app and /api/gemini together
npm test
```

## Project structure

```
api/             secure Gemini proxy
shared/          schemas and task names used by both server and client
src/parsers/     file parsing to evidence items
src/metrics/     pure calculations (monthly metrics, promises)
src/ai/          prompts, client, validation, challenge history
src/privacy/     private suggestions, filtering, leak removal
src/storage/     IndexedDB state and hashing
src/profiles/    profile configuration
src/components/  one folder per screen (upload, findings, plan, stories, settings)
tests/           unit, component and accessibility tests
```

## Limitations

- The rate limiter is in memory, so it applies per serverless instance.
- Parsing handles common `.ics` and `.csv` layouts; unusual formats may lose dates.
- Findings depend on what users upload; gaps in data are reported as thin or missing evidence, not filled in.
