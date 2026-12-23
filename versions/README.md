# Versions

One JSON file per version, named `<id>.json`, written by `scripts/add-version.mjs`. Each is
immutable once published:

- the fingerprint covers the whole record, receipt hash included;
- the guard recomputes it and refuses any edit;
- a correction is a new version, not an edit; a withdrawal is a `retracted` record with a reason.

The schema is enforced by `scripts/ledger.mjs`; the site explains it at `/contract/`.

## Numbering

From `0.42.4242` onward the id continues the published patch with `0` and the
two-digit year, month and day (`YYMMDD`):

    <prefix>0<YYMMDD>      0.42.42420261223   for 2026-12-23

`scripts/add-version.mjs` enforces it (`validateVersionScheme` in
`scripts/ledger.mjs`) and requires the id to encode the record's own `date`.
Earlier ids are immutable history and are not re-checked. The patch stays
numeric, so `compareSemver` still orders versions chronologically.
