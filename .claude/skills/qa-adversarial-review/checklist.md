# Completeness checklist (adversary)

Tag each finding with one category. Ask every question; only write down the ones that fail.

## Clarity & testability `[Clarity]`
- Is each AC one observable behavior with a clear pass/fail?
- Banned/vague words: should, may, appropriate, fast, intuitive, user-friendly, properly,
  correctly, handle, support, etc., and/or, some. Each one is a finding unless defined.
- Are UI texts and error messages quoted exactly? Where are they shown (inline, toast, page)?
- Could two readers disagree on what "done" looks like?

## Actors & permissions `[Roles]`
- Which roles can do this? Does it agree with the REQ-002 matrix?
- Forbidden role: is the control hidden (REQ-002.AC1) AND does the API return 403 (AC2)?
- Ownership rules: own items only vs anyone's? Completed project / closed run read-only?

## Inputs & validation `[Inputs]`
For every field: type, required?, default, min/max (inclusive?), trimming, case sensitivity,
allowed characters, uniqueness and its scope (global / project / siblings), format examples,
what happens with leading/trailing spaces, unicode, very long input, pasted HTML/script.

## Outputs & feedback `[Outputs]`
- What does the user see on success (redirect, message, updated count)? What is stored?
- API: status code, response body shape, `_links`/pagination where lists are returned.

## States & lifecycle `[State]`
- Which states exist; which transitions are allowed; which are forbidden and how they fail?
- Effect on related objects (milestone ↔ run, section ↔ cases, run ↔ snapshot).
- Re-open / undo / delete: allowed? cascade? confirmation required?

## Errors & edge cases `[Errors]`
- Empty state, zero items, one item, maximum items, not found (unknown ID), duplicate submit,
  double click, stale data / concurrent edit by two users, session expired mid-action,
  partial failure in a bulk action (atomic? per REQ-030.AC4).

## Data & audit `[Data]`
- Is the change recorded in history (who, when, what)? Is anything append-only?
- Snapshot vs live reference? Are IDs stable? What happens to existing data on upgrade?

## API / UI parity `[Parity]`
- Is every UI rule also enforced by the API (validation, permissions, state)? Same messages?
- TestRail-style errors: 400 `{ "error": "..." }`, unknown ID `"Field :<name> is not a valid ID."`.

## Non-functional `[NFR]`
- Performance at scale (NFR-1: 5,000 cases), keyboard + labels + contrast (NFR-2), `data-testid`
  on every interactive element (NFR-3), browsers (NFR-4).
- Security: authz on every endpoint, injection, secrets never in logs/reports, rate limits/lockout.

## Dependencies & consistency `[Consistency]`
- Conflicts or overlaps with other REQs? Terms match the glossary? Referenced REQs exist?
- Is the REQ small enough for one PR (INVEST)? If not, propose the split.

## Testing principles fit `[TP]`
Source: [docs/testing-principles.md](../../../docs/testing-principles.md).
- Who is the actor? Map each AC to a persona in `personas/tcm-personas.md`. If none fits, that
  is a finding, and a new persona needs human approval (TP §5.1).
- Is there an oracle? The expected outcome must follow from a stated business rule, not from
  "whatever the system does" (TP §4.5).
- Can each AC be tested at a low layer (TP §3.1)? An AC that can only be observed through the UI
  must be a critical journey (bindings §2); otherwise ask for an API-observable outcome.
- Which parameters are independent, and which combinations are impossible? Unstated constraints
  make pairwise models wrong (TP §4.4.3, §4.5).
- Risk tier: does the REQ touch permissions and security, or data deletion? Then it is High →
  3-way (bindings §4).
