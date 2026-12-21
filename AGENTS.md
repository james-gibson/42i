# Agent hints

This repository is a **ledger**, not the proof. The Lean development lives in another repository.
The site deploys to GitHub Pages on push to `main`.

Live: <https://james-gibson.github.io/42i/> · Repo: `james-gibson/42i`

## Commands

```sh
npm run build     # node scripts/build.mjs (stages, checks, then publishes dist/)
npm run verify    # the guard against an existing dist/
node scripts/add-version.mjs <candidate.json> [--dry-run]
```

## Rules

- **A published version is immutable.** Never edit `versions/<id>.json` or `receipts/<id>.json`.
  Correct a mistake with a new version; retract with a reason in a new record.
- **No receipt, no version.** `add-version` refuses an existing id, a failed build, a non-zero
  `sorry_count`, an axiom outside `propext` / `Classical.choice` / `Quot.sound`, and a
  `verified` status with open hypotheses.
- **A conditional version is not a proof of the target.** It proves a theorem with named
  hypotheses. The target's status is derived by the guard, never authored.
- **The brief is snapshotted.** A version pins `specs/<file>`; a later edit to `prompt.md` does
  not rewrite a past version.
- **Do not weaken the guard to make a build pass.** Fix the record or remove the claim.
- **The site does not claim the Riemann hypothesis is proved.** Only a verified, hypothesis-free
  version that pins the target's statement can mark the target proved.

## Where things go

| You are doing this | Write here |
| --- | --- |
| Recording a verified result | `receipts/<id>.json` and `versions/<id>.json` via `add-version` |
| Adding a claim to measure against | `targets/<slug>.json` |
| Pinning a new brief | a new file in `specs/` |
| Changing the site | `scripts/build.mjs`, `src/styles.css`, `scripts/verify.mjs` |

Do not edit `dist/`; it is generated and ignored. Run `npm run build` before committing.
