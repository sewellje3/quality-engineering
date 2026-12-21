# Adversarial review: REQ-043, round 3 (delta)
Verdict: **READY**. 0 Blocker, 0 Major, 0 Minor open.

## Previous findings
- F5 resolved. AC4 `field-error` now lists exactly the six inline field messages, all of which exist in the code. `alert` covers "every `role="alert"` element that is not an inline field message". AC5 checks that split, so the two rows cannot overlap.
- M6 resolved (`case-title-error` dropped; `case-cancel` gets `link`) · M7 resolved (readonly-alert appears when Edit case opens) · M8 resolved (`project-add`, `case-delete` as PER-002, `project-link`, `section-drop-position`) · M9 resolved (owner decision: every "Add" is primary, including the `case-add` link; `section-add-child` stays plain) · M10 resolved (bindings and digest *Deviations* row, 2026-12-21).

## Note for the cases (not a finding)
Under *Verification*, a browser-run case has `layer` "L4" and no journey. `scripts/ready-check.mjs` line 121 and `schemas/test-case.schema.json` (L4 requires `journey`) still reject that. The tooling has to accept the deviation before `ready-check` can exit 0.
