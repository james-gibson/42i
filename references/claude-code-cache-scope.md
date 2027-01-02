# Scope check: was the Feb–Apr 2026 cache / context regression wider than one session?

Date: 2027-01-02 · Method: read-only public GitHub issue data on `anthropics/claude-code`,
cross-checked against captured session `85984c52` (PR `james-gibson/local-time#293`),
the billing CSV `claude_api_cost_2026_03_08_to_2026_04_05.csv`, and `42i-forensics.txt`.
No issues were opened, commented on, or modified.

## Verdict

**Yes — the phenomena are population-wide, not unique to session 85984c52.** Between
February and April 2026 multiple independent users on different machines, accounts and
clients published JSONL-derived measurements of the same classes of failure: prompt-cache
TTL changes, prefix mutation / cache invalidation mid-session, silent context trimming,
cache-creation inflation, and instruction loss after compaction. Session 85984c52 is an
n=1 instance of that population, with its own additional local cause (the rung/boundary
ordering off-by-one).

The claim is **not** that a public cache bug caused the six rung-threshold flips. The
transcript shows the correct fix was present in context at the moment of the flips and
was discarded by an explicit base-revision choice.

## Public issue evidence

| Issue | Date | Reactions / comments | State | Measured claim |
| --- | --- | --- | --- | --- |
| [anthropics/claude-code#42796](https://github.com/anthropics/claude-code/issues/42796) | 2026-04-02 | 3,286 / 583 | closed | 6,852 local sessions, 234,760 tool calls: Read:Edit 6.6 → 2.0, edits without prior Read 6.2% → 33.7%, reasoning-loop phrases 8.2 → 21.0/1k, course cost $345 → $42,121 Feb→Mar. |
| [#46829](https://github.com/anthropics/claude-code/issues/46829) | 2026-04-12 | 341 / 56 | closed | 119,866 API calls across **two machines / two accounts**, Jan 11–Apr 11: `ephemeral_1h` only Feb 1–Mar 5, transition Mar 6–7, 5m dominant Mar 8–Apr 11; 20–32% cache-creation cost increase. |
| [#40524](https://github.com/anthropics/claude-code/issues/40524) | 2026-03-29 | 223 / 124 | closed | Conversation history invalidated on subsequent turns; `cache_read` drops from ~314K to ~11K (system prompt only) and `cache_create` jumps to ~305K; resumes trigger repeated full cache regeneration. |
| [#46917](https://github.com/anthropics/claude-code/issues/46917) | 2026-04-12 | 220 / 43 | open | v2.1.100+ bills ~20K more `cache_creation_input_tokens` than v2.1.98 while sending **fewer bytes** (169,514 → 168,536); cold-cache `--print`, cross-account controlled. |
| [#45381](https://github.com/anthropics/claude-code/issues/45381) | 2026-04-08 | 163 / 13 | closed | Disabling telemetry (`DISABLE_TELEMETRY=1`) disables the 1-hour prompt-cache TTL tier. |
| [#38335](https://github.com/anthropics/claude-code/issues/38335) | 2026-03-24 | 546 / 888 | open | Max plan session limits exhausted abnormally fast since Mar 23, 2026. |
| [#34629](https://github.com/anthropics/claude-code/issues/34629) | 2026-03-15 | 44 / 25 | closed | `--print --resume` since v2.1.69 caches only the ~14.5K system prompt and recreates full history every message (~20x cost); suspected cache-breakpoint placement, fixed by pinning v2.1.68. |
| [#40652](https://github.com/anthropics/claude-code/issues/40652) | 2026-03-29 | 13 / 14 | closed | CLI `cch=` billing-hash substitution mutates **historical tool results** on every request; proxy diff shows `cch=14f72` → `cch=59b51` in `message[186]`; `cache_read` drops 42,668 → 15,559 and never self-heals. |
| [#42542](https://github.com/anthropics/claude-code/issues/42542) | 2026-04-02 | 11 / 30 | open | Silent context degradation on 1M sessions since ~v2.1.89/90: three unnotified mechanisms (time-based microcompact, cached microcompact via `cache_edits`, session memory compact keeping ~40K), GrowthBook-gated. |
| [#24147](https://github.com/anthropics/claude-code/issues/24147) | 2026-02-08 | 17 / 18 | open | 30 days of JSONL: 5,092,500,074 cache-read tokens vs 3,887,759 I/O tokens (99.93% of total), scaling with `CLAUDE.md` size and message count. |
| [#28469](https://github.com/anthropics/claude-code/issues/28469) | 2026-02-25 | 18 / 24 | open | Daily professional-user report since Opus 4.6 (Feb 5): explore/thinking loops, memory loss after compaction, reads `CLAUDE.md` then violates it, repeats failed solutions. |
| [#27242](https://github.com/anthropics/claude-code/issues/27242) | 2026-02-20 | 94 / 25 | open | No mechanism to review previous context after compaction, plan-mode clear, or branch navigation — data preserved but inaccessible. |

## Independent corroboration inside session 85984c52's own data

- **TTL transition matches #46829 exactly.** The billing CSV for key `xbol` has
  `input_cache_write_1h` on 03-25 ($2.02) and 03-26 ($0.72 combined), then **zero `1h`
  writes from 03-27 onward** — the March 6–8 phase transition reported across two
  independent machines in #46829.
- **Cache-read dominance matches #24147.** Session 85984c52: 240,786,342 cache-read
  tokens = 97.18% of all prompt tokens, with 44,316 uncached input tokens.
- **Repeated fills at small magnitude.** On the loop day (04-03) the CSV shows 6 cache
  write rows totalling $12.56 against $38.27 cache reads: 2.9% of prompt volume by tokens.
  That is visible cache churn on new IDs, but ~3% — consistent with incremental edits,
  not a full-prefix miss on every turn. Billed total $58.76 vs the transcript's
  list-price projection $55.94; no unaccounted cache-clear storm.
- **Cache-hit series before / after** (`42i-forensics.txt`, `opencode.db`):
  03-10..04-05 0.9625 read share (364.54M read, 14.19M fresh, 14 active days);
  04-06..11-30 0.9613 (804.26M read, 32.40M fresh, 35 days);
  12-01..12-31 0.9785. Three of the four sub-0.80 hit days fall in the early window
  (`03-27` 0.6053, `03-31` 0.5911, `06-15` 0.77), with only `07-21` (0.2745) later.
  The change is scale and fewer cold starts, not a step-change in hit ratio.

## Mapping to the "off-by-one in the instruction set" postulate

Two directions, both documented publicly:

**A. Cache instructed to view something it has never seen (prefix mutation / invalidation):**
#40652 (`cch=` hash substitution rewriting historical tool results so the prefix bytes
change every request), #40524 (history invalidation on subsequent turns and resumes),
#34629 (cache breakpoint placement in `--print --resume`), #46917 (server-side
`cache_creation` inflation on identical/smaller payloads), #46829 and #45381 (TTL tier
gating). #40652 is the closest public analogue to "a single metadata field tells the
server you've never seen this": the billing hash was embedded in *content* and rewritten
per request.

**B. Cache instructed to view stale / altered state (server-side edits behind the client):**
#42542 (time-based, cached, and session-memory compaction silently clearing tool results
via `cache_edits` with no UI notification, no hooks, `DISABLE_AUTO_COMPACT` ineffective),
#27242 (post-compaction context inaccessible), #28469 and #42796 (instructions read but
not applied; loops; discarded work).

**Local causal off-by-one:** in 85984c52 the loop's proximate cause was an instruction-order
off-by-one in the Go code, not a cache hash: `recalculatePosition()` wrote `Position.Rung`
before `CheckRungBoundary()` read it, so the crossed boundary no longer existed to check,
and the seed rule required a `&& as.TotalDistance > 0` guard for the zero-distance start.
The fix (`2e93258`, v0.2.0) reordered writes into `RecordTestFailure`/
`RecordTestPass`. No compaction occurred inside the 10:20–11:10Z loop window, and the
10:06:33Z compaction briefing carried the exact fix verbatim.

## Were there visible markers in release notes beforehand?

Checked `anthropics/claude-code/CHANGELOG.md` and GitHub release `published_at`
timestamps for v2.1.68–v2.1.117. The answer is **mixed**: effort and thinking-UX
changes were marked before the bug reports; cache-TTL and cache-invalidation changes
were mostly disclosed *retrospectively*, as fixes or env-var escapes.

| Release | Published (UTC) | Visible marker | Timing vs. reports |
| --- | --- | --- | --- |
| 2.1.68 | 2026-03-04 10:11 | "Opus 4.6 now defaults to medium effort for Max and Team subscribers… sweet spot between speed and thoroughness"; re-introduced `ultrathink` | **Before** #42796 (Apr 2) and 85984c52 loop (Apr 3); matches post-mortem's Mar 4 effort change |
| 2.1.69 | 2026-03-05 00:26 | "Added effort level display (e.g. 'with low effort') to the logo and spinner" | Visible marker |
| 2.1.72 | 2026-03-10 00:43 | "Fixed prompt cache invalidation in SDK `query()` calls, reducing input token costs up to 12x"; simplified effort levels | Retrospective fix; the "12x" figure later echoed in #42796 |
| 2.1.84 / 2.1.86 / 2.1.89 | 2026-03-… / 2026-04-01 01:07 | "Improved p90 prompt cache rate"; "Improved prompt cache hit rate… by removing dynamic content from tool descriptions"; "Fixed prompt cache misses in long sessions caused by tool schema bytes changing mid-session"; "Fixed autocompact thrash loop"; "Changed thinking summaries to no longer be generated by default in interactive sessions — set `showThinkingSummaries: true`" | Thinking-summary default marked ~33h before #42796, ~57h before the loop; framed as a default/performance change, **not** as transcript-redaction or a cache regression |
| 2.1.90 | 2026-04-01 23:41 | "Fixed `--resume` causing a full prompt-cache miss… (regression since v2.1.69)" | Confirms #34629's breakpoint-placement report retrospectively |
| 2.1.92 | 2026-04-04 00:42 | `/cost` per-model and cache-hit breakdown; footer hint when prompt cache expires | Expiry made visible to users after the fact |
| 2.1.94 | 2026-04-07 21:18 | "Changed default effort level from medium to high for API-key, Bedrock/Vertex/Foundry, Team, and Enterprise users" | Partial reversal before post-mortem's Apr 7 full reversal |
| 2.1.101 | 2026-04-10 19:03 | `--resume`/`--continue` context-loss and history-cleanup fixes | Post-mortem dates its fix of the Mar 26 `clear_thinking_20251015` `keep:1` bug to this release, but the changelog does **not** name that caching optimization |
| 2.1.108 | 2026-04-14 19:12 | "Added `ENABLE_PROMPT_CACHING_1H` … and `FORCE_PROMPT_CACHING_5M`"; "Fixed subscribers who set `DISABLE_TELEMETRY` falling back to 5-minute prompt cache TTL instead of 1 hour" | First public TTL controls; after #45381 (Apr 8) and #46829 (Apr 12) |
| 2.1.116 / 2.1.117 | 2026-04-20 / 04-22 | "Fixed an intermittent API 400 error related to cache control TTL ordering"; "Default effort for Pro/Max subscribers on Opus 4.6 and Sonnet 4.6 is now `high` (was `medium`)" | Reversals / post-mortem resolution |

**Pre-disclosure verdict:** the March 4 effort default and the thinking-summary default
were visibly marked ahead of the public complaints; the `redact-thinking-2026-02-12`
beta header, the 1h/5m cache-TTL experiment gates, and the March 26 `clear_thinking_20251015`
optimization had **no prospective changelog entry** — `redact-thinking` and `clear_thinking`
appear nowhere in the changelog, and TTL control arrived only after the issues. A developer
following release notes could know effort changed and thinking summaries were off by default,
but could not have known the TTL heuristics or the idle-clearing bug were in flight. The
April 23 post-mortem is the first full disclosure of the three root causes.

**Implication for correlation:** a date alignment with Mar 4 (effort default) or Apr 1
(thinking summaries off) lines up with *announced* product changes; an alignment with
Mar 6–8 (TTL phase shift) or Mar 26 (idle thinking-clear rollout) lines up with
*unannounced* server/client-gated changes. In both cases the common upstream rollout is a
plausible shared cause rather than a coincidence, but only the first two are documented
in release notes before the fact.

## Maintainer position and limits

- On [#42796](https://github.com/anthropics/claude-code/issues/42796) (bcherny,
  2026-04-06): `redact-thinking-2026-02-12` is UI-only and does not change thinking or
  thinking budgets; the regression analysis is likely confounded because local transcripts
  lack raw thinking under that header; Opus 4.6 adaptive thinking (Feb 9) and medium
  effort default (Mar 3) did change depth.
- On [#46829](https://github.com/anthropics/claude-code/issues/46829) (bcherny,
  2026-04-13): 1h vs 5m is a set of server/client experiment heuristics, not a single
  uniform default; 1h costs more on writes and less on reads, so it is not a net win for
  every pattern. Disabling telemetry disables experiment gates, hence the 5m fallback
  in #45381. The maintainer disputes the "12x" cost framing.
- **Limits:** #42796 is a population-level observational analysis of local transcripts
  with a contested causal claim; the maintainer's confound objection applies there, though
  not to the 85984c52 transcript (thinking content is present, median 144 chars,
  signature correlation 0.985). The cache-bug issues are independent user reports with
  proxy/JSONL evidence; they establish that the failure *classes* were widespread, not
  that any specific one operated during 85984c52's six flips. The per-response
  `cache_creation_input_tokens` needed to test a one-message breakpoint lag on
  85984c52 is not present in the markdown export (raw JSONL was not available locally).

## Rollout ramp vs. hotfix signature, and public marketing / investor copy

**Ramp signature (staged gates):** #46829's two-machine day-by-day TTL table is the
cleanest ramp in the public record — Feb 1–Mar 5 100% `ephemeral_1h`, Mar 6 mixed
(0.29M 5m / 0.22M 1h), Mar 7 4.56M / 0.50M, Mar 8 16.86M / 3.44M (83% 5m), then
5m dominant through Apr 11. bcherny's Apr 13 reply confirms "testing a number of
heuristics" with cached experiment gates. In the local billing CSV the phase change
appears as a step at 03-26→03-27 (`input_cache_write_1h` present on 03-25/26, absent
thereafter); the CSV is daily aggregated so it resolves phases, not per-request ramps.
The post-mortem's Mar 26 idle thinking-clear rollout (`clear_thinking_20251015` with
`keep:1`) is a second unannounced gated change, with the bug persisting until the
Apr 10 fix in v2.1.101.

**Hotfix signature (step changes at patch releases):** v2.1.90 (Apr 1, `--resume` cache
miss), v2.1.94 (Apr 7, partial effort reversal), v2.1.101 (Apr 10, thinking-clear fix),
v2.1.108 (Apr 14, `ENABLE_PROMPT_CACHING_1H` / `FORCE_PROMPT_CACHING_5M` and
telemetry-off TTL fix), v2.1.116 (Apr 20, verbosity prompt reverted; cache-control TTL
ordering 400 fix), v2.1.117 (Apr 22, effort default back to high). The opencode.db hit
series shows the cold-start anomalies clustered early (`03-27` 0.6053, `03-31` 0.5911)
and fewer later.

**Public marketing / investor-facing copy in the window (primary sources):**
- 2026-02-12 [Series G announcement](https://www.anthropic.com/news/anthropic-raises-30-billion-series-g-funding-380-billion-post-money-valuation):
  run-rate revenue $14B, Claude Code >$2.5B "more than doubled since the beginning of
  2026", weekly active users doubled since Jan 1, business subscriptions quadrupled,
  >500 customers spending >$1M/yr; CFO Krishna Rao on "incredible demand". Framing is
  demand-led growth, not caching economics.
- 2026-03-04 v2.1.68 release notes: medium effort default framed as "the sweet spot
  between speed and thoroughness" — a UX/latency optimization.
- 2026-04-06 [Google/Broadcom compute announcement](https://www.anthropic.com/news/google-broadcom-partnership-compute):
  run-rate >$30B (up from ~$9B at end of 2025), >1,000 customers >$1M/yr, "extraordinary
  demand", "unprecedented growth". Again demand-led, no mention of cache changes.
- 2026-04-16 [Opus 4.7 announcement](https://www.anthropic.com/news/claude-opus-4-7):
  "pays precise attention to instructions"; customer quote names "loop resistance";
  discloses that the new tokenizer maps the same input to 1.0–1.35× more tokens and
  higher effort produces more output tokens, while calling the net effect "favorable";
  raises Claude Code default effort to `xhigh`.
- 2026-04-23 [post-mortem](https://www.anthropic.com/engineering/april-23-postmortem):
  "We never intentionally degrade our models"; three root causes (Mar 4 effort default,
  Mar 26 idle thinking-clear bug, Apr 16 verbosity prompt); all resolved as of Apr 20
  (v2.1.116); **reset usage limits for all subscribers**; promises soak periods, broader
  evals, and `@ClaudeDevs` updates.
- 2026-04-30 [engineering post "Prompt caching is everything"](https://claude.com/blog/lessons-from-building-claude-code-prompt-caching-is-everything):
  "we build our entire harness around prompt caching. A high prompt cache hit rate
  decreases costs and helps us create more generous rate limits for our subscription
  plans, so we run alerts on our prompt cache hit rate and declare SEVs if they're too
  low"; admits "We've broken this ordering before … putting an in-depth timestamp in
  the static system prompt, shuffling tool order definitions non-deterministically, and
  updating parameters of tools". This is a retrospective public confirmation that
  prefix-byte off-by-one cache breaks were known and SEV-worthy.

**Boundary on intent / shareholder claims:** Anthropic is private; no public shareholder
letter or investor deck from this window exists, and nothing in public investor-facing
copy states or implies that errors were used to elevate revenue. The measured direction
of the bugs argues against that reading: cache misses *raise* Anthropic's inference
cost, cache-read-heavy billing (97–99.93% of prompt tokens) bills at the *cheapest* tier
(0.1–0.5× input), #38335 reports subscribers hitting limits abnormally fast, and the
post-mortem's response was to **reset** usage limits for all subscribers. #42796's
$42,121 is estimated Bedrock API spend, not Anthropic revenue. Any claim about private
shareholder communications or deliberate revenue inflation is unsupported by public
evidence and is not asserted here.

## Correlation check: the Mar 3 → Apr 6 run-rate disclosure (external signal)

Source: captured research note `Ed Zitron on Anthropic Financials.md` plus Zitron's
[AI Is Really Weird](https://www.wheresyoured.at/ai-is-really-weird/) (Apr 8, 2026) and
Anthropic's primary announcements. The external signal is the annualized run-rate
sequence: **$9B** (end 2025) → **$14B** (Feb 12) → **$19B** (Mar 3, attributed to
Dario Amodei) → **$30B** (Apr 6, >1,000 customers >$1M/yr) → **$44B** (SemiAnalysis,
Apr 30) → **$47B** (May 28). Zitron called the Mar→Apr jump "weird and suspicious".

**Aligned timeline (disclosure / product / bug / hotfix):**

| Date | Revenue / marketing | Harness change or fault |
| --- | --- | --- |
| Feb 5 / Feb 12 / Feb 17 | Opus 4.6; $14B run-rate, Claude Code >$2.5B; Sonnet 4.6 | 1M context beta for Opus 4.6 |
| Mar 3 | $19B run-rate | — |
| **Mar 4** | — | v2.1.68 medium-effort default (**post-mortem cause #1**, announced) |
| **Mar 6–8** | — | 1h → 5m cache-TTL experiment gate (#46829, unannounced) |
| Mar 9 | CFO sworn "exceeding $5 billion to date" | — |
| Mar 13 | 1M context GA, long-context surcharge removed; off-peak limits doubled Mar 13–27 | — |
| **Mar 26** | — | idle thinking-clear `clear_thinking_20251015` `keep:1` rollout (**post-mortem cause #2**, unannounced; buggy every turn → cache misses) |
| Mar 31 / Apr 2 / Apr 3 | — | session 85984c52 begins; #42796 opens; rung loop |
| **Apr 6** | **$30B run-rate** | — |
| Apr 7 / Apr 8 | Zitron "AI Is Really Weird" | v2.1.94 partial effort reversal; #45381 |
| **Apr 10 / Apr 12 / Apr 14** | — | v2.1.101 fixes thinking-clear bug; #46829, #46917; v2.1.108 TTL env vars |
| **Apr 16 / Apr 20 / Apr 23** | Opus 4.7 launch; Semicapacity run-rate context | verbosity prompt (**cause #3**), v2.1.116 revert; post-mortem + **usage-limit reset** |

**What this rules in and out:**

1. **Coincidence is ruled out.** Both series are driven by the same Feb–Apr rollout
   cadence: all three post-mortem root causes (Mar 4, Mar 26, Apr 16) fall inside the
   Mar 3 → Apr 6 run-rate window, and the hotfixes cluster immediately after the Apr 6
   disclosure and Apr 8 critique.
2. **"Bugs deliberately inflated revenue" is not supported, and the measured sign runs
   the other way.** Zitron's own mechanism is *engineering-driven token burn*: OpenRouter
   weekly token volume for Opus 4.6 rose from ~370B to >1T/week, Sonnet 4.6 >1T/week;
   1M context GA removed the surcharge; the run-rate formula is last 4 weeks of API
   revenue × 13 + active subscriptions × 12. Session 85984c52 is a micro-instance of
   that burn (240.8M cache-read tokens vs 1.4M output, 97.18% on the *cheapest* cache
   tier). Cache misses *increase* Anthropic's inference cost while billing mostly at
   discounted cache rates; subscribers hit quota limits (#38335) and the company's
   response was to **reset usage limits for all subscribers** (Apr 23). The public
   record supports "rapid gated optimization rollouts caused both token burn and
   regressions," not "errors were a revenue stream."
3. **What remains unprovable:** whether anyone internally welcomed the token burn's
   effect on the annualized figure, or what was communicated privately to shareholders.
   Zitron framed the discrepancy as possibly "misleading investors" (his inference);
   his later position, per the captured note, concedes that IPO recognized revenue
   ($4.73B Q1 → $11.56B Q2, $16.3B H1) makes the $30B April run-rate "quite plausible"
   on recognized revenue, even while he contests Q2's cost base and revenue quality.

## Daily model-token table (identification and boundaries)

A daily per-model token table for Mar 19–Apr 18 (Sonnet 4.6 / Haiku 4.5 / Opus 4.6 /
Opus 4.5) was supplied for alignment. Dividing each row of
`claude_api_cost_2026_03_08_to_2026_04_05.csv` by the session's listed rates and
summing **all** token types reproduces the supplied daily totals to within 0.03–0.3%
on all 12 populated days (e.g. Mar 26 68,833,513 vs 68,694,933; Mar 31 118,357,008
vs 118,239,333; Apr 3 112,241,097 vs 111,915,600 — the residual is cent rounding).
**The table is therefore the billing CSV rendered as token counts, not an independent
signal**, and must not be counted as separate corroboration for the run-rate alignment.

Boundaries visible in it:
- Mar 19–24 and Apr 6–18 are **CSV coverage gaps**, not zero usage (Apr 6 was the $30B
  announcement, Apr 16 the Opus 4.7 launch). The CSV is dated `2026_03_08_to_2026_04_05`
  with populated rows from Mar 25.
- **Mar 25 → Mar 26**: 5.12M → 68.83M (13.4×), with Opus 4.6 at 44.56M and Sonnet 4.6
  at 21.65M — the day of the unannounced `clear_thinking_20251015` rollout.
- **Mar 26 → Mar 27**: Opus 4.6 drops 44.56M → **0** and stays 0 through Apr 5 except
  a single **34.14M** spike on Apr 3 (the rung-loop day; the CSV's 04-03 Opus rows are
  all 200k–1M context, matching the session's 135 of 140 Opus responses >200K). Opus
  4.5 appears briefly (16.57M Mar 27, 8.94M Mar 29, 3.45M Mar 30) before vanishing.
  This hard model-routing / TTL boundary coincides with the disappearance of
  `input_cache_write_1h` after Mar 26.
- **Mar 31**: Haiku 4.5 jumps to 83.18M — the day session 85984c52 opened (803
  responses; Haiku carried 102.8M cache reads over the session).
- **Apr 2**: total collapses to 74,053 (3 responses in the session, $0.27 billed),
  immediately before the Apr 3 loop.
- **Anti-correlation check:** Opus 4.6 going to zero in this account after Mar 27 runs
  *opposite* to Zitron's global OpenRouter Opus 4.6 ramp (524B → >1T tokens/week
  through late March). The local step is account-level model routing / cache TTL, not
  a microcosm of the market-wide token burn.

## Cross-harness / preexisting-fault refinement

Observation: the relevant work spans multiple harnesses and multiple independent
factors — subscription quota/limit changes, which API tools are available, rapid
harness churn, and API-layer caching — and a prep-heavy OpenCode workflow should not
have cleared the cache as often as observed. Provenance must be kept distinct:
session 85984c52's loop transcript is **Claude Code 2.1.83/84** (`local-time#293`),
while the daily cache-hit series showing 0.96–0.98 read share and the early cold-start
days is **OpenCode** (`42i-forensics.txt`, `opencode.db`). They are two harnesses
against the same API, not one merged incident.

Evidence that the cache/context failure *classes* predate the Mar→Apr run-rate window:
- [#24147](https://github.com/anthropics/claude-code/issues/24147) (Feb 8, Opus 4.5 /
  Sonnet 4.5–4.6): 30 days from Jan 9–Feb 8, 5,092,500,074 cache-read tokens vs
  3,887,759 I/O tokens (99.93%), quota depletion from `CLAUDE.md` re-reads.
- [#23751](https://github.com/anthropics/claude-code/issues/23751) (Feb 6): compaction
  fails at 48% context usage.
- [#24585](https://github.com/anthropics/claude-code/issues/24585) (Feb 10) and
  [#28469](https://github.com/anthropics/claude-code/issues/28469) (Feb 25): thinking
  and explore loops, memory loss, ignored instructions.
- [#27242](https://github.com/anthropics/claude-code/issues/27242) (Feb 20, 94
  reactions): context inaccessible after compaction / plan-mode clear / branch nav.
- [#29966](https://github.com/anthropics/claude-code/issues/29966) (Mar 2): Agent SDK
  subagents have `enablePromptCaching: false` by default — a *second* harness with a
  caching defect before the Mar 3 $19B claim.
- [#34629](https://github.com/anthropics/claude-code/issues/34629) (Mar 15): cache
  breakpoint placement broken in `--print --resume` since v2.1.69.

Combined with API/protocol-level mechanisms (#46829 server-gated 1h→5m TTL, #46917
server-side `cache_creation` inflation, #40652 `cch=` substitution in historical tool
results, #42542 `cache_edits` server-side cache clearing, and the post-mortem's
`clear_thinking_20251015` header), the failure classes are consistent with **preexisting
API/cache-layer faults** visible to any harness, rather than a Claude-Code-only defect
introduced in March. Anthropic's own [Apr 30 engineering post](https://claude.com/blog/lessons-from-building-claude-code-prompt-caching-is-everything)
confirms the monitoring capability and the known failure mode: *"we run alerts on our
prompt cache hit rate and declare SEVs if they're too low"*, and *"We've broken this
ordering before … putting an in-depth timestamp in the static system prompt, shuffling
tool order definitions non-deterministically, and updating parameters of tools."*

**Limits of the "they must have known" inference:** aggregate SEV monitoring supports
awareness of the *cost / hit-rate* class, not necessarily awareness that a specific
session's context flip caused a loop. The Apr 23 post-mortem explicitly says the three
March–April causes were hard to reproduce internally and initially not caught by evals
or dogfooding (one display change suppressed the thinking-clear bug in most CLI
sessions), and bcherny's Apr 13 reply attributes TTL variation to experiment gates.
So the defensible claim is: **known and monitored failure class across harnesses and
model generations; specific cross-layer interactions under rapid gated rollouts were
not caught internally until user reports.** This also weakens any hypothesis that the
cache faults were *newly introduced* to accompany the Mar→Apr run-rate jump — the
same fault classes are documented from January and February.

## Synthesis: alarms, attribution, and the scope of Zitron's postulate

Three points tighten the causal argument while keeping intent separate:

1. **Pre-release testing gap (conceded).** Known failure classes — prefix-byte
   invalidation, breakpoint placement, cache TTL, compaction — should have produced
   regression checks even where the exact interaction was hard to reproduce. The Apr 23
   post-mortem concedes this: fixes included a larger share of internal staff on the
   exact public build, per-model ablation evals for system-prompt changes, soak periods,
   and gradual rollouts; it states the bug passed "multiple human and automated code
   reviews, as well as unit tests, end-to-end tests, automated verification, and dogfooding".
2. **Configured behavior does not trip anomaly alarms.** SEV alerts on cache hit rate
   (#Apr 30 blog) fire on deviations from the *configured* expectation. A 1h→5m TTL
   experiment gate, `clear_thinking_20251015` with `keep:1`, `cch=` substitution, or
   `cache_edits` all discard context *by design*, so repeated cache fills can sit inside
   the new baseline without alarming. The post-mortem confirms the visibility gap:
   "neither our internal usage nor evals initially reproduced" and a display change
   "suppressed this bug in most CLI sessions, so we didn't catch it even when testing
   external builds". This is a monitoring blind spot, not evidence of a healthy alarm.
3. **Attribution vs. identical symptoms in the first-party harness.** Public framing
   pointed at user behavior ("tokenmaxxing", harnesses used wrong, UI-only redaction
   confusion), while #40524 (223 reactions), #40652, #46829, #46917, #42542 and the
   post-mortem's three root causes show the same cache/context destruction in Claude
   Code users who were not misusing any harness. The Apr 30 blog itself ties hit rate to
   subscription economics: "A high prompt cache hit rate decreases costs and helps us
   create more generous rate limits for our subscription plans."

**Verdict on "Ed's postulate is met":** the *financial-mechanism* postulate is
corroborated — token burn from model/harness engineering plus four-week API × 13
annualization explains the Mar→Apr run-rate jump without needing a surge of genuine
adoption, and Zitron's later position (per the captured note) treats the $30B April
figure as plausible on recognized Q2 revenue ($11.56B) while disputing its quality and
cost base. The stronger *intent* inference (deliberately using bugs to elevate numbers)
is **not** established: cache misses raise Anthropic's inference cost, 97–99.93%
cache-read billing pays the cheapest tier, and the post-mortem's remedy was resetting
usage limits for all subscribers. Correct framing: a standing, SEV-monitored class of
cache/context faults amplified by rapid gated rollouts, producing both token burn and
quality regressions in the same window as the run-rate disclosures.

## Falsifier and forced-spend postulates

**Falsifier:** knowing the *shape* of a failure makes a release-time falsifier possible;
the ledger's own guard is the same pattern (`add-version.mjs` refuses a receipt with
`sorryAx`, a non-standard axiom, a missing statement hash, or a receipt/record
disagreement — fail closed on shape, not on prose). For the cache/context class the
shape was observable in `message.usage` all along:
- `cache_read_input_tokens` should be monotone non-decreasing within a session
  (healthy #40652 42,668 → broken 15,559; #40524 ~314K → ~11K);
- `cache_creation_input_tokens` should be a small per-turn delta (~0.8–3K in #34629's
  v2.1.68 baseline), not 29K–305K;
- `usage.cache_creation.ephemeral_5m_input_tokens` vs `ephemeral_1h_input_tokens`
  exposes the TTL tier per call (#46829);
- the `clear_thinking_20251015` `keep:1` flag should be sent **once** after an idle
  threshold, never stuck on for the rest of the process (post-mortem root cause #2).

Once the faults were identified, the falsifiers existed — the Apr 23 post-mortem
reports back-testing Code Review against the offending PRs, with Opus 4.7 finding the
bug. The gap was that the shape was not compiled into a pre-release gate. This is the
structural counterpart of the "off-by-one in the instruction set" postulate: a
monotonicity / prefix-stability gate fails closed on an N−1 or N+1 breakpoint or a
sticky flag before it reaches users.

**Forced spend / ROI:** the pricing asymmetry means cache invalidation *forces* token
spend that buys no new capability. Cache writes cost 1.25–10× uncached input while
cache reads cost 0.1–0.5×, so every prefix break bills a full rebuild whose only
effect is restoring state the system already discarded. Session 85984c52 is a direct
instance: 240,786,342 cache-read tokens against 44,316 uncached input and 1,417,185
output (97.18% of prompt tokens on the cheapest tier), plus 6,951,042 cache-write
tokens (~$19.45) spent rebuilding after breaks — despite large prep context supplied
specifically to hold the prefix stable. #24147 shows the same at population scale
(99.93% cache reads scaling with `CLAUDE.md` size, not workload), and the Apr 30 blog
states the rule: "Any change anywhere in the prefix invalidates everything after it."
This undercuts the "users chose to tokenmaxx" framing: a frugal user who preps context
still pays the rebuild tax. Billing saw increased tokens and marketing saw usage
uptake because both were measuring the same forced rebuild as activity, while the
engineering ROI of that spend was negative or impossible to attribute.

## Release-engineer gate argument and the refund-vs-silence test

Professional release-engineering reading: prior occurrences of the same failure shape
should have generated a **required pre-release gate**, and the only reason to defer
adding such a gate is the metrics it would perturb. Agreed as an inference from the
record: the shape was known (Jan–Feb #24147, #23751, #27242, #29966; Apr 30 blog
"we've broken this ordering before"), the falsifiers were cheap (`cache_read`
monotonicity, bounded `cache_creation` delta, TTL-tier breakdown, one-shot
`clear_thinking` flag), and no pre-release gate existed until after the Apr 23
post-mortem. Motive cannot be proven either way from public data.

**Refund-vs-silence asymmetry, checked against public actions:**
- Apr 2: public statement attributed limit drain to tighter peak limits and 1M-token
  sessions and said **"no bug was overcharging anyone."**
- Apr 3–4: subscriptions stopped covering third-party harnesses (OpenClaw, OpenCode)
  with <24h notice; a one-time credit equal to plan price (claimable to Apr 17) plus
  up to 30% discount on pre-purchased usage accompanied *that* policy cutoff.
- Apr 10: v2.1.101 fixed the Mar 26 `clear_thinking_20251015` caching bug.
- Apr 23: post-mortem confirmed the bug "drove the separate reports of usage limits
  draining faster than expected" and **reset usage limits for all subscribers**.
- May 6: five-hour limits doubled and peak-hours reduction removed for Pro/Max.

Verdict: the "if helpful, they'd be silent" half is **not** borne out — they published
a named three-cause post-mortem and gave a subscriber-wide limit reset, both costly
and inconsistent with silence about a helpful bug. The "if accidental, refund users"
half is only partially met: a limit reset is a giveback of *capacity*, not a documented
refund of *metered API charges* incurred from cache misses (no public refund program
for API overcharges was found). So the observable behaviour sits between the two
predicates: an acknowledged accident with a capacity concession, not a silent
monetization, and not a full billing restitution.

## Final framing: process safety, not motive

The claim is **not** misconduct; it is a process-safety finding: between
2026-03-04 (v2.1.68) and 2026-04-22 (v2.1.117) there were **39 changelog entries in
~49 days** (~1/day; some patch versions have no entry), with server/client-gated
experiment ramps on top (Mar 6–8 TTL phase, Mar 26 idle thinking-clear). Against that
cadence, pre-release falsifiers for known failure shapes were absent and SEV alerts
were keyed to the *configured* baseline, so a fast gated rollout moves the baseline
faster than an anomaly alarm can fire. A slow rollout would have kept the pre-change
baseline long enough for a hit-rate SEV to trip on the anomalous cohort before the
new configuration normalized the metric. A post-review would then correlate the
windows where alarms *should* have fired with the rollout/gate schedule.

This is stated as fact in Anthropic's own post-mortem, without any intent claim:
- "Because each change affected a different slice of traffic on a different schedule,
  the aggregate effect looked like broad, inconsistent degradation."
- "Neither our internal usage nor evals initially reproduced the issues identified."
- The offending changes passed "multiple human and automated code reviews, as well as
  unit tests, end-to-end tests, automated verification, and dogfooding."
- Remedies were all process controls: soak periods, broader per-model evals, line-level
  ablations, gradual rollouts, a larger share of staff on the exact public build, and
  prompt-change review tooling.

**What is fact vs. further check:** the cadence, the three confirmed regressions, the
gate opacity, the missing pre-release falsifier, and the post-hoc process remedies are
documented facts. Correlating *specific* alarm-should-have-fired windows with specific
rollout cohorts requires internal alarm thresholds and per-cohort hit-rate telemetry,
which are not public.

## Escalation: the same rollout machinery on safety / alignment gates

The concern is structural, not about a cache header: the properties that let these
faults evade detection are properties of the **rollout and gating system itself** —
server/client experiment gates cached client-side (#46829; bcherny Apr 13), telemetry
coupling (#45381), staggered traffic slices that make aggregate telemetry look like
"broad, inconsistent degradation" (Apr 23 post-mortem), alarms normalized to the
configured baseline, internal builds that differ from the public build, and no
pre-release falsifier for known failure shapes. If that same machinery gates
life-safety or base-alignment behaviour, the risk class is the same at higher stakes.

The public record establishes the *shared surface* without establishing a safety
incident:
- System prompts are a directly documented failure surface in this window: the Apr 16
  verbosity line shipped after weeks of internal testing with no regressions in their
  eval set, caused a 3% drop on broader ablations, and was reverted Apr 20. Their
  remedies were "tighter controls on system prompt changes", per-model ablations,
  soak periods, gradual rollouts, and staff on the exact public build — i.e. controls
  on the same instruction surface that carries alignment guidance.
- The Apr 16 [Opus 4.7 post](https://www.anthropic.com/news/claude-opus-4-7) documents
  deployment-time safeguards ("automatically detect and block requests that indicate
  prohibited or high-risk cybersecurity uses") and says they "learn from the real-world
  deployment of these safeguards" — a live, gated control surface on core models.

**Boundary:** there is no public evidence that life-safety or base-alignment gates were
misconfigured or failed in this window. The defensible claim is a **process-risk
finding**: a rollout system that can move configured baselines faster than its alarms,
and ship instruction changes its own evals did not catch, is not the mechanism one
would choose for safety-critical gating unless it carries fail-closed falsifiers and
held-out control cohorts. That is a statement about the mechanism, not an allegation
about a specific safety outcome.

## Trigger shape: two legitimate solutions × a shifted cache ratio

First-hand account of the 85984c52 loop: `TestRungBoundaryAlert` admitted **two
legitimate solutions** (two-rung `[0, 20]` vs seven-rung
`[0, 20, 60, 100, 140, 180, 220]`, with the matching start-rung and first-fit/high-to-low
readings). Given a stable context, either branch can be held fixed and finished.
Combined with a shifted cache / changed request-to-cache ratio, each re-sent or
partially re-sent context re-weights which authority (test, seed, compaction briefing,
prior edit) is in view, so the fork **re-opens** and the agent re-litigates the same
two solutions — six threshold flips and three incompatible test rewrites.

This explains why clean test fixtures miss it. Test data has no Wi-Fi latency, no
packet loss, no dropped content needed for handshakes, and no cache-expiry jitter;
consequently it cannot reproduce the prefix/cache-ratio perturbation that turns an
ambiguous-but-solvable spec into a loop. That is the concrete mechanism behind the
post-mortem's "neither our internal usage nor evals initially reproduced" and why the
remedies were soak periods, gradual rollouts, and staff on the exact public build
rather than another unit test. A falsifier for this class has to run under perturbed
cache conditions (forced TTL expiry, mutated prefix bytes, dropped/reordered tool
results) with a pinned spec and check that the chosen branch does not flip.

## Ratcheting postulate, and the math-proof counter-check

**Ratcheting (release-engineering reading):** a mature release process *ratchets* —
each confirmed failure class permanently tightens the gate (new check, held-out canary
cohort, control-bound alarm, required soak) so the class cannot recur. The public
record shows the class accumulating without a ratchet during Jan–Apr:
#24147 (Jan 9–Feb 8, 99.93% cache reads) → #23751 (Feb 6, compaction at 48%) →
#27242 (Feb 20, context inaccessible) → #29966 (Mar 2, Agent SDK caching off) →
#34629 (Mar 15, breakpoint placement; fixed Apr 1 in v2.1.90) → #40524 / #40652
(Mar 29; fixed Apr 10 in v2.1.101) → #46829 (Apr 12; env controls Apr 14). Only
after the Apr 23 post-mortem do systemic ratchets appear in public: soak periods,
per-model evals, line-level ablations, staff on the exact public build, prompt-change
review tooling. The signal to start ratcheting was public months earlier; the ratchet
was applied after the incidents, not systematically across them.

**Counter-check on token-burn intent:** if the objective were simply burning tokens,
the same lab ecosystem would not commit millions of tokens to proving formal math
theories. The 42i ledger's own pull quote records an external upstream Lean proof of
818 files / 479,102 lines at `cd18123470`, and this session's port produced 23
receipts with zero `sorry` and only standard axioms. That spend is purposeful: the
output is a pinned, falsifiable artifact. The cache-miss tokens in session 85984c52
bought no new capability — they paid to reconstruct state the system had already
thrown away. So the discriminator is not token volume but **tokens yielding a pinned
artifact vs tokens paying for discarded state**, which argues against a motive to burn
tokens while leaving the process-safety finding intact. Both claims are compatible:
no intent to inflate, and an unsafe rollout/gating mechanism.

## Post-incident ratchet, measured in the changelog

"Ratchet faster" is observable as a *systematic closure of the prefix-invalidation
class*, not as a slower release cadence. From v2.1.117 (Apr 22) to v2.1.358 (Dec 24)
there were **241 releases in ~246 days (~1/day, unchanged from Mar 4–Apr 22)**, and
~80 cache/context/compaction fix bullets — the density per release actually fell
(3.46/ver in 2.1.68–95 → 2.09/ver in 2.1.117–160) as the class was attacked
structurally:

- **Diagnostics that make the shape visible:** `/cost` cache-miss causes and status
  `prompt_cache` field (2.1.260, 2.1.280), usage attribution for cache misses
  (2.1.174), `promptCache` warm/expiry/miss-reason in the mod API (2.1.333),
  `OTEL_LOG_SYSTEM_PROMPTS` (2.1.346), transcripts recording the exact system prompt,
  tools and parameters so a request can be reproduced (2.1.300).
- **Controls on the rollout/config layer:** `promptCacheTtl` and
  `subagentPromptCacheTtl` (2.1.243), per-agent `experimental.cacheTtl` (2.1.248),
  fixed silent 1h→5m downgrade (2.1.129), fixed feature-flag cache wipe (2.1.214),
  fixed stale staged rollouts behind a TLS-inspecting proxy (2.1.300).
- **One-by-one closure of every prefix-mutation source named in the Apr 30 blog:**
  OAuth token refresh (2.1.248, 2.1.259), tool-definition re-rendering (2.1.248,
  2.1.257, 2.1.267, 2.1.302, 2.1.334), model/effort switching (2.1.260, 2.1.267,
  2.1.280, 2.1.347), resume/restart/permission-prompt prefix shifts (2.1.267, 2.1.277,
  2.1.281, 2.1.330, 2.1.331, 2.1.346), system-prompt mutation (2.1.328, 2.1.330,
  2.1.354), idle compaction before TTL expiry (2.1.299, 2.1.314), attachments
  re-rendered (2.1.277), memory-file age note (2.1.275), `/login`/`/upgrade`/
  `/extra-usage` (2.1.273), `/loop` wakeups (2.1.304), `/cd` (2.1.169), connector
  tools (2.1.267), skills list >4,096 (2.1.334), advisor model (2.1.257), image size
  cap (2.1.257), tool added mid-session (2.1.302), `PostToolUse` hooks (2.1.330).

This is the ratchet a release engineer would expect once the failure shape is named —
and its persistence (2.1.354 in December still fixed a system-prompt chart hint
causing cache misses) shows it is a standing discipline, not a one-time patch. The
*motive* ("rather than get caught") remains unprovable; public criticism, SEV cost,
and the Apr 23 post-mortem are sufficient to explain the priority shift without
inferring intent.

## Counter-postulate: the API + client combo picks the failure surface

Hedged version (not absolute): the failure class was not an inevitable property of
prompt caching in general, but of **this specific API + client contract** — prefix-byte
matching up to `cache_control` breakpoints, ephemeral TTL tiers, thinking blocks inside
the cached prefix, `clear_thinking` / `cache_edits` server-side mutations, and dynamic
tool/system-prompt content inside that same prefix. Prior public art existed inside and
outside the lab; a different contract (stable content-addressed session state, or a
hard separation between static namespace and per-turn dynamic content) would not have
produced the same ~80 defenses against prefix-byte drift.

Evidence that the invariant was *discovered* rather than *declared* up front:
- The Apr 30 blog states the rule and its blast radius retrospectively: *"Prompt
  caching works by prefix matching… Any change anywhere in the prefix invalidates
  everything after it"*, then lists five best practices (static-first layout, messages
  for updates, no model switches, no tool changes, cache-safe forking) — a contract
  articulated as lessons *after* the incidents, not as a pre-release gate.
- The post-incident ratchet fixes one prefix-mutation source at a time (OAuth token
  refresh, tool-definition re-rendering, memory-file age note, a chart hint appearing
  in the system prompt, `/login`, `/cd`, connector tools, >4,096 skills). That is the
  signature of an invariant whose boundary was never pinned before code was written.
- A defensive contract-first pass — "in a perfect world, what must hold, and what is
  the falsifier?" — would likely have surfaced before code: prefix stability as a
  first-class invariant with a monotonicity falsifier, a static/dynamic separation,
  fail-closed behavior on cache-key mismatch, and held-out control cohorts for gated
  rollouts. Most of the ~80 fixes are downstream consequences of not doing that.

On the stronger process hypothesis ("built from prompts naturally, each model adapting
to the API until stable"): the changelog texture is consistent with iterative
co-adaptation between model, harness and a still-moving API, but the internal design
process is not observable from public data, so this remains a hypothesis about origin
rather than a documented fact. What *is* documented is the resulting artifact: an
unbounded prefix-invalidation blast radius closed by incident-driven ratchets instead
of a declared contract.

## Origin hypothesis: internal API promoted to external, requirements incomplete

Non-accusatory origin reading: an internal API becomes the starter for an external one;
because it mostly works, it ships, with the gaps legible only in docs/version changes
(minimum cacheable prefix, TTL tiers, context-window limits, effort levels) and some
later pulled after user measurement (Mar 4 effort default reverted Apr 7; Mar 26
thinking-clear fixed Apr 10; Apr 16 verbosity prompt reverted Apr 20; 1M context GA
Mar 13 removed the long-context surcharge). Strong engineers shipping with agent
assistance would validate conformance to the *stated* spec; agents can check every
written requirement and still miss the ones that were never written down — the
cache-stability invariant, fail-closed behavior on prefix mutation, and cohort-level
alarm separation.

This is a **specification-completeness** failure rather than an implementation defect:
a reviewer working from the spec cannot flag an absent requirement. The ~80
post-Apr-23 ratchet fixes are, read this way, ~80 missing requirements being written
down one incident at a time, each with its own diagnostic or falsifier. That is what
the contract-first / design-inference pass would have produced in one document before
code (derive the implied contract and its check, then audit against reality rather than
against the stated surface). Internal design process is not observable from public
data, so this remains a hypothesis about origin; the documented artifact is the
post-hoc ratchet itself.

## Specific assumption failure: headers as metadata vs. headers as prefix bytes

The sharpest concrete form of the missing-requirements argument: treating headers /
thinking blocks at the front of a cached object as *metadata* that can be stripped or
rewritten without changing the object's identity. Under prefix-byte caching, they are
**part of the cached object** — the Apr 30 blog's rule is "the API caches everything
from the start of the request up to each `cache_control` breakpoint" and "any change
anywhere in the prefix invalidates everything after it." Removing a leading header is
the earliest possible mutation: it invalidates the entire suffix, or (if the cache key
is computed on a normalized view) causes the server to serve an entry whose contents no
longer match the request being continued — exactly the "instructed to view something it
never seen, or the opposite" shape.

Documented instances in this window: `clear_thinking_20251015` with `keep:1` removing
older thinking from a cached session (post-mortem cause #2, sticky every turn → cache
misses and lost reasoning); `cch=` billing-hash substitution rewriting bytes inside
historical tool results (#40652); `cache_edits` deleting tool results from the server
cache (#42542); `redact-thinking-2026-02-12` hiding thinking from UI while leaving local
transcripts without it (bcherny's confound explanation). The missing requirement was
simple to state and cheap to falsify: **cache identity covers every prefix byte,
including headers and thinking; removal is a mutation, not a no-op**, checked by
`cache_read` monotonicity across the operation.

The post-incident instruments point at the same discovery: `OTEL_LOG_SYSTEM_PROMPTS`
(2.1.346), transcripts recording the exact system prompt, tools and parameters so a
request can be reproduced (2.1.300), `/cost` cache-miss causes (2.1.260, 2.1.280), and
`promptCache` miss reasons (2.1.333). You build those when you learn you did not know
what bytes were actually in the cached object. Internal design intent is unobservable,
so this stands as a well-supported assumption-failure hypothesis rather than a claim
about what any engineer believed.

## Closing: the lab rules already covered the shape; OTel is proof

First-hand claim: the lab rules in force during the 85984c52 incident already covered
this failure class; the later OpenTelemetry / exact-request instrumentation is proof,
not a new requirement. That is consistent with the lab's own artifacts at the time:
- `seeds/smoke-alarm-42i-mapping/README.md` specified first-fit low-to-high rungs,
  rung 0 at zero distance, and direction inferred from failing tests;
  `epistemic.feature` carried the `-i` guard ("a trusted actor taking a non-action is
  still a trusted actor") — an explicit state invariant with an observable falsifier.
- The canon's release rules (`AGENTS.md`, `safe-edits`, `design-inference`,
  `loophole-triangulation`, and the 42i ledger's `add-version.mjs`) enforce immutable
  pinned records, exact statement hashes, zero `sorry`, standard axioms only, no
  weakening of the guard, and derivation of the contract and check before editing.

Those are the same rules applied to a *different* object: the 23 lab receipts ported in
this session were gated on exact hashes and axiom lines, and an "incompatible header"
cache collision during verification was resolved by rebuilding from the branch rather
than relaxing the check. The gap was never the absence of a contract discipline — it
was not applying it to **cache-object identity** (every prefix byte, including headers
and thinking) and to **gated rollout cohorts**. The later `OTEL_LOG_SYSTEM_PROMPTS`,
exact-request transcripts, `/cost` miss causes and `promptCache` miss reasons are
retrospective proof that the bytes were the thing to pin all along: the lab's
"immutable pinned statement + falsifier" rule generalized to API requests.

## SEC S-1/A-1 primary-source check (disclosure wording)

Checked `https://www.sec.gov/Archives/edgar/data/2130357/000162828026068676/anthropicpbc-sx1ax1.htm`
(14.3 MB; ~1.59M plain-text characters). Findings relevant to "between two and three":

- **"Prompt Caching" appears once in the entire filing**, in the product/capability
  description: *"Large, reused prompt components can be cached for up to one hour,
  reducing cost by up to approximately 97% and latency by approximately 60% for long
  prompts, compared with processing the same requests without caching."* It is a
  selling point, not a risk or measurement disclosure.
- **"Run-Rate Revenue" is defined verbatim as Zitron reported**: trailing 28-day
  consumption-based fees × 13 plus monthly subscription fees × 12, derived from
  customer usage and active subscriptions.
- **The risk factor (p. 69) explicitly caveats the metric**: *"Run-Rate Revenue is not
  a substitute for revenue prepared in accordance with GAAP or a forecast of revenue"*;
  it is based on internal systems with *"inherent limitations in measurement"*, annualizes
  a short period so *"may differ significantly"* from recognized revenue, *"is not
  indicative of historical revenue and may not be indicative of our revenue for any
  future period"*, and includes amounts from customers later found in violation of usage
  policy whose revenue would not recur. Recent growth is attributed to *"rapid initial
  customer adoption and expansion often characteristic of an early-adoption period… that
  may not be sustainable."*
- **No disclosure** of the Mar 26–Apr 10 cache-miss bug, the 1h→5m TTL experiment, or
  harness/API-induced prefix invalidation as a driver or confound of Run-Rate Revenue.
  "Degradation" appears 7 times, all in general model/data/training or competitive risk
  context, not tied to the April post-mortem.

**Verdict on the user's "between two and three":** the S-1 formally caveats the
run-rate metric and reports GAAP recognized revenue (Q1 $4.73B → Q2 $11.56B), so the
*amounts* and the *formula* are not false facts. The gap is **attribution**: the
narrative attributes recent run-rate growth to early-adoption demand without
disclosing the known cache-burn confound, while caching is presented only as a
97%-savings feature. Whether that omission crosses a materiality threshold requires
an estimate of bug-attributable token volume in the relevant 28-day windows — not
available from public aggregates. The delayed ratchet (Mar 26 bug → Apr 10 fix →
Apr 23 post-mortem, with the $19B and $30B disclosures both inside the un-ratcheted
window) is the provenance fact that makes the confound non-trivial to exclude.

## Next checks if pursuing this further

1. Obtain the raw `85984c52-b7b3-4215-9974-398d7b6dc29c.jsonl` and compare each
   response's `cache_read + cache_creation + input` against the expected prefix length;
   look for a constant one-message lag at the 12 compaction boundaries and 6 threshold
   flips, and for `cch=` strings in historical tool results (#40652 signature).
2. Check `billing CSV` for the `cch=` / `x-anthropic-billing-header` signature in the
   captured npm logs or proxy dumps if any exist from the incident window.
3. Keep the local causal finding separate: the rung/boundary ordering fix is a verified
   code defect (`2e93258`); the population cache findings are context and cost
   multipliers, not a substitute diagnosis for the loop.
