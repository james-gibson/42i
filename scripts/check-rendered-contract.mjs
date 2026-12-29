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

function audit(html, ledger) {
  const findings = []
  const hit = (detail) => findings.push(detail)
  const plain = text(html)
  const noSpace = html.replace(/<[^>]+>/g, '')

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
    const expected =
      name === 'proved'
        ? `${stat.value} proved · ${Number(stat.total) - Number(stat.value)} unproved`
        : stat.value
    if (expected !== stat.rendered) {
      hit(`data-stat="${name}" value ${expected} renders as "${stat.rendered}"`)
    }
  }

  const verifiedCount = stats.get('verified')?.value
  const conditionalCount = stats.get('conditional')?.value
  const provedStat = stats.get('proved')
  const provedValue = provedStat?.value
  const provedTotal = provedStat?.total

  const merged = []
  if (verifiedCount !== undefined) merged.push(`Verified${verifiedCount}`)
  if (conditionalCount !== undefined) merged.push(`Conditional${conditionalCount}`)
  if (provedValue !== undefined) merged.push(`Targets${provedValue}`)
  for (const token of merged) {
    if (noSpace.includes(token)) hit(`tag-deleted extraction merges ${token}`)
  }

  if (verifiedCount === undefined || !plain.includes(`Verified ${verifiedCount}`)) {
    hit(`rendered text does not contain Verified ${verifiedCount ?? '<missing>'}`)
  }
  if (conditionalCount === undefined || !plain.includes(`Conditional ${conditionalCount}`)) {
    hit(`rendered text does not contain Conditional ${conditionalCount ?? '<missing>'}`)
  }
  if (
    provedValue === undefined ||
    provedTotal === undefined ||
    !plain.includes(
      `Targets ${provedValue} proved · ${Number(provedTotal) - Number(provedValue)} unproved`,
    )
  ) {
    hit(
      `rendered text does not contain Targets ${provedValue ?? '<missing>'} proved · ${
        provedTotal === undefined ? '<missing>' : Number(provedTotal) - Number(provedValue)
      } unproved`,
    )
  }
  if (!plain.includes('Conditional ≠ verified')) {
    hit('rendered text does not state conditional ≠ verified')
  }
  if (ledger?.targets?.length) {
    for (const target of ledger.targets) {
      const start = html.indexOf(`id="target-${target.id}"`)
      if (start < 0) { hit(`target ${target.id} is not rendered on the home page`); continue }
      const end = html.indexOf('</details>', start)
      const block = html.slice(start, end < 0 ? undefined : end)
      if (!block.includes(`badge-${target.status.state}`)) {
        hit(`target ${target.id} is not rendered with its derived ${target.status.state} badge`)
      }
    }
  } else if (!/badge-(?:proved|conditional|unproved)/.test(html)) {
    hit('no target status badge is rendered')
  }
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
    '<dl><div><dt>Verified</dt><dd data-stat="verified" data-value="0">0</dd></div><div><dt>Conditional</dt><dd data-stat="conditional" data-value="2">2</dd></div><div><dt>Targets</dt><dd data-stat="proved" data-value="0" data-total="1">0 proved<span> · 1 unproved</span></dd></div></dl>',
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
const ledgerPath = join(root, 'ledger.json')
const ledger = existsSync(ledgerPath) ? JSON.parse(readFileSync(ledgerPath, 'utf8')) : null
const findings = audit(html, ledger)
for (const finding of findings) console.log(`  CONTRACT ${finding}`)
console.log(`\nrendered-contract: ${findings.length} finding(s)`)
process.exit(findings.length ? 1 : 0)
