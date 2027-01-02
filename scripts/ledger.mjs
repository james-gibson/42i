import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

/**
 * The ledger's one source of truth.
 *
 * A version is a record plus a receipt. The record pins the inputs (spec,
 * proof repository, commit, toolchain, mathlib, theorem statement) and the
 * receipt is the evidence a build produced them. The guard can check that the
 * two agree and that every hash matches; it cannot run Lean, and it never
 * pretends to.
 */

export const SITE = {
  name: '42i',
  title: '42i — verified versions',
  tagline: 'A ledger of formal versions of the 42i proof effort.',
  description:
    'Formal versions of the 42i proof effort: pinned Lean commits, build receipts, zero sorry, and the standard axioms.',
  origin: 'https://james-gibson.github.io',
  base: '/42i/',
  repo: 'https://github.com/james-gibson/42i',
  coordinate: 'https://james-gibson.github.io/le.gume/docs/42i/',
  reading: 'https://james-gibson.github.io/le.gume/isotopes/pearl/',
}

/** Lean's three standard axioms. A version may use fewer; it may not add one. */
export const STANDARD_AXIOMS = ['Classical.choice', 'Quot.sound', 'propext']

export const STATUSES = ['verified', 'conditional', 'retracted']
export const TRACKS = ['analytic-verified', 'negative-control', 'correspondence']
export const DEFAULT_TRACK = 'analytic-verified'
/** Legacy records predate `track` and belong to the primary analytic track. */
export const trackOf = (version) => version.track ?? DEFAULT_TRACK
export const ID_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/

/**
 * The deploy version scheme, in force from `0.42.4242` onward: the patch
 * continues the published number `4242` with `0`, the two-digit year, month and
 * day (`YYMMDD`), and a time of day `hhmm` on a 42-minute clock - `hh` counts
 * 42-minute hours (00..34) and `mm` the minutes inside one (00..41). E.g.
 * `0.42.424202612212822` is 2026-12-21, 28 hours and 22 minutes after midnight
 * in 42-minute hours (19:58 UTC). The patch stays numeric and fixed-width, so
 * semver order is chronological order, and `ID_RE` still holds. Existing
 * versions are immutable and are not re-checked against it; only
 * `add-version` enforces it.
 */
export const VERSION_SCHEME_PREFIX = '0.42.4242'
export const VERSION_SCHEME_RE = /^0\.42\.42420(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/

/** Minutes in a 42-minute hour. */
export const HOUR_MINUTES = 42

/** A time of day in 42-minute hours: `hhmm` from minutes after midnight. */
export function fortyTwoClock(minutesOfDay) {
  if (!Number.isInteger(minutesOfDay) || minutesOfDay < 0 || minutesOfDay > 1439) {
    throw new Error(`fortyTwoClock: ${minutesOfDay} is not an integer in 0..1439`)
  }
  const hh = Math.floor(minutesOfDay / HOUR_MINUTES)
  const mm = minutesOfDay % HOUR_MINUTES
  return `${String(hh).padStart(2, '0')}${String(mm).padStart(2, '0')}`
}

/** The scheme id for a `YYYY-MM-DD` date and a `hhmm` 42-minute clock time. */
export function versionIdForDate(date, hhmm = '0000') {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date))
  if (!m) throw new Error(`versionIdForDate: ${date} is not YYYY-MM-DD`)
  const hm = /^(\d{2})(\d{2})$/.exec(String(hhmm))
  if (!hm || Number(hm[1]) > 34 || Number(hm[2]) > 41) {
    throw new Error(`versionIdForDate: ${hhmm} is not a 42-minute clock hhmm (hh 00..34, mm 00..41)`)
  }
  return `${VERSION_SCHEME_PREFIX}0${m[1].slice(2)}${m[2]}${m[3]}${hhmm}`
}

/** The scheme id for an instant (a `Date` or an ISO-8601 string), in UTC. */
export function versionIdForInstant(instant) {
  const d = instant instanceof Date ? instant : new Date(instant)
  if (Number.isNaN(d.getTime())) throw new Error(`versionIdForInstant: ${instant} is not an instant`)
  return versionIdForDate(d.toISOString().slice(0, 10),
    fortyTwoClock(d.getUTCHours() * 60 + d.getUTCMinutes()))
}

/**
 * Checks an id against the deploy scheme. When `date` is given (the record's
 * own `date`) the id must encode it; when `instant` is given (the record's
 * `checks.built_at`) the id must encode the same UTC date and 42-minute time.
 * Returns the errors.
 */
export function validateVersionScheme(id, date, instant) {
  const errors = []
  const m = typeof id === 'string' ? VERSION_SCHEME_RE.exec(id) : null
  if (!m) {
    errors.push(
      `id: must follow the deploy scheme ${VERSION_SCHEME_PREFIX}0<YYMMDD><hhmm> ` +
        `(42-minute hours, e.g. ${VERSION_SCHEME_PREFIX}026122100), got ${id}`,
    )
    return errors
  }
  const [, yy, mm, dd, hh, mi] = m
  const year = 2000 + Number(yy)
  const month = Number(mm)
  const day = Number(dd)
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth) {
    errors.push(`id: ${id} does not carry a real date (${yy}-${mm}-${dd})`)
  }
  if (Number(hh) > 34 || Number(mi) > 41) {
    errors.push(`id: ${id} is not a 42-minute clock time (hh 00..34, mm 00..41)`)
  }
  if (date !== undefined) {
    if (typeof date !== 'string' || !DATE_RE.test(date)) {
      errors.push('date: must be YYYY-MM-DD')
    } else if (id.slice(0, -4) !== versionIdForDate(date, '0000').slice(0, -4)) {
      errors.push(
        `id: ${id} does not match the record date ${date} ` +
          `(expected ${versionIdForDate(date, '0000').slice(0, -4)}<hhmm>)`,
      )
    }
  }
  if (instant !== undefined) {
    const d = instant instanceof Date ? instant : new Date(instant)
    if (Number.isNaN(d.getTime())) {
      errors.push('checks.built_at: must be an ISO-8601 timestamp')
    } else {
      const expected = versionIdForInstant(d)
      if (id !== expected) {
        errors.push(`id: ${id} does not match checks.built_at ${d.toISOString()} (expected ${expected})`)
      }
    }
  }
  return errors
}

export const COMMIT_RE = /^[0-9a-f]{40}$/
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
export const DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/

export function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

function sortValue(value) {
  if (Array.isArray(value)) return value.map(sortValue)
  if (value && typeof value === 'object') {
    const out = {}
    for (const key of Object.keys(value).sort()) out[key] = sortValue(value[key])
    return out
  }
  return value
}

/** Stable JSON: sorted keys, no whitespace. A fingerprint must not depend on formatting. */
export function canonicalJson(value) {
  return JSON.stringify(sortValue(value))
}

/** The version fingerprint covers everything except itself, the receipt hash included. */
export function fingerprint(record) {
  const core = structuredClone(record)
  delete core.fingerprint
  return sha256(Buffer.from(canonicalJson(core)))
}

/** The statement hash is over the exact text, CRLF-normalised, trimmed, final newline. */
export function statementHash(text) {
  return sha256(Buffer.from(`${String(text).replace(/\r\n/g, '\n').trim()}\n`))
}

export function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

export function listJson(dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => readJson(join(dir, name)))
}

export function loadTargets(root) {
  return listJson(join(root, 'targets'))
}

export function loadVersions(root) {
  return listJson(join(root, 'versions'))
}

export function compareSemver(a, b) {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] !== pb[i]) return pb[i] - pa[i]
  }
  return 0
}

export function targetStatus(target, versions) {
  // A version witnesses a target by pinning its statement, either as the
  // version's own theorem or as one entry of a receipt's `covers`. The
  // author-written `target` label is not the gate: the statement hash is.
  // A target that declares its Lean name is matched by name, never by hash:
  // a receipt's statement is `True`, so a hash match there would be vacuous.
  const named = typeof target.lean_name === 'string'
  const pins = (version) => {
    const theorem = version.theorem
    if (!theorem) return false
    if (named) {
      return (
        theorem.name === target.lean_name ||
        (theorem.covers ?? []).some((entry) => entry.name === target.lean_name)
      )
    }
    return (
      theorem.statement_sha256 === target.formal_sha256 ||
      (theorem.covers ?? []).some((entry) => entry.statement_sha256 === target.formal_sha256)
    )
  }
  const matched = versions.filter(pins)
  const proved = matched.find(
    (version) => version.status === 'verified' && version.hypotheses.length === 0,
  )
  if (proved) return { state: 'proved', by: [proved.id] }
  const conditional = matched.filter((version) => version.status === 'conditional')
  if (conditional.length) return { state: 'conditional', by: conditional.map((v) => v.id) }
  return { state: 'unproved', by: [] }
}

export function countsOf(versions, targets) {
  // Headline counts cover the primary analytic track only. Negative controls and
  // cross-domain correspondences are real receipts, kept in their own tracks so
  // they never inflate the headline verified count or the target tally.
  const primary = versions.filter((v) => trackOf(v) === DEFAULT_TRACK)
  return {
    verified: primary.filter((v) => v.status === 'verified').length,
    conditional: primary.filter((v) => v.status === 'conditional').length,
    retracted: primary.filter((v) => v.status === 'retracted').length,
    versions: versions.length,
    targets: targets.length,
    proved: targets.filter((t) => targetStatus(t, versions).state === 'proved').length,
    tracks: Object.fromEntries(
      TRACKS.map((track) => [track, versions.filter((v) => trackOf(v) === track).length]),
    ),
  }
}

function isHttps(value) {
  if (typeof value !== 'string') return false
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

function isRelativeFile(value) {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    !value.startsWith('/') &&
    !value.includes('..') &&
    !value.includes('\\')
  )
}

function scanStrings(value, path = '', errors = []) {
  const findings = [
    [/\/Users\/[A-Za-z0-9._-]+/, 'an absolute macOS home path'],
    [/\/home\/[A-Za-z0-9._-]+/, 'an absolute Linux home path'],
    [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'],
    [/\bAKIA[0-9A-Z]{16}\b/, 'an AWS access key id'],
    [/\bsk-(?:live|proj|ant)-[A-Za-z0-9_-]{16,}/, 'an API secret'],
    [/127\.0\.0\.1:\d+/, 'a loopback URL'],
    [/localhost:\d+/, 'a localhost URL'],
  ]
  if (typeof value === 'string') {
    for (const [pattern, what] of findings) {
      if (pattern.test(value)) errors.push(`${path || 'record'}: contains ${what}`)
    }
    return errors
  }
  if (Array.isArray(value)) {
    value.forEach((item, i) => scanStrings(item, `${path}[${i}]`, errors))
    return errors
  }
  if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      scanStrings(item, path ? `${path}.${key}` : key, errors)
    }
  }
  return errors
}

function checkSpec(spec, root, errors) {
  if (!spec || typeof spec !== 'object') {
    errors.push('spec: must be an object with path and sha256')
    return
  }
  if (!isRelativeFile(spec.path) || !spec.path.startsWith('specs/') || !spec.path.endsWith('.md')) {
    errors.push('spec.path: must be a relative file under specs/')
  } else {
    const file = join(root, spec.path)
    if (!existsSync(file)) {
      errors.push(`spec.path: ${spec.path} is missing`)
    } else {
      const actual = sha256(readFileSync(file))
      if (spec.sha256 !== actual) {
        errors.push(`spec.sha256: ${spec.sha256 ?? 'missing'} does not match ${spec.path} (${actual})`)
      }
    }
  }
}

function checkProof(proof, errors) {
  if (!proof || typeof proof !== 'object') {
    errors.push('proof: must be an object')
    return
  }
  if (!isHttps(proof.repo)) errors.push('proof.repo: must be an https URL')
  if (typeof proof.commit !== 'string' || !COMMIT_RE.test(proof.commit)) {
    errors.push('proof.commit: must be a full 40-character hex commit')
  }
  if (!isRelativeFile(proof.path)) errors.push('proof.path: must be a relative file')
  if (typeof proof.toolchain !== 'string' || !proof.toolchain.trim()) {
    errors.push('proof.toolchain: must be a non-empty string')
  }
  if (proof.mathlib !== null && (typeof proof.mathlib !== 'string' || !COMMIT_RE.test(proof.mathlib))) {
    errors.push('proof.mathlib: must be null or a full 40-character hex commit')
  }
}

function checkTheorem(theorem, errors) {
  if (!theorem || typeof theorem !== 'object') {
    errors.push('theorem: must be an object')
    return
  }
  if (typeof theorem.name !== 'string' || !theorem.name.trim() || /\s/.test(theorem.name)) {
    errors.push('theorem.name: must be a non-empty identifier without whitespace')
  }
  if (typeof theorem.statement !== 'string' || !theorem.statement.trim()) {
    errors.push('theorem.statement: must be non-empty')
  } else {
    const actual = statementHash(theorem.statement)
    if (theorem.statement_sha256 !== actual) {
      errors.push(`theorem.statement_sha256: ${theorem.statement_sha256 ?? 'missing'} does not match the statement (${actual})`)
    }
  }
  if (theorem.covers !== undefined) {
    if (!Array.isArray(theorem.covers)) {
      errors.push('theorem.covers: must be an array of {name, statement} entries')
      return
    }
    const seen = new Set()
    theorem.covers.forEach((entry, i) => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        errors.push(`theorem.covers[${i}]: must be an object with name and statement`)
        return
      }
      if (typeof entry.name !== 'string' || !entry.name.trim() || /\s/.test(entry.name)) {
        errors.push(`theorem.covers[${i}].name: must be a non-empty identifier without whitespace`)
      } else if (entry.name === theorem.name) {
        errors.push(`theorem.covers[${i}]: the receipt must not cover itself`)
      } else if (seen.has(entry.name)) {
        errors.push(`theorem.covers[${i}].name: duplicate ${entry.name}`)
      } else {
        seen.add(entry.name)
      }
      if (typeof entry.statement !== 'string' || !entry.statement.trim()) {
        errors.push(`theorem.covers[${i}].statement: must be non-empty`)
      } else {
        const actual = statementHash(entry.statement)
        if (entry.statement_sha256 !== actual) {
          errors.push(
            `theorem.covers[${i}].statement_sha256: ${entry.statement_sha256 ?? 'missing'} does not match the statement (${actual})`,
          )
        }
      }
    })
  }
}

function checkChecks(checks, status, errors) {
  if (!checks || typeof checks !== 'object') {
    errors.push('checks: must be an object')
    return
  }
  if (!['pass', 'fail'].includes(checks.build)) errors.push('checks.build: must be pass or fail')
  if (status !== 'retracted' && checks.build !== 'pass') {
    errors.push(`checks.build: ${status} requires pass`)
  }
  if (!Number.isInteger(checks.sorry_count) || checks.sorry_count < 0) {
    errors.push('checks.sorry_count: must be a non-negative integer')
  }
  if (status !== 'retracted' && checks.sorry_count !== 0) {
    errors.push(`checks.sorry_count: ${status} requires 0`)
  }
  if (!Array.isArray(checks.axioms) || checks.axioms.some((a) => typeof a !== 'string' || !a)) {
    errors.push('checks.axioms: must be an array of strings')
  }
  if (!Array.isArray(checks.allowed_axioms) || checks.allowed_axioms.some((a) => !STANDARD_AXIOMS.includes(a))) {
    errors.push(`checks.allowed_axioms: must be a subset of ${STANDARD_AXIOMS.join(', ')}`)
  } else if (Array.isArray(checks.axioms)) {
    for (const axiom of checks.axioms) {
      if (axiom === 'sorryAx') errors.push('checks.axioms: sorryAx is never allowed')
      else if (!checks.allowed_axioms.includes(axiom)) {
        errors.push(`checks.axioms: ${axiom} is not in allowed_axioms`)
      }
    }
  }
  if (!isHttps(checks.run_url)) errors.push('checks.run_url: must be an https URL')
  if (typeof checks.built_at !== 'string' || !DATETIME_RE.test(checks.built_at)) {
    errors.push('checks.built_at: must be an ISO-8601 UTC timestamp')
  }
  if (typeof checks.command !== 'string' || !checks.command.trim()) {
    errors.push('checks.command: must be the exact command that produced the receipt')
  }
}

function checkStatusRules(record, errors) {
  if (!STATUSES.includes(record.status)) {
    errors.push(`status: must be one of ${STATUSES.join(', ')}`)
    return
  }
  if (!Array.isArray(record.hypotheses) || record.hypotheses.some((h) => typeof h !== 'string' || !h)) {
    errors.push('hypotheses: must be an array of non-empty strings')
    return
  }
  if (new Set(record.hypotheses).size !== record.hypotheses.length) {
    errors.push('hypotheses: must be unique')
  }
  if (record.status === 'verified' && record.hypotheses.length > 0) {
    errors.push('status: a verified version cannot carry open hypotheses')
  }
  if (record.status === 'conditional' && record.hypotheses.length === 0) {
    errors.push('status: a conditional version must name its hypotheses')
  }
  if (record.status === 'retracted') {
    if (typeof record.reason !== 'string' || !record.reason.trim()) {
      errors.push('reason: a retracted version must say why')
    }
    if (typeof record.retracted_at !== 'string' || !DATETIME_RE.test(record.retracted_at)) {
      errors.push('retracted_at: a retracted version needs an ISO-8601 UTC timestamp')
    }
  }
}

/**
 * Everything except the receipt and the fingerprint. `add-version` validates a
 * candidate with this; the guard adds the evidence checks on top.
 */
export function validateCore(record, root) {
  const errors = []
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return ['record: must be a JSON object']
  }
  if (record.schema !== 1) errors.push('schema: must be 1')
  if (typeof record.id !== 'string' || !ID_RE.test(record.id)) {
    errors.push('id: must be a semantic version such as 0.1.0')
  }
  if (typeof record.date !== 'string' || !DATE_RE.test(record.date)) {
    errors.push('date: must be YYYY-MM-DD')
  }
  if (typeof record.title !== 'string' || !record.title.trim()) errors.push('title: must be non-empty')
  if (typeof record.summary !== 'string' || !record.summary.trim()) errors.push('summary: must be non-empty')
  if (record.track !== undefined && !TRACKS.includes(record.track)) {
    errors.push(`track: must be one of ${TRACKS.join(', ')}`)
  }
  checkSpec(record.spec, root, errors)
  checkProof(record.proof, errors)
  checkTheorem(record.theorem, errors)
  checkChecks(record.checks, record.status, errors)
  checkStatusRules(record, errors)
  if (record.target !== undefined) {
    if (typeof record.target !== 'string') {
      errors.push('target: must be a target id')
    } else {
      const target = loadTargets(root).find((candidate) => candidate.id === record.target)
      if (!target) errors.push(`target: ${record.target} does not exist`)
      else if (record.theorem?.statement_sha256 !== target.formal_sha256) {
        errors.push(`target: ${record.target} pins a different statement hash`)
      }
    }
  }
  scanStrings(record, '', errors)
  return errors
}

export function validateRecord(record, root) {
  const errors = validateCore(record, root)
  if (!record || typeof record !== 'object') return errors
  const id = record.id
  const receiptPath = `receipts/${id}.json`
  if (record.checks?.receipt !== receiptPath) {
    errors.push(`checks.receipt: must be ${receiptPath}`)
  } else {
    const file = join(root, receiptPath)
    if (!existsSync(file)) {
      errors.push(`checks.receipt: ${receiptPath} is missing`)
    } else {
      const bytes = readFileSync(file)
      const actual = sha256(bytes)
      if (record.checks.receipt_sha256 !== actual) {
        errors.push(`checks.receipt_sha256: does not match ${receiptPath} (${actual})`)
      }
      try {
        const receipt = JSON.parse(bytes.toString('utf8'))
        if (receipt.example === true) errors.push('checks.receipt: an example receipt cannot back a version')
        const left = structuredClone(record)
        delete left.fingerprint
        delete left.checks.receipt
        delete left.checks.receipt_sha256
        const right = structuredClone(receipt)
        delete right.fingerprint
        delete right.example
        if (right.checks) {
          delete right.checks.receipt
          delete right.checks.receipt_sha256
        }
        if (canonicalJson(left) !== canonicalJson(right)) {
          errors.push('checks.receipt: the receipt and the record disagree; the receipt is the evidence')
        }
      } catch (error) {
        errors.push(`checks.receipt: ${receiptPath} is not valid JSON (${error.message})`)
      }
    }
  }
  const expected = fingerprint(record)
  if (record.fingerprint !== expected) {
    errors.push(`fingerprint: ${record.fingerprint ?? 'missing'} does not match the record (${expected})`)
  }
  return errors
}

export function validateTarget(target, root) {
  const errors = []
  if (!target || typeof target !== 'object' || Array.isArray(target)) {
    return ['target: must be a JSON object']
  }
  if (target.schema !== 1) errors.push('target.schema: must be 1')
  if (typeof target.id !== 'string' || !/^[a-z0-9-]+$/.test(target.id)) {
    errors.push('target.id: must be a lowercase slug')
  }
  if (typeof target.title !== 'string' || !target.title.trim()) errors.push('target.title: must be non-empty')
  if (typeof target.statement !== 'string' || !target.statement.trim()) {
    errors.push('target.statement: must be non-empty')
  }
  if (target.lean_name !== undefined &&
      (typeof target.lean_name !== 'string' || !/^[A-Za-z][\w.'₀-₉₊₋ᵢ]*(\.[A-Za-z][\w.'₀-₉₊₋ᵢ]*)*$/.test(target.lean_name))) {
    errors.push('target.lean_name: must be a dotted Lean identifier such as FortyTwoI.WobbleBridge.exists_good_height')
  }
  if (typeof target.formal !== 'string' || !target.formal.trim()) {
    errors.push('target.formal: must be non-empty')
  } else {
    const actual = statementHash(target.formal)
    if (target.formal_sha256 !== actual) {
      errors.push(`target.formal_sha256: ${target.formal_sha256 ?? 'missing'} does not match the formal statement (${actual})`)
    }
  }
  if (!Array.isArray(target.open_lemmas) || target.open_lemmas.some((l) => typeof l !== 'string' || !l)) {
    errors.push('target.open_lemmas: must be an array of strings')
  }
  if (target.reference !== undefined) {
    const ref = target.reference
    if (!ref || typeof ref !== 'object' || Array.isArray(ref)) {
      errors.push('target.reference: must be an object')
    } else {
      if (typeof ref.title !== 'string' || !ref.title.trim()) {
        errors.push('target.reference.title: must be non-empty')
      }
      if (!isHttps(ref.repo)) errors.push('target.reference.repo: must be an https URL')
      if (typeof ref.commit !== 'string' || !COMMIT_RE.test(ref.commit)) {
        errors.push('target.reference.commit: must be a full 40-character hex commit')
      }
      if (typeof ref.theorem !== 'string' || !ref.theorem.trim()) {
        errors.push('target.reference.theorem: must be non-empty')
      }
      if (!isHttps(ref.paper)) errors.push('target.reference.paper: must be an https URL')
    }
  }
  checkSpec(target.spec, root, errors)
  scanStrings(target, '', errors)
  return errors
}

export function loadLedger(root) {
  const targets = loadTargets(root)
  const versions = loadVersions(root).sort((a, b) => compareSemver(a.id, b.id))
  const errors = []
  const ids = new Set()
  for (const target of targets) {
    for (const error of validateTarget(target, root)) errors.push(`targets/${target.id ?? '?'}: ${error}`)
    if (ids.has(target.id)) errors.push(`targets: duplicate id ${target.id}`)
    ids.add(target.id)
  }
  const versionIds = new Set()
  for (const version of versions) {
    for (const error of validateRecord(version, root)) errors.push(`versions/${version.id ?? '?'}: ${error}`)
    if (versionIds.has(version.id)) errors.push(`versions: duplicate id ${version.id}`)
    versionIds.add(version.id)
  }
  return { targets, versions, errors }
}
