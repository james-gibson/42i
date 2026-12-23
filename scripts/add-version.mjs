import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  fingerprint,
  readJson,
  sha256,
  statementHash,
  validateCore,
  validateRecord,
  validateVersionScheme,
} from './ledger.mjs'

const root = process.cwd()
const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const file = args.find((arg) => !arg.startsWith('--'))

function die(message) {
  console.error(`add-version: ${message}`)
  process.exit(1)
}

if (!file) die('usage: node scripts/add-version.mjs <candidate.json> [--dry-run]')
if (!existsSync(file)) die(`${file} does not exist`)

let candidate
try {
  candidate = readJson(file)
} catch (error) {
  die(`${file} is not valid JSON (${error.message})`)
}

if (candidate.example === true) die('this is a schema example, not a receipt')
if (!candidate || typeof candidate !== 'object') die('the candidate must be a JSON object')

// Fill the two hashes the submitter should not have to compute. If a hash is
// present it must agree: a receipt that disagrees with its own evidence is not
// a receipt.
if (!candidate.spec || typeof candidate.spec !== 'object') die('candidate.spec is required')
const specPath = candidate.spec.path
if (typeof specPath !== 'string' || !specPath.startsWith('specs/')) {
  die('candidate.spec.path must name a file under specs/')
}
const specFile = join(root, specPath)
if (!existsSync(specFile)) die(`${specPath} does not exist`)
const specSha = sha256(readFileSync(specFile))
if (candidate.spec.sha256 && candidate.spec.sha256 !== specSha) {
  die(`candidate.spec.sha256 does not match ${specPath} (${specSha})`)
}
candidate.spec.sha256 = specSha

if (!candidate.theorem || typeof candidate.theorem !== 'object') die('candidate.theorem is required')
if (typeof candidate.theorem.statement !== 'string' || !candidate.theorem.statement.trim()) {
  die('candidate.theorem.statement is required')
}
const statementSha = statementHash(candidate.theorem.statement)
if (candidate.theorem.statement_sha256 && candidate.theorem.statement_sha256 !== statementSha) {
  die(`candidate.theorem.statement_sha256 does not match the statement (${statementSha})`)
}
candidate.theorem.statement_sha256 = statementSha

if (candidate.checks) {
  delete candidate.checks.receipt
  delete candidate.checks.receipt_sha256
}
delete candidate.fingerprint
delete candidate.example

const schemeErrors = validateVersionScheme(candidate.id, candidate.date, candidate.checks?.built_at)
if (schemeErrors.length) {
  console.error('add-version: the candidate id does not follow the deploy version scheme')
  for (const error of schemeErrors) console.error(`  ! ${error}`)
  process.exit(1)
}

const errors = validateCore(candidate, root)
if (errors.length) {
  console.error('add-version: the candidate is not a valid version')
  for (const error of errors) console.error(`  ! ${error}`)
  process.exit(1)
}

const id = candidate.id
const receiptPath = `receipts/${id}.json`
const recordPath = `versions/${id}.json`
if (existsSync(join(root, receiptPath))) die(`${receiptPath} already exists; a receipt is immutable`)
if (existsSync(join(root, recordPath))) die(`${recordPath} already exists; a version is immutable`)

const receiptText = `${JSON.stringify(candidate, null, 2)}\n`
const receiptSha = sha256(Buffer.from(receiptText))
const record = structuredClone(candidate)
record.checks.receipt = receiptPath
record.checks.receipt_sha256 = receiptSha
record.fingerprint = fingerprint(record)

if (dryRun) {
  console.log(`add-version: ${id} is valid (${candidate.status}); would write ${receiptPath} and ${recordPath}`)
  console.log(`  spec       ${candidate.spec.sha256}`)
  console.log(`  statement  ${candidate.theorem.statement_sha256}`)
  console.log(`  receipt    ${receiptSha}`)
  console.log(`  fingerprint ${record.fingerprint}`)
  if (candidate.status === 'conditional') {
    console.log('  note: a conditional version is not a proof of the target')
  }
  process.exit(0)
}

writeFileSync(join(root, receiptPath), receiptText, 'utf8')
writeFileSync(join(root, recordPath), `${JSON.stringify(record, null, 2)}\n`, 'utf8')

const finalErrors = validateRecord(record, root)
if (finalErrors.length) {
  rmSync(join(root, receiptPath), { force: true })
  rmSync(join(root, recordPath), { force: true })
  console.error('add-version: the written record did not validate; both files were removed')
  for (const error of finalErrors) console.error(`  ! ${error}`)
  process.exit(1)
}

console.log(`add-version: wrote ${receiptPath} and ${recordPath}`)
console.log(`  fingerprint ${record.fingerprint}`)
if (candidate.status === 'conditional') {
  console.log('  note: a conditional version is not a proof of the target')
}
console.log('next: npm run build')
