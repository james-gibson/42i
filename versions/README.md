# Versions

One JSON file per version, named `<id>.json`, written by `scripts/add-version.mjs`. Each is
immutable once published:

- the fingerprint covers the whole record, receipt hash included;
- the guard recomputes it and refuses any edit;
- a correction is a new version, not an edit; a withdrawal is a `retracted` record with a reason.

The schema is enforced by `scripts/ledger.mjs`; the site explains it at `/contract/`.

## Numbering

From `0.42.4242` onward the id continues the published patch with `0`, the
two-digit year, month and day (`YYMMDD`), and a time of day `hhmm` on a
**42-minute clock**: `hh` counts 42-minute hours (00..34) and `mm` the minutes
inside one (00..41).

    <prefix>0<YYMMDD><hhmm>   0.42.424202612212822
                              = 2026-12-21, 28h22m after midnight in 42-minute
                                hours (19:58 UTC)

`scripts/add-version.mjs` enforces it (`validateVersionScheme` in
`scripts/ledger.mjs`) and requires the id to encode the record's own `date` and
`checks.built_at`. Minutes are `hours * 60 + minutes` folded into 42-minute
hours: `hh = m div 42`, `mm = m mod 42` (`fortyTwoClock`). The suffix is always
present and fixed-width: a variable-width suffix would break the chronological
order of the numeric patch. Earlier ids are immutable history and are not
re-checked. `compareSemver` still orders versions chronologically.

## Roll-ups

A version may pin a *receipt* theorem - a theorem whose proof references many
others - and list what it covers:

    "theorem": {
      "name": "FortyTwoI.WobbleBridge.bridge_receipt",
      "statement": "True",
      "statement_sha256": "…",
      "covers": [
        { "name": "FortyTwoI.WobbleBridge.exists_good_height",
          "statement": "…", "statement_sha256": "…" },
        …
      ]
    }

`covers` is optional and each entry is `{name, statement, statement_sha256}`.
The guard checks the shape (non-empty unique names, no self-reference,
non-empty statements, each hash matching its statement); the axiom line of the
receipt is the evidence for the whole set, since Lean records every constant the
receipt uses. The fingerprint covers `covers` like any other field. Target
status matches a version by statement hash - its own theorem or a `covers`
entry - or by `lean_name` against a `covers` entry's name, so one roll-up can
witness several targets. (`lean_name` is the target's fully qualified Lean
declaration; the statement text conventions of a source header and of Lean's
`#check` output differ, so the name is the reliable address.)

Generate the array from a Check file with the proof repository on disk:

    node scripts/rollup.mjs --repo ../lean-42i --check FortyTwoI/CheckWobbleBridge.lean --out /tmp/covers.json

It reads the `@Namespace.name` references, asks Lean for each statement with
`#check` (no proofs are printed) and writes the covers array. The receipt fields
of the version (commit, run URL, checks) still come from the proof repository's
CI.
