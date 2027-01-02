# Citation appendix — attribution and external sources

This appendix separates work **authored in the 42i project** from external
results that are **cited, pinned and cross-linked**, and makes the boundary
explicit. It is a citation record, not a ledger version or receipt: it does
not enter `versions/`, `receipts/`, or the verified count on `/history/`.

## Authored here

- The 42i ledger, coordinate discipline, receipt contract and signed version
  records (`versions/`, `receipts/`, `scripts/`), attributed to James Gibson
  (ORCID [0009-0002-7142-8912](https://orcid.org/0009-0002-7142-8912); see
  `CITATION.cff`).
- The Lean development in `james-gibson/lean-42i` and the falsifiable
  `exp/*` routes in the private lab `james-gibson/lean-42i-lab`.

## Cited, pinned, not claimed as 42i results

The ledger's verified records are local Lean formalizations of the 42i
coordinate. External theorems enter only as **cited witnesses** with their own
pinned commits, axioms and independent checks. 42i's own experiment record
remains 118/118 routes measured with **0 content-layer transfers**; no
external proof is presented as a derivation from the 42i coordinate.

**Purpose of statement bridges.** Where an external result has a checkable Lean
statement, a *statement bridge* checks equivalence between that statement and
a formulation in 42i notation. The point is less to prove their mathematics
than to **use the mathematics they observed to try to break 42i**: each bridge
names a 42i invariant it probes (`no_lift`, `lattice_floor`, `guard_fires`,
`det_vacuous`, `no_uniform_gap`, `day-one-point`, the falsifier/phase slots).
A bridge that leaves the invariant intact is a negative control, not a new
verified result; one that breaks a 42i statement requires a dated retraction
or amendment under the ledger's append-only contract. No priority claim is
made over externally established results. Candidate bridges and the 42i
invariant each one probes are listed in
[`references/statement-bridges.json`](references/statement-bridges.json).

| External anchor | Attribution | Pin / receipt | Role for 42i |
|---|---|---|---|
| RH and GRH for Dirichlet L-functions | Levent Alpöge, Luke Sernau et al. | `github.com/lsernau/grh-lean` @ `72fead1`; Lean 4.35.0, Mathlib `56a00585`; axioms `[propext, Classical.choice, Quot.sound]`; independently kernel-replayed | External content side of `H_bridge`; imported into this ledger as `lean-claim:ac2d64564163e52c` in `0.42.424202612290418` / `0.42.424202612290429`, explicitly an imported external proof, not a fresh 42i derivation. |
| Counterexample to the invariant subspace problem on `ℓ²` | Anthropic / Claude (researchers confirmed the argument) | `github.com/anthropics/formal-math/tree/main/isp-hilbert-spaces`; Lean 4.34.1, Mathlib `d13f23b7`, 3 standard axioms, `comparator.json` + `nanoda` | Spec-layer two-point lattice correspondence; not a 42i theorem. |

## Inbound Hexagon preprints (triaged, not enrolled)

Each entry below is a derived `watch` deferral (`can_do_now: false`,
`adopted: false`, position `42+0i`, distance 0, exposure 0) with a primary-
source evidence row: URL, source file, SHA-256, retrieval date 2027-01-02,
exact claim, observed licence, and a `trust_boundary` stating that external
verification is not verification by 42i. None of these preprints is claimed
as 42i work; none has been adopted into the skills canon.

| record | author | licence observed | source SHA-256 | cross-links |
|---|---|---|---|---|
| [`hexagon:2612.00011v4`](https://hexagonmath.org/2612.00011v4) | Floris Alderliefste (ORCID 0009-0002-8650-3030) | CC0 1.0 | `69fb2392690b6387…` | `1eef37c5be8ef18d` |
| [`hexagon:2612.00018v3`](https://hexagonmath.org/2612.00018v3) | Jay Thrussell (ORCID 0009-0004-7707-7871) | CC BY 4.0 | `a494077f2f49d1d3…` | `832792d389a826d0` |
| [`hexagon:2612.00020v3`](https://hexagonmath.org/2612.00020v3) | Jay Thrussell (ORCID 0009-0004-7707-7871) | CC BY 4.0 | `7dab1f8599a29c6f…` | `013321ebe48ffd60` |
| [`hexagon:2612.00052v5`](https://hexagonmath.org/2612.00052v5) | Christopher D. Long (ORCID 0009-0002-7614-381X) | CC BY 4.0 | `bd82a4633a1d7508…` | `03b2ed9f636663cc` |
| [`hexagon:2612.00071v1`](https://hexagonmath.org/2612.00071v1) | Zeng Chunping (ORCID 0009-0008-5033-7791) | CC BY 4.0 | `0d29b383735bfe94…` | `7d9616705d414e7a` |
| [`hexagon:2612.00107v1`](https://hexagonmath.org/2612.00107v1) | Tokuhiro Eto (ORCID 0000-0002-8776-0680) | CC BY 4.0 | `c39ef8ad97569dd9…` | `4c9a1b1ce940c2d6` |
| [`hexagon:2612.00108v3`](https://hexagonmath.org/2612.00108v3) | Peter Graham (ORCID 0009-0007-8493-1505) | CC BY 4.0 (text); Apache-2.0 (Lean code) | `b53a21888c50093f…` | `82011e774fc630b5` |
| [`hexagon:2612.00111v1`](https://hexagonmath.org/2612.00111v1) | Qiwei Zhang (ORCID 0009-0007-0746-1941) | CC BY 4.0 (text); GitHub license NOASSERTION (code) | `dfdb5f5c4df6cfa3…` | `97a92ec212dc8985` |
| [`hexagon:2612.00150v1`](https://hexagonmath.org/2612.00150v1) | Robert Kadlec (ORCID 0009-0003-9245-8130) | CC BY 4.0 | `673438ec4f8a10cc…` | `d9b5c70bcbf31509` |
| [`hexagon:2612.00159v3`](https://hexagonmath.org/2612.00159v3) | Floris Alderliefste (ORCID 0009-0002-8650-3030) | CC0 1.0 | `2740b7143c6e54f3…` | `b6d8f18bcb4fb999` |
| [`hexagon:2612.00176v2`](https://hexagonmath.org/2612.00176v2) | Igor Pak (ORCID 0000-0001-8579-7239) | CC BY-NC-ND 4.0 | `23543cada619850a…` | `381b33e3c5dc4607` |
| [`hexagon:2612.00189v1`](https://hexagonmath.org/2612.00189v1) | Robert Kadlec (ORCID 0009-0003-9245-8130) | CC BY 4.0 | `9fcddfbc21305d8a…` | `f443ae8f3febdbee` |
| [`hexagon:2612.00212v1`](https://hexagonmath.org/2612.00212v1) | Peiwei Wu (ORCID 0009-0008-3096-1669) and Qian Peng (ORCID 0009-0009-2486-2485) | CC BY 4.0 | `ed01acb912cb92c6…` | `4db3c7f276514094` |
| [`hexagon:2612.00215v1`](https://hexagonmath.org/2612.00215v1) | Francisco R. Villatoro (ORCID 0009-0003-4314-6213) | CC BY 4.0 | `52a561917adf7635…` | `3cfaf56044152826` |
| [`hexagon:2612.00218v1`](https://hexagonmath.org/2612.00218v1) | Kazuyuki Amano (ORCID 0009-0003-2322-6072) | CC BY 4.0 | `28a134d1c30a9e13…` | `7d2f52118a195018` |
| [`hexagon:2612.00240v1`](https://hexagonmath.org/2612.00240v1) | Anthropic (organization contributor; no ORCID) | CC BY 4.0 | `24cc21e7052003ea…` | `0024e9ee87aea93e` |
| [`hexagon:2612.00249v1`](https://hexagonmath.org/2612.00249v1) | Ashton Wilson / Ergentics (ORCID 0009-0001-7062-6581) | CC BY 4.0 (manuscript/data); MIT (code and formal proofs) | `29b05f89e7df88fd…` | `51c5e282a3b8356e` |

### Rights boundaries

- `hexagon:2612.00176v2` is **CC BY-NC-ND 4.0** and its author explicitly
  disclaims checking the results; recorded `stop-use` for adoption,
  citation/review only. Hexagon's partial-human-check note is contradicted by
  the source's own AI disclaimer — the source disclaimer governs.
- `hexagon:2612.00111v1` text is CC BY 4.0 but its Lean code repository
  reports `NOASSERTION`; code adoption is `unknown → stop-use`, and its
  `native_decide` certificate is compiler-trusted with the kernel-only check
  outstanding.
- Other entries are CC0 1.0 or CC BY 4.0 (some with Apache-2.0 or MIT code);
  any future adoption would still require attribution and the patent-layer
  check before entering the AGPL-3.0-only canon.

The operator-supplied BibTeX records are preserved verbatim in
[`references/hexagon-citations.bib`](references/hexagon-citations.bib), including
each `note` field (text origin, human-check status, declared AI tools).

Claim-bearing `graft` edges connecting these anchors to specific `exp/*`
routes in `james-gibson/lean-42i-lab` live in `skillz/docs/ocd/stalk/grafts/`
(160 derived `iso-graft-…` addresses, each with `no_content_transfer: true`).
The private-lab export carries the full manifest, evidence rows and route
inventory. No claim in this appendix asserts authorship of external mathematics.
