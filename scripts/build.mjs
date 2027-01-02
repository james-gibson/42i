import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, relative } from 'node:path'
import {
  SITE,
  TRACKS,
  countsOf,
  loadLedger,
  targetStatus,
  trackOf,
} from './ledger.mjs'
import { renderOgSvg } from './og.mjs'

const root = process.cwd()
// Render into a staging directory; `dist/` is replaced only after the
// contract and the guard accept the result (issue #1).
const dist = join(root, '.dist-staging')

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[c])

const href = (path = '') => `${SITE.base}${String(path).replace(/^\//, '')}`
const absolute = (path = '') => `${SITE.origin}${href(path)}`
const short = (commit) => (commit ? commit.slice(0, 12) : '—')
const commitUrl = (repo, commit) => `${repo.replace(/\.git$/, '')}/commit/${commit}`
const repoName = (repo) => repo.replace(/\.git$/, '').replace(/\/$/, '').split('/').pop()

const { targets, versions, errors } = loadLedger(root)
if (errors.length) {
  console.error('ledger: refusing to build')
  for (const error of errors) console.error(`  ! ${error}`)
  process.exit(1)
}

targets.sort((a, b) => a.id.localeCompare(b.id))
const counts = countsOf(versions, targets)
const targetStates = new Map(targets.map((target) => [target.id, targetStatus(target, versions)]))
const provedTargetIds = targets
  .filter((target) => targetStates.get(target.id)?.state === 'proved')
  .map((target) => target.id)
const unprovedTargetIds = targets
  .filter((target) => targetStates.get(target.id)?.state !== 'proved')
  .map((target) => target.id)
const targetList = (ids) => (ids.length ? ids.map((id) => `<code>${esc(id)}</code>`).join(', ') : 'none')
const riemannTarget = targets.find((target) => target.id === 'riemann-invariance-42i')
const riemannStatus = riemannTarget ? targetStates.get(riemannTarget.id) : null
const riemannProved = riemannStatus?.state === 'proved'
function loadBeforeLedger() {
  const path = join(root, 'references', 'before-the-ledger.json')
  if (!existsSync(path)) return null
  let data
  try {
    data = JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    console.error(`before-the-ledger: invalid JSON (${error.message})`)
    process.exit(1)
  }
  if (data.status !== 'ready') return null
  const errors = []
  if (data.schema !== 1) errors.push('schema must be 1')
  if (typeof data.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.date)) errors.push('date must be YYYY-MM-DD')
  if (typeof data.summary !== 'string' || !data.summary.trim()) errors.push('summary is required')
  if (!Array.isArray(data.sources) || !data.sources.length) errors.push('at least one source is required')
  else {
    data.sources.forEach((source, i) => {
      if (!source || typeof source.label !== 'string' || !source.label.trim()) errors.push(`sources[${i}].label is required`)
      if (!source || typeof source.url !== 'string' || !/^https:\/\//.test(source.url)) errors.push(`sources[${i}].url must be https://`)
    })
  }
  if (data.caveat !== null && typeof data.caveat !== 'string') errors.push('caveat must be a string or null')
  if (errors.length) {
    console.error('before-the-ledger: refusing to render an incomplete entry')
    for (const error of errors) console.error(`  ! ${error}`)
    process.exit(1)
  }
  return data
}

const beforeLedger = loadBeforeLedger()
const beforeLedgerBody = beforeLedger
  ? `<section id="before-ledger" class="band">
  <div class="section-head">
    <h2>Before the ledger</h2>
    <p>Dated ${esc(beforeLedger.date)} · the formalism predates this receipt ledger.</p>
  </div>
  <p>${esc(beforeLedger.summary)}</p>
  ${beforeLedger.caveat ? `<p class="note">${esc(beforeLedger.caveat)}</p>` : ''}
  <p class="meta">Sources: ${beforeLedger.sources
    .map((source) => `<a href="${esc(source.url)}">${esc(source.label)}</a>`)
    .join(' · ')}</p>
</section>`
  : ''
const beforeLedgerLlms = beforeLedger
  ? [
      `Before the ledger: ${beforeLedger.summary} Dated ${beforeLedger.date}; sources: ${beforeLedger.sources
        .map((source) => `${source.label} (${source.url})`)
        .join(', ')}.`,
    ]
  : []

const generated = new Date().toISOString()

function badge(state) {
  return `<span class="badge badge-${esc(state)}">${esc(state)}</span>`
}

function trackBadge(version) {
  const track = trackOf(version)
  return `<span class="badge badge-track badge-track-${esc(track)}">${esc(track)}</span>`
}

function table(caption, headers, rows) {
  return `<div class="table-wrap"><table><caption class="sr-only">${esc(caption)}</caption><thead><tr>${headers
    .map((header) => `<th scope="col">${header}</th>`)
    .join('')}</tr></thead><tbody>${rows
    .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div>`
}

function layout({ title, description, path, body }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(absolute(path))}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(absolute(path))}">
<meta property="og:image" content="${esc(absolute('assets/og.svg'))}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<link rel="stylesheet" href="${href('assets/styles.css')}">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <a class="brand" href="${href()}" aria-label="42i home">42i</a>
  <nav aria-label="Site">
    <a href="${href()}#results">Results</a>
    <a href="${href('history/')}">History</a>
    <a href="${href('process/')}">Process</a>
    <a href="${href('notation/')}">Notation</a>
    <a href="${href('contract/')}">Contract</a>
    <a href="${href('ledger.json')}">ledger.json</a>
    <a href="${SITE.repo}">GitHub</a>
    <a href="${SITE.coordinate}">le.gume</a>
  </nav>
</header>
<main id="main">
${body}
</main>
<footer class="site-footer">
  <p>The ledger checks receipts and pins; it does not run Lean. A receipt is evidence, not a proof by itself.</p>
  <p>Built ${esc(generated.slice(0, 10))} · <a href="${SITE.repo}">source</a> · <a href="${href('llms.txt')}">llms.txt</a></p>
</footer>
</body>
</html>
`
}

function targetCard(target, open) {
  const status = targetStates.get(target.id)
  const by = status.by.length
    ? ` <span class="by">Recorded by ${status.by
        .map((id) => `<a href="${href(`versions/${id}/`)}">${esc(id)}</a>`)
        .join(', ')}.</span>`
    : ''
  const detailsOpen = open || status.state !== 'proved'
  return `<details class="target${status.state === 'proved' ? ' target-result' : ''}" id="target-${esc(target.id)}"${detailsOpen ? ' open' : ''}>
  <summary>
    <span class="target-summary">
      <span class="kicker">Target</span>
      ${badge(status.state)}
      <strong>${esc(target.title)}</strong>
    </span>
  </summary>
  <div class="target-body">
    <p>${esc(target.statement)}</p>
    <p class="label">Intended Lean statement${status.state === 'proved' ? ' — pinned by a verified version' : ' — not checked until a version pins it'}</p>
    <pre><code>${esc(target.formal)}</code></pre>
    <p class="meta">Target hash: <span class="hash">${esc(target.formal_sha256)}</span></p>
    ${
      target.open_lemmas.length
        ? `<p class="meta">Open lemmas on this route: ${target.open_lemmas
            .map((lemma) => `<code>${esc(lemma)}</code>`)
            .join(' · ')}</p>`
        : ''
    }
    <p class="meta">Spec: <a href="${href(target.spec.path)}">${esc(target.spec.path)}</a> <span class="hash">${esc(
      target.spec.sha256,
    )}</span></p>
    <p class="note">${esc(target.note)}${by}</p>
    ${
      target.reference
        ? `<p class="meta">External proof: <a href="${commitUrl(target.reference.repo, target.reference.commit)}">${esc(
            target.reference.title,
          )}</a> — <code>${esc(target.reference.theorem)}</code> · <a href="${esc(
            target.reference.paper,
          )}">paper</a></p>`
        : ''
    }
  </div>
</details>`
}

const isWitnessVersion = (version) =>
  String(version.checks?.command || '').includes('restore-witness.py')

const displayVersionTitle = (version) =>
  isWitnessVersion(version)
    ? version.title.replace(
        'source-built upstream claim',
        'published upstream witness (restored from the release artifact)',
      )
    : version.title

const displayVersionSummary = (version) =>
  isWitnessVersion(version)
    ? version.summary
        .replace(
          'Reconstructs the upstream source-built witness cache from',
          'Restores the published upstream witness cache from',
        )
        .replace(
          "rh-witness-action's rh-chunks-base release under",
          "rh-witness-action's rh-chunks-base release artifact (built from source by that runner) under",
        )
    : version.summary

function versionRow(version) {
  return [
    `<a href="${href(`versions/${version.id}/`)}"><strong>${esc(version.id)}</strong></a>`,
    esc(displayVersionTitle(version)),
    `<code>${esc(version.theorem.name)}</code>`,
    `<a href="${commitUrl(version.proof.repo, version.proof.commit)}"><code>${esc(
      short(version.proof.commit),
    )}</code></a>`,
    esc(version.date),
  ]
}

function conditionalRow(version) {
  return [
    `<a href="${href(`versions/${version.id}/`)}"><strong>${esc(version.id)}</strong></a>`,
    esc(displayVersionTitle(version)),
    version.hypotheses.map((hypothesis) => `<code>${esc(hypothesis)}</code>`).join(' '),
    `<a href="${commitUrl(version.proof.repo, version.proof.commit)}"><code>${esc(
      short(version.proof.commit),
    )}</code></a>`,
    esc(version.date),
  ]
}

function retractedRow(version) {
  return [
    `<a href="${href(`versions/${version.id}/`)}"><strong>${esc(version.id)}</strong></a>`,
    esc(displayVersionTitle(version)),
    esc(version.reason),
    esc(version.retracted_at.slice(0, 10)),
  ]
}

function empty(message) {
  return `<p class="empty">${message}</p>`
}

const verified = versions.filter((version) => version.status === 'verified')
const conditional = versions.filter((version) => version.status === 'conditional')
const retracted = versions.filter((version) => version.status === 'retracted')

const specPaths = [...new Set([
  ...targets.map((target) => target.spec.path),
  ...versions.map((version) => version.spec.path),
])].sort()

const openTargets = targets.filter((target) => targetStates.get(target.id)?.state !== 'proved')
const provedTargets = targets.filter((target) => targetStates.get(target.id)?.state === 'proved')
const latestVersion = [...versions].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))[0]
const firstVersion = versions.find((version) => version.id === '0.2.0') ?? versions[0]

const homeBody = `<section class="hero">
  <p class="kicker">42i · verified results</p>
  <h1>Results first.</h1>
  <p class="lead">${esc(SITE.tagline)} The deployed view leads with what is proved, what is conditional, and what the evidence rests on. Every version, receipt, commit and fingerprint is still kept below and under <a href="${href('history/')}">History</a>.</p>
  <dl class="stats">
    <div><dt>Verified</dt> <dd data-stat="verified" data-value="${counts.verified}">${counts.verified}</dd></div>
    <div><dt>Conditional</dt> <dd data-stat="conditional" data-value="${counts.conditional}">${counts.conditional}</dd></div>
    <div><dt>Targets</dt> <dd data-stat="proved" data-value="${counts.proved}" data-total="${counts.targets}">${counts.proved} proved<span class="of"> · ${counts.targets - counts.proved} unproved</span></dd></div>
  </dl>
  <p class="note"><strong>At a glance:</strong> ${openTargets.length ? openTargets.map((target) => `<code>${esc(target.id)}</code> is ${esc(targetStates.get(target.id).state)}`).join(' · ') : 'all posed targets are proved'}. Proved targets: ${targetList(provedTargetIds)}.</p>
  ${
    riemannProved
      ? `<p class="note"><strong>Riemann target provenance:</strong> Targets are proved from receipts. One is discharged through an externally published Lean witness imported as a build artifact (<a href="${href(`versions/${esc(riemannStatus.by[0])}/`)}">${esc(riemannStatus.by[0])}</a>, restored from <a href="https://github.com/james-gibson/rh-witness-action/actions/runs/52424503611">rh-witness-action run 52424503611</a>, claim <code>lean-claim:ac2d64564163e52c</code>); the ledger records the checked bridge <code>h_bridge_iff_zeros_on_line</code>, the conditional target hash <span class="hash">${esc(riemannTarget.formal_sha256)}</span> and the stronger proving-version hash <span class="hash">dc956f2c…</span> in its receipt. It does not recompile upstream from source in this build.</p>`
      : `<p class="note"><strong>Riemann target:</strong> <code>riemann-invariance-42i</code> is ${esc(riemannStatus?.state ?? 'unproved')}; the ledger target remains separate from external references.</p>`
  }
</section>

${beforeLedgerBody}

<section id="results" class="band">
  <div class="section-head">
    <h2>The results</h2>
    <p>Statuses are derived from signed receipts, never authored. Open and conditional targets are shown in full; proved results expand for the exact Lean statement, pins and note.</p>
  </div>
  <div class="frontier">
    ${openTargets.length ? openTargets.map((target) => targetCard(target, true)).join('\n') : empty('No open target is recorded.')}
  </div>
  <h3 class="results-subhead">Proved targets <span class="of">${provedTargets.length} of ${targets.length}</span></h3>
  <div class="results-grid">
    ${provedTargets.length ? provedTargets.map((target) => targetCard(target, false)).join('\n') : empty('No target is proved yet.')}
  </div>
</section>

<section id="scope" class="band">
  <div class="section-head">
    <h2>Reading the results</h2>
    <p>The short version; the full method, limits and record history are one link away.</p>
  </div>
  <p><strong>Conditional ≠ verified; checked component ≠ target proof.</strong> A proved target is a pinned claim, not a difficulty score. A conditional version proves a statement with named hypotheses; it does not assert the hypotheses or discharge the target.</p>
  <p><strong>42i is the point.</strong> The ledger publishes checked components, conditional results, and proved targets. ${riemannProved ? `<code>riemann-invariance-42i</code> is proved because a verified version imported a published upstream Lean witness, proved the equivalence that lets it apply, and rolled the conditional statement up into an unconditional receipt — the ledger did not prove that theorem, it recorded one that does. A proved target is a pinned claim, not a difficulty score, and this one is not a claim to have settled RH.` : `<code>riemann-invariance-42i</code> stays unproved until a verified version pins its statement; external references remain separate.`}</p>
  <p class="note"><strong>Target scope:</strong> proved: ${targetList(provedTargetIds)} · unproved: ${targetList(unprovedTargetIds)}.</p>
  <p class="meta"><a href="${href('process/')}">Method, limits and the verified gate</a> · <a href="${href('contract/')}">Contract</a> · <a href="${href('notation/')}">Notation</a> · <a href="${href('history/')}">All ${versions.length} records</a></p>
</section>

<section id="records" class="band split">
  <div>
    <h2>Signed records</h2>
    <p>The history is append-only and nothing has been removed. There are <strong>${versions.length}</strong> records across ${TRACKS.length} tracks: <a href="${href('history/#verified')}">${counts.tracks['analytic-verified']} analytic-verified</a> (${counts.verified} verified, ${counts.conditional} conditional, ${counts.retracted} retracted), <a href="${href('history/#negative-control')}">${counts.tracks['negative-control']} falsified / obstructed negative controls</a>, and <a href="${href('history/#correspondence')}">${counts.tracks.correspondence} cross-domain correspondences</a>. Only the analytic track feeds the headline verified count and the target tally.</p>
    <p class="meta">Latest: <a href="${href(`versions/${latestVersion.id}/`)}"><code>${esc(latestVersion.id)}</code></a> — ${esc(latestVersion.title)}${firstVersion ? ` · Earliest pinned record: <a href="${href(`versions/${firstVersion.id}/`)}"><code>${esc(firstVersion.id)}</code></a>` : ''}</p>
  </div>
  <aside class="aside">
    <h3>Keep the trail</h3>
    <p>Records stay immutable. A proof change is a new record; a withdrawal is a retracted record with its reason and timestamp.</p>
    <ul class="links">
      <li><a href="${href('history/')}">Full record history</a></li>
      <li><a href="${href('process/')}">How results are recorded</a></li>
      <li><a href="${href('contract/')}">Verification contract</a></li>
      <li><a href="${href('ledger.json')}">ledger.json</a></li>
    </ul>
  </aside>
</section>`

const negativeControl = versions.filter((version) => version.status === 'verified' && trackOf(version) === 'negative-control')
const correspondence = versions.filter((version) => version.status === 'verified' && trackOf(version) === 'correspondence')
const trackFilterBar = `<div class="track-filter" role="group" aria-label="Filter verified records by track">
  <span class="track-filter-label">Track:</span>
  <button type="button" data-track-filter="all" aria-pressed="true">All (${verified.length})</button>
  ${TRACKS.map((track) => `<button type="button" data-track-filter="${esc(track)}" aria-pressed="false">${esc(track)} (${verified.filter((v) => trackOf(v) === track).length})</button>`).join(' ')}
</div>`
const trackFilterScript = `<script>
(function () {
  var bar = document.querySelector('.track-filter');
  if (!bar) return;
  var rows = Array.prototype.slice.call(document.querySelectorAll('#verified tbody tr[data-track]'));
  bar.addEventListener('click', function (e) {
    var button = e.target.closest('button[data-track-filter]');
    if (!button) return;
    var track = button.getAttribute('data-track-filter');
    bar.querySelectorAll('button').forEach(function (b) {
      b.setAttribute('aria-pressed', b === button ? 'true' : 'false');
    });
    rows.forEach(function (row) {
      row.hidden = track !== 'all' && row.getAttribute('data-track') !== track;
    });
  });
})();
</script>`
const verifiedTable = `<div class="table-wrap"><table>
  <caption class="sr-only">Verified versions</caption>
  <thead><tr><th scope="col">Version</th><th scope="col">Title</th><th scope="col">Track</th><th scope="col">Theorem</th><th scope="col">Proof commit</th><th scope="col">Date</th></tr></thead>
  <tbody>${verified
    .map((version) => {
      const cells = versionRow(version)
      return `<tr data-track="${esc(trackOf(version))}">${cells.slice(0, 2).map((cell) => `<td>${cell}</td>`).join('')}<td>${trackBadge(version)}</td>${cells.slice(2).map((cell) => `<td>${cell}</td>`).join('')}</tr>`
    })
    .join('')}</tbody>
</table></div>`

const historyBody = `<section class="hero">
  <p class="kicker">Record history</p>
  <h1>Every signed record, kept.</h1>
  <p class="lead">The deployed results view leads with outcomes; this archive keeps the full append-only trail of versions, receipts, commits and retractions. Negative controls and cross-domain correspondences are tagged by track and do not inflate the headline verified count.</p>
</section>

<section id="verified" class="band">
  <div class="section-head">
    <h2>Verified versions</h2>
    <p>Unconditional: no open hypotheses, zero <code>sorry</code>, standard axioms. Filter the table by track; only <code>analytic-verified</code> feeds the headline count and the proved targets.</p>
  </div>
  ${trackFilterBar}
  ${
    verified.length
      ? verifiedTable
      : empty('No verified versions yet. A version appears here only after <code>add-version</code> accepts a receipt with <code>status: verified</code>, zero <code>sorry</code>, and the standard axioms.')
  }
  ${trackFilterScript}
</section>

${
  negativeControl.length
    ? `<section id="negative-control" class="band">
  <div class="section-head">
    <h2>Falsified / Obstructed Routes</h2>
    <p>Negative controls: scope-boundary proofs, refuted lifts, and natural definitions unavailable at the zeros. Each receipt is checked Lean; none is an analytic proof of the target.</p>
  </div>
  ${table('Falsified and obstructed routes', ['Version', 'Title', 'Verdict', 'Theorem', 'Date'], negativeControl.map((version) => [
    `<a href="${href(`versions/${version.id}/`)}"><strong>${esc(version.id)}</strong></a>`,
    esc(version.title),
    `<code>${esc(version.verdict ?? 'negative-control')}</code>`,
    `<code>${esc(version.theorem.name)}</code>`,
    esc(version.date),
  ]))}
</section>`
    : ''
}

${
  correspondence.length
    ? `<section id="correspondence" class="band">
  <div class="section-head">
    <h2>Cross-Domain Correspondences</h2>
    <p>Structural matches across domains, each labelled with what matches and what breaks. Analytic obligations stay in the analytic track; these receipts are not transferred proofs. Machine-readable: <a href="${href('correspondences.json')}"><code>correspondences.json</code></a>.</p>
  </div>
  ${table('Cross-domain correspondences', ['Version', 'Title', 'Theorem', 'Proof commit', 'Date'], correspondence.map((version) => [
    `<a href="${href(`versions/${version.id}/`)}"><strong>${esc(version.id)}</strong></a>`,
    esc(version.title),
    `<code>${esc(version.theorem.name)}</code>`,
    `<a href="${commitUrl(version.proof.repo, version.proof.commit)}"><code>${esc(short(version.proof.commit))}</code></a>`,
    esc(version.date),
  ]))}
</section>`
    : ''
}

<section id="conditional" class="band">
  <div class="section-head">
    <h2>Conditional versions</h2>
    <p>A machine-checked theorem with named hypotheses. It proves the conditional statement, not the target.</p>
  </div>
  ${
    conditional.length
      ? table(
          'Conditional versions',
          ['Version', 'Title', 'Hypotheses', 'Proof commit', 'Date'],
          conditional.map(conditionalRow),
        )
      : empty('No conditional versions yet. A conditional version names the hypotheses its theorem takes, such as <code>H_pos</code> and <code>H_cal</code>.')
  }
</section>

${
  retracted.length
    ? `<section id="retracted" class="band">
  <div class="section-head">
    <h2>Retracted versions</h2>
    <p>Kept for history. A retraction is a decision with a reason, not a deletion.</p>
  </div>
  ${table('Retracted versions', ['Version', 'Title', 'Reason', 'Retracted'], retracted.map(retractedRow))}
</section>`
    : ''
}

<p class="back"><a href="${href()}">← Results</a> · <a href="${href('process/')}">Process</a> · <a href="${href('contract/')}">Contract</a></p>`

const sec_limits = `<section id="limits" class="band">
  <h2>What “verified” does not mean</h2>
  <p>A verified version may be trivial. The standard measures fidelity to a pinned statement, not difficulty: a four-line <code>cases a &lt;;&gt; rfl</code> and a five-thousand-line analytic proof both read <code>verified</code>. The typechecker confirms the statement, not the mathematics.</p>
  <p>It also does not mean the repository is globally <code>sorry</code>-free. The checked module is clean, and the open bridge is a named hypothesis <code>H_bridge</code> (no <code>sorry</code>) in <code>FortyTwoI/Analytic.lean</code>; a <code>sorry</code> elsewhere in the repository would still be outside that receipt.</p>
</section>`
const sec_claims = `<section id="claims-scope" class="band">
  <h2>Scope: 42i, not RH</h2>
  <p><strong>42i is the point.</strong> Solving Riemann Hypothesis was a prototype.
  Publish accurate checked components, verified <code>42i</code>, conditional results, and explicitly
  open obligations whenever evidence supports them; don’t withhold <code>42i</code> work merely
  because <code>riemann-invariance-42i</code> / Riemann Hypothesis isn’t solved.</p>
  <p><strong>Conditional ≠ verified; checked component ≠ target proof.</strong>
  Failure to prove RH doesn’t invalidate independently checked <code>42i</code>; it also doesn’t
  prove RH false or allow claims stronger than evidence. <strong>Correct accurate nothing more.</strong></p>
  <p><strong>The Riemann target now.</strong> <code>riemann-invariance-42i</code> is proved in the
  ledger by version <code>0.42.424202612290418</code>: the published upstream Lean witness restored
  from <code>rh-witness-action</code>'s release artifact supplies <code>riemannZeta_eq_zero_re</code>,
  and the checked bridge <code>h_bridge_iff_zeros_on_line</code> applies it to the 42i target. That
  is a witness import, not a fresh local proof of RH from the 42i coordinate; historical conditional
  versions retain their labels. The ledger records an exact reformulation, counts are generated, statuses are
  derived, and the part the guard cannot check — whether the recorded statement is the one meant
  — is written on the <a href="${href('contract/')}">contract</a>.</p>
</section>`
const sec_verified_means = `<section id="verified-means" class="band split">
  <div>
    <h2>What “verified” means</h2>
    <p>A version is a record plus a receipt. Four checks must agree before the record can say
    <code>verified</code>:</p>
    <ol class="checks">
      <li><strong>Pinned inputs.</strong> The proof repository, commit, toolchain and mathlib
      commit are fixed in the record.</li>
      <li><strong>The build passes.</strong> The receipt says <code>build: pass</code> and carries
      the run URL that produced it.</li>
      <li><strong>No escape hatch.</strong> <code>sorry_count</code> is zero, and every axiom is
      within Lean's three standard ones.</li>
      <li><strong>The statement is pinned.</strong> The Lean text hashes to
      <code>statement_sha256</code>; the fingerprint covers the whole record.</li>
    </ol>
    <p><a href="${href('contract/')}">The full verification contract</a> names the fields, the
    statuses, and what the guard cannot check.</p>
  </div>
  <aside class="aside">
    <h3>The brief</h3>
    <p>The formal work targets the 42i brief. Each version pins a snapshot, so a later edit to
    the live brief does not rewrite what was verified.</p>
    <ul class="links">
      ${specPaths.map((path) => `<li><a href="${href(path)}">${esc(path)}</a></li>`).join('')}
    </ul>
    <h3>Read with it</h3>
    <ul class="links">
      <li><a href="${SITE.coordinate}">A coordinate, not a proof</a> — what 42i measures, and what stays open.</li>
      <li><a href="${SITE.reading}">Pearl</a> — the rotation reading, re-run in one request.</li>
    </ul>
  </aside>
</section>`
const sec_not = `<section id="not" class="band">
  <div class="section-head">
    <h2>What it does not mean</h2>
  </div>
  <p>A verified version proves its recorded Lean statement under its pinned toolchain. It does not
  prove the Riemann hypothesis unless the statement is the target's, the version carries no open
  hypotheses, and the target's own status says <code>proved</code>. A conditional version is a
  formal result about a conditional statement; it is not a proof of RH. This ledger will not say
  otherwise, whatever a commit message claims.</p>
  <p class="meta">The guard is the gate: <code>npm run build</code> runs the ledger checks and then
  the site checks. A record that cannot defend its receipt stops the deploy.</p>
</section>`
const sec_add = `<section id="add" class="band">
  <div class="section-head">
    <h2>Add a version</h2>
    <p>The proof repository's CI produces a candidate receipt. This repository records it, verifies
    the internal consistency, and publishes it.</p>
  </div>
  <pre><code>node scripts/add-version.mjs path/to/receipt.json
npm run build</code></pre>
  <p>The script computes the spec and statement hashes, refuses to overwrite an existing version,
  and writes <code>receipts/&lt;id&gt;.json</code> and <code>versions/&lt;id&gt;.json</code>. It
  refuses <code>verified</code> when a hypothesis is present, <code>sorry</code> is non-zero, the
  build failed, or an axiom is outside the allowlist. See the <a href="${href('contract/')}">contract</a>
  for the field list.</p>
</section>`

const processBody = `<section class="hero">
  <p class="kicker">Process</p>
  <h1>How the ledger records a result.</h1>
  <p class="lead">The deployed page is results-first; this page keeps the full method, the limits of “verified”, the scope of 42i versus RH, and how a new record is added.</p>
</section>

${sec_limits}

${sec_claims}

${sec_verified_means}

${sec_not}

${sec_add}

<p class="back"><a href="${href()}">← Results</a> · <a href="${href('history/')}">History</a> · <a href="${href('contract/')}">Contract</a></p>`

const contractBody = `<article class="prose">
  <p class="kicker">Contract</p>
  <h1>What a verified version is</h1>
  <p class="lead">This repository owns the ledger, not the Lean development. A version is a record
  plus a receipt. The record pins the inputs; the receipt is the evidence a build produced them.
  The guard checks that the two agree and that every hash matches. It does not run Lean.</p>

  <h2>The record</h2>
  <p>Each file in <code>versions/</code> is immutable once published. Its fields:</p>
  <div class="table-wrap"><table>
    <caption class="sr-only">Version record fields</caption>
    <thead><tr><th scope="col">Field</th><th scope="col">What it pins</th></tr></thead>
    <tbody>
      <tr><td><code>id</code>, <code>date</code>, <code>title</code>, <code>summary</code></td><td>the label and the one-paragraph claim</td></tr>
      <tr><td><code>status</code></td><td><code>verified</code>, <code>conditional</code>, or <code>retracted</code></td></tr>
      <tr><td><code>track</code></td><td>optional: <code>analytic-verified</code> (the default for records without the field), <code>negative-control</code>, or <code>correspondence</code></td></tr>
      <tr><td><code>spec</code></td><td>the brief snapshot and its SHA-256</td></tr>
      <tr><td><code>proof</code></td><td>repository, commit, file, Lean toolchain, mathlib commit</td></tr>
      <tr><td><code>theorem</code></td><td>the Lean name, the exact statement text, and its hash; optionally <code>covers</code>, the statements a receipt theorem rolls up</td></tr>
      <tr><td><code>checks</code></td><td>build result, <code>sorry</code> count, axioms, allowed axioms, run URL, command, timestamp, receipt hash</td></tr>
      <tr><td><code>hypotheses</code></td><td>the named hypotheses the theorem takes</td></tr>
      <tr><td><code>fingerprint</code></td><td>SHA-256 over the canonical record, receipt hash included</td></tr>
    </tbody>
  </table></div>

  <h2>The numbering</h2>
  <p>From <code>0.42.4242</code> onward an id continues the published patch
  number with <code>0</code>, the two-digit year, month and day
  (<code>YYMMDD</code>), and a time of day <code>hhmm</code> on a
  <strong>42-minute clock</strong>: <code>hh</code> counts 42-minute hours
  (00&ndash;34) and <code>mm</code> the minutes inside one (00&ndash;41). The date
  and time are <strong>UTC</strong>, not local time. So
  <code>0.42.424202612212822</code> is 2026-12-21, 28 hours and 22 minutes after
  midnight in 42-minute hours (19:58 UTC). The id must encode the record's own
  <code>date</code> and <code>checks.built_at</code>; <code>add-version</code>
  refuses anything else. The patch stays numeric and fixed-width, so versions
  still sort chronologically. For example, <code>0.42.424202612290418</code> encodes 2026-12-29
  at 04:18 on the 42-minute clock. Earlier ids are immutable history and are not
  re-checked.</p>

  <h2>The checks</h2>
  <div class="table-wrap"><table>
    <caption class="sr-only">What the guard checks</caption>
    <thead><tr><th scope="col">Check</th><th scope="col">It refuses</th></tr></thead>
    <tbody>
      <tr><td>Spec hash</td><td>a version whose brief snapshot changed</td></tr>
      <tr><td>Build</td><td>a version whose receipt says the build failed</td></tr>
      <tr><td><code>sorry_count</code></td><td>any <code>sorry</code> in a verified or conditional version</td></tr>
      <tr><td>Axioms</td><td>anything outside <code>propext</code>, <code>Classical.choice</code>, <code>Quot.sound</code>; <code>sorryAx</code> always</td></tr>
      <tr><td>Statement hash</td><td>a record whose statement text does not hash to its pin</td></tr>
      <tr><td>Receipt</td><td>a receipt that disagrees with the record, or a record whose receipt hash changed</td></tr>
      <tr><td>Fingerprint</td><td>any edit to a published record</td></tr>
      <tr><td>Status rules</td><td><code>verified</code> with hypotheses; <code>conditional</code> without them; a retraction without a reason</td></tr>
      <tr><td>Target</td><td>a version that targets a statement other than the target's</td></tr>
    </tbody>
  </table></div>

  <h2>The statuses</h2>
  <div class="table-wrap"><table>
    <caption class="sr-only">Version statuses</caption>
    <thead><tr><th scope="col">Status</th><th scope="col">What it claims</th></tr></thead>
    <tbody>
      <tr><td>${badge('verified')}</td><td>The build passes, no <code>sorry</code>, axioms within the allowlist, and the theorem has no open hypotheses.</td></tr>
      <tr><td>${badge('conditional')}</td><td>The same checks pass, but the theorem takes named hypotheses. It proves a conditional statement, not the target.</td></tr>
      <tr><td>${badge('retracted')}</td><td>Kept for history with a reason and a timestamp. A retraction does not delete the evidence.</td></tr>
    </tbody>
  </table></div>

  <h2>The tracks</h2>
  <p>Every receipt still passes the same build, <code>sorry</code>, axiom and hash checks. The
  <code>track</code> field says what kind of claim it is. <code>analytic-verified</code> is the
  primary track and the only one that feeds the headline verified count and the proved-target tally;
  records published before this field existed default to it. <code>negative-control</code> holds
  scope-boundary proofs, refuted lifts and obstructed definitions, so dead ends reinforce credibility
  without inflating the verified count. <code>correspondence</code> holds cross-domain structural
  matches, each labelled with what matches structurally and what breaks; no analytic obligation is
  transferred from a physical analogy.</p>

  <h2>The fingerprint</h2>
  <p>The fingerprint is a SHA-256 over the canonical JSON of the record, with the fingerprint field
  removed and the receipt hash included. Change a commit, a statement, an axiom, a timestamp, or a
  byte of the receipt, and the fingerprint no longer matches. The site prints it on every version
  page; <code>ledger.json</code> carries it too.</p>

  <h2>The target rule</h2>
  <p>A target is a claim with an intended Lean statement. Its status is computed from the versions:
  <strong>proved</strong> only when a <code>verified</code> version pins the target and carries no
  hypotheses; <strong>conditional</strong> when a conditional version pins it; <strong>unproved</strong>
  otherwise. A version pins a target by its own theorem name or statement hash, or by an entry in
  the receipt's <code>covers</code>; a target that declares <code>lean_name</code> is matched by
  that fully qualified name (or a <code>covers</code> entry with that name). A <code>covers</code>
  entry carries the target's exact statement and statement hash, so one stronger roll-up theorem
  can witness several targets. This is why a proving version's own <code>theorem.statement_sha256</code>
  may differ from the target's <code>formal_sha256</code> when it covers a conditional target with a
  stronger unconditional theorem: the target hash stays pinned in the <code>covers</code> entry.
  No one edits the target's status.</p>
  <p><strong>Witness imports.</strong> A proof repository may restore published build artifacts (for example the
  <code>rh-witness-action</code> release cache, built from source by the witness runner) and import
  them. The receipt records the proof commit and command; the axiom line traverses imported
  declarations, so an outside axiom such as <code>sorryAx</code> would appear. The ledger does not
  recompile upstream from source; the witness provenance lives in the proof repository and the
  version record.</p>

  <h2>Reading the machine index</h2>
  <p>Some names appear twice on purpose, and some fields are absent on older records:</p>
  <ul>
    <li><code>formal_sha256</code> on a target and <code>statement_sha256</code> on a version's
    theorem are the same value seen from the two sides of the join: a target is proved only when a
    version's pinned statement hashes to the target's formal statement. The guard joins on the
    value, not the field name.</li>
    <li><code>sorry_files</code> in a receipt is the scan scope - the files in the pinned import
    closure - not a list of files containing <code>sorry</code>. <code>sorry_count</code> is the
    count; a receipt with <code>sorry_count: 0</code> and eleven scanned files is correct.</li>
    <li>Records written before 0.22.0 may omit <code>schema</code>, <code>sorry_scope</code>,
    <code>repo_sorry_count</code> and <code>sorry_files</code>. Field presence varies by generation;
    a consumer should treat them as optional.</li>
    <li><code>generated</code> in <code>ledger.json</code> is the build's write time, not an as-of
    date for the corpus it summarises.</li>
  </ul>

  <h2>What H_bridge is</h2>
  <p><code>H_bridge</code> is a named open hypothesis, not an axiom of the ledger:
  <code>∀ s : ℂ, NontrivialZero s → 0 ≤ Departure s</code>, with
  <code>Departure s = s.re − 1 / 2</code> and <code>Wobble s = |Departure s|</code>.
  In words, no nontrivial zero of the zeta function lies strictly to the left of the critical
  line — a one-sided sign, or left barrier. It is the folded-charge agreement at a displaced 42i
  zero: the two sides of the reflection <code>s ↦ 1 − s</code> must not disagree about which
  side the zero is on.</p>
  <p>That one side is enough because mirror closure of the nontrivial zeros
  (<code>H_zero_symmetry</code>, from the functional equation) is already checked. A zero
  strictly left of <code>1/2</code> has a mirror strictly right of it; ruling out the left
  side therefore pins every zero to <code>Re = 1/2</code>, i.e. zero wobble and RH. The
  equivalence web is checked: <code>H_bridge ↔ H_pos ↔ RhStatement</code> and
  <code>(∀ n, 0 ≤ (liCoeffPair n).re) ↔ RhStatement</code>. Failure of <code>H_bridge</code>
  is equivalent to a left-charged nontrivial zero, and to some Li coefficient having negative
  real part. None of these sides is asserted; <code>riemann_invariance_42i</code> takes
  <code>h_bridge : H_bridge</code> as an explicit argument.</p>

  <h2>Fidelity, not difficulty</h2>
  <p>A verified version may be trivial. The standard measures fidelity to a pinned statement, not
  difficulty: a four-line <code>cases a &lt;;&gt; rfl</code> and a five-thousand-line analytic proof
  both read <code>verified</code>. That is intentional; the typechecker confirms the statement, not
  the mathematics.</p>
  <p>Nor is a version a claim that the whole repository is <code>sorry</code>-free. It is checked
  against its pinned module and commit; a <code>sorry</code> elsewhere in the repository is outside
  that receipt.</p>

  <h2>What the guard cannot check</h2>
  <p>It cannot re-run Lean, audit mathlib, or know that the recorded statement is the theorem you
  meant. The receipt's <code>run_url</code> is the external witness, and the pinned commit and
  toolchain are what make a re-run possible. The guard enforces that the receipt and the record
  agree; a human or CI still has to produce the receipt.</p>

  <h2>Add a version</h2>
  <pre><code>node scripts/add-version.mjs path/to/receipt.json
npm run build</code></pre>
  <p>The candidate carries the same fields as the record, minus the fingerprint and the receipt
  hash. The script fills the spec and statement hashes, refuses an existing id, writes the receipt
  and the record, and validates both. A failed validation deletes both files.</p>

  <h2>What a verified version is not</h2>
  <p>It is not a proof of the Riemann hypothesis by itself, and this site never labels it one. The
  target's status is the only place that claim can appear, and only when the formal conditions are
  met.</p>

  <p>The proof part is public Lean4 tracking: each version pins its toolchain, its mathlib and
  proof commits, and a re-runnable command, so anyone can re-derive the receipt. If the notation is
  bad, it fails <em>in public</em> — the changed statement no longer matches its pinned hash — not
  in a private log.</p>

  <p class="back"><a href="${href()}">← All versions</a></p>
</article>`

function coversBlock(version) {
  const covers = Array.isArray(version.theorem.covers) ? version.theorem.covers : []
  if (!covers.length) return ''
  const rows = covers.map(
    (entry) => `<tr><td><code>${esc(entry.name)}</code></td>
<td><pre><code>${esc(entry.statement)}</code></pre></td></tr>`,
  )
  return `  <h2>Rolled up</h2>
  <p>This version pins a receipt: a theorem that references the ${covers.length} statement${
    covers.length === 1 ? '' : 's'
  } below, so its axiom line is evidence for all of them at once. Each row is the exact statement as the proof repository prints it.</p>
  <div class="table-wrap"><table>
    <caption class="sr-only">Statements rolled up by the receipt</caption>
    <thead><tr><th scope="col">Name</th><th scope="col">Statement</th></tr></thead>
    <tbody>${rows.join('\n')}</tbody>
  </table></div>
`
}

function versionPage(version) {
  const pageTitle = displayVersionTitle(version)
  const pageSummary = displayVersionSummary(version)
  const target = version.target ? targets.find((candidate) => candidate.id === version.target) : null
  const mathlib = version.proof.mathlib
    ? `<a href="https://github.com/leanprover-community/mathlib4/commit/${esc(version.proof.mathlib)}"><code>${esc(
        short(version.proof.mathlib),
      )}</code></a>`
    : '<span class="muted">none</span>'
  const hypotheses = version.hypotheses.length
    ? `<ul class="chips">${version.hypotheses
        .map((hypothesis) => `<li><code>${esc(hypothesis)}</code></li>`)
        .join('')}</ul>`
    : '<p>None. This version is unconditional.</p>'
  const targetLine = target
    ? `<p class="meta">Target: <a href="${href()}#target-${esc(target.id)}">${esc(target.title)}</a> — ${badge(
        targetStates.get(target.id).state,
      )}</p>`
    : ''
  return `<article class="prose version">
  <p class="kicker">Version ${esc(version.id)} · ${esc(version.date)}</p>
  <h1>${esc(pageTitle)}</h1>
  ${isWitnessVersion(version) ? `<p class="note"><strong>Provenance note:</strong> the upstream witness was built from source by the <code>rh-witness-action</code> runner; this ledger restores that published release artifact and checks the axiom line over its imported declarations rather than recompiling upstream in this build. The displayed title and summary are an amended presentation; the immutable signed record keeps the original fields “source-built upstream claim” / “source-built witness cache” in <a href="${href(`ledger.json`)}">ledger.json</a> and the receipt.</p>` : ''}
  <p class="lead">${esc(pageSummary)}</p>
  <p>${badge(version.status)} ${trackBadge(version)} ${targetLine}</p>
  ${
    version.route
      ? `<p class="meta">Lab route: <code>${esc(version.route)}</code>${version.milestone ? ` · Milestone: <code>${esc(version.milestone)}</code>` : ''}${version.bundle?.length ? ` · ${version.bundle.length} checked declarations in the bundle` : ''}</p>`
      : ''
  }
  ${
    version.verdict
      ? `<p class="note"><strong>Negative-control verdict:</strong> <code>${esc(version.verdict)}</code>. This is a checked Lean statement about a dead end or scope boundary, not a proof of the target.</p>`
      : ''
  }
  ${
    version.matches || version.breaks
      ? `<p class="note"><strong>Structural match:</strong> ${esc(version.matches ?? '—')}</p>
  <p class="note"><strong>Where it breaks:</strong> ${esc(version.breaks ?? '—')}</p>
  ${version.statement_scope ? `<p class="note"><strong>Statement scope:</strong> ${esc(version.statement_scope)}</p>` : ''}
  <p class="meta">This receipt checks a Lean statement about 42i's own shape definitions; the structural match and the break are editorial, not certified by the receipt. No external theorem is claimed or transferred. Analytic obligations remain in the analytic-verified track.</p>`
      : ''
  }

  <h2>The theorem</h2>
  <p class="label">Pinned Lean statement</p>
  <pre><code>${esc(version.theorem.statement)}</code></pre>
  <p class="meta">Name: <code>${esc(version.theorem.name)}</code> · Statement hash:
  <span class="hash">${esc(version.theorem.statement_sha256)}</span></p>
${coversBlock(version)}

  <h2>Pins</h2>
  ${table('Proof pins', ['What', 'Value'], [
    ['Spec', `<a href="${href(version.spec.path)}">${esc(version.spec.path)}</a><br><span class="hash">${esc(version.spec.sha256)}</span>`],
    ['Repository', `<a href="${esc(version.proof.repo)}">${esc(version.proof.repo)}</a>`],
    ['Commit', `<a href="${commitUrl(version.proof.repo, version.proof.commit)}"><code>${esc(version.proof.commit)}</code></a>`],
    ['File', `<code>${esc(version.proof.path)}</code>`],
    ['Toolchain', `<code>${esc(version.proof.toolchain)}</code>`],
    ['Mathlib', mathlib],
  ])}

  <h2>Checks</h2>
  ${table('Build checks', ['Check', 'Value'], [
    ['Build', `<code>${esc(version.checks.build)}</code>`],
    ['Sorry count', `<code>${esc(version.checks.sorry_count)}</code>`],
    ['Axioms', version.checks.axioms.length ? version.checks.axioms.map((axiom) => `<code>${esc(axiom)}</code>`).join(' ') : '<span class="muted">none</span>'],
    ['Allowed', version.checks.allowed_axioms.map((axiom) => `<code>${esc(axiom)}</code>`).join(' ')],
    ['Run', `<a href="${esc(version.checks.run_url)}">${esc(version.checks.run_url)}</a>`],
    ['Built at', `<code>${esc(version.checks.built_at)}</code>`],
    ['Command', `<code>${esc(version.checks.command)}</code>`],
  ])}

  <h2>Hypotheses</h2>
  ${hypotheses}

  ${
    String(version.checks.command || '').includes('restore-witness.py')
      ? `<h2>Witness provenance</h2>
  <p>This version's build restores the published upstream witness build cache from the
  <code>rh-witness-action</code> release (<code>rh-chunks-base</code>, run
  52424503611, claim <code>lean-claim:ac2d64564163e52c</code>) with
  <code>scripts/restore-witness.py</code> and imports the resulting <code>Main.olean</code>.
  The witness artifacts were built from source by the witness runner; this job restores them as a
  published build artifact and the axiom check traverses imported constants, so a non-standard
  axiom would show. The ledger does not recompile the upstream proof from source in this job.</p>`
      : ''
  }

  <h2>Receipt and fingerprint</h2>
  <p>Receipt: <a href="${href(`receipts/${version.id}.json`)}"><code>receipts/${esc(version.id)}.json</code></a>
  · SHA-256 <span class="hash">${esc(version.checks.receipt_sha256)}</span></p>
  <p>Fingerprint: <span class="hash">${esc(version.fingerprint)}</span></p>

  <h2>Reproduce</h2>
  <p>The receipt was produced by the pinned repository. Re-run the same command at the same commit
  and compare the statement hash and the receipt:</p>
  <pre><code>git clone ${esc(version.proof.repo)}
cd ${esc(repoName(version.proof.repo))}
git checkout ${esc(version.proof.commit)}
${esc(version.checks.command)}</code></pre>
  <p>The ledger cannot run this for you; the <a href="${esc(version.checks.run_url)}">run URL</a>
  is the external witness.</p>

  <h2>What would invalidate this version</h2>
  <ul>
    <li>A different proof commit, toolchain, or mathlib commit.</li>
    <li>A change to the pinned statement, or a receipt that no longer hashes to its pin.</li>
    <li>A re-run that reports a non-zero <code>sorry</code> count or an axiom outside the allowlist.</li>
    <li>A verdict that the statement is not the one the target names.</li>
  </ul>

  <p class="back"><a href="${href()}">← All versions</a></p>
</article>`
}

// --- notation index (curated, not derived) --------------------------------
const minorOf = (id) => parseInt(id.split('.')[1] ?? '0', 10)

// The primitives a notation layer reuses. Authored on purpose: these tags are a
// curated index of the notation ring, not a status. A version may carry several.
const PRIMITIVES = {
  '0.19.0': ['± parity'],
  '0.20.0': ['line'],
  '0.21.0': ['± parity'],
  '0.22.0': ['± parity', 'fold'],
  '0.23.0': ['fold', 'line'],
  '0.24.0': ['fold', 'line'],
  '0.25.0': ['line', '± parity'],
  '0.26.0': ['line', 'fold'],
  '0.27.0': ['± parity', 'fold'],
  '0.28.0': ['fold'],
  '0.29.0': ['line', '± parity'],
  '0.30.0': ['± parity', 'fold'],
  '0.31.0': ['± parity', 'fold'],
  '0.32.0': ['line', '± parity'],
  '0.33.0': ['± parity', 'fold'],
  '0.34.0': ['fold', '± parity'],
  '0.35.0': ['± parity', 'fold', 'line'],
  '0.36.0': ['fold', 'line'],
  '0.37.0': ['line', '± parity'],
  '0.38.0': ['line', 'fold'],
  '0.39.0': ['line', 'zero/seed', '± parity'],
  '0.40.0': ['line'],
  '0.41.0': ['line', '± parity'],
  '0.42.0': ['line', 'fold'],
  '0.42.42': ['line'],
  '0.42.4242': ['fold', 'line'],
  '0.42.424202612231316': ['fold'],
  '0.42.424202612231406': ['fold'],
  '0.42.424202612240011': ['line', 'fold'],
  '0.42.424202612240111': ['± parity', 'line'],
  '0.42.424202612240204': ['± parity', 'line'],
  '0.42.424202612240226': ['± parity', 'zero/seed'],
  '0.42.424202612240236': ['± parity', 'zero/seed'],
  '0.42.424202612240400': ['fold', '± parity'],
  '0.42.424202612240412': ['fold', 'line'],
  '0.42.424202612240424': ['fold', 'line'],
  '0.42.424202612240433': ['fold', 'zero/seed'],
  '0.42.424202612240505': ['fold', 'line'],
  '0.42.424202612240604': ['fold', 'line'],
  '0.42.424202612240615': ['fold', 'line'],
  '0.42.424202612240637': ['line', 'zero/seed'],
  '0.42.424202612240734': ['line', '± parity'],
  '0.42.424202612240740': ['± parity', 'line'],
  '0.42.424202612240811': ['± parity', 'line'],
  '0.42.424202612240817': ['line', 'zero/seed'],
  '0.42.424202612240839': ['± parity', 'fold'],
}

const ringVersions = versions
  .filter((version) => minorOf(version.id) >= 19 && PRIMITIVES[version.id])
  .sort((a, b) => minorOf(a.id) - minorOf(b.id) || a.id.localeCompare(b.id))
const ringFrom = ringVersions[0]?.id ?? '0.19.0'
const ringTo = ringVersions.at(-1)?.id ?? '0.39.0'

const primitiveTag = (primitive) => `<code>${esc(primitive)}</code>`

const notationBody = `<section class="hero">
  <p class="kicker">Notation index</p>
  <h1>Five primitives, one ring.</h1>
  <p class="lead">A curated map of the notation layers onto the primitives they reuse.
  This is <strong>notation</strong>, not status: none of these tags is a target, and none of them
  moves one. Statuses are derived by the ledger; the tags on this page are authored.</p>
</section>

<section id="primitives" class="band">
  <div class="section-head"><h2>The primitives</h2></div>
  <article>
    <h3>± parity</h3>
    <p>The signed direction. <code>negZero ≠ posZero</code>, <code>AdmissiblePair q (−q)</code>,
    and the half-turn <code>e^(iπ) = −1</code>. The sign survives a zero magnitude.</p>
  </article>
  <article>
    <h3>fold</h3>
    <p>The part→whole composition. The bracket/commutator, the boundary <code>∂∂ = 0</code>, the
    density-weighted sum, the tick multiplication. The whole is the fold of its parts.</p>
  </article>
  <article>
    <h3>line</h3>
    <p>The nominal line <code>Re = 1/2</code> — the set fixed by <code>reflect</code> (<code>s ↦
    1 − s</code>). Wobble <code>|Re − 1/2|</code> is zero exactly on it: flat, geodesic, balanced.</p>
  </article>
  <article>
    <h3>zero/seed</h3>
    <p>The canonical reference measured from — the operational zero <code>0_42 = 1/2</code>, the
    shared tick. Precalculations are <em>not stored</em>: they are re-derived from the seed on
    demand ("derived, never authored"). The deal is inverted — keep the seed at <code>O(1)</code>,
    regenerate the rest.</p>
  </article>
  <article>
    <h3>throttle <span class="label">authored</span></h3>
    <p>Speed is a decreasing policy function of wobble, compared against the shared tick: a
    balanced node (zero wobble, geodesic) runs at nominal rate, a wobbling node slows. This is
    42i's rate limiter — the basis of its DDoS-protection claim. The grant is
    <strong>authored</strong>: "balanced ⇒ unrestricted" is a policy, not a fact; "balanced ⇒
    zero wobble" is the fact. One mitigation layer, not a proof of invulnerability.</p>
  </article>
  <p class="note"><strong>Readings, not primitives.</strong> Three authored readings name
  machinery already present; none is a sixth primitive. The <em>grace tick</em> — the tick's
  reading of a geometric phase, quantized to <code>0</code> or <code>π</code> (the half) — is
  Bohr–Sommerfeld's, Berry's, and Landau's: 42i only notates the half. The <em>wobble velocity</em>
  — the phase at a prime, <code>θ_p = −t·log p</code>, so its rate in <code>t</code> is
  <code>−log p</code> — is where Artin's density lives (the Frobenius at <code>p</code>, i.e., the
  distribution of these phase rotations); 42i notates the velocity, the density is Artin's, and no
  Frobenius is formalized. The <em>observation tick</em> — Kudla's seesaw pairs two Eisenstein/theta
  lifts, the 42i tick is the quarter-turn <code>z ↦ i·z</code> — is the same shape of small-order
  symmetry; the reading is notation, and no theta lifts are formalized. Deburdened by attribution.</p>
  <p class="note"><strong>Li-pair notation.</strong> For <code>z = 1 − 1/ρ</code> the paired
  coefficient is written <code>liPair z n = 2 − zⁿ − z⁻ⁿ</code>: real part <code>2 − (x + x⁻¹)</code>
  when <code>zⁿ = x &gt; 0</code>, and <code>2 − (‖z‖ⁿ + ‖z‖⁻ⁿ)·cos(n·arg z)</code> in general.
  Off the unit circle the failure is written <code>∃ᶠ n in atTop</code> — <em>frequently</em>, not
  eventually, because the sign oscillates; when <code>arg z ≡ 0 (mod π)</code> the half-turn
  parity gives <code>cos(n·arg z) = 1</code> at every even <code>n</code>. In
  <code>ℚ*/(ℚ*)²</code> a prime is never a rational square, so <code>2^64 = (2^32)²</code>
  is the trivial class and is ignored; <code>2^63</code> and <code>2^65</code> are the two
  <code>[2]</code> representatives. Dirichlet's approximation theorem supplies the
  irrational-angle density. This is notation for single-pair checks; the full Li converse is
  now recorded proved in the ledger. Deburdened by attribution.</p>
  <p class="note"><strong>Primes at variations of <code>π^e</code>.</strong> Three counts: at
  most one prime at a rational-square variation <code>π^e·q²</code>, at most one on the phase
  lattice <code>π^e + nπ</code> (and none at <code>n = 0</code>, since <code>22 &lt; π^e &lt; 23</code>),
  and infinitely many in the asymptotic constant class. The square-class and phase-lattice
  bounds are unconditional; whether <code>π^e</code> is irrational, and whether a nonzero
  shift ever hits a prime, are open. The same three counts hold with <code>e^π</code>:
  <code>23 &lt; e^π &lt; 24</code> rules out the unshifted phase, and Gelfond's theorem
  (<code>e^π</code> irrational, classical and not in mathlib) makes the square-class count
  zero. Both families collapse: <code>c·q²</code> is one class in <code>ℝ*/(ℚ*)²</code>,
  <code>c + nπ</code> one coset in <code>ℝ/πℤ</code>, each with at most one prime.
  The finite dominance step of Li's converse is also checked: when one modulus
  <code>R &gt; 1</code> dominates a finite family, the paired sum goes negative
  frequently under simultaneous positive-angle approximation — now unconditional
  for any number of dominant angles by multidimensional Dirichlet; and if any
  zero has <code>‖1 − 1/ρ‖ &gt; 1</code>, the maximal-modulus zero subset is
  finite and strictly separated from the rest; splitting <code>liCoeffPair n</code>
  into that finite subset and its complement closes Li's converse: the
  complement tail is <code>O(Rⁿ)</code> from <code>Σ ‖ρ‖⁻² &lt; ∞</code>, so
  <code>∀ n, 0 ≤ λₙ.re</code> forces zero Wobble at every <code>ξ</code> zero;
  the easy direction gives the equivalence <code>∀ n, 0 ≤ λₙ.re ↔ ∀ p, Wobble ρ_p = 0</code>.
  Both sides are now recorded proved in the ledger: the full Li converse is proved, and
  <code>H_bridge</code> / <code>riemann-invariance-42i</code> are discharged via the imported
  source-built witness bridge (version <code>0.42.424202612290418</code>). Every nontrivial zero is
  indexed by <code>divisorZeroIndex₀ riemannXi</code>, so the criterion links
  directly to <code>RhStatement</code> without asserting it on its own. Euler's rotation
  <code>exp(π·i) = −1</code> as the exponent of <code>2</code> gives
  <code>2 ^ exp(π·i) = 1/2</code>: the nominal axis has zero Wobble and zero
  Departure, fixed by <code>reflect</code> and <code>kleinTumble</code> — the
  coordinate where <code>RhStatement</code> asks zeros to sit, not a proof they do.
  Half of that rotation is the quarter turn <code>exp(π·i/2) = i</code> where
  <code>cos(π/2) = 0</code>: at <code>‖z‖ = 1</code> that makes
  <code>(liPair z n).re = 2</code>, the maximal positive value — not zero wobble.
  The six-fold root pair averages to <code>1/2</code> (<code>cos(π/3) = 1/2</code>),
  and no finite fold above 2 preserves the strip; only <code>±1</code> survives.
  A reflection seam with <code>(f s).re = 2a − s.re</code> preserves the strip
  iff <code>a = 1/2</code>, so seam <code>7/13</code> (pair sum <code>14/13</code>)
  gains nothing: <code>1/100 ↦ 1387/1300 &gt; 1</code>. Opposing tans cancel
  (<code>tan x + tan(−x) = 0</code>) and rotating by <code>e</code> misses
  <code>tan = 1</code> (<code>tan(π/e) ≠ 1</code>), so no tan-phase split of
  trivial/nontrivial zeros follows. Deburdened by attribution.</p>
</section>

<section id="ring" class="band">
  <div class="section-head">
    <h2>The ring (${esc(ringFrom)} → ${esc(ringTo)})</h2>
    <p>Notation layers added in this pass, and the primitives each one reuses.</p>
  </div>
  ${
    ringVersions.length
      ? table(
          'Notation ring',
          ['Version', 'Claim', 'Primitives'],
          ringVersions.map((version) => [
            `<a href="${href(`versions/${version.id}/`)}"><strong>${esc(version.id)}</strong></a> ${badge(version.status)}`,
            esc(displayVersionTitle(version)),
            (PRIMITIVES[version.id] ?? []).map(primitiveTag).join(' '),
          ]),
        )
      : empty('No notation layers yet.')
  }
</section>

<section id="untouched" class="band">
  <div class="section-head"><h2>Notation added · target untouched</h2></div>
  <p>Proved: ${targetList(provedTargetIds)} · unproved: ${targetList(unprovedTargetIds)}.
  ${riemannProved
    ? `<code>riemann-invariance-42i</code> is proved in the ledger via the published upstream witness
  bridge in version <code>0.42.424202612290418</code>; <code>H_bridge</code> is
  discharged there by <code>witness_h_bridge</code>.`
    : `<code>riemann-invariance-42i</code> remains unproved and <code>H_bridge</code> remains a
  named hypothesis (no <code>sorry</code>).`} The ring of notation does not change a target's status.</p>
  <p class="meta">The tags on this page are curated (authored), unlike the ledger's statuses, which
  are derived from receipts and never authored.</p>
</section>`

// --- write dist -----------------------------------------------------------
rmSync(dist, { recursive: true, force: true })
mkdirSync(join(dist, 'assets'), { recursive: true })
mkdirSync(join(dist, 'contract'), { recursive: true })
mkdirSync(join(dist, 'history'), { recursive: true })
mkdirSync(join(dist, 'process'), { recursive: true })
mkdirSync(join(dist, 'notation'), { recursive: true })
mkdirSync(join(dist, 'specs'), { recursive: true })
mkdirSync(join(dist, 'receipts'), { recursive: true })

for (const path of specPaths) {
  const source = join(root, path)
  if (existsSync(source)) cpSync(source, join(dist, path))
}
for (const version of versions) {
  const source = join(root, 'receipts', `${version.id}.json`)
  if (existsSync(source)) cpSync(source, join(dist, 'receipts', `${version.id}.json`))
}

writeFileSync(
  join(dist, 'index.html'),
  layout({
    title: SITE.title,
    description: SITE.description,
    path: '',
    body: homeBody,
  }),
  'utf8',
)

writeFileSync(
  join(dist, 'contract', 'index.html'),
  layout({
    title: `The verification contract · ${SITE.name}`,
    description:
      'The record, the receipt, the fingerprint, and what the 42i ledger checks before it calls a version verified.',
    path: 'contract/',
    body: contractBody,
  }),
  'utf8',
)

writeFileSync(
  join(dist, 'history', 'index.html'),
  layout({
    title: `Record history · ${SITE.name}`,
    description:
      'The append-only history of 42i ledger versions: verified, conditional and retracted records with receipts.',
    path: 'history/',
    body: historyBody,
  }),
  'utf8',
)

writeFileSync(
  join(dist, 'process', 'index.html'),
  layout({
    title: `Process and limits · ${SITE.name}`,
    description:
      'How the 42i ledger records verified results, what verified means, and what it does not mean.',
    path: 'process/',
    body: processBody,
  }),
  'utf8',
)

writeFileSync(
  join(dist, 'notation', 'index.html'),
  layout({
    title: `Notation index · ${SITE.name}`,
    description:
      'A curated map of the 42i notation ring onto three primitives — ± parity, the fold, and the nominal line — none of which moves a target.',
    path: 'notation/',
    body: notationBody,
  }),
  'utf8',
)

for (const version of versions) {
  mkdirSync(join(dist, 'versions', version.id), { recursive: true })
  writeFileSync(
    join(dist, 'versions', version.id, 'index.html'),
    layout({
      title: `${version.id} — ${displayVersionTitle(version)} · ${SITE.name}`,
      description: displayVersionSummary(version),
      path: `versions/${version.id}/`,
      body: versionPage(version),
    }),
    'utf8',
  )
}

writeFileSync(
  join(dist, '404.html'),
  layout({
    title: `Not found · ${SITE.name}`,
    description: 'That route is not in the ledger.',
    path: '404.html',
    body: `<section class="prose"><p class="kicker">404</p><h1>That route is not in the ledger.</h1>
<p><a href="${href()}">Back to the versions</a></p></section>`,
  }),
  'utf8',
)

writeFileSync(join(dist, '.nojekyll'), '')
writeFileSync(
  join(dist, 'robots.txt'),
  ['User-agent: *', 'Allow: /', '', `Sitemap: ${absolute('sitemap.xml')}`, ''].join('\n'),
  'utf8',
)

const routes = ['', 'contract/', 'history/', 'process/', 'notation/', ...versions.map((version) => `versions/${version.id}/`)]
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...routes.map((route) => `  <url><loc>${absolute(route)}</loc></url>`),
  '</urlset>',
  '',
].join('\n')
writeFileSync(join(dist, 'sitemap.xml'), sitemap, 'utf8')

const ledger = {
  schema: 1,
  site: SITE.title,
  generated,
  counts,
  tracks: TRACKS,
  defaults: { track: 'analytic-verified' },
  targets: targets.map((target) => ({ ...target, status: targetStates.get(target.id) })),
  versions,
}
writeFileSync(join(dist, 'ledger.json'), `${JSON.stringify(ledger, null, 2)}\n`, 'utf8')

// A companion file for the cross-domain track: structural matches and breaks
// travel beside the checked receipts, never inside the analytic verified count.
const correspondencesFile = {
  schema: 1,
  generated,
  note: 'Cross-domain structural correspondences from the public lean-42i spec. Each receipt checks a Lean statement about 42i own shape definitions; matches and breaks are editorial, not transferred proofs. Analytic obligations stay in the analytic-verified track.',
  entries: correspondence.map((version) => ({
    id: version.id,
    version: href(`versions/${version.id}/`),
    route: version.route,
    theorem: version.theorem.name,
    statement: version.theorem.statement,
    statement_sha256: version.theorem.statement_sha256,
    matches: version.matches ?? null,
    breaks: version.breaks ?? null,
    statement_scope: version.statement_scope ?? null,
  })),
}
writeFileSync(join(dist, 'correspondences.json'), `${JSON.stringify(correspondencesFile, null, 2)}\n`, 'utf8')

const llmsVersionTitle = (version) => displayVersionTitle(version)

const llms = [
  `# ${SITE.title}`,
  '',
  `> ${SITE.description}`,
  '',
  `Live: ${absolute()}`,
  `Repo: ${SITE.repo}`,
  `Ledger: ${absolute('ledger.json')}`,
  `Contract: ${absolute('contract/')}`,
  `History: ${absolute('history/')}`,
  `Process: ${absolute('process/')}`,
  `Notation: ${absolute('notation/')}`,
  '',
  '## Pull quote',
  '',
  "> Upstream proves the theorem in 818 Lean files and 479,102 lines at upstream main, commit cd181234705059a5719c24808d66945e79a23cab (`find src -name '*.lean' -print0 | xargs -0 wc -l`). Reviewing the change that uses it does not mean reading that: the bridge that imports the witness and discharges the target is 60 Lean lines, against a 479,102-line dependency. The smaller layer did not replace the proof — it made the review delta readable, with provenance written into the receipt. — 2026-12-29",
  '',
  '## Why 42i — value-add intention',
  '',
  '42i is a contract discipline earned against its own failure mode. Session 85984c52',
  'looped for ~40 minutes on TestRungBoundaryAlert, which admitted two legitimate solutions;',
  'a shifted context/cache ratio re-opened the fork on each turn, while the correct fix had',
  'been written and reverted three days earlier and was still in the last compaction briefing.',
  'The resolution was a contract and a check — split rung detection from boundary detection,',
  'add the TotalDistance > 0 zero-point guard, pin the spec, falsify before shipping',
  '(2e93258, v0.2.0).',
  '',
  'Every published version inherits that rule:',
  '- Immutable pinned records: exact statement hashes, commit/toolchain/mathlib, zero sorry,',
  '  standard axioms only, and a guard that refuses a receipt disagreeing with its record.',
  '- Fail closed on shape, not on an open list: check the invariant (prefix identity, axiom',
  '  allowlist, hash agreement, cache_read monotonicity) rather than a catalogue of past bugs.',
  '- Tracks that do not inflate the headline: 10 analytic-verified, 8 negative-control, 5',
  '  cross-domain correspondence routes; all 23 compile-checked with #check and #print axioms.',
  '- Control evidence, not just patches: the same failure class at API scale (cch= prefix',
  '  mutation, gated TTL shifts, unannounced header clearing, ~80 late ratchets, no quantified',
  '  confound in the S-1 growth narrative) is documented in references/claude-code-cache-scope.md.',
  '',
  'In one line: 42i turns an incident into a gate, and the gate into a signed receipt — so a',
  'shifted base fails closed before it can be mistaken for progress.',
  '',
  '## Rule',
  '',
  'A version is verified only when a pinned Lean build produces a receipt: the build passes,',
  '`sorry_count` is zero, every axiom is within propext / Classical.choice / Quot.sound, the',
  'theorem statement hashes to the pinned value, and the receipt and the record agree. A',
  'conditional version proves a theorem with named hypotheses; it is not a proof of the target.',
  '',
  ...beforeLedgerLlms,
  '',
  'The guard checks records and receipts; it cannot re-run Lean, audit mathlib, or know that the',
  'recorded statement is the one meant. A proved target means its pinned statement is proved; it',
  'does not mean the surrounding route is closed — a target may record what its own theorem does',
  'not give.',
  '',
  ...(riemannProved
    ? [
        `Targets are proved from receipts. One target is discharged through an externally published`,
        `Lean witness imported as a build artifact: version ${riemannStatus.by[0]} restores the`,
        `published upstream witness cache (rh-witness-action run 52424503611, claim`,
        `lean-claim:ac2d64564163e52c), imports Main.olean, and proves the checked bridge`,
        `h_bridge_iff_zeros_on_line. The ledger records the equivalence and the receipt; it does`,
        `not recompile upstream from source.`,
      ]
    : []),
  '',
  '## Target',
  '',
  ...targets.map((target) => {
    const state = targetStates.get(target.id)
    let provedBy = ''
    if (target.id === 'riemann-invariance-42i' && state.by.length) {
      provedBy = ` [proved by version ${state.by[0]} via the imported published upstream Lean witness]`
    } else if (target.id === 'riemann-invariance-42i-tfae6' && state.by.length) {
      provedBy = ` [proved by version ${state.by[0]} as the unconditional List.TFAE]`
    }
    return `- ${target.title} (${state.state}): ${target.statement}${provedBy} — ${absolute()}#target-${target.id}`
  }),
  '',
  '## Tracks',
  '',
  ...TRACKS.map(
    (track) =>
      `- ${track}: ${counts.tracks[track]} records${
        track === 'analytic-verified'
          ? ' — the only track feeding the headline verified count and proved targets'
          : track === 'negative-control'
            ? ' — falsified or obstructed routes, checked Lean and kept out of the headline count'
            : ' — cross-domain structural correspondences, each labelled with what matches and what breaks'
      }.`,
  ),
  '',
  '## Versions',
  '',
  ...(versions.length
    ? versions.map(
        (version) =>
          `- ${version.id} — ${llmsVersionTitle(version)} (${version.status}; track ${trackOf(version)}; theorem ${version.theorem.name}; ${absolute(
            `versions/${version.id}/`,
          )})`,
      )
    : ['- None recorded yet.']),
  '',
  '## Contract',
  '',
  `- [What a verified version is](${absolute('contract/')}): the record, the receipt, the fingerprint, and the checks.`,
  `- [Record history](${absolute('history/')}): every verified, conditional and retracted record.`,
  `- [Process and limits](${absolute('process/')}): method, limits, scope and add-version.`,
  '',
  '## Commands',
  '',
  '    node scripts/add-version.mjs path/to/receipt.json',
  '    npm run build',
  '',
].join('\n')
writeFileSync(join(dist, 'llms.txt'), llms, 'utf8')

writeFileSync(join(dist, 'assets', 'styles.css'), readFileSync(join(root, 'src', 'styles.css')), 'utf8')
writeFileSync(
  join(dist, 'assets', 'og.svg'),
  renderOgSvg({
    counts,
    targets: targets.map((target) => ({ ...target, status: targetStates.get(target.id) })),
    versions,
  }),
  'utf8',
)

// --- check the staged output, then publish it atomically ------------------
try {
  execFileSync(process.execPath, [join(root, 'scripts', 'check-rendered-contract.mjs'), dist], {
    stdio: 'inherit',
  })
  execFileSync(process.execPath, [join(root, 'scripts', 'verify.mjs'), dist], { stdio: 'inherit' })
} catch {
  rmSync(dist, { recursive: true, force: true })
  console.error('build: rejected by the contract or the guard - dist/ left untouched')
  process.exit(1)
}
rmSync(join(root, 'dist'), { recursive: true, force: true })
renameSync(dist, join(root, 'dist'))

console.log(
  `build: ${counts.verified} verified, ${counts.conditional} conditional, ${counts.retracted} retracted, ${counts.targets} target(s) — ${versions.length} version(s)`,
)
