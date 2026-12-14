#!/usr/bin/env node
// The shadow contract — the duality/stakes landings as ledger invariants.
//
// These are 42i tests, not physics claims. Each check encodes an invariant the
// sightings exposed (skillz `docs/ocd/shadow/README.md`, 4–6): when a check fires,
// something in the LEDGER broke — not the world moving. When all pass, the ledger is
// intact and says nothing about Higgs, strings, or ζ. A green run is silence, not
// evidence; that boundary is the whole point of `exp/falsifier-vacuity`.
//
// `--self-test` proves the contract can fail: it mutates one invariant at a time and
// demands a catch. A checker without a self-test is a guard that never fires —
// the deterministic row: vacuous by construction.
//
// The figures read from the one canonical copy: skillz `docs/ocd/lattice.json`
// (`--lattice=<path>` or $SKILLZ_LATTICE). No private copies, per the lattice header.

import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const argPath = process.argv.find((a) => a.startsWith('--lattice='))?.slice(10)
const LATTICE = resolve(argPath ?? process.env.SKILLZ_LATTICE ??
  `${process.env.HOME}/skillz/docs/ocd/lattice.json`)

function gcd(a, b) {
  a = Math.abs(a); b = Math.abs(b)
  while (b) { [a, b] = [b, a % b] }
  return a
}

export function checkShadowContract(L) {
  const fails = []
  const push = (id, msg) => fails.push(`${id}: ${msg}`)

  const W = Object.values(L.weights ?? {})
  if (!W.length) {
    push('shape', 'no weights to measure — the table is not the table')
    return fails
  }

  // ── floor ────────────────────────────────────────────────────────────────
  // The lattice row of `exp/level-repulsion`: the gcd of the weight table is the
  // floor that keeps distinct distances ≥ 4 apart, which is what lets the raise
  // decide at all. A refitted or widened table collapses the floor: collisions
  // would then shadow silently instead of raising.
  let g = L.fallback_weight ?? 0
  for (const w of W) g = gcd(g, w)
  if (g !== 4) push('floor', `gcd(weights ∪ fallback) = ${g}, not 4 — the distance` +
    ' lattice has no floor of 4; the guard can no longer decide a collision')

  // ── collision ────────────────────────────────────────────────────────────
  // `guard_fires` must stay non-vacuous: the table must still admit collisions
  // (two families with equal weight, and a family sum equal to a single weight).
  // If collisions ever become impossible, the raise rule is a dead letter —
  // the determinism row: "law held" because nothing could cross.
  const seen = new Set(); let equalPair = false
  for (const w of W) { if (seen.has(w)) equalPair = true; seen.add(w) }
  const pairSum = W.some((a) => W.some((b) => b !== a && seen.has(a + b)))
  if (!equalPair || !pairSum) {
    push('collision', 'the table admits no witness pair — guard_fires is vacuous;' +
      ' a guard that cannot fire certifies nothing (exp/falsifier-vacuity:det_vacuous)')
  }

  // ── anchor-outside (SSB) ─────────────────────────────────────────────────
  // The anchor must stay OUTSIDE the lattice it measures: floor ∤ real. If the
  // weights ever generate the centre exactly, the anchor has become derivable —
  // a symmetric section appeared where none may exist (`no_symmetric_vacuum`,
  // exp/duality-vacua). The centre is declared and carried, never forced by the
  // failure arithmetic. (The involution forces its POSITION — `exp/half-forced`
  // — not its VALUE.)
  const real = Number(L.real ?? NaN)
  if (!Number.isInteger(real) || L.anchor !== '42+0i') {
    push('anchor-pinned', `anchor/real drifted: ${JSON.stringify(L.anchor)} / ${L.real}`)
  } else if (real % g === 0) {
    push('anchor-outside', `the floor ${g} divides the anchor ${real} — the centre became` +
      ' lattice-derivable: SSB silently flattened, the section smuggled in')
  }

  // ── bands ────────────────────────────────────────────────────────────────
  // The boundary_rule is the universe's own critical band (metastability:
  // `one_bit_flips`, exp/duality-vacua). The band constants must keep order
  // 0 < critical ≤ warning, thresholds strictly increasing and lattice-aligned
  // (multiples of the floor), or the verdict flips without a bit moving.
  const rungs = L.rungs ?? []
  for (let i = 1; i < rungs.length; i++) {
    if (!(rungs[i].max_distance > rungs[i - 1].max_distance)) {
      push('bands', `rungs ${rungs[i - 1].rung}→${rungs[i].rung} do not rise strictly`)
    }
    if (rungs[i].max_distance % g !== 0) {
      push('bands', `threshold ${rungs[i].max_distance} is off the distance lattice` +
        ` (mod ${g}) — every rung is permanently critical or permanently ok`)
    }
  }
  const nums = (L.boundary_rule?.rule ?? []).join(' ').match(/< (\d+)/g) ?? []
  const vals = nums.map((s) => Number(s.match(/\d+/)[0])).filter((v) => v > 0)
  const [crit, warn] = vals
  if (!(vals.length >= 2 && crit > 0 && crit <= warn && warn % g === 0 && crit % g === 0)) {
    push('bands', `boundary bands not ordered and lattice-aligned (got critical<${crit},` +
      ` warning<${warn}, floor ${g}) — the critical band cannot hold a measured case`)
  }

  // ── day-one-point ────────────────────────────────────────────────────────
  // Day one is a point, not a band: rung 0 has zero width ("no internal clock
  // before the first boundary"; `exp/pre-null` — the null exists before itself, so
  // there is no Day zero). A nonzero rung 0 gives the horizon duration: the floor
  // thickens and "nothing below" (`exp/paradox-direction`) stops meaning anything —
  // Day zero smuggled back in, exp/horizon-charge's grounding reversed.
  if ((rungs[0]?.max_distance ?? NaN) !== 0) {
    push('day-one-point', `rung 0 has width ${rungs[0]?.max_distance} — the horizon became` +
      ' a band; a floor with duration admits a Day zero, and nothing-below is dead')
  }

  // ── demote-clause ────────────────────────────────────────────────────────
  // The demotion text is the rung semantics verbatim (the descriptions-are-author's
  // rule, like the backtracks canon): capability is revoked, position survives.
  // Drift here means a demoted skill may read the sentence as still acting.
  const demote = L.boundary_rule?.on_demoted ?? ''
  if (!demote.includes('keeps its position and loses its capabilities') ||
      !demote.includes('does not keep acting')) {
    push('demote-clause', 'on_demoted drifted from the pinned wording — the rung ladder' +
      ' lost its semantics (position survives, capability does not; it does not act)')
  }

  // ── fallback-error ───────────────────────────────────────────────────────
  // An unknown family must be an ERROR, never a cheap pass — the vacuity guard:
  // a zero-price pass would make the always-green carrier look substantive
  // (exp/falsifier-vacuity:trace_blind_to_will).
  if (!/error/.test(L.fallback_policy ?? '')) {
    push('fallback-error', 'fallback_policy no longer says unknown family = error —' +
      ' an unpriced family would certify by silence')
  }

  // ── advisory-pinned ──────────────────────────────────────────────────────
  // The figures are hand-chosen, not fitted, and are outputs, not inputs. If the
  // advisory vanishes, someone has started FITTING weights to outcomes — the floor
  // would then be derived from the record it judges: the section, again.
  const adv = L.advisory ?? ''
  if (!adv.includes('hand-chosen, not fitted') || !adv.includes('outputs rather than inputs')) {
    push('advisory-pinned', 'the hand-chosen/outputs advisory drifted — fitting weights to' +
      ' outcomes is the symmetric section the contract forbids')
  }

  return fails
}

/** One mutation per check id: each must be caught by the id it targets. */
export function breakages() {
  return [
    ['floor', (C) => { C.weights['isotope-variation'] = 7 }],
    ['collision', (C) => { C.weights = { a: 4, b: 12, c: 28, d: 44, e: 68 } }],
    ['anchor-pinned', (C) => { C.anchor = '42+2i' }],
    ['anchor-outside', (C) => { C.weights = { a: 6, b: 10 }; C.fallback_weight = 2 }],
    ['bands', (C) => { C.rungs[2].max_distance = C.rungs[1].max_distance }],
    ['bands', (C) => { C.rungs[2].max_distance += 1 }],
    ['bands', (C) => { C.boundary_rule.rule = ['< 0 -> demoted', '< 40 and d > 0 -> critical',
      '< 20 and d > 0 -> warning'] }],
    ['day-one-point', (C) => { C.rungs[0].max_distance = 6 }],
    ['demote-clause', (C) => { C.boundary_rule.on_demoted = 'effective_tier falls to 0.' }],
    ['fallback-error', (C) => { C.fallback_policy = 'unknown family prices at 4.' }],
    ['advisory-pinned', (C) => { C.advisory = 'The weight table is fitted to outcomes.' }],
  ]
}

function load() {
  if (!existsSync(LATTICE)) {
    console.error(`no lattice, no verdict: ${LATTICE} not found (fail-closed)`)
    process.exit(2)
  }
  return JSON.parse(readFileSync(LATTICE, 'utf8'))
}

function selfTest() {
  const L = load()
  let ok = true
  const base = checkShadowContract(L)
  if (base.length) {
    console.error('self-test: the shipped lattice already fails the contract:')
    console.error(base.map((f) => `  ${f}`).join('\n'))
    ok = false
  } else {
    console.log('self-test: baseline passes (the shipped lattice satisfies the contract)')
  }
  for (const [id, mutate] of breakages()) {
    const C = structuredClone(L)
    mutate(C)
    const fails = checkShadowContract(C)
    if (fails.some((f) => f.startsWith(`${id}:`))) {
      console.log(`self-test: ${id.padEnd(16)} → caught`)
    } else {
      console.error(`self-test: ${id.padEnd(16)} → ESCAPED — the check is a dead guard`)
      ok = false
    }
  }
  process.exit(ok ? 0 : 1)
}

if (process.argv.includes('--self-test')) selfTest()
else {
  const fails = checkShadowContract(load())
  if (fails.length) {
    console.error(`shadow contract: ${fails.length} violation(s) in ${LATTICE}`)
    console.error(fails.map((f) => `  ${f}`).join('\n'))
    process.exit(1)
  }
  console.log('shadow contract: floor, collision, anchor, bands, day-one-point, demote,' +
    ' fallback, advisory — all intact. Silence is not evidence; the checks merely still can fail.')
}
