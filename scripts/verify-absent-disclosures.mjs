#!/usr/bin/env node
/**
 * Guard for the absent-disclosures side ledger.
 *
 * An absence receipt is not a version and does not enter the headline ledger.
 * It asserts that a named disclosure type does not appear in pinned public bytes,
 * leaves the reason unadjudicated, and names the artifact that would retire it.
 * This guard refuses any entry that cannot carry that discipline.
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const path = join(root, 'references', 'absent-disclosures.json')
const failures = []
const fail = (detail) => failures.push(detail)
const SHA = /^[0-9a-f]{64}$/

let ledger
try {
  ledger = JSON.parse(readFileSync(path, 'utf8'))
} catch (error) {
  console.error(`absent-disclosures: invalid JSON (${error.message})`)
  process.exit(1)
}

if (ledger.schema !== 1) fail('schema: must be 1')
if (!Array.isArray(ledger.entries) || ledger.entries.length === 0) {
  fail('entries: must be a non-empty array')
} else {
  const seen = new Set()
  for (const entry of ledger.entries) {
    const id = entry.id ?? '?'
    if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id)) fail(`${id}: id must be a lowercase slug`)
    if (seen.has(id)) fail(`${id}: duplicate id`)
    seen.add(id)
    if (entry.status !== 'absent-in-public-record') fail(`${id}: status must be absent-in-public-record`)
    const doc = entry.document ?? {}
    if (!doc.url || !/^https:\/\//.test(doc.url)) fail(`${id}: document.url must be https`)
    if (!SHA.test(doc.sha256 ?? '')) fail(`${id}: document.sha256 must be a 64-hex sha256`)
    if (typeof doc.label !== 'string' || !doc.label.trim()) fail(`${id}: document.label is required`)
    if (typeof entry.disclosure_type !== 'string' || !entry.disclosure_type.trim()) {
      fail(`${id}: disclosure_type is required`)
    }
    for (const field of ['expected_presence_basis', 'possible_reasons_unadjudicated']) {
      if (!Array.isArray(entry[field]) || entry[field].length === 0 || entry[field].some((s) => typeof s !== 'string' || !s.trim())) {
        fail(`${id}: ${field} must be a non-empty array of strings`)
      }
    }
    if (!entry.search_evidence || typeof entry.search_evidence.context !== 'string' || !entry.search_evidence.context.trim()) {
      fail(`${id}: search_evidence.context is required`)
    }
    if (!Array.isArray(entry.search_evidence?.explicitly_checked_absent) || entry.search_evidence.explicitly_checked_absent.length === 0) {
      fail(`${id}: search_evidence.explicitly_checked_absent is required`)
    }
    if (typeof entry.falsifier !== 'string' || !entry.falsifier.trim()) fail(`${id}: falsifier is required`)
    if (entry.closed_by !== null) fail(`${id}: an absent entry must have closed_by: null`)
  }
}

if (failures.length) {
  console.error('absent-disclosures: refusing the side ledger')
  for (const f of failures) console.error(`  ! ${f}`)
  process.exit(1)
}
console.log(`absent-disclosures: clean — ${ledger.entries.length} absence receipt(s), ${createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 12)}`)
