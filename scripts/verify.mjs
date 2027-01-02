import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import {
  SITE,
  canonicalJson,
  countsOf,
  loadLedger,
  sha256,
  targetStatus,
} from './ledger.mjs'

const root = process.cwd()
const dist = process.argv[2] ? resolve(process.argv[2]) : join(root, 'dist')
const failures = []

function fail(check, detail) {
  failures.push(`[${check}] ${detail}`)
}

function read(path) {
  return readFileSync(path, 'utf8')
}

function walk(dir) {
  if (!existsSync(dir)) return []
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else out.push(full)
  }
  return out
}

const { targets, versions, errors } = loadLedger(root)
for (const error of errors) fail('ledger', error)

// --- 1. the output exists ------------------------------------------------
if (!existsSync(dist)) {
  console.error('guard: dist/ is missing — run `node scripts/build.mjs` first')
  process.exit(1)
}

const required = [
  'index.html',
  '404.html',
  '.nojekyll',
  'robots.txt',
  'sitemap.xml',
  'llms.txt',
  'ledger.json',
  'correspondences.json',
  'contract/index.html',
  'assets/styles.css',
]
for (const file of required) {
  if (!existsSync(join(dist, file))) fail('required-file', `dist/${file} is missing`)
}
if (failures.length) {
  console.error('guard: refusing the build')
  for (const failure of failures) console.error(`  ! ${failure}`)
  process.exit(1)
}

// --- 2. the mount agrees with package.json -------------------------------
const pkg = JSON.parse(read('package.json'))
const homepagePath = pkg.homepage ? new URL(pkg.homepage).pathname : ''
if (homepagePath !== SITE.base) {
  fail('base-path', `package.json homepage path is ${homepagePath || '(missing)'}, SITE.base is ${SITE.base}`)
}
if (!SITE.base.startsWith('/') || !SITE.base.endsWith('/')) {
  fail('base-path', `SITE.base must start and end with / (is ${SITE.base})`)
}

// --- 3. the ledger is what the site says it is ---------------------------
const ledger = JSON.parse(read(join(dist, 'ledger.json')))
const expectedCounts = countsOf(versions, targets)
if (canonicalJson(ledger.counts) !== canonicalJson(expectedCounts)) {
  fail('ledger', `counts disagree: site ${JSON.stringify(ledger.counts)}, computed ${JSON.stringify(expectedCounts)}`)
}
if (canonicalJson(ledger.versions) !== canonicalJson(versions)) {
  fail('ledger', 'ledger.json versions do not match versions/*.json')
}
if (ledger.targets.length !== targets.length) {
  fail('ledger', 'ledger.json does not list every target')
}
for (const target of targets) {
  const published = ledger.targets.find((candidate) => candidate.id === target.id)
  if (!published) {
    fail('ledger', `target ${target.id} is missing from ledger.json`)
    continue
  }
  const expected = targetStatus(target, versions)
  if (canonicalJson(published.status) !== canonicalJson(expected)) {
    fail('ledger', `target ${target.id} status is ${JSON.stringify(published.status)}, computed ${JSON.stringify(expected)}`)
  }
}
if (typeof ledger.generated !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(ledger.generated)) {
  fail('ledger', 'ledger.json has no ISO timestamp')
}

// --- 4. every version has a page, receipt, and spec ----------------------
for (const version of versions) {
  const page = join(dist, 'versions', version.id, 'index.html')
  if (!existsSync(page)) {
    fail('route', `dist/versions/${version.id}/index.html is missing`)
  } else {
    const html = read(page)
    if (!html.includes(`<title>${version.id} — `)) fail('page', `versions/${version.id} has no version title`)
    if (!html.includes(version.fingerprint)) fail('page', `versions/${version.id} does not print its fingerprint`)
    if (!html.includes(version.theorem.statement_sha256)) {
      fail('page', `versions/${version.id} does not print its statement hash`)
    }
  }
  const receipt = join(dist, 'receipts', `${version.id}.json`)
  if (!existsSync(receipt)) {
    fail('receipt', `dist/receipts/${version.id}.json is missing`)
  } else {
    const actual = sha256(readFileSync(receipt))
    if (actual !== version.checks.receipt_sha256) {
      fail('receipt', `dist/receipts/${version.id}.json hashes to ${actual}, record pins ${version.checks.receipt_sha256}`)
    }
  }
  const spec = join(dist, version.spec.path)
  if (!existsSync(spec)) {
    fail('spec', `dist/${version.spec.path} is missing`)
  } else {
    const actual = sha256(readFileSync(spec))
    if (actual !== version.spec.sha256) {
      fail('spec', `dist/${version.spec.path} hashes to ${actual}, record pins ${version.spec.sha256}`)
    }
  }
}
for (const target of targets) {
  const spec = join(dist, target.spec.path)
  if (!existsSync(spec)) {
    fail('spec', `dist/${target.spec.path} (target ${target.id}) is missing`)
  } else {
    const actual = sha256(readFileSync(spec))
    if (actual !== target.spec.sha256) {
      fail('spec', `dist/${target.spec.path} hashes to ${actual}, target pins ${target.spec.sha256}`)
    }
  }
}

// --- 5. the machine entries list every route -----------------------------
const llms = read(join(dist, 'llms.txt'))
for (const anchor of ['## Rule', '## Target', '## Versions', '## Contract', '## Commands']) {
  if (!llms.includes(anchor)) fail('llms', `llms.txt is missing "${anchor}"`)
}
const llmsRoutes = ['contract/', ...versions.map((version) => `versions/${version.id}/`)]
for (const route of llmsRoutes) {
  if (!llms.includes(`${SITE.origin}${SITE.base}${route}`)) {
    fail('llms', `llms.txt does not list ${route}`)
  }
}
for (const target of targets) {
  if (!llms.includes(target.title)) fail('llms', `llms.txt does not name target ${target.id}`)
}

const sitemap = read(join(dist, 'sitemap.xml'))
for (const route of ['', 'contract/', ...versions.map((version) => `versions/${version.id}/`)]) {
  const loc = `${SITE.origin}${SITE.base}${route}`
  if (!sitemap.includes(`<loc>${loc}</loc>`)) fail('sitemap', `sitemap.xml is missing ${loc}`)
}
const robots = read(join(dist, 'robots.txt'))
if (!robots.includes(`Sitemap: ${SITE.origin}${SITE.base}sitemap.xml`)) {
  fail('robots', 'robots.txt does not point at the sitemap')
}
if (read(join(dist, '.nojekyll')).trim() !== '') fail('nojekyll', '.nojekyll is not empty')

// --- 6. the empty state is not a lie ------------------------------------
const home = read(join(dist, 'index.html'))
const verifiedEmpty = 'No verified versions yet.'
const conditionalEmpty = 'No conditional versions yet.'
if (expectedCounts.verified === 0 && !home.includes(verifiedEmpty)) {
  fail('empty-state', 'zero verified versions but the home page does not say so')
}
if (expectedCounts.verified > 0 && home.includes(verifiedEmpty)) {
  fail('empty-state', 'verified versions exist but the home page still claims none')
}
if (expectedCounts.conditional === 0 && !home.includes(conditionalEmpty)) {
  fail('empty-state', 'zero conditional versions but the home page does not say so')
}
if (expectedCounts.conditional > 0 && home.includes(conditionalEmpty)) {
  fail('empty-state', 'conditional versions exist but the home page still claims none')
}
for (const target of targets) {
  if (!home.includes(`id="target-${target.id}"`)) fail('target', `home page does not render target ${target.id}`)
  const state = targetStatus(target, versions).state
  if (!home.includes(`badge-${state}`)) fail('target', `home page does not show ${target.id} as ${state}`)
}
const history = read(join(dist, 'history/index.html'))
for (const track of ['negative-control', 'correspondence']) {
  if (expectedCounts.tracks[track] > 0 && !history.includes(`id="${track}"`)) {
    fail('track', `history page has no ${track} section`)
  }
}
const correspondenceVersions = versions.filter((v) => (v.track ?? 'analytic-verified') === 'correspondence')
const companion = JSON.parse(read(join(dist, 'correspondences.json')))
if (companion.entries?.length !== correspondenceVersions.length) {
  fail('correspondences', 'correspondences.json does not list every correspondence version')
}
for (const version of correspondenceVersions) {
  const entry = companion.entries?.find((candidate) => candidate.id === version.id)
  if (!entry || !entry.matches || !entry.breaks) {
    fail('correspondences', `correspondences.json has no labelled match/break for ${version.id}`)
  }
}

// --- 7. links resolve inside the mount -----------------------------------
const htmlFiles = walk(dist).filter((file) => file.endsWith('.html'))
const resolves = (value) => {
  if (/^(https?:|mailto:|#)/.test(value)) return true
  if (!value.startsWith(SITE.base)) return false
  const rel = value.slice(SITE.base.length).split('#')[0].split('?')[0]
  if (!rel) return existsSync(join(dist, 'index.html'))
  const candidates = []
  if (rel.endsWith('/')) candidates.push(`${rel}index.html`)
  else if (/\.[a-z0-9]+$/i.test(rel)) candidates.push(rel)
  else {
    candidates.push(rel, `${rel}/index.html`, `${rel}.html`)
  }
  return candidates.some((candidate) => existsSync(join(dist, candidate)))
}
for (const file of htmlFiles) {
  const html = read(file)
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const value = match[1]
    if (!resolves(value)) {
      fail('link', `${relative(root, file)} links to ${value}, which is not in dist/`)
    }
  }
}

// --- 8. nothing private or placeholder-shaped ----------------------------
const leakPatterns = [
  [/\/Users\/[A-Za-z0-9._-]+/, 'an absolute macOS home path'],
  [/\/home\/[A-Za-z0-9._-]+/, 'an absolute Linux home path'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'an AWS access key id'],
  [/\bsk-(?:live|proj|ant)-[A-Za-z0-9_-]{16,}/, 'an API secret'],
  [/127\.0\.0\.1:\d+/, 'a loopback URL'],
  [/localhost:\d+/, 'a localhost URL'],
]
const placeholder = /\b(?:TODO|FIXME)\b|lorem ipsum|example\.com/i
for (const file of walk(dist)) {
  if (!/\.(html|css|json|txt|xml|md)$/.test(file)) continue
  const text = read(file)
  for (const [pattern, what] of leakPatterns) {
    const hit = text.match(pattern)
    if (hit) fail('leak', `${relative(root, file)} contains ${what}: ${hit[0].slice(0, 60)}`)
  }
  if (file.endsWith('.html') || file.endsWith('.txt')) {
    const hit = text.match(placeholder)
    if (hit) fail('placeholder', `${relative(root, file)} contains a placeholder: ${hit[0]}`)
  }
}

// --- 9. every generated page has the shape ------------------------------
for (const file of htmlFiles) {
  const html = read(file)
  if (!html.includes('<title>')) fail('page', `${relative(root, file)} has no <title>`)
  if (!html.includes('<main id="main">')) fail('page', `${relative(root, file)} has no main landmark`)
  if (!html.includes(`href="${SITE.base}`)) fail('page', `${relative(root, file)} does not link inside ${SITE.base}`)
}
if (statSync(join(dist, 'index.html')).size > 300_000) fail('size', 'index.html is over 300KB')

// --- 10. report ----------------------------------------------------------
if (failures.length) {
  console.error('guard: refusing the build')
  for (const failure of failures) console.error(`  ! ${failure}`)
  process.exit(1)
}

const files = walk(dist)
const bytes = files.reduce((total, file) => total + statSync(file).size, 0)
console.log(
  `guard: clean — ${files.length} files, ${Math.round(bytes / 1024)}KB; ` +
    `${expectedCounts.verified} verified, ${expectedCounts.conditional} conditional, ` +
    `${expectedCounts.targets} target(s), ${expectedCounts.proved} proved`,
)
