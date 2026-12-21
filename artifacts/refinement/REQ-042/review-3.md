# Adversarial review: REQ-042 Page title pattern, round 3 (delta)
Verdict: **READY**: 0 Blocker · 0 Major · 0 Minor (for the requirement text)

## Previous findings
- F6 resolved: AC2 now says "after the page's role check (REQ-002 *Restricted pages*; Edit case shows the forbidden page to a Viewer first) ... with no data request". This matches REQ-012.AC14 and `CaseEditor.tsx`, which calls `can()` first.
- M6 resolved (`positiveInteger` moves to `packages/core`, so the UI and the API share it) · M7 resolved ("network error") · M8 resolved (the case record has `layer` "L4", no journey, `automation` "browser-run") · M9 resolved (REQ-042 creates and tests the walker).

## Tooling note (not a requirement finding)
The *Verification* deviation says a browser-run case has no journey. Two tools still require one for every L4 case: `schemas/test-case.schema.json` (the `allOf` rule for L4) and `scripts/ready-check.mjs` line 121. Until both exempt `automation: "browser-run"`, the REQ-042 browser-run cases will fail `ready-check`. This review doesn't edit either file; whoever maintains the tooling needs to update them.
