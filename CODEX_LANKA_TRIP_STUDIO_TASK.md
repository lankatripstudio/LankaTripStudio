# Codex Task: Fix Lanka Trip Studio Destinations Flow

## Objective

Implement and verify the requested destinations-page and trip-builder fixes in the existing Lanka Trip Studio codebase. Work in the repository as it exists; do not assume a framework, file structure, component name, or API shape before inspecting it.

**Do not stop after making code changes.** Test the complete user flows, diagnose failures, fix them, and repeat the verification cycle until every applicable acceptance criterion below passes. Keep `CODEX_WORKLOG.md` updated and read it again during every verification cycle.

## Required behaviour

### 1. Destinations page: top navigation

Page: `https://www.lankatripstudio.com/destinations`

- Correct the current behaviour where the relevant navigation/click action lands at the footer. It must open at the top of the destinations page when that is the intended destination.
- Add visible top-of-page section navigation for:
  - **Plan your trip** — the pre-made destinations section
  - **Stays**
  - **Vehicles / Cars**
  - **Activities / Things to Do**
- Each control must navigate or smoothly scroll to its matching section on the same page.
- Use real section IDs/refs and accessible links or buttons. Ensure direct navigation, browser back/forward behaviour where applicable, and sticky-header offsets work correctly.
- Do not create duplicate destinations pages for Stays and Things to Do. They are sections/views of the same destinations page.

### 2. Save-trip recommendation before Stays or Things to Do

When a user selects **Stays** or **Things to Do**, show a save-trip recommendation modal before continuing:

Text:
> Save your trip is recommended!

Actions:
1. **Save my trip draft** — open the existing Save box/template as an overlay. Reuse the existing implementation; do not build a second, inconsistent save flow.
2. **Continue without saving** — dismiss the recommendation and continue to the requested section/view.

Requirements:
- Preserve which destination/section the user selected while the modal is open.
- The save action must open the existing save overlay and preserve the current trip draft.
- Continue-without-saving must proceed to the originally requested section, not reset the trip or send the user to an unrelated page.
- Handle modal close, Escape, focus, keyboard access, and mobile layout consistently with the project's existing UI conventions.
- Avoid showing duplicate modals or trapping the user in a repeated prompt.

### 3. Things to Do: destination-wise ordering

- Things to Do must be grouped/ordered by the locations generated in Plan Builder.
- Use the actual generated destination/location data and preserve the Plan Builder's destination order.
- Activities must be associated with the correct destination. Do not mix activities between locations.
- Handle missing, empty, duplicate, or partially populated location/activity data safely and consistently with the existing product behaviour.

### 4. Add Vehicles to the shared destinations page

- Add a Vehicles/Cars section alongside Stays and Things to Do on the same destinations page.
- Filter/order vehicle results using the locations generated in Plan Builder, just as required for Stays and Things to Do.
- Keep the builder's separate Stays and Things to Do choices compatible with the shared destinations-page experience.
- Avoid duplicating data fetching or business logic if the project already has reusable hooks, services, or selectors.

## Implementation constraints

- **Do not use `setTimeout` or timer-based delays** to make scrolling, modal sequencing, loading, or tests appear to work. Use framework lifecycle/state, refs, event handling, promises, observers, or the router's supported mechanisms as appropriate.
- Follow the project's existing framework, architecture, naming, styling, and component patterns.
- Inspect existing code before editing. Reuse the current Save box/template and existing data sources.
- Do not hardcode sample destinations, activities, stays, or vehicles to make the UI look correct.
- Do not silently swallow errors. Catch errors where recovery is possible, show/log meaningful diagnostics using project conventions, and preserve a usable UI state.
- Do not weaken, delete, or bypass tests just to obtain a passing result.
- Do not introduce unrelated refactors, dependency upgrades, or broad formatting changes.
- Do not claim a feature works unless it has been exercised by an appropriate test.
- Protect existing user data and avoid destructive database/schema changes. If a migration is genuinely necessary, explain why and provide a safe migration/rollback approach.
- If credentials, external services, or unavailable test data block verification, document the exact blocker and complete all verification that can be performed locally.

## Required worklog / rulebook

Create and maintain **`CODEX_WORKLOG.md` in the repository root**.

This file is both the implementation record and the rulebook for the task. It must contain:

1. **Task summary** — the required behaviours and acceptance criteria.
2. **Repository discovery** — relevant framework, routes, components, state/data flow, test commands, and existing Save box implementation.
3. **Implementation plan** — ordered steps before implementation begins.
4. **File change register** — for every file created, modified, or deleted:
   - exact repository-relative path;
   - what changed;
   - why the change was necessary;
   - related requirement/acceptance criterion;
   - tests or checks covering it.
5. **Test record** — exact commands run, outcomes, and any failures.
6. **Known limitations/blockers** — only if any remain, with evidence and next action.
7. **Final acceptance checklist** — mark an item complete only after its test/check passes.

Keep this file accurate as work progresses. Update the file change register immediately after each implementation batch. Do not list files as changed unless they were actually changed.

## Mandatory fix-and-verify cycle

Follow this cycle. **Reading `CODEX_WORKLOG.md` is a required step inside every cycle, not just a final documentation task.**

1. **Read the worklog first.** Re-read `CODEX_WORKLOG.md` and the relevant source files before each verification/fix cycle. Confirm the current plan, file register, previous failures, and outstanding acceptance criteria.
2. **Inspect and plan.** Trace the real user flow from Plan Builder through the destinations page. Identify the source of destination ordering, navigation, modal state, and existing save overlay. Record findings and the next intended changes in the worklog.
3. **Implement a focused batch.** Make the smallest coherent set of changes. Update the file change register and explain each file's purpose.
4. **Run checks.** Run the relevant formatter/linter, type checker, unit/integration tests, and production build using scripts actually present in the repository. Do not invent commands; inspect `package.json` or the project's equivalent first.
5. **Exercise end-to-end behaviour.** Use the available browser/E2E tooling if configured. Test the real flows, including:
   - destinations page opens at the top;
   - each top navigation control reaches the correct section;
   - Stays opens the recommendation modal;
   - Things to Do opens the recommendation modal;
   - Save my trip draft opens the existing Save overlay and retains the draft;
   - Continue without saving proceeds to the originally selected section;
   - activities are grouped in Plan Builder destination order;
   - vehicles are present and filtered/ordered by generated locations;
   - empty or missing location data does not crash the page;
   - desktop and mobile layouts remain usable.
6. **Inspect failures.** Read full error output, browser console errors, failed network requests, and failing assertions. Identify the root cause; do not patch symptoms blindly.
7. **Fix and repeat.** Make the necessary correction, update the worklog, then return to step 1: re-read `CODEX_WORKLOG.md` and relevant files before running the next cycle. Repeat until all applicable acceptance criteria pass.
8. **Final audit.** Re-read the complete `CODEX_WORKLOG.md`; compare its file register against the actual diff (`git status` and `git diff`); check for accidental changes, debug code, dead code, timer workarounds, and unhandled errors. Run the final checks again after any audit fixes.

Do not use `setTimeout`, `setInterval`, sleeps, or arbitrary waiting loops in application code or tests as a substitute for waiting on a real condition. Tests should wait for observable state, a specific element, a network response, or a framework-supported completion signal.

## Completion criteria

The task is complete only when:

- All four required behaviour groups are implemented.
- The save prompt and both actions behave correctly for both Stays and Things to Do.
- Destination ordering is driven by actual Plan Builder locations.
- Vehicles are included and location-filtered/ordered.
- Relevant automated checks and the production build pass.
- The applicable user flows have been exercised, with evidence recorded.
- `CODEX_WORKLOG.md` has been re-read during the final audit and accurately documents every changed file and why it changed.
- The final response reports what changed, files touched, tests run and results, and any remaining limitations honestly.

If a criterion cannot be verified because the environment lacks a required service or credential, do not mark it passed. Document the blocker and report it clearly.
