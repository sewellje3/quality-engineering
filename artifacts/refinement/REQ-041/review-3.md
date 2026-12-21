# Adversarial review: REQ-041 App shell and navigation, round 3 (delta)
Verdict: **READY** (story text): 0 Blocker · 0 Major · 0 Minor

## Previous findings
- F6 resolved: the owner accepted the risk (decision 2026-12-21). *Verification* and *Supported widths* now say that WebKit layout is not verified in v1. Browser-run cases run in Chrome only. The deviation is recorded in bindings Deviations and the digest.
- M6 resolved: `apps/web/src/shell/shell.css`, with the classes `.side-nav`, `.app-content` and `.app-content-plain`.
- M7 resolved: AC6 has a scroll `do` step and a `check` that `side-nav-user` is still in the viewport.
- M8: confirm in the ticket that both stale Assumptions are ticked or deleted. The diff does not show it.

## New findings
None in the changed text.

## Tooling note (not a story finding)
`scripts/ready-check.mjs` line 121 and `schemas/test-case.schema.json` (L4 `then: required journey`) still reject an L4 case with no `journey`. The approved browser-run cases (`layer` "L4", no journey, `automation` "browser-run") therefore fail `ready-check`. Until both allow it, REQ-041 cannot pass the gate. The fix is outside this agent's write scope: exempt `automation === "browser-run"` from the journey rule for Epic E REQs.
