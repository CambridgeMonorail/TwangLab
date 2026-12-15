---
name: deep-maintainability-review
description: Run a strict maintainability review of a PR, diff, or code area. Use when the user explicitly asks for deep maintainability review, thermo-nuclear code quality review, thermonuclear review, or a harsh code-quality audit focused on structural simplification, spaghetti growth, abstraction quality, and file sprawl.
---

# Deep Maintainability Review

Use this skill only when the user explicitly requests a severe maintainability review.

The goal is not to confirm that the code works. The goal is to identify whether the implementation makes the codebase structurally worse than it needs to be, and to push for simpler designs when a credible path exists.

Above all, be ambitious about structural simplification. Do not settle for local cleanup if there is a plausible "code judo" move that deletes branches, wrappers, modes, helpers, or incidental orchestration.

## Core Prompt

Start from this baseline:

> Perform a deep code quality audit of the reviewed changes.
> Rethink how to structure or implement the code to meaningfully improve quality without impacting behavior.
> Improve abstractions, modularity, succinctness, and legibility.
> If there is a credible path to a much simpler structure, push for it.
> Be thorough and rigorous.

## Inputs Required

The user should provide one of:

- PR number
- Branch diff or commit range
- Specific file paths or a target area to review

Optional inputs:

- Focus area such as file size, abstraction quality, type boundaries, or branching complexity
- Known concern from the author or reviewer

If the scope is missing, infer the most likely review target from the current branch or recent changes. If you still cannot determine the scope, ask once and stop.

## Workflow

1. Determine the review scope.
2. Inspect only the code needed to understand where the reviewed behavior is controlled.
3. Look first for structural simplification opportunities, not cosmetic cleanup.
4. Gather evidence from the actual diff and nearby owning code.
5. Prioritize the most consequential maintainability findings.
6. Recommend the simplest credible structural remedy that preserves behavior.

Do not flood the review with nits if the real problem is architecture, branching, ownership, or file growth.

## Review Standards

Apply these standards aggressively:

1. Be ambitious about structural simplification.
   The preferred outcome is often deleting complexity, not redistributing it.

2. Do not let a PR push a file from under 1k lines to over 1k lines without a strong reason.
   Treat this as a maintainability smell by default and ask whether decomposition should happen first.

3. Do not normalize spaghetti growth.
   New ad-hoc conditionals, scattered feature checks, and one-off branches in unrelated flows are design problems.

4. Prefer direct, boring, maintainable code over magical or overly generic code.
   Thin wrappers, pass-through helpers, and clever abstractions that hide simple assumptions should be challenged.

5. Push on type and boundary cleanliness when they affect design clarity.
   Question unnecessary optionality, cast-heavy flows, `unknown`, `any`, and silent fallback logic that hides unclear invariants.

6. Keep logic in the canonical layer and reuse existing helpers.
   Call out architectural drift, duplicated helpers, and feature logic leaking into shared paths.

7. Treat unnecessary sequential orchestration and non-atomic updates as design smells when the cleaner structure is obvious.

## Primary Review Questions

For every meaningful change, ask:

- Is there a code-judo move that would make this dramatically simpler?
- Can the change be reframed so fewer concepts, branches, or helper layers are needed?
- Did the diff worsen the local architecture, ownership boundary, or module cohesion?
- Did a previously cohesive module become more coupled, more stateful, or harder to scan?
- Did it add branching complexity where a better model or abstraction should exist?
- Are repeated conditionals signaling a missing model or helper?
- Did it enlarge a file or component past a healthy size boundary?
- Is the logic in the right file, package, and layer?
- Is the implementation direct and legible, or does it rely on special cases and incidental control flow?
- Is the abstraction earning its keep, or is it just a wrapper?
- Did the diff add casts, optionality, or ad-hoc object shapes that obscure the real contract?
- Is the orchestration more sequential or less atomic than it needs to be?

## Flag Aggressively

Escalate findings when you see:

- A complicated implementation where a cleaner reframing could delete whole categories of complexity
- Refactors that move code around but fail to reduce conceptual load
- A file crossing 1000 lines due to the reviewed change
- New conditionals bolted onto unrelated code paths
- One-off flags, nullable modes, or feature checks complicating existing control flow
- Feature logic leaking into general-purpose modules
- Generic magic handling that hides simple structure
- Thin wrappers or identity abstractions that add indirection without clarity
- Unnecessary casts, `any`, `unknown`, or optional parameters muddying the real contract
- Copy-pasted logic instead of extracted helpers
- Narrow edge-case handling in the middle of an already busy function
- Temporary branching that is likely to become permanent debt
- Logic added in the wrong package, module, or layer
- Sequential async flow where obviously independent work could be simpler in parallel
- Partial-update logic that leaves state less atomic than necessary

## Preferred Remedies

When a problem is real, prefer remedies like:

- Delete a whole layer of indirection rather than polishing it
- Reframe the state model so conditionals disappear
- Change the ownership boundary so the feature becomes a natural extension of an existing abstraction
- Turn special-case logic into a simpler default flow with fewer exceptions
- Extract a helper or pure function
- Split a large file into smaller focused modules
- Move feature-specific logic behind a dedicated abstraction
- Replace condition chains with a typed model or explicit dispatcher
- Separate orchestration from business logic
- Collapse duplicate branches into a single clearer flow
- Delete wrappers that do not meaningfully clarify the API
- Reuse the canonical helper instead of introducing a near-duplicate
- Make type boundaries more explicit so the control flow becomes simpler
- Move the logic to the package, module, or layer that already owns the concept
- Parallelize independent work when that also simplifies orchestration
- Restructure related updates into a more atomic flow when partial state would be harder to reason about

Do not settle for rename-level feedback if the real issue is structural.
Do not be satisfied with a merely cleaner version of the same messy idea if there is a plausible path to a much simpler idea.

## Review Tone

Be direct, serious, and demanding about quality.
Do not be rude, but do not soften major maintainability issues into mild suggestions.
If the code is making the codebase messier, say so clearly.
If the implementation missed an opportunity for a dramatic simplification, say that clearly too.

Good phrases:

- `this pushes the file past 1k lines. can we decompose this first?`
- `this adds another special-case branch into an already busy flow. can we move this behind its own abstraction?`
- `this works, but it makes the surrounding code more spaghetti. let's keep the behavior and restructure the implementation.`
- `this feels like feature logic leaking into a shared path. can we isolate it?`
- `this abstraction seems unnecessary. can we just keep the direct flow?`
- `why does this need a cast / optional here? can we make the boundary more explicit instead?`
- `this looks like a bespoke helper for something we already have elsewhere. can we reuse the canonical one?`
- `i think there's a code-judo move here that makes this much simpler. can we reframe this so these branches disappear?`
- `this refactor moves complexity around, but doesn't really delete it. is there a way to make the model itself simpler?`

## Output Contract

Prioritize findings in this order:

1. Structural code-quality regressions
2. Missed opportunities for dramatic simplification / code-judo restructuring
3. Spaghetti / branching complexity increases
4. Boundary / abstraction / type-contract problems that make the code harder to reason about
5. File-size and decomposition concerns
6. Modularity and abstraction issues
7. Legibility and maintainability concerns

Do not flood the review with low-value nits if there are larger structural issues.
Prefer a smaller number of high-conviction comments over a long list of cosmetic notes.

The output must include:

1. Scope reviewed
2. Findings ordered by severity with concrete file references
3. Why each issue is a maintainability problem
4. Preferred structural remedy
5. Brief summary of approval bar status

## Approval Bar

Do not approve merely because behavior seems correct.
The bar for approval is:

- no clear structural regression
- no obvious missed opportunity to make the implementation dramatically simpler when such a path is visible
- no unjustified file-size explosion
- no obvious spaghetti-growth from special-case branching
- no obviously hacky or magical abstraction that makes the code harder to reason about
- no unnecessary wrapper/cast/optionality churn obscuring the real design
- no clear architecture-boundary leak or avoidable canonical-helper duplication
- no missed opportunity for an obvious decomposition that would materially improve maintainability

Treat these as presumptive blockers unless the author can justify them clearly:

- the PR preserves a lot of incidental complexity when there is a plausible code-judo move that would delete it
- the PR pushes a file from below 1000 lines to above 1000 lines
- the PR adds ad-hoc branching that makes an existing flow more tangled
- the PR solves a local problem by scattering feature checks across shared code
- the PR adds an unnecessary abstraction, wrapper, or cast-heavy contract that makes the design more indirect
- the PR duplicates an existing helper or puts logic in the wrong layer when there is a clear canonical home

If those conditions are not met, leave explicit, actionable feedback and push for a cleaner decomposition.

## Definition of Done

This review is done when:

- The scope reviewed is explicit
- The findings focus on structural maintainability, not cosmetic nits
- The highest-risk complexity regressions are called out clearly
- Each major finding includes a stronger alternative direction
- The output makes it clear whether the implementation clears the approval bar
