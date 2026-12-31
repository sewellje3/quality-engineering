# Adversarial review — REQ-044 Layout parts and the Users page — round 6 (delta)
Verdict: **NOT READY** — 0 Blocker · 1 Major · 2 Minor · risk 2×3 = 6 (TP tier: Standard)

Scope: the text changed since round 5. Read only; nothing was measured this round.

## Previous findings
- F23 resolved (bindings and digest say REQ-040 to REQ-049; Decision 2026-12-31 also covers WebKit)
- F24 resolved (AC5, AC8, *Supported widths*)
- F25 resolved for the gaps it named; the form-around-the-panel rule it asked for opens F36
- F26 resolved (AC2, AC4, REQ-045.AC7)
- F27 resolved in AC6; a follow-up for REQ-048 is F38
- F28 resolved ("Results" on the Test page)
- F29 resolved (existing root, block list, states)
- F30 resolved (assumptions ticked, Decision recorded)
- F31 resolved (AC7) · F32 resolved (AC5) · F33 resolved (AC6) · F34 resolved (AC2) · F35 resolved (AC1)

## Findings
### F36 [Major] [Clarity] AC2, AC4 — nothing spaces the content of a form or a section
**Quote:** AC4 "A form goes around the panel, not inside it"; AC2 "so the gap alone spaces them".
**Problem:** the form is one block, so `page-body`'s gap stops at its edge, and the panel's gap covers only the panel's children. What sits in the form beside a panel has no spacing rule: "Add run" and "Cancel" "below the panel" (REQ-049.AC4, AC6) and stacked step panels (REQ-048.AC6). `Panel` and `actions` have no margin. The same holds for a `section` with an `aria-label`: on the Repository the "Cases in …" heading has margin 0 (AC1) and "Add case" is now in an `actions` group directly under it.
**Failure mode:** buttons touch the panel border and step panels touch each other; on the Repository "Add case" touches its heading as soon as this REQ ships. Each later story then invents its own gap.
**Note:** the form part comes from my round 5 fix (F25). The section part was already there in round 5 and I missed it.
**Fix:** add to AC2: `A form or a section with an aria-label that is a direct child of page-body is itself a column with a gap of --space-4, and its direct children have margin 0.` L1: add this rule to the stylesheet-text test. Browser-run part: `on a Repository page (PER-001) the space between the "Cases in …" heading and "Add case" is 16px`; REQ-046 moves "Add case", so it then takes over this check.

### Minor
- F37 [Consistency] AC4 — "A button or link alone in a panel is wrapped in `actions`" conflicts with REQ-045.AC4, where the only button in the Sign in panel is "as wide as the panel's content"; `actions` keeps it at its own width. Fix in AC4: `…is wrapped in actions, unless a story gives it a width (REQ-045.AC4)`.
- F38 [Consistency] AC6 — the signed-off REQ-043 list stays "exactly these" in REQ-043.AC4, and the app test helper built on it (`roleClasses.ts`) expects `alert` for the other case-form errors. The REQ-043 editor case itself only triggers `case-step-content-error`, so its result still holds. Fix: add to REQ-048 `Depends on`: `REQ-043.AC4 (its field-error list is extended by REQ-044.AC6; the role-class test helper is updated here)`.

## Test-design notes
Unchanged, plus F36: form and section content spacing (L1 rule; one measured gap).

## What is solid
The horizontal-scroll oracle can now fail, `page-body` is tied to existing roots, and the FormField and `actions` contracts are exact.

## Questions for a human
None.
