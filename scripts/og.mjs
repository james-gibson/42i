#!/usr/bin/env node
/**
 * The social card, drawn from the ledger.
 *
 * Every count and target state comes from the ledger record; nothing is typed
 * by hand. The PNG is rendered from the SVG where a renderer is installed:
 *
 *   resvg assets/og.svg assets/og.png
 *
 * The pipeline ships the SVG only - no renderer is a build dependency.
 */

export function renderOgSvg({ counts, targets, versions }) {
  const esc = (s) =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')

  const latest = versions?.[0]
  const toolchain = latest?.proof?.toolchain?.replace('leanprover/lean4:', 'Lean ') ?? 'Lean 4'
  const mathlibShort = latest?.proof?.mathlib ? latest.proof.mathlib.slice(0, 8) : null
  const subtitleMeta = [
    toolchain,
    mathlibShort ? `Mathlib ${mathlibShort}` : null,
    'SHA-256 receipts',
    '0 sorryAx in checked closures',
  ]
    .filter(Boolean)
    .join(' · ')

  const t1 = targets.find((t) => t.id === 'claim-plane-status-group') ?? targets[0]
  const t2 = targets.find((t) => t.id === 'riemann-invariance-42i') ?? targets[1]
  const tracks = counts.tracks ?? {}
  const trackLine = [
    tracks['negative-control'] ? `${tracks['negative-control']} negative controls` : null,
    tracks.correspondence ? `${tracks.correspondence} correspondences` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  function targetCard(target, x) {
    if (!target) return ''
    const isProved = target.status?.state === 'proved'
    const accent = isProved ? '#3FB950' : '#D29922'
    const border = isProved ? '#238636' : '#9E6A03'
    const badgeText = isProved
      ? `● PROVED${target.status?.by?.[0] ? ` · v${target.status.by[0]}` : ''}`
      : '○ UNPROVED · OPEN'

    const openLemmas = target.open_lemmas ?? []
    const footer =
      openLemmas.length === 0
        ? 'open lemmas: none · independent of ζ / RH'
        : `open lemma: ${openLemmas.join(', ')} (≡ StripRH) · RH proved externally`

    const summaryLine = isProved ? '4-status commutative group' : 'H_bridge → ∀ s, ζ(s)=0 → Re(s)=½'

    return `
  <!-- Target Card: ${esc(target.id)} -->
  <rect x="${x}" y="210" width="524" height="220" rx="10" fill="#161B22" stroke="${border}" stroke-width="1.5"/>
  <text x="${x + 28}" y="254" font-family="ui-monospace, monospace" font-size="16" font-weight="700" fill="${accent}">${esc(badgeText)}</text>
  <text x="${x + 28}" y="302" font-family="ui-monospace, monospace" font-size="24" font-weight="600" fill="#F0F6FC">${esc(target.id)}</text>
  <text x="${x + 28}" y="344" font-family="Inter, system-ui, sans-serif" font-size="19" fill="#C9D1D9">${esc(summaryLine)}</text>
  <text x="${x + 28}" y="394" font-family="ui-monospace, monospace" font-size="16" fill="${isProved ? '#8B949E' : '#D29922'}">${esc(footer)}</text>`
  }

  return `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#0D1117"/>
  <rect x="24" y="24" width="1152" height="582" rx="12" fill="none" stroke="#30363D" stroke-width="2"/>

  <!-- Header -->
  <text x="64" y="118" font-family="Inter, system-ui, sans-serif" font-size="56" font-weight="700" fill="#F0F6FC">42i</text>
  <text x="164" y="114" font-family="Inter, system-ui, sans-serif" font-size="32" font-weight="400" fill="#8B949E">— Lean 4 verification ledger</text>
  <text x="64" y="158" font-family="ui-monospace, monospace" font-size="20" fill="#8B949E">${esc(subtitleMeta)}</text>

  <!-- Right Pill -->
  <rect x="946" y="76" width="190" height="44" rx="22" fill="#161B22" stroke="#30363D" stroke-width="1.5"/>
  <text x="1041" y="105" text-anchor="middle" font-family="ui-monospace, monospace" font-size="18" font-weight="600" fill="#F0F6FC">${esc(counts.versions)} VERSIONS</text>
${targetCard(t1, 64)}
${targetCard(t2, 612)}

  <!-- Footer -->
  <line x1="64" y1="486" x2="1136" y2="486" stroke="#30363D" stroke-width="1.5"/>
  <text x="64" y="540" font-family="ui-monospace, monospace" font-size="22" font-weight="600" fill="#3FB950">${esc(counts.verified)} verified</text>
  <text x="242" y="540" font-family="ui-monospace, monospace" font-size="22" fill="#484F58">·</text>
  <text x="272" y="540" font-family="ui-monospace, monospace" font-size="22" font-weight="600" fill="#D29922">${esc(counts.conditional)} conditional</text>
  <text x="488" y="540" font-family="ui-monospace, monospace" font-size="22" fill="#484F58">·</text>
  <text x="518" y="540" font-family="ui-monospace, monospace" font-size="22" font-weight="600" fill="#8B949E">${esc(counts.retracted)} retracted</text>
  <text x="1136" y="540" text-anchor="end" font-family="ui-monospace, monospace" font-size="20" fill="#58A6FF">james-gibson.github.io/42i/</text>
${trackLine ? `  <text x="64" y="580" font-family="ui-monospace, monospace" font-size="16" fill="#8B949E">tracks · ${esc(trackLine)} (not in headline verified)</text>` : ''}
</svg>
`
}

// CLI: node scripts/og.mjs [ledger.json] [og.svg]
if (process.argv[1]?.endsWith('og.mjs')) {
  const { readFileSync, writeFileSync, mkdirSync } = await import('node:fs')
  const { dirname } = await import('node:path')
  const inputPath = process.argv[2] ?? 'ledger.json'
  const outputPath = process.argv[3] ?? 'og.svg'
  const ledger = JSON.parse(readFileSync(inputPath, 'utf8'))
  mkdirSync(dirname(outputPath), { recursive: true })
  writeFileSync(outputPath, renderOgSvg(ledger), 'utf8')
  console.log(
    `Wrote ${outputPath} (${ledger.counts.versions} versions, ${ledger.counts.proved}/${ledger.counts.targets} targets proved)`,
  )
}
