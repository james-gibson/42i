# Versions

One JSON file per version, named `<id>.json`, written by `scripts/add-version.mjs`. Each is
immutable once published:

- the fingerprint covers the whole record, receipt hash included;
- the guard recomputes it and refuses any edit;
- a correction is a new version, not an edit; a withdrawal is a `retracted` record with a reason.

The schema is enforced by `scripts/ledger.mjs`; the site explains it at `/contract/`.
