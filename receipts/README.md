# Receipts

One JSON file per version, named `<id>.json`. Each is the candidate that
`scripts/add-version.mjs` accepted, and each is immutable:

- the matching record's `checks.receipt_sha256` pins the file's bytes;
- the guard refuses a record whose receipt disagrees with it;
- editing a receipt after publication breaks the build.

The receipt is evidence, not a proof by itself: it records what the external Lean build reported
(`build`, `sorry_count`, `axioms`, `run_url`, `command`, `built_at`) and the exact pins it ran at.
The run URL is the external witness; the guard checks consistency, not Lean.
