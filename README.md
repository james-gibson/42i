# 42i — verified versions

A dedicated GitHub Pages deploy for the 42i formal proof effort. It tracks **versions**, not
prose: each version pins a Lean repository, commit, toolchain, mathlib commit and theorem
statement, and carries a receipt that the build passed, `sorry` is zero, and the axioms are within
Lean's three standard ones.

Live: <https://james-gibson.github.io/42i/> · Repo: `james-gibson/42i` · [Citation appendix and external attributions](CREDITS.md)

**The Lean development lives in another repository.** This repository is the ledger: the records,
the receipts, the contract and the site. It does not build Lean and it does not claim a theorem is
true because a commit message says so.

## Why 42i — value-add intention

42i is a contract discipline earned against its own failure mode.

Its origin is Claude Code session `85984c52` (2026-03-31 to 2026-04-03): an agent looped for
roughly forty minutes on `TestRungBoundaryAlert`, which admitted **two legitimate solutions**.
A shifted context/cache ratio re-opened the fork on each turn; the correct fix had already been
written and reverted three days earlier, and the last compaction briefing still carried it. The
resolution was not more intelligence but a contract and a check — split rung detection from
boundary detection, add the `TotalDistance > 0` zero-point guard, pin the spec, falsify before
shipping (`2e93258`, v0.2.0).

Everything 42i publishes inherits that rule:

- **Immutable pinned records.** A version is a record plus a receipt: exact statement hashes,
  pinned commit/toolchain/mathlib, zero `sorry`, only `propext` / `Classical.choice` /
  `Quot.sound`. `add-version` refuses a receipt that disagrees with its record; status is derived
  by the guard, never authored.
- **Fail closed on shape, not on an open list.** The check tests the invariant — prefix identity,
  axiom allowlist, hash agreement, `cache_read` monotonicity — rather than a catalogue of
  previously seen bugs. Missing requirements, not bad code, are the target; the list of failure
  classes stays open, so the gate must be structural.
- **Tracks that don't inflate the headline.** Ten analytic-verified routes, eight negative-control
  routes, and five cross-domain correspondences: dead ends and analogies strengthen the record
  without raising the verified count. All 23 receipts in this ledger were compile-checked with
  `#check` and `#print axioms` on their pinned branches; an "incompatible header" cache collision
  was resolved by rebuilding from source rather than relaxing a gate.
- **Control evidence, not just patches.** The same failure class at API scale — `cch=` prefix
  mutation, gated TTL shifts, unannounced header clearing, ~80 late ratchets, and no quantified
  confound in the S-1 growth narrative — is documented in `references/claude-code-cache-scope.md`.
  42i's intention is to surface the missing requirement and the disclosure decision *before* a
  release is certified, instead of after an incident forces the ratchet.
- **A side ledger for absences.** `references/absent-disclosures.json` records disclosure
  *types* verified absent from pinned public bytes, with the reason explicitly unadjudicated
  and a named falsifier to retire each entry. It never enters `versions/`, `receipts/`, or
  the headline counts, and `scripts/verify-absent-disclosures.mjs` guards it.

**In one line:** 42i turns an incident into a gate, and the gate into a signed receipt — so a
shifted base fails closed before it can be mistaken for progress.

## At seed time (2026-12-05)

- **0 verified versions.**
- **0 conditional versions.**
- **1 target** — Riemann invariance under 42i — unproved.

That is the honest state until another repository produces a receipt. The first version is added
with `add-version`, not written by hand. The live site and `ledger.json` are the current state; this
section records where the ledger started.

## Before the ledger

The 42i formalism predates this ledger by eight months. On 2026-04-03, Claude Code session
`85984c52` first built the 42i notation as a score CLI in eleven minutes, then spent a
rung-test loop issuing 2,313 responses — 1,417,185 output tokens and 240,786,342 cache-read
tokens — before an operator instruction stopped it; v0.2.0 followed, and the loop's v0.1.1 had
shipped with three tests red. The session and its cost were recovered and registered in
[`local-time` PR #292](https://github.com/james-gibson/local-time/pull/292), and
[PR #303](https://github.com/james-gibson/local-time/pull/303) records the formal continuation
into this ledger and the Lean scaffold.

This repository is the December 2026 decision to give that formalism a receipt standard: it was
seeded 2026-12-05 with one unproved target. Provenance for the formalism is not a claim about the
Riemann theorem; the private April billing thread is not published, the public evidence is the
linked pull requests, and the $92.36 figure in PR #292 is a projection over a declared rate
table, not a bill.

## External proof

RH and GRH are also proved by the **Alpöge–Claude Lean 4 release**:
[`leanprover-community/riemann-hypothesis`](https://github.com/leanprover-community/riemann-hypothesis)
at commit `40e56bab026552e089d7afcfeff08d2defb9c005` (Lean `v4.33.1`, Mathlib `0df444a3`), with
`riemannZeta_eq_zero_re : RiemannZetaZerosOnLine`. The historical analysis is
[arXiv:2612.00887v1](https://arxiv.org/abs/2612.00887). Its provenance is recorded as an
[external reference receipt](references/alpoge-40e56bab.json): standard axioms are claimed
upstream, but no comparator run or local build receipt exists at that commit, so nothing here
re-checks its kernel.

That proof is a **reference**, not a ledger version: its formal statement
`RiemannZetaZerosOnLine` is verbatim our `FortyTwoI.Partition.RiemannZetaZerosOnLine`, whereas
this target's formal is `H_bridge → riemann_invariance_42i` — a different statement, connected
by the proved equivalence `h-bridge-iff-rh`. `0.40.0` records a related interface fact — Mathlib's
`RiemannHypothesis` and the 42i strip form are equivalent — checked inside upstream's environment
at `7a1b34bf` and ported to `lean-42i` at `2513df9a`; it does not discharge this target. The 42i
`H_pos` is an alternative, not the proof of record.

A separate first-party [resumable witness pipeline](https://github.com/james-gibson/rh-witness-action)
targets upstream `main` (`v4.38.0-rc2`, Mathlib `3b556f81`) in source-built chunks, with library
caches only and x-lean claim witnessing. Its successful run
[52424503611](https://github.com/james-gibson/rh-witness-action/actions/runs/52424503611)
produced claim `lean-claim:ac2d64564163e52c` for `riemannZeta_eq_zero_re` (standard axioms, zero
`sorry`). `lean-42i` restores the witness release checkpoints, imports `Main`, proves
`witness_h_bridge : H_bridge` through `h_bridge_iff_zeros_on_line`, and discharges
`riemann_invariance_42i`; version `0.42.424202612290418` records that verified build. The upstream
cache is source-built by our witness runner; the final claim is content-addressed, not a local
kernel replay of the whole upstream proof.

A second reference, with no version: **"Beal's conjecture and primes of order three"**
([`openai/math`](https://github.com/openai/math), OpenAI, 2026-12-14), claiming Beal's conjecture
with Fermat's Last Theorem as the equal-exponent case, and a Lean development under
`lean/OAI/NumberTheory/Beal/`. It is a **reference, not a ledger version**: it has not been built
here, and no pinned receipt exists for it. The exponent it leaves out is `n = 2` — the circle
case (Pythagoras), which is where `π` enters.

## Scope: 42i, not RH

**42i is the point. Solving Riemann Hypothesis was a prototype.** Publish accurate
checked components, verified `42i`, conditional results, and explicitly open obligations whenever
the evidence supports them; don’t withhold `42i` work merely because `riemann-invariance-42i` /
Riemann Hypothesis isn’t solved. **Conditional ≠ verified; checked component ≠ target proof.**
Failure to prove RH doesn’t invalidate independently checked `42i`; it also doesn’t prove RH false
or allow claims stronger than evidence. **Ship correct accurate nothing more.**

`riemann-invariance-42i` is now proved in the ledger by version
`0.42.424202612290418` through the published upstream Lean witness (restored from the rh-witness-action release artifact) and the checked bridge
`h_bridge_iff_zeros_on_line`; the ledger records an exact reformulation, and the witness supplies
the side the symmetry cannot decide. The six-way equivalence target `riemann-invariance-42i-tfae6` is recorded as verified by
version `0.42.424202612290429` (the unconditional `List.TFAE` theorem, no hypotheses).
Counts are generated, statuses are derived, and the part the guard cannot check — whether the
recorded statement is the one meant — is written on the contract.

## What H_bridge is

`H_bridge` is a named hypothesis, not an axiom: `∀ s : ℂ, NontrivialZero s → 0 ≤ Departure s`,
where `Departure s = s.re − 1 / 2` and `Wobble s = |Departure s|`. In essence it is a **one-sided
sign** (a left barrier): no nontrivial zero of ζ lies strictly left of `Re = 1 / 2`. In 42i's
charge language it is the folded-charge agreement at a displaced zero — the two sides of the
reflection `s ↦ 1 − s` must not disagree about which side a zero is on. It is discharged in
`lean-42i` by the witness bridge (`witness_h_bridge`), via the proved equivalence with upstream
`RiemannZetaZerosOnLine`.

One side suffices because mirror closure of the nontrivial zeros (`H_zero_symmetry`, from the
functional equation) is already checked: ruling out the left side pins every zero to the critical
line, so `H_bridge` forces zero wobble and RH. The equivalence web is proved in `lean-42i` —
`H_bridge ↔ H_pos ↔ RhStatement`, and `(∀ n, 0 ≤ (liCoeffPair n).re) ↔ RhStatement` — while
failure of `H_bridge` is equivalent to a left-charged nontrivial zero and to some Li coefficient
with negative real part. `riemann_invariance_42i` takes `h_bridge : H_bridge` explicitly; no side
of the equivalence is asserted.

## What a version is

A **record** (`versions/<id>.json`) and a **receipt** (`receipts/<id>.json`):

- the record pins the brief snapshot, the proof repository, its commit, the file, the Lean
  toolchain, the mathlib commit, the theorem name and the exact statement text;
- the receipt is the candidate that `add-version` accepted: build result, `sorry` count, axioms,
  run URL, command and timestamp;
- the record stores the receipt's SHA-256 and a fingerprint over the whole record, so neither can
  change silently.

A version is **verified** only when the build passes, `sorry_count` is 0, every axiom is in
`propext` / `Classical.choice` / `Quot.sound`, the theorem carries no open hypotheses, and the
receipt and record agree. A **conditional** version is the same machine check with the theorem
taking named hypotheses (`H_pos`, `H_cal`); it proves the conditional statement, not the target.
A **retracted** version stays for history with a reason.

## Tracks

Every version passes the same checks and may carry a `track` field; records without one default to
`analytic-verified`. The headline verified count and the proved-target tally include only that
primary track. `negative-control` holds checked scope-boundary proofs, refuted lifts and obstructed
definitions; `correspondence` holds cross-domain structural matches, each labelled with what matches
and what breaks. `ledger.json` exposes both the per-version `track` and a `counts.tracks` breakdown,
and the history table filters on it.

Selected `exp/*` routes ported from `lean-42i-lab`:

- `analytic-verified` — `bridge-argument`, `full-argument`, `assembly`, `converse-shape`,
  `axiom-vs-hypothesis`, `anti-converse`, `bridge-selector`, `bridge-decomposition`,
  `bridge-iff-rh`, `upstream-interface`.
- `negative-control` — `pnt-checkpoint`, `two-places`, `rotated-frame`, `frame-paradox`,
  `folded-carrier`, `readings-map`, `ordinal-charge`, `log-derivative`.
- `correspondence` — `time-arrow`, `half-turn-falsifier`, `zero-types`, `duality-vacua`,
  `level-repulsion`.

## Add a version

The proof repository's CI produces a candidate receipt. It has the record's fields minus the
fingerprint and the receipt hash:

```sh
node scripts/add-version.mjs path/to/receipt.json
npm run build
```

The script computes the spec and statement hashes, refuses to overwrite an existing version,
writes both files, and validates the result. A failed validation deletes both. `--dry-run`
validates without writing.

## Build

```sh
npm run build    # renders dist/, then the guard
npm run verify   # the guard alone, against an existing dist/
```

No dependencies. Node 22 or newer. The guard is the gate: it recomputes every hash, checks the
record/receipt agreement, enforces the status rules, proves every internal link resolves, and
refuses a placeholder, a local path, a credential, or an empty state that contradicts the ledger.
The deploy runs the same command.

## Layout

| Path | What it is |
| --- | --- |
| `prompt.md` | the live brief (may change) |
| `specs/` | immutable brief snapshots, one per version lineage |
| `targets/` | the claims versions are measured against |
| `versions/` | immutable version records |
| `receipts/` | immutable build receipts, one per version |
| `scripts/` | the builder, the guard, the add-version tool, the schema |
| `src/styles.css` | the site's only stylesheet |
| `dist/` | generated; never edited, never committed |

## The rule

A version that cannot defend its receipt stops the deploy. A target is marked proved only when a
verified version carries no hypotheses and pins the target's statement hash; the site never marks
it by hand.

The coordinate this formal work starts from is
[A coordinate, not a proof](https://james-gibson.github.io/le.gume/docs/42i/), and the runnable
reading is [Pearl](https://james-gibson.github.io/le.gume/isotopes/pearl/).
