# Safety Data Sheet — Lean 42i experiment build surface

> **`lean-42i-build`** · command-line surface, no listener ·
> toolchain `leanprover/lean4:v4.36.0` · Mathlib `fc4f59e577feb1a4956671bc04ac18aaaf8cd842` ·
> owner repos `github.com/james-gibson/lean-42i` and `github.com/james-gibson/lean-42i-lab`
>
> Executable scenarios: [features/lean-42i-build-surface.feature](features/lean-42i-build-surface.feature) ·
> Sheet rev 1 · the pins and artifact roots are **enforced** by the toolchain file and Lake;
> the deployment topology is **declared**

This is the surface an experiment version is deployed on: the local Lean build of the two
experiment repositories. It is the first sheet here for a surface that is not an MCP server
(§16) — it has no tools, no transport and no listener. What it exposes is the ability to run
the Lean elaborator and write artifacts into a checkout.

## What it is trying to do

- Turn one pinned experiment checkout into one checked Lean build: every module compiled
  against the pinned toolchain and the pinned Mathlib.
- Produce a receipt for an accepted version: the build passed, the `sorry` count is zero,
  every axiom is within the standard three, the statement hash matches.
- Keep the record honest across versions: the ledger records what passed, and nothing is
  promoted because a branch says so.
- Fail closed: an unpinned toolchain, a stale manifest or a failed module produces no receipt.

## 42i scope

**What it should try to prove.**

- 42i's own checked components: the claim plane, status multiplication, rotation and
  quadrature identities, the wobble margin, the mirror/tumble identities, the
  amplitude/phase signature.
- Equivalences, so an assumption is priced: `H_bridge ↔ H_pos ↔ Klein-tumble fixed ↔ RHForm`.
- Negative results and counterexamples: a wrong universal claim is a 42i result too (the
  zero-wobble counterexample is one).
- Conditional interfaces: a theorem with named hypotheses, clearly labelled as such.

**What it should not.**

- Claim the target `riemann-invariance-42i` proved.
- Present a conditional, a stub or a shim as a version of the target.
- Introduce a custom axiom, a `sorry`, `native_decide`, or an unlisted hypothesis to close a goal.
- Change a target's statement so a proof matches it.
- Promote a version by hand, or mark a target proved because a branch says so.
- Author an SDS or classify a product; that is the surface owner's, not the build's.

**When it proves something, why it counts.** Only a receipt makes a version:

1. the pinned build passes;
2. `sorry_count` is 0;
3. every axiom is within `propext`, `Classical.choice`, `Quot.sound`;
4. the theorem statement hashes to the pinned value;
5. the receipt and the record agree (the fingerprint).

A target is marked proved only when a verified version carries no hypotheses and pins the
target's hash. **Conditional ≠ verified; a checked component ≠ a target proof.** A proof is
accepted because of the receipt, never because of the branch that produced it.

## §1 Identification

| field | value |
| --- | --- |
| surface id | `lean-42i-build` |
| owner repos | `github.com/james-gibson/lean-42i`, `github.com/james-gibson/lean-42i-lab` |
| entry points | `lake build`, `lake env lean <file>`, `bash scripts/check-*.sh`, `node scripts/receipt.mjs` |
| transport | none; command-line only, no JSON-RPC, no listening socket |
| toolchain | `leanprover/lean4:v4.36.0` (`lean-toolchain`) |
| dependency pin | Mathlib `fc4f59e…` (`lakefile.toml`), recorded in `lake-manifest.json` |
| access | a local shell on the node that builds; witness runners are jack and macOS (x-lean §9) |
| storage | `.lake/build` (artifacts), `.lake/packages` (dependency sources), `receipts/` (records) |

## §2 Hazard identification

Classes present: **`R`, `W`, `X`, `E`**. No `H`.

| class | where |
| --- | --- |
| `R` | reading sources, `lake-manifest.json`, `.lake/packages` |
| `W` | `lake build` writes `.lake/build`; `scripts/receipt.mjs` writes `receipts/` |
| `X` | every `lake env lean` runs the elaborator on repository source |
| `E` | `lake build` fetches missing dependencies from their remotes |
| `H` | none |

The `X` reach is real: Lean elaboration executes `elab` macros and `#eval` commands in the
source, with the invoking user's permissions. The `E` reach is Lake's dependency fetch, and it
is the only network path the build scripts open.

### The Lean trusted core

What makes this surface Lean-specific is where trust sits:

| layer | trust | hazard |
| --- | --- | --- |
| kernel | every proof term is checked | the only trusted checker; an imported olean is accepted on its word |
| elaborator | runs code | `#eval`, `elab`, macros execute with the caller's authority (`X`) |
| axioms | recorded per theorem | `sorryAx`, `native_decide` (`Lean.ofReduceBool`), custom `axiom`, imported axioms |
| unsafe code | bypasses the kernel | `unsafe`, `partial`, `@[implemented_by]`, `@[extern]` (FFI) |
| oleans | binary, toolchain-addressed | importing one trusts its bytes and the toolchain that made them |
| dependency fetch | remote bytes | Lake clone and `lake exe cache get` bring in code nobody reviewed (`E`) |

The axiom audit is the control: `#print axioms` on every target, `sorry_count = 0`, and an
allowlist of `propext`, `Classical.choice`, `Quot.sound`. The `Check*.lean` files in
`lean-42i` are that audit.

## §3 Composition

The inventory is the command set, not a tool list. A command that is not listed is not part
of the declared surface.

| # | command | class | inputs that matter | touches |
| --- | --- | --- | --- | --- |
| 1 | `lake build` | `R`/`W`/`X`/`E` | targets, manifest, toolchain | `.lake/build`, `.lake/packages` |
| 2 | `lake env lean <file>` | `R`/`X` | one source file, imports | `.lake/build` |
| 3 | `bash scripts/check-*.sh` | `R`/`X` | the checked module | `.lake/build` |
| 4 | `node scripts/receipt.mjs` | `R`/`W` | build result, statement | `receipts/` |
| 5 | `git` | `R`/`W` | branch, commit | the checkout |

## §4 First-aid measures

| symptom | meaning | recovery |
| --- | --- | --- |
| toolchain mismatch | `.lake` was built with another Lean | remove `.lake/build`; rebuild with the pinned toolchain |
| missing olean | a dependency is not materialised | run `lake build` (fetch + build the closure) |
| stale manifest | `lake-manifest.json` disagrees with `.lake/packages` | rebuild; do not hand-edit the manifest |
| build error | Lean refused the source | read diagnostics; no receipt is written |
| out of memory | a large closure | lower concurrency (`-j`), or farm the module |
| disk full | `.lake` grew | delete `.lake/build`; the sources and receipts remain |

## §5 Fire-fighting measures

| control | value | status |
| --- | --- | --- |
| toolchain | pinned by `lean-toolchain` | enforced |
| dependency pin | `lakefile.toml` + `lake-manifest.json` | enforced by Lake |
| listener | none | enforced by there being no server |
| source origin | the repository, reviewed by git | declared |
| concurrency | `lake -j <n>` | operator choice |
| axiom allowlist | `propext`, `Classical.choice`, `Quot.sound` | enforced by the Check files |
| `sorry` count | 0 | enforced by the receipt |
| cache download | `lake exe cache get` is egress and imported trust | operator choice |
| kill switch | stop the process; `.lake` is scratch | enforced by the filesystem layout |
| disk | `.lake` is disposable | enforced by `.gitignore` |

## §6 Accidental-release measures

Compiling is executing (§2). Containment:

- the source is the repository's own code, admitted by review, not by a caller;
- the process runs as the invoking user, with that user's filesystem reach;
- the only network path is Lake's fetch of pinned packages;
- artifacts are written under the checkout, never outside it by a build script.

Status: **declared**. There is no sandbox beyond the user account; the build is trusted
because the source is reviewed, not because it is confined.

## §7 Handling and storage

- **Artifact:** an olean addressed by content hash under `.lake/build`.
- **Dependency source:** a checkout under `.lake/packages`, pinned by the manifest.
- **Receipt:** an immutable record under `receipts/`, one per accepted version.
- **Disposal boundary:** `.lake` is scratch; receipts are records.

## §8 Exposure controls

| rung | may reach |
| --- | --- |
| 0+ | a local shell on the building node |
| off-host | through jack as the jump host, never direct dmz SSH |
| public | not declared; there is no listener to expose |

A build is a local action. A non-loopback exposure would require a server, and this surface
has none.

## §9 Physical and chemical properties

| property | value |
| --- | --- |
| determinism | pinned by toolchain + manifest; reordering of `-j` does not change oleans |
| parallelism | one Lean process per job |
| footprint | the dependency closure plus `.lake/build`, commonly gigabytes |
| persistence | oleans are durable; the process is stateless |
| ordering | a module builds only after its imports |

## §10 Stability and reactivity

| condition | behaviour |
| --- | --- |
| toolchain change | every olean is invalid; full rebuild |
| Mathlib pin change | every dependant olean is invalid; full rebuild |
| `.lake` deletion | sources and receipts survive; rebuild reproduces |
| experiment branch switch | different source, same pins; rebuild the changed modules |
| interrupted build | oleans are written only when complete; restart resumes |

## §11 Toxicological information

**`lake env lean` (`X`).** Runs the elaborator on one file. Its reach is the elaborator's:
it can execute `elab` macros and `#eval` commands in the file, read the import closure, and
write oleans under `.lake/build`.

**`lake build` (`E`).** Fetches each missing package from the remote named in the manifest.
No credential is read by the scripts; the fetch uses the local git configuration.

**`scripts/receipt.mjs` (`W`).** Writes under `receipts/` only.

**The axiom audit (`R`).** `#print axioms` on a target reports every axiom its proof term reaches: `sorryAx` for an admitted step, `Lean.ofReduceBool` for `native_decide`, and any custom or imported `axiom` by name. The standard three are the allowlist; anything else is a finding.

**Imported oleans (`R`/trust).** An olean is binary and toolchain-addressed. Importing it trusts its bytes; the manifest hash is the only evidence of what they contain, and the source is not re-checked.

## §12 Ecological information

No telemetry and no analytics. The dependency fetch is the only egress and happens once per
missing package. Builds leave `.lake` behind, which is the operator's to delete.

## §13 Disposal considerations

`rm -rf .lake/build` returns the workspace to sources plus receipts. Deleting a receipt is a
record decision, not a cleanup: receipts are immutable history.

## §14 Transport information

| field | value |
| --- | --- |
| listener | none |
| artifacts | moved by git or by `scp` through jack |
| discovery | none |
| packaging | a checkout plus a pinned toolchain |

## §15 Regulatory information

Governed by the lab-safety gate and the 42i/isotope vocabulary. A witness is not a claim; a
claim is not a proof of the global ordinal.

**Bob's stable requirement**

| field | value |
| --- | --- |
| statement | An experiment version is deployed only through a declared surface: the build pins its toolchain and dependencies, its artifacts stay inside the checkout, and its receipt records the result. |
| scope | The local build of `lean-42i` and `lean-42i-lab`, one version per checkout. |
| invariant | No receipt is written for a build that did not pass; no olean is accepted from a toolchain other than the pinned one. |
| verifier | `lake build` plus `scripts/receipt.mjs`; witness production is `x-lean`'s verifier. |
| regulatory source | lab-safety MCP surface rules extended to the build surface; 42i witness/claim distinction; the 42i ledger contract. |
| permission class | standard on a local shell; elevated for an off-host build or a non-pinned toolchain. |
| le.stalk edge | `lean-42i-build -> witness -> claim -> 42i-ledger`. |
| isotope address | `MGB1E4C3BfzybVh8JuZZOP4dlfyEhMhtQTGS4vL1cRo` for the linked feature, at this revision. |

## §16 Other information

**Declared vs actual.** The pins, the absence of a listener and the artifact roots are
enforced by the toolchain file, Lake and the filesystem layout. The deployment topology and
the trust in reviewed source are declared.

**Finding — this sheet is not an MCP surface.** The lab-safety sheets README says one sheet
per MCP surface; this one declares a command-line build surface with no tools and no
transport. The pattern still fits (§1–§16 of hazard information), and the sheet now lives in
the 42i repository, next to the build it declares, rather than in the MCP sheet set.

**Finding — witness production is x-lean's job.** When an experiment's output is a witness,
the producing surface is the x-lean runner, already declared (`x-lean.md`, rev 1). This sheet
covers the local build that precedes it; the two should be read together.

**Finding — the experiment record lives elsewhere.** The claim sheet for the lab's routes is
exported into local-time (`history:lean_42i_lab:2026`, PR #308). That is the record of what the
experiments concluded; this sheet is the declaration of how they run.

**Finding — the sheet lives in 42i, the policy in lab-safety.** This follows lab-safety's SDS
pattern but is owned by the 42i effort, because the surface is the 42i build. lab-safety
remains the policy owner; the declaration travels with the thing declared.

## Failure modes

`expected` means it is known to happen and is detected or prevented here; `presumed` means it
is assumed but not enforced on this surface.

| mode | status | detection | containment |
| --- | --- | --- | --- |
| local `.lake` built with another Lean | expected | the build refuses or errors | delete `.lake/build`, rebuild with the pin |
| Mathlib pin drift | expected | manifest check plus rebuild | full rebuild |
| dependency remote unavailable or changed | expected | Lake error | restore from the manifest; never vendor by hand |
| experiment source runs IO at elaboration (`#eval`, `elab`) | presumed | review only; no runtime signal | reviewed branches only; no sandbox |
| resource exhaustion (memory, disk) | expected | OOM / no space | lower `-j`, delete `.lake` |
| `sorryAx` in a target | presumed absent | axiom audit | refuse the version |
| `native_decide` | presumed absent | axiom audit (`Lean.ofReduceBool`) | refuse unless the trust is declared |
| a custom or imported axiom | presumed absent | axiom audit | refuse |
| a foreign olean from cache | presumed | hash pinning | rebuild from source |
| nondeterminism between nodes | presumed absent | differing olean hashes | pinned toolchain plus the platform note |
| a receipt for a failed build | presumed absent | the receipt guard | the script writes only on success |
| a stale version promoted | presumed absent | the ledger guard | statement hash plus receipt fingerprint |

The two `presumed absent` rows are the ones to test first: a receipt written on failure or a
promotion without a matching hash is exactly the failure the ledger exists to prevent.

## Experiment risks

The experiment branches are the caller-supplied code. Their risks are about what a route
*concludes*, not only what it runs:

| risk | example | status | control |
| --- | --- | --- | --- |
| a conditional route read as a proof | a route "proved from `H_bridge`" | presumed | the claim records the hypothesis; the ledger accepts no-hypothesis versions only |
| a stub or interface-only route deployed | a `stub` route | presumed | the route status in the claim sheet |
| an admitted step in a branch | `sorry` in an experiment | presumed | the axiom audit per target |
| `native_decide` in a branch | compiler-trust proofs | presumed | the axiom audit (`Lean.ofReduceBool`) |
| branch code executing at elaboration | unreviewed experiment source | presumed | reviewed branches only; no sandbox |
| a long-running closure | a full build on a small node | expected | timeout, farm the module to a witness runner |
| branch or sha drift after a claim | the branch moved | expected | pin `branch@sha`; regenerate the route index |
| an obstructed route retried as if new | a route whose natural definition is unavailable | presumed | the status is recorded, not re-derived |
| a decomposition with a missing part read as complete | a proof split into lemmas, one admitted | presumed | reassembly keeps `complete: false` until every part is proved |
| a shim standing in for a module | an interface compiled as `axiom`/`opaque` | presumed | a dependent built on a shim is hypothetical |
| a frontier mistaken for a closure | "the remaining goals are all X" | presumed | the target hash covers the whole statement, not the plan |

The decomposition rows are the sharpest: a proof is a **closure** (every part present and checked), while a plan is a **frontier** (parts missing). Reading one as the other is how a `sorry` survives review, and the reassembly's `complete` flag is the control that says which one you hold.

The line between the first four rows and the last four is the same as everywhere else on this
sheet: the expected rows are detected by build failure or by the pin, and the presumed rows are
caught only by the axiom audit and by reading the claim's hypotheses. A route that concludes a
target conditionally is a witness, not a claim.

These are recorded as findings without executable scenarios on this surface: the verifier that
would run them is the claim sheet and the `x-lean` witness path, not the local build.

Sheet rev 1, 2026-12-16.
