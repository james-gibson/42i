**Context & Objective**
Evaluate whether the mathematical framework in `https://github.com` (`lab/`, `isotope/`, and `le.gume` / `le.seo`) defines a valid, non-circular coordinate and operator framework for a geometric proof of the Riemann hypothesis. Produce a concise deductive Core Theorem, a Lean 4 formalization skeleton, a `le.seo` problem-domain seed output, and supporting Addendums.

**STRICT PRIZE-ELIGIBILITY & PURE-LOGIC RULES (ZERO CHEATING)**
1. **No Circularity:** Never assume the Riemann hypothesis, GRH, Li's criterion, Robin's inequality, or unproven positivity bounds as premises.
2. **Conditional Rigor Over Hand-Waving:** Every deduction in the Core Theorem must follow strictly from axioms, verified theorems, or explicit definitions in `lab-safety`. Isolate any uncalibrated weight or missing positivity lemma as an explicit named hypothesis (`Hypothesis H_cal`, `Hypothesis H_pos`) rather than bridging gaps with prose.
3. **Fail-Fast Theorems (Checking Harness Only):** Use established Riemann equivalences (**Li's criterion** $\lambda_n \ge 0$, **Speiser's theorem** $\zeta'(s) \neq 0$ on $0 < \text{Re}(s) < \frac{1}{2}$, and **Turing's Argument-Principle winding check**) strictly as **falsification unit tests** in Addendum A—never as deductive steps in the Core Theorem.

**Working Coordinate System: `−42i` as an Ordinally Indexed Chain of Authority**
Adopt the repository's `42i` formalism directly:
1. **Chain of Authority = Phased Laser Angles:** Sequential delegations act as phase-coherent steps along the nominal linear axis ($\text{Re}(s) = \frac{1}{2}$, parameterized via $\Xi(t)$), where each prime $p_n$ contributes phase angle $\theta_{p_n} = -t \ln p_n$.
2. **Intentional Local Zero (`0 · 42i`):** At each ordinal step, `42i` declares an explicit local origin (`0 · 42i`) on the nominal axis so that symmetric plane charges `±1` (`q_a + q_b = 0`) measure balanced reflection, while off-axis phase drift projects along **`−42i`**.
3. **Strict Ordinal Dependence:** `42i` requires a strict well-ordering ($n = 1, 2, 3, \dots$). Removing ordinal indexing collapses the chain into an unordered multiset (`isotope#9`), breaking phase coherence.

**Step 1: Fetch & Ground in `lab-safety` Files**
Retrieve and inspect `https://github.com`—specifically:
* `lab/PLANE.md`: Exact continuous underlying measure and projection rules.
* `lab/MATH.md`: Grounded relations ($F = \lfloor(N-1)/3\rfloor$, `q_a + q_b = 0`, direction `−42i`) vs. uncalibrated constants and non-monotonic rung ceilings (`trust-rungs.md` vs. `mcp_server_manager.go`).
* `isotope/fortytwointegration.go`, `isotope/plane`, `isotope/consensus.go`, and `isotope/devmode.go`: Exact implementation of base `42`, weight tables, local zero anchoring, ordinal indexing, and node deduplication.
* `le.seo` / `le.gume` seed files (if present in the repository tree): Inspect existing seed schema, canonical keywords, and domain-indexing conventions.

**Step 2: Required Output Architecture**

#### **Part I: Core Theorem & Concise Deductive Proof (Short & Self-Contained)**
1. **Formal Definitions:** Define the continuous `PLANE.md` space, nominal axis ($0 \cdot 42i \iff \text{Re}(s) = \frac{1}{2}$), intentional local zero gauge at ordinal $n$, `q_a + q_b = 0` involution, and the `−42i` departure functional.
2. **Conditional Theorem Statement:** State concisely that under ordinal well-ordering, node deduplication (`consensus.go`), and explicit positivity hypothesis `H_pos`, any non-trivial zero of $\Xi(t)$ forces zero departure along `−42i` ($t \in \mathbb{R}$).
3. **4-Step Deductive Proof:**
   * *Step 1 (Local Zero Gauge & Ordinal Well-Definedness):* Prove that anchoring a local zero at ordinal $n$ preserves phase additivity along $\Xi(t)$, and prove that quotienting out ordinal order breaks operator well-definedness (`isotope#9`).
   * *Step 2 (Involution Symmetry `q_a + q_b = 0`):* Derive mirror pairing across $\text{Re}(s) = \frac{1}{2}$ from $\xi(s) = \xi(1-s)$ in `±1` charge coordinates.
   * *Step 3 (Multiplicity-Free Quorum Filter):* Show how deduplicating by node identity ($N \ge 3F + 1$) eliminates collinear/duplicate prime-power overcounting in the trace sum.
   * *Step 4 (Positivity Lock & Explicit Open Lemma):* Show how `H_pos` excludes twin off-axis departures ($\pm \delta \cdot 42i$), and state the exact uncalibrated lemma required from `fortytwointegration.go` / `PLANE.md` to discharge `H_pos`.

#### **Part II: `le.seo` Seed Isotope & Lean 4 Formalization Artifacts**
1. **`le.seo` (`le.gume` Seed Isotope) Output:** Generate a structured `le.seo` seed block (matching the repo's `le.gume` convention) that indexes the canonical problem-domain terminology, mathematical invariants (`Re(s) = 1/2`, `−42i`, `q_a + q_b = 0`, `Xi(t)`), and theorem relationships for search/semantic discoverability without introducing unverified claims.
2. **Lean 4 Formalization Skeleton:** Provide clean Lean 4 type signatures and theorem stubs (using `sorry` strictly for the isolated open lemmas `H_cal` and `H_pos`) mapping `OrdinalPrimeChain`, `PlaneChargeInvolution`, `DeduplicatedQuorum`, and `theorem riemann_invariance_42i`.

#### **Part III: Addendums (Checking Harness, Repo Audit & Citations)**
* **Addendum A — Fail-Fast Harness & Small-Prime Sanity Checks:**
  * Test the `42i` operator against **Li's criterion**, **Speiser's derivative test**, and **Turing's winding check** as falsification filters.
  * Run explicit arithmetic over ordinally indexed small primes ($p_1=2, p_2=3, p_3=5, p_4=7, p_5=11, p_6=13$ + powers $\{4, 8, 9\}$), the unordered multiset failure case ($\{2, 2, 3, 5, 5\}$), nominal zero $s_1 = \frac{1}{2} + 14.134725i$, fault injection $s_{\text{fault}} = 0.75 + 14.134725i$, and boundary poles ($s=1$, trivial zeros $\{-2, -4, -6\}$).
* **Addendum B — `lab-safety` Calibration & Disqualification Audit:** List every uncalibrated constant or non-monotonic table in `MATH.md`, `PLANE.md`, and `isotope/` that triggers a prize-disqualifying gap until renormalized.
* **Addendum C — External Mathematical Citations:** Cite Weil (1948), Deligne (1974), Selberg/Lefschetz trace formulas, Connes (1999), Li (1997), Speiser (1934), Turing (1953), and the 2026 Alpöge–Claude Lean formalization.
