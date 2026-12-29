# References

`references/` holds provenance material that is not itself a ledger version.

## External reference receipts

`alpoge-40e56bab.json` records the external Alpöge–Claude proof as a reference. Such
receipts carry no build receipt and do not change target status.

## Before the ledger (prep)

`before-the-ledger.json` is the optional pre-history slot for the April 2026 42i
formalism work. While `"status": "draft"` it renders nowhere. When the sources are
collected, fill it and set `"status": "ready"`:

- `date`: `YYYY-MM-DD` of the earliest checked source;
- `summary`: the short, sourced claim (formalism existed before the December ledger;
  do not present it as a priority claim on the theorem);
- `sources`: at least one `{ "label", "url" }` with an `https://` URL — if the only
  evidence is a private notebook, say so in `caveat` and still link the earliest
  public artefact;
- `caveat`: optional scope note.

When ready, `npm run build` renders a "Before the ledger" section on the home page and
adds the dated source line to the `## Rule` block of `llms.txt`. Set the fields honestly:
the draft state is deliberate, so an unverified April claim never ships.
