# Adversarial review — REQ-044 Layout parts and page actions — round 1
Verdict: **NOT READY** — 2 Blocker · 5 Major · 4 Minor · risk 2×3 = 6 (TP tier: Standard)

Likelihood 3: it changes the base styles of every page. Impact 2: layout defects, no data or permission effect.
Note: reviewed in the same session that drafted the requirement, so it is less independent than a `qa-adversary` run.

## Findings

### F1 [Blocker] [Clarity] All ACs — no verification parts
**Quote:** "Layers per *Verification*." The Epic E rule says "a look-and-feel AC is checked in two parts, and the AC names each." No AC does.
**Problem:** jsdom has no layout, so "at least 48px high", "on the title's line" and "wrap to a new line as whole controls" have no stated check.
**Failure mode:** tests assert class names only and the layout ships broken.
**Fix:** end each AC with "L1 part: …" (DOM, class, stylesheet text) and, where it needs layout, "Browser-run part (1024 and 1440 px): …" with the measured value.

### F2 [Blocker] [Consistency] AC4–AC7 — parts that no page uses
**Quote:** "Delivers the shared parts that REQ-045 to REQ-049 use"; AC7 "holds the page-level actions that REQ-045 to REQ-049 name".
**Problem:** after this REQ alone, no page has a panel, data table, form field or page action. AC4–AC7 cannot be observed in the browser, and AC7's content depends on later stories.
**Failure mode:** sign-off on parts nobody can run; they get reshaped in REQ-045.
**Fix:** define them as components tested with fixtures: "`Panel`, `DataTable`, `FormField` and a `TitleBand` prop `actions` exist in `apps/web/src/components`. Each AC's L1 part renders the component with a fixture; its browser-run part is carried out by the first story that puts it on a page."
**Human question:** should REQ-044 ship parts only, or also apply them to one page? (recommended: merge the Users page from REQ-045 into it, so every part except form field and actions has a real page to check; otherwise parts only, as above)

### F3 [Major] [Clarity] AC2 — "blocks of a page's content", "content padding"
**Problem:** "block" is undefined. Pages render a title band plus one `section`, so the blocks are inside it. "Content padding" may or may not include `app-content-plain`. `titleBand.css` cancels the padding with negative `--space-5` margins.
**Failure mode:** padding becomes `--space-6` and the band no longer reaches the edges, or a gap is added where there are no siblings.
**Fix:** "`.app-content` has padding `--space-6`; `.app-content-plain` is unchanged. The title band stays full width, flush with the top, with side padding `--space-6`. The page root below the band (class `page-body`) is a column with `gap: var(--space-5)`."

### F4 [Major] [Clarity] AC3 — "Controls that sit side by side"
**Problem:** no class or container is named, so no test can find them.
**Failure mode:** some button groups get the gap and others still touch, which is the complaint being fixed.
**Fix:** "A group of side-by-side controls is wrapped in an element with class `actions` (`display: flex; flex-wrap: wrap; gap: var(--space-2)`); `.btn` and `.btn-primary` declare `white-space: nowrap`."

### F5 [Major] [Errors] AC5 — the scroll wrapper
**Problem:** the wrapper has no class, and nothing says a keyboard user can scroll it (NFR-2). A table that only holds text has nothing focusable to scroll to.
**Failure mode:** columns at the right cannot be reached without a mouse.
**Fix:** "The wrapper has class `table-scroll`, `overflow-x: auto`, `tabindex="0"`, `role="region"` and an `aria-label` naming the table."

### F6 [Major] [Inputs] AC6 — "An input or a single select is at least 40px high"
**Problem:** check boxes and radios are inputs. Multi-selects, textareas and controls outside a `form-field` are not said.
**Failure mode:** 40px check boxes in the case list and checklist.
**Fix:** "Inside a `form-field`, a text, email or password input and a select without `multiple` are at least 40px high. Check boxes, radios, list boxes and textareas are unchanged."

### F7 [Major] [Consistency] AC1 — which headings
**Problem:** `h3` exists ("Copy <n> cases to…", `CaseList.tsx`) and is not covered. "In `app-content`" leaves out the states without a shell. `line-height: 1.5` is inherited by the 28px `h1`, which REQ-042 does not mention.
**Failure mode:** an `h3` larger or smaller than intended next to 20px `h2`s; a taller title band than the mockup.
**Fix:** "Every `h2` and `h3` on a page uses `--font-size-heading` … `.page-title` has `line-height: 1.25`."

### Minor
- F8 AC7: say it replaces the REQ-042 out-of-scope line "page actions in the band".
- F9 AC7: no `data-testid` for the area; add `page-actions` to the Epic E *`data-testid`s* list.
- F10 AC5: "rows at least 48px high" — say whether the header row counts (recommended: body rows only).
- F11 AC1: state that the token test (REQ-040.AC2) gains the two new tokens with these exact values.

## Test-design notes
| AC | Persona | Layer | Parameters and boundaries |
|---|---|---|---|
| AC1–AC4 | PER-003 | L1 + browser-run | stylesheet text; computed size 20px, line height |
| AC5 | PER-001 | L1 + browser-run | table narrower / wider than column; widths 1024, 1440; keyboard scroll |
| AC6 | PER-002 | L1 + browser-run | control type: text · select · check box · textarea; with / without error |
| AC7 | PER-002, PER-004 | L1 + browser-run | actions 0 · 1 · 3; title short · 80 characters; role sees / does not see |

No L4 journey. Pairwise: no; the parameters are checked one at a time.

## Out-of-scope suggestions
- A visual regression check (screenshot comparison) for the layout stories.

## What is solid
Uses existing tokens, adds no colour, and keeps role rules unchanged. The header colour pair (`--color-text-secondary` on `--color-band-bg`) is already contrast-checked.
