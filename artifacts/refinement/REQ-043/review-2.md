# Adversarial review: REQ-043 Colour scan and retrofit of existing pages, round 2 (delta)
Verdict: **NOT READY**. 0 Blocker, 1 Major, 5 Minor. Only one small text fix stands between this story and READY (F5).

## Previous findings
- F1 resolved (AC4 map, AC5 render tests, owner decision: Delete and status plain). The new map introduces F5.
- F2 resolved (intro *Verification*, owner decision: L1 part plus an agent browser-run part).
- F3 resolved (var() fallback, `;` or `}`, comments and strings, SVG attributes; constants named as not detected).
- F4 resolved.
- M1 resolved · M2 resolved · M3 resolved (with a wrong precondition, see M7) · M4 resolved · M5 resolved.

## Primary-button list checked against test-case-repo `apps/web/src`
All six exist as `<button>`:
- `signin-submit` (submit, SignInPage);
- `project-add`, `project-save` (submit, ProjectsDashboard);
- `section-save` (submit, RepositoryPage);
- `case-save` (submit, CaseEditor);
- `app-load-retry` (Layout).

Every other `<button>` gets `btn`: step-move-up, step-move-down, step-remove, step-add, case-delete with its confirm and cancel, project-cancel, project-complete with its confirm and cancel, section-cancel, section-add, section-add-child, section-edit, section-move-up, section-move-down, section-delete with its confirm and cancel, and sign-out. The list is accurate, but there are two gaps:
- `section-add` ("Add section") is the same kind of action as `project-add` ("Add project"), yet it is plain (M9).
- "Add case" (`case-add`) and `case-cancel` are `<Link>`s, not buttons (M6, M9).

## Findings
### F5 [Major] [Clarity] AC4 / AC5: `alert` and `field-error` overlap
**Quote:** AC4 `alert`: "every `role="alert"` element"; `field-error`: "an inline field message (for example `signin-email-error`, `project-name-error`, …)". AC5: "every `role="alert"` with `alert` or `field-error`".
**Problem:** In the code, `project-name-error`, `project-announcement-error`, `section-name-error` and `case-step-content-error` all carry `role="alert"`. Under AC4 each one then matches both rows, which give two different backgrounds (danger-bg and surface). AC5 accepts either class, so the test cannot tell which one is right.
**Failure mode:** A field message is styled as a pink alert box, or a form alert is styled as plain red text, and both versions pass AC5.
**Fix:** Change AC4 `alert` to "every `role="alert"` element that is not an inline field message". Change `field-error` to list the field messages exactly: `signin-email-error`, `signin-password-error`, `project-name-error`, `project-announcement-error`, `section-name-error`, `case-step-content-error`. Change AC5 to "those six have `field-error`; every other `role="alert"` has `alert`".

## Minor
- M6 AC4: there is no `case-title-error` in the code; use one that exists. "Delete and Cancel included" in `btn` does not hold for `case-cancel`, which is a `<Link>`. Say that link-style Cancel controls get `link`.
- M7 AC7: `readonly-alert` on the Case editor is shown when `/cases/:id/edit` opens for a completed project (`gate()` in CaseEditor.tsx). No save is needed. Fix the browser-run precondition to "open Edit case of a case in a completed project".
- M8 AC6: name each browser-run target so the agent's steps are literal.
  - Delete button: `case-delete` on the case page, as PER-002.
  - Link: `project-link` on `/projects`.
  - Status message: every `role="status"` today is a short "Loading…" or `section-drop-position`. Pick `section-drop-position` (while dragging a section), or check a slowed "Loading…".
- M9 [Consistency] AC4 makes "Add project" a primary button but leaves "Add section" (`section-add`) plain and "Add case" (`case-add`, a link) plain. Either add `section-add` to `btn-primary` and give `case-add` the `btn-primary` class on its link, or write down that this difference is intended (human question below).
- M10 [TP] *Verification* adds L4-style browser-run cases outside J1 to J5. That is a departure from bindings §2. Record it in the bindings *Deviations* section, and in the digest in the same commit (CLAUDE.md), so it is not only in the epic intro.

## Test-design notes (changed only)
- AC4 and AC5: the parameter is the element role. Its classes are the 8 rows of AC4; F5 makes them exclusive. Test the shared components once (SaveAlert in `saves.tsx` covers `forbidden-alert`, `readonly-alert` on a save, and `project-complete-alert`), and test each page's own elements in that page's render test. No pairwise.
- AC6 and AC7 browser-run: one case per role row × Chrome, and a manual WebKit pass. Colour does not depend on width.
