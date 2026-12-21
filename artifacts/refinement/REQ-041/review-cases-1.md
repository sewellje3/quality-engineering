# Adversarial coverage review — REQ-041 App shell and navigation — cases round 1
Verdict: **NOT READY** — 0 Blocker · 3 Major · 5 Minor

Inputs: `artifacts/cases/REQ-041.cases.json` (23 cases), `REQ-041.coverage.md`,
`artifacts/pairwise/REQ-041-TC-004.{model,pairs}.json`, REQ-041 and EPIC-E text (req-slice), REQ-040.AC1
token values, REQ-042.AC3 breadcrumb, personas, `schemas/test-case.schema.json` step ops.

Checked and sound: every AC1–AC8 has at least one case; the L1 16 / browser-run 7 split is pyramid-shaped;
TC-004 rows are tool-generated, 16 of 16 valid, every combination maps to exactly one constraint, no
exclusions, strength `full` = 3-way for the High tier; the TC-018 expected colours match REQ-040.AC1
(`#1F5E9E` = rgb(31, 94, 158), `#1B3A57` = rgb(27, 58, 87), `#E3EEF9` = rgb(227, 238, 249), `--radius-pill` 999px);
personas fit (PER-005 for no-shell states, PER-004 for the forbidden rows).

## Findings

### F1 [Major] [Pairwise / wrong reason] TC-004 — `pageRoutes "current" = the real PAGE_ROUTES`
**Problem:** The REQ intro says navItemsFor is tested "with a fake `PAGE_ROUTES`". The class "current" uses the
real list, and "with_runs_and_milestones" is "the real list plus" Runs and Milestones. Also, the model ties
Runs and Milestones together and never takes a route away from Projects, Cases or Users, but AC2 says the rule
applies to each item: "An item ... whose route is not in `PAGE_ROUTES`, is not in the DOM".
**Failure mode:** (a) When REQ-020 or REQ-021 adds its list route to the real `PAGE_ROUTES`, rows 1–2, 5–6, 9–10 and 13–14
fail even though nothing is wrong. (b) A bug where Milestones is gated on the Runs route, or where Users ignores
the routes list, passes all 16 rows. The same problem applies to TC-005's Then "nav-runs and nav-milestones are in no row (their
routes are not in PAGE_ROUTES today)".
**Fix:** In the model, replace `pageRoutes` with fake lists that do not depend on the real one:
`"pageRoutes": ["base", "base_runs", "base_milestones", "base_runs_milestones"]` where `base` = `/projects`,
`/projects/:project_id`, `/admin/users` (fakes). Regenerate (role 4 × routes 4 × context 2 = 32, still exhaustive)
and add the constraints `base_runs` → Runs but no Milestones and `base_milestones` → Milestones but no Runs. Add to
TC-004 one negative row outside the generated rows: `Admin, project_7, pageRoutes without /admin/users → no Users`.
In TC-005, change the Then to "with PAGE_ROUTES injected without the Runs and Milestones routes, nav-runs and
nav-milestones are in no row", or drop it because TC-004 covers it.

### F2 [Major] [Oracle / wrong reason] TC-022 — "before Tab ... outside the viewport or has zero size"; after Tab `check visible`
**Problem:** The usual visually-hidden pattern (`position:absolute; width:1px; height:1px; overflow:hidden;
clip:rect(0 0 0 0)`) gives a 1×1 box inside the viewport.
**Failure mode:** A correct sr-only skip link fails the "before" step, which raises a false defect. And a skip
link that stays 1×1 when focused passes the "after" step, because `visible` only needs a non-empty box. So the case
fails for the correct build and passes for the broken one.
**Fix:** Before Tab: "`skip-to-content` is in the DOM and its bounding box is ≤ 1×1 px, or lies outside the viewport,
or computed `clip-path`/`clip` hides it; a screenshot shows no 'Skip to content' text." After Tab: "it is
`document.activeElement`, its bounding box is inside the viewport with width > 1 px and height > 1 px, and a screenshot
shows the text 'Skip to content'." Keep `visible` only as an extra check.

### F3 [Major] [Wrong reason] TC-020 — "app-content.scrollWidth > app-content.clientWidth"
**Problem:** `scrollWidth > clientWidth` is also true when `app-content` has `overflow-x: hidden` (or `clip`). In that
case the page does not scroll and the 240 px nav holds, so all three Thens pass while the wide content can't be
reached. TC-003 checks the declaration text only, not the cascade (the coverage file says so).
**Failure mode:** A later rule or shorthand (`overflow: hidden` on `.app-content` or a parent) clips tables at 1024 px,
and both TC-003 and TC-020 stay green.
**Fix:** Add a Then and step: "`getComputedStyle(app-content).overflowX` is `auto`, and dragging app-content's
horizontal scrollbar (or Shift+wheel over it) changes `app-content.scrollLeft` from 0 to > 0." Do not set scrollLeft from
script, because that also works on `overflow: hidden`.

### F4 [Minor] [Pattern] TC-009, TC-012 — two actions in When
"clicks Projects, then goes Back" and "presses Tab, then Enter" (TP §6.3, one action). **Fix:** split TC-009 into
click (new) and Back (Given: navigated from /projects/7 to /projects via nav-projects). Split TC-012 into "first Tab stop"
and "Enter on skip-to-content" (Given: focus on skip-to-content).

### F5 [Minor] [Oracle] TC-010 — "the page is not remounted (no new data request for the page is sent)"
AC4 says only "keeps the page and adds no history entry". "No data request" is not in the AC, and a data router can
revalidate on a same-URL navigation, so this Then can fail a build that meets the AC. **Fix:** drop it, or ask the
author to state it in AC4. The pathname and history-length Thens are enough.

### F6 [Minor] [Coverage] TC-005 — Edit case missing
AC2 "on a case page they are not in the DOM until the case has loaded" covers `/cases/:case_id/edit` too (intro
*Project context*). **Fix:** add rows "(12) /cases/5/edit while the case request is pending → no nav-cases" and
"(13) /cases/5/edit after it returns → nav-cases /projects/7".

### F7 [Minor] [Data] TC-019 — "a project exists (seeded "Demo")"
No seed for a project named Demo is defined. The bindings require synthetic data built through the API or a seed builder.
**Fix:** Given: "PER-001 creates project 'Layout <timestamp>' through the API before the run, and deletes or
completes it after"; step 6: open that project from the Projects list.

### F8 [Minor] [Execution] TC-017, TC-019 to TC-021, TC-023 — viewport, script and measurement steps have no `do`/`check`
AC6 says "the 2000 px element is added by a `do` step ... a `check` finds `side-nav-user` still inside the viewport".
The schema has no resize, eval, scroll or computed-style op, so these steps are plain text and do not meet AC6's wording.
**Fix:** either add ops to the schema (`viewport`, `eval`, `scroll`, check `style`/`box`) or change AC6 to say
"a step". The author or a tooling change decides. It is already listed in coverage.md.

## Not findings (noted)
- The `ready-check` / schema `journey` requirement for L4 is a tooling gap already listed in coverage.md. It must be fixed
  before the gate passes.
- AC4's "the page's own leave rules apply, for example unsaved work, REQ-008": REQ-008 restores work after a 401 and has
  no leave prompt, so no case is missing. The author may want to reword that example (requirement wording, not cases).

## What is solid
The screen-state rows in TC-001, TC-002, TC-005 and TC-007 follow the EPIC-E table exactly, including the
project-route overrides. The L1 stylesheet-text cases are split cleanly from the computed-style browser runs.
TC-016 adds only the placement and does not duplicate REQ-006-TC-002.
