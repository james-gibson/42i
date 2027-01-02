# Absent disclosures — the side ledger

Kept beside the version ledger, never inside it. `versions/` and `receipts/` record what
was produced; `references/absent-disclosures.json` records a **type of disclosure that is
not there**, pinned to the exact public bytes inspected.

An absence receipt makes no allegation. It asserts three things only:

1. A specific *type* of disclosure is relevant, because public facts connect a confirmed
   defect to a published metric (the `expected_presence_basis`).
2. That type of disclosure does **not appear** in the pinned document
   (`search_evidence`).
3. The reason is **unadjudicated** (`possible_reasons_unadjudicated`) and the entry is
   retired only by a named `falsifier` — a public document or signed determination that
   supplies the missing disclosure or explicitly records that it was evaluated.

`status: absent-in-public-record` is therefore a fact about the document, not a finding
of misconduct, materiality, or intent. "Immaterial and signed", "material and disclosed",
"legal determined no obligation and published that determination" all retire the receipt;
**silence does not**. That is 42i's Layer 8 control applied to the public record itself.

## Entries

| id | Pinned document | Missing disclosure type | Falsifier |
| --- | --- | --- | --- |
| `absent-s1a1-cache-confound` | S-1/A-1, 2026-11-02 (`58526e61…`) | quantified defect share / materiality determination connecting confirmed cache defects to Run-Rate Revenue | public filing or signed determination naming the share, or stating it was evaluated and found immaterial |
| `absent-s1a3-policy-confound-separation` | S-1/A-3 (`6a7e1451…`) | separation of company-induced cache-rebuild consumption from organic expansion and policy-violating usage in NRR / MD&A | public disclosure quantifying or bounding that share separately |

## Guard

`node scripts/verify-absent-disclosures.mjs` checks the schema, unique ids, sha256
format, status enum, non-empty basis / search evidence / reasons / falsifier, and that
every `absent-in-public-record` entry has `closed_by: null`. The side ledger does not
touch `dist/`, `counts`, `versions/`, `receipts/`, or the proved-target tally.
