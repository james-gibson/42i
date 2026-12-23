#!/usr/bin/env node
/**
 * Extract the statements a Check receipt rolls up.
 *
 * A Check file aggregates many theorems behind one receipt theorem with
 * `have _ := @Namespace.name`. This script reads that list, asks Lean for each
 * statement (`#check`, so no proofs are printed), and emits the `covers` array
 * that a roll-up version record carries.
 *
 *   node scripts/rollup.mjs --repo ../lean-42i --check FortyTwoI/CheckWobbleBridge.lean
 *   node scripts/rollup.mjs --repo ../lean-42i --check FortyTwoI/CheckTensorWeb.lean --out /tmp/covers.json
 *
 * `lake` must be on PATH (for example `PATH=$HOME/.elan/bin:$PATH`). The output
 * is the covers array alone; the receipt fields come from the proof repository's
 * CI.
 */
import { spawnSync } from 'node:child_process'
import { statementHash } from './ledger.mjs'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const args = process.argv.slice(2)
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback
}
const repo = resolve(opt('repo', '../lean-42i'))
const check = opt('check', null)
const out = opt('out', null)
if (!check) {
  console.error('rollup: usage: node scripts/rollup.mjs --repo <lean repo> --check <Check file> [--out file]')
  process.exit(1)
}
const checkPath = join(repo, check)
if (!existsSync(checkPath)) {
  console.error(`rollup: ${checkPath} does not exist`)
  process.exit(1)
}

const source = readFileSync(checkPath, 'utf8')
const names = []
const seen = new Set()
for (const match of source.matchAll(/@([^\s,()[\]{}]+)/g)) {
  const name = match[1].replace(/[.:;]+$/, '')
  if (!/^[A-Za-z][\w.'₀-₉₊₋ᵢ]*$/.test(name)) continue
  if (seen.has(name)) continue
  seen.add(name)
  names.push(name)
}
if (!names.length) {
  console.error('rollup: no `@Namespace.name` references found')
  process.exit(1)
}

const module = check.replace(/\.lean$/, '').replaceAll('/', '.')
const dir = mkdtempSync(join(tmpdir(), 'rollup-'))
const leanFile = join(dir, 'covers.lean')
writeFileSync(
  leanFile,
  [`import ${module}`, ...names.map((name) => `#check ${name}`), ''].join('\n'),
  'utf8',
)

const run = spawnSync('lake', ['env', 'lean', leanFile], {
  cwd: repo,
  encoding: 'utf8',
  maxBuffer: 256 * 1024 * 1024,
})
rmSync(dir, { recursive: true, force: true })
if (run.error) {
  console.error(`rollup: could not run lake (${run.error.message}); is it on PATH?`)
  process.exit(1)
}

// Lean prints each `#check` as `<name> :` followed by the indented type. Split
// the output at those headers; a name that failed to resolve is reported on
// stderr by Lean and simply has no block.
const text = run.stdout
const starts = []
for (const name of names) {
  const re = new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\.\\{[^}]*\\})?(?=\\s|$)`, 'm')
  const m = re.exec(text)
  if (m) starts.push({ name, index: m.index })
}
starts.sort((a, b) => a.index - b.index)
const covers = starts.map((entry, i) => {
  const stop = i + 1 < starts.length ? starts[i + 1].index : text.length
  const block = text.slice(entry.index, stop)
  // The signature tail: binders (if any) and the type, without the name.
  const tail = block.slice(entry.name.length).replace(/^\s*:\s*/, '').trim()
  return { name: entry.name, statement: tail, statement_sha256: statementHash(tail) }
})
const missing = names.filter((name) => !covers.some((entry) => entry.name === name))
if (missing.length) console.error(`rollup: ${missing.length} name(s) did not resolve: ${missing.join(', ')}`)

const json = `${JSON.stringify(covers, null, 2)}\n`
if (out) {
  writeFileSync(out, json, 'utf8')
  console.error(`rollup: ${covers.length} statement(s) written to ${out}`)
} else {
  process.stdout.write(json)
}
