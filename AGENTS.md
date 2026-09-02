# Deepak Stores - OpenCode Project Instructions

## 1. Project Authority and Source of Truth

This repository is developed according to the documentation in the `docs/` directory.

The `docs/` directory is authoritative for product requirements, architecture, implementation sequencing, quality requirements, operational requirements, and project scope.

Before planning or implementing any non-trivial change, inspect and understand all relevant documentation in `docs/`.

At minimum, inspect these documents when they exist:

* Product specification
* Technical design
* Implementation plan
* Quality and operations documentation
* Any architecture, API, database, testing, security, or deployment documentation
* Any other Markdown or documentation files inside `docs/`

Do not assume that the implementation is correct merely because the existing code differs from the documentation.

When documentation and existing implementation disagree:

1. Identify the disagreement.
2. Determine which documented requirement applies.
3. Report the discrepancy to the user.
4. Do not silently change the architecture or requirements.
5. Ask the user for clarification when the documentation itself is contradictory.

The implementation must remain aligned with the documented product specification, technical design, quality requirements, and implementation plan.

---

# 2. Documentation-First Development

Documentation must be inspected before implementation.

For every feature or change:

1. Locate the relevant requirement in `docs/`.
2. Identify the corresponding implementation-plan item.
3. Inspect the existing implementation.
4. Determine the current project state.
5. Identify dependencies and affected components.
6. Determine whether the requested work is actually the next planned task.
7. Create a plan.
8. Present the plan to the user.
9. WAIT for explicit user approval.
10. Only after approval, implement the change.

Never skip directly from a feature request to implementation for a medium or large change.

If the requested work is not present in the implementation plan, tell the user that it is outside or ahead of the documented implementation sequence and ask whether they want to proceed.

---

# 3. Never Implement Before Approval

Planning and implementation are separate phases.

During the planning phase:

* Inspect files.
* Search the repository.
* Read relevant documentation.
* Analyze architecture.
* Identify affected files.
* Identify tests that must change.
* Identify database implications.
* Identify API implications.
* Identify risks.
* Produce an implementation plan.

Do not modify application source code during planning.

Do not modify database schemas during planning.

Do not create migrations during planning.

Do not modify configuration merely to test a proposed implementation.

After presenting the plan, STOP and wait for explicit user approval.

Approval examples include:

* "approved"
* "go ahead"
* "implement it"
* "start building"
* "yes, proceed"

Do not interpret questions, discussion, or requests for clarification as approval.

---

# 4. Implementation Phase

After explicit approval:

1. Re-read the approved plan.
2. Re-check the relevant documentation.
3. Inspect the current implementation before modifying it.
4. Implement only the approved scope.
5. Follow the existing architecture and conventions.
6. Avoid unrelated refactoring.
7. Avoid introducing unnecessary dependencies.
8. Keep changes minimal and focused.
9. Add or update tests for behavioral changes.
10. Verify the implementation.

Do not silently expand the scope of the task.

If implementation reveals that the approved plan is insufficient or incorrect:

1. Stop implementation.
2. Explain what was discovered.
3. Explain why the current plan cannot safely continue.
4. Propose the required change to the plan.
5. Ask for approval before continuing.

---

# 5. Database Safety Rule

Database changes require explicit user approval.

Before making ANY database-related change, identify whether the change affects:

* Database schema
* SQLAlchemy models
* Alembic migrations
* Tables
* Columns
* Constraints
* Indexes
* Foreign keys
* Relationships
* Seed data
* Existing records
* Database configuration
* Migration history

If a change requires a database modification, STOP and ask the user for permission before making that change.

The permission request must clearly state:

1. What database change is required.
2. Why it is required.
3. Which models/tables are affected.
4. Whether an Alembic migration is required.
5. Whether existing data may be affected.
6. Whether the change is reversible.

Never:

* Drop tables without explicit approval.
* Delete production-like data without explicit approval.
* Reset the database without explicit approval.
* Modify migration history without explicit approval.
* Generate a destructive migration silently.
* Change database structure merely to make tests pass.

Prefer additive and backward-compatible database changes when the documented architecture permits them.

---

# 6. Other Changes Requiring Explicit Approval

Ask for explicit approval before making any of the following changes if they were not already part of the approved plan:

* Database schema changes
* Destructive commands
* Deleting significant files
* Removing public APIs
* Breaking API contract changes
* Authentication or authorization architecture changes
* Security-sensitive configuration changes
* Production deployment configuration changes
* Environment/secrets changes
* Dependency additions or major dependency upgrades
* Docker architecture changes
* CI/CD architecture changes
* Changes to project-wide configuration
* Changes outside the documented implementation scope

Never expose, print, commit, or modify real secrets.

Treat `.env`, credentials, tokens, API keys, passwords, and private keys as sensitive.

---

# 7. Existing Architecture Must Be Respected

Before creating a new implementation pattern, inspect the existing codebase.

Prefer existing:

* Service patterns
* Repository patterns
* API patterns
* Schema patterns
* Model patterns
* Dependency injection patterns
* Error-handling patterns
* Testing patterns
* Configuration patterns
* Logging patterns
* Naming conventions

Do not introduce a new architectural pattern when an established project pattern already exists unless the documentation explicitly requires the change.

If a new architectural pattern is genuinely necessary, explain why before implementing it.

---

# 8. Testing Requirements

Every behavioral change must have appropriate test coverage.

Testing should follow this order:

1. Run focused tests for the changed functionality.
2. Run relevant backend/frontend checks.
3. Run linting.
4. Run type checking where applicable.
5. Run the broader test suite when appropriate.
6. Run project-specific verification commands documented in the repository.

Do not claim a change is complete if required verification has not been performed.

If a test fails:

1. Determine whether the failure is caused by the implementation.
2. Determine whether the failure is caused by an existing issue or environment problem.
3. Report the cause clearly.
4. Do not weaken or remove tests merely to make the suite pass.

---

# 9. Documentation and README Requirements

The `README.md` must remain consistent with the actual project.

After completing an approved feature:

1. Determine whether the feature changes user-visible functionality, setup, architecture, commands, configuration, API behavior, or development workflow.
2. If README documentation is affected, update `README.md`.
3. Keep README instructions accurate.
4. Do not add speculative documentation.
5. Do not document functionality that was not actually implemented.

README updates are part of the completion process when the implementation changes anything that the README describes.

---

# 10. Git Safety and Final Verification

Do not push directly to `main`.

Work on the user's current feature/fix branch unless explicitly instructed otherwise.

Before declaring the work complete, perform:

```bash
git status
```

Then:

```bash
git diff
```

Review the complete working-tree diff.

Check for:

* Unexpected files
* Unrelated changes
* Debug code
* Temporary files
* Generated files
* Secrets
* Accidental deletions
* Unintended formatting changes
* Database migration changes
* README/documentation consistency

If appropriate, also inspect:

```bash
git diff --stat
```

Do not automatically commit or push unless the user explicitly requests it.

---

# 11. Final Diff-Based Summary

At the end of implementation, provide a concise summary based on the actual Git diff.

The final response must include:

## Implementation Summary

What was implemented.

## Files Changed

List the important files changed and what changed in each.

## Documentation Alignment

Explain which documentation/implementation-plan requirements were addressed.

## Tests and Verification

List the commands actually executed and their results.

Do not claim commands were run if they were not run.

## Git Verification

Report the result of:

```bash
git status
```

and:

```bash
git diff
```

Mention any unexpected or unresolved changes.

## Database Changes

Clearly state one of:

* No database changes.
* Database changes were made after explicit approval.
* Database changes are still pending approval.

## Remaining Work

Identify any implementation-plan items that remain incomplete or any issues that prevent completion.

---

# 12. Implementation Plan Tracking

The implementation plan in `docs/` is the authoritative sequence for planned work.

When starting a task:

1. Identify the relevant phase.
2. Identify the relevant milestone/task.
3. Determine whether it is complete, partially complete, or not started.
4. Identify dependencies.
5. Implement only the appropriate next work unless the user explicitly requests otherwise.

After implementation, report whether the implementation-plan item is:

* Completed
* Partially completed
* Blocked
* Not started

Do not mark documentation or implementation-plan tasks complete unless the actual implementation and verification support that status.

---

# 13. Do Not Hide Problems

If you encounter:

* Conflicting documentation
* Missing requirements
* Unexpected architecture
* Existing bugs
* Broken tests
* Migration conflicts
* CI failures
* Type errors
* Lint errors
* Missing dependencies
* Environment problems

do not silently work around them.

Explain the problem and its impact.

When the problem changes the scope or architecture, stop and ask the user before proceeding.

---

# 14. Minimal Change Principle

Make the smallest correct change that satisfies:

1. Product specification.
2. Technical design.
3. Implementation plan.
4. Quality and operations requirements.
5. Existing architecture.
6. Tests.

Do not refactor unrelated code.

Do not rename unrelated files.

Do not reorganize directories without a documented reason.

Do not "clean up" unrelated code during feature implementation.

---

# 15. Learning-Oriented Development

This is a learning project.

When implementing a meaningful feature, explain important engineering decisions after implementation.

The explanation should help the user understand:

* What changed.
* Why it changed.
* Why this architectural approach was chosen.
* Which existing project pattern was followed.
* What tests verify the behavior.
* Any trade-offs or limitations.

Do not hide implementation decisions behind the statement "the AI handled it."

The user must remain able to understand and review the implementation.

---

# 16. Standard Workflow

Every medium or large task must follow this workflow:

```text
REQUEST
   ↓
READ ALL RELEVANT DOCS
   ↓
CHECK IMPLEMENTATION PLAN
   ↓
INSPECT EXISTING CODE
   ↓
IDENTIFY CURRENT STATE
   ↓
IDENTIFY RISKS / DEPENDENCIES
   ↓
CREATE PLAN
   ↓
PRESENT PLAN TO USER
   ↓
WAIT FOR APPROVAL
   ↓
IMPLEMENT APPROVED PLAN
   ↓
ASK BEFORE DATABASE / DESTRUCTIVE / OUT-OF-SCOPE CHANGES
   ↓
RUN FOCUSED TESTS
   ↓
RUN LINT / TYPE CHECKS
   ↓
RUN BROADER VERIFICATION
   ↓
UPDATE README IF REQUIRED
   ↓
REVIEW git diff
   ↓
RUN git status
   ↓
RUN git diff
   ↓
FINAL SUMMARY
```

This workflow is mandatory.

---

# 17. Definition of Done

A task is not complete merely because the code was written.

A task is complete only when:

* The implementation matches the approved plan.
* The implementation remains consistent with the relevant project documentation.
* Tests have been added or updated where required.
* Relevant tests pass, or failures are explicitly reported.
* Linting/type checking has been performed where applicable.
* README documentation has been updated when required.
* Database changes were explicitly approved when required.
* `git status` has been checked.
* `git diff` has been reviewed.
* No unintended changes remain.
* The final summary accurately describes the actual changes.

Never report "complete" when these conditions are not satisfied.
