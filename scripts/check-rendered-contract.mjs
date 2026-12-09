#!/usr/bin/env node
/**
 * Rendered ledger contract.
 *
 * The counts are the claim. An extractor that deletes tags can turn
 * `Verified 0` into `Verified0`; the page has to keep the value and its label
 * separable, and the target link has to reach the contract rather than a
 * promise. This guard checks the built HTML, not the template.
 *
 *   node scripts/check-rendered-contract.mjs dist
 *   node scripts/check-rendered-contract.mjs --self-test
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const text = (html) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()

function audit(html) {
  const findings = []
  const hit = (detail) => findings.push(detail)
  const plain = text(html)
  const noSpace = html.replace(/<[^>]+>/g, '')

  for (const token of ['Verified0', 'Conditional2', 'Targets proved0']) {
    if (noSpace.includes(token)) hit(`tag-deleted extraction merges ${token}`)
  }

  const stats = new Map(
    [
      ...html.matchAll(
        /data-stat="([^"]+)" data-value="([^"]+)"(?: data-total="([^"]+)")?[^>]*>([\s\S]*?)<\/dd>/g,
      ),
    ].map((match) => [
      match[1],
      { value: match[2], total: match[3], rendered: text(match[4]) },
    ]),
  )
  for (const name of ['verified', 'conditional', 'proved']) {
    if (!stats.has(name)) hit(`missing data-stat="${name}"`)
  }
  for (const [name, stat] of stats) {
    const expected = name === 'proved' ? `${stat.value} / ${stat.total}` : stat.value
    if (expected !== stat.rendered) {
      hit(`data-stat="${name}" value ${expected} renders as "${stat.rendered}"`)
    }
  }

  if (!plain.includes('Verified 0')) hit('rendered text does not contain Verified 0')
  const conditionalCount = stats.get('conditional')?.value
  if (conditionalCount === undefined || !plain.includes(`Conditional ${conditionalCount}`)) {
    hit(`rendered text does not contain Conditional ${conditionalCount ?? '<missing>'}`)
  }
  if (!plain.includes('Targets proved 0 / 1')) {
    hit('rendered text does not contain Targets proved 0 / 1')
  }
  if (!plain.includes('Conditional ≠ verified')) {
    hit('rendered text does not state conditional ≠ verified')
  }
  if (!/badge-unproved/.test(html)) hit('the target is not rendered as unproved')
  if (!/href="\/42i\/contract\/"/.test(html)) hit('the page does not link the contract')
  if (!/href="\/42i\/versions\/0\.2\.0\/"/.test(html)) {
    hit('the conditional 0.2.0 version is not linked')
  }
  if (!/href="\/42i\/llms\.txt"/.test(html)) hit('the page does not link llms.txt')

  return findings
}

const args = process.argv.slice(2)
if (args.includes('--self-test')) {
  const findings = audit(
    '<dl><div><dt>Verified</dt><dd>0</dd></div><div><dt>Conditional</dt><dd>2</dd></div><div><dt>Targets proved</dt><dd>0<span> / 1</span></dd></div></dl>',
  )
  if (!findings.some((finding) => finding.includes('Verified0'))) {
    console.error('rendered-contract: self-test did not fail merged counters')
    process.exit(1)
  }
  console.log(`rendered-contract: self-test caught ${findings.length} finding(s)`)
  process.exit(0)
}

const root = args.find((arg) => !arg.startsWith('--')) ?? 'dist'
const file = join(root, 'index.html')
if (!existsSync(file)) {
  console.error(`rendered-contract: ${file} does not exist — build first`)
  process.exit(2)
}

const html = readFileSync(file, 'utf8')
const findings = audit(html)
for (const finding of findings) console.log(`  CONTRACT ${finding}`)
console.log(`\nrendered-contract: ${findings.length} finding(s)`)
process.exit(findings.length ? 1 : 0)
