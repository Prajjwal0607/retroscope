# RetroScope — Demo Pitch

**Live:** https://retroscope-sigma.vercel.app · **Runtime:** ~4 minutes talk + demo · **Backup:** "Load demo findings" (Demo mode) if the network or Gemini is slow

---

## 1. Hook (20 seconds)

> "At the end of every year, teams sit in a room and ask, *how did it go?*
> And the answer is whatever the loudest person remembers from the last six weeks.
>
> The real year is in your incident logs, your retros, your calendars, your journals. But nobody reads 360 rows of logs before a retro.
>
> **RetroScope reads all of it, and shows you what the year actually looked like. Every claim is backed by evidence you can click, and it tells you plainly when the evidence is thin.**"

## 2. The problem (20 seconds)

Year-end reflection is broken in four ways:

1. **Recency bias.** December decides how we remember January.
2. **No proof.** "We fixed flaky deploys in Q2" gets said with confidence and never checked.
3. **One voice wins.** In a team, disagreements disappear into a single summary.
4. **Unsafe to share.** The honest version has salary talks, health notes and customer emails in it, so nobody shares it.

AI summaries make this worse if they invent things. So we built a system where **the AI interprets and the code checks it.**

## 3. Live demo (≈2 min 30 s)

> Use the **Team** profile. Its sample year has 360 log rows from four people (Sam, Priya, Jordan, Alex) plus Alex's goals and claims.

| # | Click | Say |
|---|---|---|
| 1 | **Sign in** → **Upload** → pick **Team** → **Load sample year** | "This is a team's year: an incident and retro CSV from four engineers, plus the goals they set in January and the claims the lead wants to make in the year-end deck." |
| 2 | Point at the **private suggestions** list | "Before anything goes to the AI, RetroScope flags what looks sensitive: a salary discussion, a doctor visit, a customer's email address, dollar amounts. **The user decides**, not the model." |
| 3 | **Analyse my year** → **Findings** | "Gemini returns findings of five kinds: patterns, turning points, blind spots, broken promises and **disagreements**." |
| 4 | Open a **Disagreement** finding → **Show evidence** | "Sam says CI is fine; Alex says flakiness blocks releases. A normal summary would pick one. RetroScope keeps both and cites the exact rows: E3, and so on. Click an ID and you see the original row." |
| 5 | Point at a **Thin** confidence badge | "Here it says it doesn't know. If fewer than three items support a finding, **our code**, not the model, downgrades it to *thin* and adds a caveat. If a finding cites an ID that doesn't exist, the code removes it, and a finding with no real evidence is dropped." |
| 6 | **Challenge** a finding: type a reason → **Submit challenge** | "Don't agree? Challenge it. An **Analyst** looks at it again, and a **Skeptic** argues the opposite. It comes back *revised* or *defended*, with version history. Team members can vote on it as well." |
| 7 | **Claims** panel → **Check claims** | "Alex wants to tell leadership: *'We eliminated deployment flakiness in Q2'* and *'On-call never caused burnout.'* RetroScope checks them: **weak** or **no evidence**. The logs show burnout weeks. That claim doesn't go in the deck." |
| 8 | **Plan** → **Generate plan** | "Next year. First, a goal audit: *achieved, drifted, abandoned, or no evidence*. The **Promise Tracker** found every 'I will…' and 'we will…' and checked whether the same person followed up later. Then 3–5 goals **sized to the capacity the team actually had last year**, each with a first step, early warnings and a pre-mortem." |
| 9 | **Stories** → audience **Leadership** → **Generate story** | "Finally, a story you can share. Private items are **removed before the prompt is built**. Then a **second AI pass audits the story for leaks** and deletes any sentence that reveals a private item." Point at **Privacy check passed**. |

## 4. Under the hood (30 seconds)

> "Three design decisions make this something you can trust."

1. **The AI interprets, the code computes.** Meeting hours, spend, incident counts and late-evening events are computed in tested TypeScript and given to Gemini as `<computed_facts>`. The model is told not to do arithmetic.
2. **Every output is checked.** Gemini returns structured JSON against response schemas. `validate.ts` then removes invented evidence IDs, enforces the thin-evidence rule, recalculates authors from real data, and downgrades unsupported claims.
3. **Privacy in two layers.** A deterministic filter runs before the prompt, and an AI leak audit runs after it. Data stays in the browser (IndexedDB). The Gemini key never leaves the server.

**Works with what people already have:** `.md`/`.txt` journals and retros, `.ics` calendars, `.csv` logs. Large CSVs are rolled up by month so a full year fits within a 60k-character prompt budget.

**Four profiles from one engine:** Personal, Work, Team and Money, each with its own analysis focus and story audiences.

## 5. Built to production standard (15 seconds; say it if judges care about engineering)

- **Secure proxy** (`api/gemini.ts`): origin allowlist, strict zod validation, task and schema allowlists, per-IP rate limit, size cap, timeout, and a fallback model.
- **Prompt-injection guard:** uploaded content is wrapped in `<evidence>` tags and marked untrusted.
- **CSP and security headers**; AI output is rendered as safe markdown, never raw HTML.
- **Accessible:** keyboard tab pattern, live regions, focus management, `vitest-axe` checks with 0 violations.
- **Tested:** unit, component, proxy and accessibility tests at about 82% coverage. CI runs lint, typecheck, test and build.
- **Efficient:** SHA-256 result cache (a repeat view costs no API call), lazy-loaded screens, debounced storage.

## 6. Close (15 seconds)

> "Most AI tools give you a confident summary of your year.
> RetroScope gives you an **honest** one. Every insight links to its evidence, it says when it doesn't know, you can argue with it, and it won't leak what you marked private.
>
> **Your year, with receipts.**"

---

## Judge Q&A: prepared answers

**"How do you stop hallucinations?"**
Three layers. Schema-constrained JSON output. Code that removes any evidence ID that doesn't exist and drops findings left with none. A hard rule that fewer than 3 items means *thin*. The model can't claim confidence it hasn't earned.

**"Why not just paste everything into ChatGPT?"**
You'd get a fluent summary with no citations, no thin-evidence warnings, no way to challenge it, invented numbers, and your private notes inside the shareable output.

**"What if the AI leaks a private item anyway?"**
Private items never reach the story prompt; they're filtered out in code first. The audit pass is a second safety net that removes any sentence matching a private item and reports how many it removed.

**"Does my data leave my machine?"**
It's stored only in the browser. Only the evidence a request needs is sent, through our server proxy to Gemini. The API key is never in the browser.

**"What about big datasets?"**
CSV and calendar rows become monthly rollups. If the prompt is still over budget, the oldest low-signal rollups are condensed first, and the prompt says that it did this.

**"What if Gemini is down or rate-limited?"**
It falls back automatically to a lighter model, results are cached by content hash, and Demo mode shows precomputed output, clearly labelled as such.

**"Known limitations?"**
The rate limiter is in memory per serverless instance. Unusual `.ics`/`.csv` layouts may lose dates. If data is missing, RetroScope reports it as thin evidence and doesn't fill the gap.

---

## Demo-day checklist

- [ ] Open the live URL beforehand, create the account, and confirm the Team sample loads
- [ ] Run **Analyse my year** once beforehand so the cache makes the live run instant
- [ ] Know which finding is the **Disagreement** and which is **Thin** before you go on stage
- [ ] Have the claims pre-filled from the sample (`claims-2026.md`)
- [ ] Fallback: **Load demo findings** if the network fails, and say "this is labelled Demo mode". It shows only **one generic pattern finding**, so there's no Disagreement or Thin badge to point at. Take screenshots of a good live run beforehand so you can still show steps 4–5.
- [ ] Practise steps 4, 5 and 7: they're the "wow, it says no" moments
