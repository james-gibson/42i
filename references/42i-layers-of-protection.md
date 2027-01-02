# The layers and laws of 42i — what each one protects

Argument, not legal advice. Assume for the sake of argument that a quantified share of
trailing-28-day consumption in Mar–Apr 2026 was attributable to the confirmed cache
defects, and that the ~80 subsequent fixes prove the issues were found, authorized and
closed. Non-disclosure by omission is still non-disclosure: a disclosed fact is not made
disclosed by a caveat elsewhere, and a legal "no obligation" is a *decision*, not silence.

The claim of this document: **42i is a stack of laws under which that outcome cannot pass
quietly.** Each layer below names the failure it addresses, the 42i law that governs it,
the falsifier that enforces the law, and the outcome protected. The supporting evidence
for the incident sequence is in `references/claude-code-cache-scope.md`.

---

## Layer 1 — Specification: no unproven premise, no silent gap

**Failure addressed:** a defect or uncalibrated constant silently enters a published claim;
a "tradeoff" narrative launders a degradation into a decision.

**42i law:** `specs/2026-12-05-15aab2a4.md`, Strict Prize-Eligibility & Pure-Logic Rules
1–3 — no circularity (never assume the target), conditional rigor over hand-waving (isolate
every uncalibrated weight or missing lemma as an explicit named hypothesis), and fail-fast
established equivalences used strictly as falsification tests, never as deductive steps.
The brief is snapshotted: `add-version.mjs` pins `spec.sha256`; a later edit to `prompt.md`
does not rewrite a past version.

**Falsifier / outcome protected:** a missing requirement must be written down as a named
hypothesis or obligation before a claim can ship. Degradation cannot be renamed a tradeoff
without stating what was traded and what was lost; the spec hash pins the wording.

## Layer 2 — State and authority: the base cannot shift under an edit

**Failure addressed:** two legitimate solutions × a shifted context/cache ratio → repeated
re-bifurcation; `recalculatePosition()` writing `Position.Rung` before
`CheckRungBoundary()` read it (session `85984c52`, six threshold flips, three incompatible
test rewrites).

**42i law:** the rung/boundary split and the zero-point guard of `2e93258` (v0.2.0) —
`recalculatePosition()` never touches `Position.Rung`; `RecordTestFailure` /
`RecordTestPass` own it; rung is **lowest rung where distance ≤ MaxDistance** (first-fit
low-to-high); `&& as.TotalDistance > 0` guards the initial `ok` state; the `-i` guard in
`epistemic.feature` ("a trusted actor taking a non-action is still a trusted actor").

**Falsifier / outcome protected:** a pinned base and a single owner of state transitions.
An edit cannot be built on a base that the guard did not authorize, so a shifted context
cannot silently re-open a settled fork.

## Layer 3 — Object identity: headers are bytes, not metadata

**Failure addressed:** `clear_thinking_20251015` with `keep:1` stripping leading thinking
from a cached object; `cch=` billing-hash substitution rewriting historical tool results;
`cache_edits` deleting server-cache entries; treating the removal as a no-op rather than a
mutation of cache identity.

**42i law:** the ledger's hash discipline — `theorem.statement_sha256`, `spec.sha256`,
`receipt_sha256`, and `fingerprint` over the canonical record; `AGENTS.md`'s "a published
version is immutable" and "no receipt, no version". Every byte of the pinned object is
evidence.

**Falsifier / outcome protected:** identity covers every byte of the object; removal is a
mutation. Exact-request transcripts (the post-incident `OTEL_LOG_SYSTEM_PROMPTS` and
system-prompt/tool/parameter recording) are the 42i rule generalized from Lean statements
to API requests. A cache that says "seen this" while the bytes say "no" fails closed.

## Layer 4 — Falsifiable routes: dead ends are evidence, not clutter

**Failure addressed:** a route that keeps re-expressing the target (folded carrier, readings
map, ordinal charge) or substitutes a physical analogy for an analytic obligation.

**42i law:** `lean-42i-lab/EXPERIMENTS.md` — each branch is one falsifiable route, closed
when the missing half is RH-equivalent, obstructed when the natural definition is
unavailable, stub when only the interface is recorded. The `no-go` theorems
(`recovery_iff_injective`, `no_universal_recovery`, `no_shadow_implied_selector`,
`certificate_inert`) are published as `negative-control` receipts, never folded into the
analytic count.

**Falsifier / outcome protected:** a dead end strengthens the record by naming exactly
where it breaks; nothing is counted as progress it did not earn.

## Layer 5 — Receipt and guard: evidence and claim cannot drift

**Failure addressed:** "no bug was overcharging anyone" on Apr 2 followed by the Apr 23
confirmation; a metric or narrative whose supporting evidence changed without a matching
change in the published record; an alarm explained away as rollout noise.

**42i law:** `scripts/add-version.mjs`, `scripts/ledger.mjs`, `scripts/verify.mjs`,
`scripts/check-rendered-contract.mjs` — no receipt, no version; refuse an existing id, a
failed build, non-zero `sorry_count`, an axiom outside `propext` / `Classical.choice` /
`Quot.sound`, `verified` with open hypotheses, a statement hash mismatch, or a
receipt/record disagreement; status is **derived by the guard, never authored**; "do not
weaken the guard to make a build pass."

**Falsifier / outcome protected:** a claim cannot outrun its receipt, and a status cannot
be authored. Any change to the evidence requires a new additive version, not a quiet edit.

## Layer 6 — Tracks: the denominator cannot be laundered

**Failure addressed:** 97% cache-read share hiding ~25% of prompt spend in the 2.81% write
slice; doubling requests doubling absolute waste while the ratio stays flat; billing
seeing tokens while marketing saw usage uptake.

**42i law:** the three-track ledger (`analytic-verified`, `negative-control`,
`correspondence`) with `counts.tracks`, `correspondences.json`, and track-filtered history;
headline verified count and proved-target tally cover only the analytic track.

**Falsifier / outcome protected:** a high headline percentage never absorbs a different
kind of event. The expensive minority cannot be hidden inside a reassuring aggregate, and
analogies or negatives cannot inflate the headline count.

## Layer 7 — Approval and public/private: disclosure is an authorized act

**Failure addressed:** a public statement published without the approval the rules require;
private identifiers, credentials, or cost figures leaking into public material; an issue
posted to a repository the lab does not own on a handoff rather than explicit approval.

**42i law:** the sealed approval gate (`skillz/AGENTS.md`, `skills/dd/references/public-private.md`,
`skills/unshippable-offense/SKILL.md`) — explicit operator approval naming repository and
action is required for a public unowned target; a handoff is not approval; credentials go
to the OS keychain, never to tracked files; issue routing follows the public/private line.

**Falsifier / outcome protected:** every public act has a named authorization trail, and
"nobody said no" is not "yes".

## Layer 8 — Disclosure control: the missing layer in the observed sequence

**Failure addressed:** a confirmed defect feeding a published operating metric, closed by
authorized fixes, with no quantified materiality estimate, no disclosure recommendation,
and no documented legal determination connecting the two.

**42i law proposed as the completion of the stack:** a **control-artifact gate** alongside
`add-version` — when a confirmed defect or known confound touches a published metric or
narrative, the release carries a signed determination recording (a) the quantified share
or the explicit reason it cannot be quantified, (b) whether disclosure is required, and
(c) if legal declines, the specific obligation checked and the decision. Non-disclosure by
omission fails the gate; a documented legal "no obligation" passes it and leaves the
decision auditable.

**Falsifier / outcome protected:** "legal" and "disclosed" cannot quietly diverge. The
question is forced at the same boundary as the receipt, so silence is never the default
outcome. This is the layer that turns the observed sequence from a gap into a fail-closed
event.

## Layer 9 — Ratchet: a known class becomes a permanent gate

**Failure addressed:** ~80 incident-driven fixes closing prefix-mutation sources one at a
time while the class list stayed open; prior faults from January–February accumulating
without a mandatory pre-release gate.

**42i law:** every confirmed failure class adds a permanent falsifier to the guard —
`bin/skillz verify`, `seal`, `catalog`, `ocd audit`, `42i npm run build` / `verify` — and
no release passes until the falsifier is present. The invariant is structural (prefix
identity, monotonicity, axiom allowlist), not an enumeration of past bugs.

**Falsifier / outcome protected:** an open class list cannot be certified complete by
counting patches; each incident permanently narrows what future releases can ship.

---

## Layer 8b — The scheduled scanner and the absent artifact

Sharpen the mechanism: assume a recurring job scans the public record on a schedule
(issues, crash telemetry, `/feedback`, cache-hit dashboards) and an agent processes each
item into a fix candidate before a human approves it. Every one of the ~80 fixes can be
legitimate — real commit, real test, clean axiom line, approvable receipt — **and the
release still never addresses the real issue**.

Why: the scanner's input surface is *defect-shaped*. It can queue a cache miss, a TTL
downgrade, a sticky `keep:1` flag, a `cch=` mutation. It cannot queue an **absence**. The
control question — a confirmed, quantified defect fed a codified operating metric with no
matching disclosure determination — has no issue number, no failing test, no CI red, and
after Apr 10 no cache-miss spike left to detect. It is not a patch-shaped object, so it
never enters the queue. An approval gate over a defect feed is a **legitimacy machine**,
not a **completeness machine**: every item it processes is legitimate, and the set of
items is incomplete by construction.

This is a governance failure, not a personnel failure. It is the lab's own boundary
restated: the guard checks records and receipts, and cannot know that the recorded
statement is the one meant; a trusted actor taking a non-action is still a trusted actor.
A recurring job reporting "no new issues to fix" is that non-action — it must be evidence
that an invariant was checked, not merely that no ticket arrived.

**The 42i law that closes it:** layer 8's control-artifact gate must be **scheduled and
affirmative**, not reactive to a defect feed. On a cadence, the job asks: *for every
published metric or narrative, does every confirmed defect that could touch it have a
current, signed determination — quantified share, disclosure decision, and legal basis
if declined?* A missing determination emits a **falsifier**, not a fix. Approving 80
legitimate patches does not satisfy it; one absent determination blocks the release. That
is the difference between ratcheting over bugs and ratcheting over obligations.

## Layer 10 — Claim scope vs. low-level action

Postulate: public statements about model safety and harness control directly contradict
the low-level free actions observed in the record. The contradiction is real, but it must
be located precisely — otherwise it becomes a claim about intent rather than a claim
about propositions.

**Model-safety claims and harness-control claims are different layers.** "We never
intentionally degrade our models", "largely well-aligned and trustworthy", and the
deployment-time cyber safeguards in the Opus 4.7 post are claims about model weights and
inference-time policy. They can be true alongside harness defects; no contradiction
follows from a cache bug alone.

**Harness-control claims are where the collision occurs:**
- Apr 30: *"we build our entire harness around prompt caching"*, *"we run alerts on our
  prompt cache hit rate and declare SEVs if they're too low"*, *"monitor your cache hit
  rate like you monitor uptime… we alert on cache breaks and treat them as incidents."*
- Against: `cch=` hash substitution rewriting historical tool results on every request
  (#40652), three silent unnotified compaction mechanisms gated by remote GrowthBook
  flags where `DISABLE_AUTO_COMPACT=true` is ineffective (#42542), client-side cached
  experiment gates (#46829), and the sticky `clear_thinking` flag surviving code review,
  unit tests, E2E, automated verification and dogfooding (Apr 23 post-mortem).
- Opus 4.7 copy: *"pays precise attention to instructions"*, *"strict instruction
  following"*, customer quotes praising *"loop resistance"* — against #28469's "reads
  CLAUDE.md then violates it in the very next turn", #42796's edit-first churn, and a
  loop where the correct fix was in context and discarded six times.

A claim that low-level actions are *gated, alerted and fail-closed* is contradicted by
low-level actions that were *ungated, silent and byte-mutating*. Both propositions are in
the public record; the contradiction is between them, not a hypothesis about motive.

**The 42i law that resolves it:** no claim is valid outside its pinned layer and
falsifier. `analytic-verified`, `negative-control`, and `correspondence` exist so that a
proved statement, a broken route, and a structural analogy never share a headline; and
`add-version` refuses any claim whose receipt disagrees with it. "The model is aligned"
is not a claim that "the harness cannot silently mutate its own prefix"; saying both
under one unqualified safety banner is what produces the contradiction. 42i's rule is
scope the claim to the layer, attach the receipt, and let the guard derive the status.

## Layer 11 — The warm-to-cold flop as falsifier, and confidence vs. awareness

Two sharp observations finish the causal picture.

**1. A mid-session flop to an empty cache is not a demand curve.** If rising uncached
traffic were natural — more users, longer contexts, 1M context GA, token-heavy usage —
`cache_read` grows smoothly within a session and hit rates stay high or rise. What the
issues show is a *discontinuity*: #40524's `cache_read` collapses ~314K → ~11K
(system prompt only) while `cache_create` jumps to ~305K and never self-heals; #40652's
42,668 → 15,559 on a single turn, with a proxy diff proving a historical tool result's
`cch=` bytes changed. Demand changes the slope of reuse across sessions; a prefix
mutation changes the intercept mid-session. That distinction is why "tokenmaxxing /
natural uptake" is the wrong explanation for those specific reports, and why the
first-hand memory of a highly cached session flopping mid-flight matches the defect
signature rather than organic growth.

**2. The behavior reads like someone shipping a mental model, not a measured system.**
"Assumed the system knew what they intended" is the exact intent/byte gap of layer 3:
`clear_thinking_20251015` with `keep:1` meant *clear once on resume*, the server saw
*drop every turn*; `cch=` meant *billing header*, the prefix hash saw *changed bytes*;
removing a leading header was meant as metadata hygiene, the cache saw a mutation of the
object's identity. A confident change compiled, passed tests, and was approved — while
the system underneath had no knowledge of the intent, only the bytes.

The comparison to Borg is precise: mature production orchestration carries **operational
awareness** of blast radius — which jobs share a binary, flag or cohort, and what breaks
when a config moves. An agent-assisted harness change can be equally *confident* (clean
diff, green tests, plausible rationale) without any model of the distributed state it
mutates. Confidence is not awareness, and being "happy to make a change" is not a
control. This is not an argument against agents; it is why 42i places ownership of the
invariant in the **guard, not the producer**: `add-version` refuses a receipt even when
the author is certain, and layer 8b's affirmative scheduled determination exists because
a confident producer cannot be relied on to notice an obligation that is absent.

## Verdict on the assumed facts

Given the assumption that the quantified share existed and the defects were found,
authorized and fixed, the observed outcome — *all steps legal, disclosure still missed* —
is precisely what layers 1–7 leave open and layers 8–8b forbid. Layers 1–7 protect the
integrity of statements, state, receipts, tracks, and approvals; layer 8 makes the
connection between a confirmed defect and a published metric an explicit, signed event
rather than an omission, and layer 8b prevents a scheduled defect-scanner from mistaking
80 legitimate fixes for that event. Layer 9 ensures the same gap cannot recur.

**In one line:** 42i does not ask whether every step was legal; it asks whether the
disclosure decision was *made, evidenced, and sealed* — because non-disclosure by omission
is still non-disclosure.
