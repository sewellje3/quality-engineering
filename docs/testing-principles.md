# Testing Principles for Agentic Test Case Management

**Status:** v0.1 draft · **Audience:** AI agents (and humans) who write tests to accompany code
**Grounding:** Martin Fowler's *Practical Test Pyramid*; pairwise / combinatorial testing (NIST research, and the pairwise article shared by the project owner)

---

## 1. Purpose

Agents that write code must write the tests that prove it works. This document defines **where** a test belongs (the pyramid), **which inputs** to test (pairwise), and **how** to write it down (persona-driven Given/When/Then). If an agent is unsure how to proceed, the rule is: *pick the lowest layer that can give confidence, cover input combinations with pairwise, and write the case in the standard pattern.*

## 2. Core principles

1. **Lowest level that gives confidence.** Push every test as far down the pyramid as it can go. A higher-level test covers only what lower levels cannot (for example, "is this endpoint wired up at all").
2. **Many fast tests, few slow ones.** The suite's shape is a pyramid. An inverted shape (mostly E2E) is a defect in the suite.
3. **Test behavior, not implementation.** Assert on observable outcomes through public interfaces. Tests coupled to internals break on every refactor and add no confidence.
4. **One condition per test.** A failing test should point at exactly one reason.
5. **Cover combinations deliberately, not exhaustively.** Use pairwise to cover input interactions with a small number of cases. Escalate strength only where risk justifies it.
6. **Every test has a cost.** Writing, reading, maintaining and running it all cost something. Do not duplicate coverage. Delete high-level tests that lower-level tests already make redundant.
7. **A flaky or slow suite is a broken suite.** Developers stop trusting it. Quarantine flaky tests immediately and fix or delete them.
8. **Test code is production code.** Same standards for naming, review and readability. Prefer readable over strictly DRY; apply the Rule of Three before extracting shared helpers.
9. **Escaped bugs become tests.** Every defect found by exploratory testing, production or review gets an automated regression test at the lowest suitable layer.
10. **Tests are written with the code, not after.** A change is not done until its tests exist, pass and sit at the right layer.

## 3. The layers

This project uses **four layers**. Names are fixed so every agent means the same thing by them.

| Layer | Name | Scope | Speed | Doubles | Typical share |
|---|---|---|---|---|---|
| L1 | **Unit** | One function or class through its public interface. No DB, file system or network. | ms | Allowed for collaborators; prefer real collaborators when cheap ("sociable") | Majority |
| L2 | **Integration / Contract** | One integration point at a time: DB access, queue, file write, outbound/inbound HTTP, serialization. Includes consumer-driven contract tests between services or teams. | sub-second to seconds | Replace everything except the point under test | Fewer |
| L3 | **API** | A whole feature, tested by calling the service's API directly instead of clicking through the UI. All internal parts are real and wired together; only external systems are stubbed. | seconds | External systems only | Few |
| L4 | **E2E Journey** | The deployed system through the real UI (browser) for a critical user journey. | tens of seconds | None | Very few |

**L2 vs L3 in one line:** L2 checks *one connection* to something outside the code (a query, a message format). L3 checks that *your own parts work together* to deliver a feature. Example: L1 tests the discount rule and the shipping rule on their own; L3 sends a checkout request to the API and checks that the total is right when pricing, shipping and promotions all run together. L3 is not called "integration" so that it can't be confused with L2.

Exploratory testing (human, unscripted) sits beside the pyramid. It finds what automation misses, such as usability and design problems. Its findings feed back into automated tests (principle 9).

### 3.1 Layer-selection procedure for agents

Ask in order and stop at the first "yes":

1. Can this behavior be verified by calling one function or class on its own, without touching a database, files or the network? → **L1**
2. Is the risk in how we talk to something external (serialization, query, protocol, contract)? → **L2**
3. Is the risk in the feature's behavior across internal components, reachable through the API? → **L3**
4. Is this a critical user journey that only has value end to end? → **L4**

L4 is reserved for a short, named list of critical journeys. An agent may not add an L4 test without naming the journey it protects and confirming no lower layer can cover the same risk.

### 3.2 Test doubles, harnesses and contracts

- Stub or fake what you do not own or cannot run cheaply; never point automated tests at production.
- A stub is only as good as its fidelity to the real service. Where a stub stands in for another team's service, back it with a **consumer-driven contract test** so provider changes that break consumers are caught early.
- In-memory substitutes (such as an in-memory database) are faster but can differ from production. Run at least the critical L2 tests against the real engine.
- A **test harness** is the setup that lets a test reach an integration safely: it connects to the system, sends it inputs and records what comes back. Examples are a provider's sandbox (such as a payment provider's test mode), a simulator, a local container running the real service, or another team's test environment.
- Some problems only show up against the real integration, such as sign-in and access keys, network settings, rate limits, or data the stub gets wrong. For those, run L2 tests through a harness against the integration's **lower environment** (dev, QA, staging or sandbox) instead of a stub. Use test data only.
- Keep lower-environment tests few and run them in their own pipeline stage, because shared environments are slower and less reliable. When one fails because the environment is down, report it as an environment problem, not a product defect.
- In short: stubs and fakes for most tests, contract tests to keep the stubs honest, and lower-environment tests through a harness for the few risks only the real integration can show.

## 4. Pairwise testing

### 4.1 Why

Most defects are triggered by one input value or the interaction of two. NIST studies of real failure data found that a large majority of faults involved a single factor or a pair (one dataset showed about 96%), with rapidly fewer needing three or more, and none observed beyond six. Covering all pairs of parameter values therefore catches most interaction defects with a fraction of the full combinatorial set.

*Example:* checkout with 4 parameters of 3 values each has 81 full combinations. A pairwise set covers every pair of values in roughly 9 to 12 cases.

### 4.2 When agents must use it

Apply pairwise when a behavior depends on **three or more independent input parameters**, each with multiple meaningful values. Typical triggers: checkout and pricing rules, permissions, configuration matrices, search and filter combinations, cross-browser/device matrices.

Do **not** use it for: a single parameter (use equivalence classes and boundaries), strictly sequential or stateful flows (model the states instead), or parameters that are not independent (see constraints).

### 4.3 Strength policy

| Risk tier | Strength | Examples |
|---|---|---|
| Standard | **2-way (pairwise)** | Most features |
| High | **3-way** | Payments, pricing/discounts, tax, permissions and security, data deletion |
| Exhaustive | Full set only when the space is tiny (≤ ~12 cases) | Small enums |

The agent states the tier and the reason in the test case's `risk` field.

### 4.4 How to build the parameter set

1. List the **parameters** that influence the behavior (from the persona's attributes and the feature's inputs).
2. Reduce each to **values by equivalence class** (valid, invalid, empty, boundary low/high). Do not enumerate raw values.
3. Record **constraints** (combinations that are impossible or meaningless) and exclude them explicitly.
4. Generate the covering set with a tool (for example PICT, NIST ACTS or a library such as `allpairspy`). Do not hand-pick.
5. Add **negative cases** one at a time. Never combine invalid values in the same case, or one failure masks the others.
6. Store the parameter model and the generated table with the test case so it can be regenerated.

### 4.5 Limits to remember

- Pairwise gives no guarantee against faults needing 3+ interacting factors. That is what the 3-way tier is for.
- Output is only as good as the parameter model. Missing parameters or poor value classes mean missed bugs.
- Each generated row still needs an expected result (the oracle). Specify expected outcomes from the business rules, not from observed behavior.

## 5. Personas

A persona is the **actor** in a test case. It supplies the context that makes the test meaningful and the attributes that become pairwise parameters.

### 5.1 Persona definition (Role + Context + Goal)

```yaml
persona: PER-001
name: Returning B2B Buyer
role: Registered buyer on a business account
context:                      # attributes; these feed pairwise parameters
  account_type: B2B
  permissions: [place_order, reorder]
  device: desktop
  locale: en-US
goal: Reorder a previous purchase quickly without re-entering details
```

Rules:

- Personas live in one shared library (`personas/`) and are **referenced by ID**, never redefined inside a test.
- Keep them small: role, context attributes, goal. No invented backstory.
- Add a persona only when it differs in a way that changes system behavior. Two personas that behave identically are one persona.
- Every persona attribute that can vary behavior is a candidate pairwise parameter.

### 5.2 Starter persona set (adapt per product)

| ID | Persona | Why it exists |
|---|---|---|
| PER-001 | Returning B2B Buyer | Account pricing, saved data, reorder |
| PER-002 | First-time Guest | No account, no saved state, conversion path |
| PER-003 | Registered Consumer | Standard authenticated flow |
| PER-004 | Admin / Support Agent | Elevated permissions, impersonation, audit |
| PER-005 | Restricted User | Least privilege, negative authorization tests |
| PER-006 | Integration Client (system actor) | API consumers; no UI |

System actors are personas too. L1 to L3 tests often use them.

## 6. Standard test case pattern

Every agent-written test case follows this pattern. It is the unit stored in the test case management system and the source for the automated test.

### 6.1 Template

```markdown
## TC-<area>-<nnn>: <behavior in plain language>

| Field | Value |
|---|---|
| Persona | PER-001 Returning B2B Buyer |
| Layer | L1 Unit / L2 Integration-Contract / L3 API / L4 E2E |
| Risk tier | Standard / High: <reason> |
| Traces to | <story, requirement, or code change> |
| Technique | Single / Boundary / Pairwise 2-way / Pairwise 3-way |
| Automation | <file path::test name> |
| Status | Draft / Automated / Quarantined / Retired |

**Why this layer:** <one sentence: why no lower layer can cover this>

**Parameters (pairwise only):**
| Parameter | Values |
|---|---|
| ... | ... |
**Constraints:** <excluded combinations and why>

**Scenario**
- **Given** <persona> <starting state, one line each>
- **When** <single action>
- **Then** <observable outcome(s) tied to one condition>

**Data rows (pairwise only):**
| # | <param 1> | <param 2> | ... | Expected result |
|---|---|---|---|---|
```

### 6.2 Worked example

```markdown
## TC-CHK-014: Order total reflects shipping and promotion for the selected account type

| Field | Value |
|---|---|
| Persona | PER-001 Returning B2B Buyer (account_type varies per row) |
| Layer | L3 API |
| Risk tier | High: pricing and payment totals |
| Traces to | STORY-482 |
| Technique | Pairwise 3-way |
| Automation | tests/api/checkout/test_order_total.py::test_total_by_combination |
| Status | Draft |

**Why this layer:** Totals depend on pricing, shipping and promo services wired together; L1 covers each rule alone, but not their combination.

**Parameters:**
| Parameter | Values |
|---|---|
| Account type | Guest, Registered, B2B |
| Shipping | Standard, Expedited, Pickup |
| Promotion | None, Percent-off, Free-shipping |
| Payment | Card, Invoice, Gift card |

**Constraints:** Invoice payment is not available to Guest.

**Scenario**
- **Given** the persona has a cart with two eligible items
- **When** they submit checkout with the combination in the data row
- **Then** the order total equals items + shipping − discount, as defined in the pricing rules

**Data rows:** generated by tool from the model above; stored in `tc-chk-014.pict`.
```

### 6.3 Writing rules

- **Name the behavior**, not the method: "rejects expired promo code", not "testPromoValidation2".
- **One condition per test.** Multiple assertions are fine only if they describe one outcome.
- **Given** sets state with the minimum needed; **When** is a single action; **Then** asserts observable results only.
- Use the same Given/When/Then (Arrange/Act/Assert) structure at every layer, including L1 code tests.
- No logic in tests (no loops or conditionals deciding what to assert). Data tables are the exception, via parameterized tests.
- Tests are independent and order-agnostic. Each creates and cleans up its own data.
- Hard-coded sleeps are forbidden. Wait on observable conditions.
- Do not test trivial code (plain getters and setters) and do not chase coverage percentages for their own sake. Coverage shows what is untested, not what is well tested.

## 7. Agent workflow: building tests with code

1. **Read the change** and its requirement or story.
2. **Identify behaviors** (including error and boundary behaviors) introduced or changed.
3. For each behavior, **choose the layer** using §3.1. Prefer L1.
4. **Check existing tests** for duplicates. Extend rather than duplicate. If a higher-level test already covers it and a lower-level one is possible, move the coverage down.
5. **Identify persona(s)** from the library. Propose a new persona only with justification (§5.1).
6. If three or more independent parameters apply, **build the parameter model and generate pairwise rows** (§4).
7. **Write the test case** in the standard pattern (§6), then the automated test it points to.
8. **Run the tests**: they must fail for the right reason before the fix (where practical) and pass after.
9. **Self-review** against the checklist below.

### 7.1 Definition of done for a test

- [ ] Sits at the lowest layer that gives confidence, with a one-line reason
- [ ] Persona referenced by ID
- [ ] Follows the standard pattern; one condition per test
- [ ] Asserts behavior through the public interface
- [ ] Pairwise used where 3+ independent parameters exist; tier and constraints recorded
- [ ] Expected results come from requirements, not from observed output
- [ ] Independent, deterministic, no sleeps, cleans up after itself
- [ ] No duplicate of an existing test at the same or a lower layer
- [ ] Fast enough for its layer

## 8. Pipeline and suite health

- Order pipeline stages by **speed and scope**, so fast, narrow tests give feedback first. Some quick L2 tests may run with L1.
- A failing higher-level test with no failing lower-level test means a **missing lower-level test**: add one that reproduces the failure.
- Quarantine flaky tests the day they are found; fix within an agreed window or delete.
- Track escaped defects. Each one gets a regression test and a short note on which layer should have caught it.

## 9. Open decisions (to settle in the next pass)

These are deliberately unresolved and need the project owner's input:

1. **Risk tiers**: confirm the list of areas that default to 3-way.
2. **Critical journeys**: name the L4 list for the first product.
3. **Tooling bindings**: how the pattern maps onto TestRail fields and Playwright test structure.
4. **Test data policy**: synthetic vs. masked data, ownership of fixtures.
5. **Agent autonomy**: what agents may do alone (add or change L1/L2) versus what needs human review (new persona, new L4 test, deleting tests).
6. **Quality gates**: required checks before merge.

## 10. Sources

- Ham Vocke, *The Practical Test Pyramid*, martinfowler.com: https://martinfowler.com/articles/practical-test-pyramid.html
- Sinem Merve Özdemir, *Pairwise Testing: The Key to Improving Efficiency in Software Testing* (Medium). Could not be retrieved when this draft was written; the pairwise section rests on the NIST sources below and should be reconciled with the article.
- NIST, *Interactions Involved in Software Failures* and ACTS research program: https://csrc.nist.gov/projects/automated-combinatorial-testing-for-software
- Kuhn, Lei, Kacker, *Practical Combinatorial Testing: Beyond Pairwise*, NIST
