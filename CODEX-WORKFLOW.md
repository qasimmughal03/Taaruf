# Ship changes from a one-line request

Business card web app · one-time setup design for an existing Claude-built repository

**Operator** — Put this document in the repository root. In Codex, run this once.

> Read CODEX-WORKFLOW.md and implement the workflow in this checkout. Preserve Claude’s work. Prove the workflow on one existing user journey and leave me a short command for the next feature.

After setup start a fresh Codex session at the repository root. In Codex CLI or IDE select the installed skill with $ship. If a skill already owns that name, use the actual name reported by setup. Ordinary language should work too.

Examples of future requests

- $ship Keep my edits when I add another card photo.
- $ship Fix duplicate contacts when I scan the same visiting card twice.
- $ship Review only. Can one card’s phone number appear in another person’s WhatsApp draft?
- $ship Resume the interrupted export fix.

## Implementation instructions for Codex

Act on this document once. Inspect, implement and demonstrate the workflow. Existing code is the starting point. This document describes engineering infrastructure, not a backlog of features to generate. No product rewrite, new cloud service, real messages, deployment, commits, pushes or paid API calls are requested. Do not manufacture work just to demonstrate autonomy.

### 1. Discover what Claude actually shipped

Read the effective AGENTS.md chain, CLAUDE.md, nearby project rules, package manifests, lockfiles, CI, tests and relevant changes. Record the initial working tree. Preserve uncommitted and untracked work. Identify the actual runtime, package manager, app roots, fixtures, test scripts and browser tooling. Trace one complete journey from its UI entry through business logic to an observable output. Cite real paths and symbols, avoiding guessed directories.

Inspect any existing card-workflow kit, runner, progress notes, skills and verification scripts. Run an existing safe baseline before touching infrastructure. Record pre-existing failures separately. Treat old plans and green status files as hints. Do not execute scripts that send messages, publish artifacts externally, incur charges or upload contacts. If the app is not in this checkout, locate the correct root within the workspace. If absent, report the missing checkout rather than creating a replacement application.

### 2. Install the smallest durable workflow

Reuse equivalents. Extend the nearest relevant files and avoid duplicate sources of truth.

| Deliverable | What belongs there |
| --- | --- |
| Root AGENTS.md | A short route to product constraints, tested commands, project map and the ship workflow. Preserve existing rules and link shared Claude guidance where accurate. |
| docs/engineering.md or existing equivalent | One concise table mapping user outcomes to entry points, owning code, relevant tests, commands and manual checks. |
| .agents/skills/ship/SKILL.md | One reusable procedure for scoped changes, review and resumption. Adapt the template below to the actual repository. |
| Existing scripts or project task runner | A focused verification command and a full verification command. Reuse working checks directly if aliases add no value. |
| Existing CI, where appropriate | Run the same deterministic checks on proposed changes. Preserve existing policy, permissions and release behavior. If CI is absent, document local commands and skip provider setup. |

Keep this design out of always-loaded instructions. Future runs should read only the relevant map rows and procedure. Avoid a second graph engine, a new package manager, background services or a collection of roles. If a useful existing script already does the job, wire it in. If an earlier build graph requires unfinished features, keep it available as a separate roadmap check. Never report it green when those checks are missing.

### 3. Preserve product intent

A visitor can collect cards without registering or first creating a profile. A businessman can review ten contacts across multiple photos, correct uncertain data, export only the selected records and optionally introduce himself to one person. People receiving a digital introduction need no new app. These are user goals. Label each discovered capability verified, present but unverified, absent or blocked. Missing features stay outside this setup task.

Protect the following behaviors whenever touched.

- Keep the correct person, crop, edits and contact fields together through retries, deletion, reordering and export. A shared office number alone cannot establish a duplicate.
- Preserve international numbers and Pakistani local formats. Never guess an unreadable digit. Distinguish mobile, landline, fax and extensions.
- Validate the actual downloaded vCard contents, not just a success toast. A download does not prove an address-book import.
- Show the intended recipient and content before opening one WhatsApp draft. Intercept outbound navigation during tests. Never send a real message.
- Use synthetic data in tests, screenshots and logs. Preserve the existing privacy boundary. Identify external OCR or data transmission if present. Do not introduce new uploads or make unsupported claims of on-device processing.
- Keep capture and correction usable on narrow screens. Preserve working choices made by Claude unless a failing requirement justifies a change.

### 4. Create this reusable skill

Use the following as the initial SKILL.md. Adapt command references after discovery. Do not overwrite an unrelated skill. If the name is taken, choose card-ship and update the route and examples.

```markdown
---
name: ship
description: Implement and verify a scoped change in this business-card app, investigate a regression, review a diff, or resume interrupted work. Use for short feature and bug requests. Honor review-only and design-only requests.
---

Read the user’s request and the relevant row of the engineering map. Check git status and the current diff. Respect local instructions. For review-only work return prioritized findings and evidence without editing. For design-only work give the design and stop.

1. Define the user-visible result and one important behavior to preserve. Infer routine details from the code. Ask only about genuine blocking choices. Do not wait for plan approval by default.
2. Trace the smallest affected path. Reproduce the problem or establish a baseline. Choose a focused test and an observable output. Prefer an existing fixture.
3. Implement the smallest coherent change. For bugs, demonstrate failure before the fix where feasible. Keep unrelated work intact. Avoid unrelated refactors or dependencies.
4. Run the focused check. Inspect the actual artifact or interaction. If it fails, isolate the cause, add a regression case and retry. When repeated attempts give identical evidence, change the diagnostic method. Never loosen tests to obtain a pass.
5. Expand verification according to risk. Exercise changed UI in a browser, inspect the mobile result, and run the relevant integration checks. For shared logic, dependencies, storage, privacy, broad changes or release readiness, run full verification. If a required tool is missing, try a safe substitute, state the remaining gap and finish independent checks.
6. Review the diff against the original request. Look for unrelated edits, data loss, privacy changes, stale asynchronous state and tests that pass without exercising the feature. Fix findings and rerun impacted checks. Update the map only when commands, boundaries or ownership change.
7. End with the outcome, checks actually run, remaining risk and any manual check needed. Ship means locally implemented and verified to the stated level. External publication requires separate authorization.
```

In AGENTS.md include a short routing rule for plain-language requests. Point to the installed skill file and instruct Codex to read it when relevant if automatic selection did not happen. Keep the full procedure in one place. Preserve the existing distinction between requests to explain, plan, review and implement.

### 5. Use a small task graph only when work branches

A single bug needs a focused loop. For work crossing multiple components, infer dependencies from actual code and select the smallest affected subgraph. Example for an export change

```mermaid
flowchart TD
    A[Reproduce with two cards] --> B[Check reviewed records]
    B --> C[Change export mapping]
    C --> D[Parse downloaded file]
    C --> E[Check selected contacts in browser]
    D --> F[Review diff and regressions]
    E --> F
```

The graph describes dependencies. The test runner executes checks. Codex reads failures and makes repairs during the active session. Use one writer by default. Parallelize independent test commands only if they do not share ports, files or mutable test state. No recursive model calls. No assumption of unattended execution.

For interrupted or multi-session work use an existing issue or task file. If absent, write one short note in docs/work/<task>.md only when useful. Include outcome, current state, failing evidence, changed files, next command and unresolved decisions. On resume check the diff and rerun the last relevant check before trusting the note. Close or remove only your own obsolete note when done.

### 6. Make each check useful

Discover real command names. Aim for focused checks under one minute on a warm machine. Measure once and report actual duration. Keep expensive image benchmarks out of unrelated UI work. Use full checks before release. Never conceal unavailable tests, skipped required suites, zero discovered tests or existing failures.

| Change area | Strong proof |
| --- | --- |
| Extraction or segmentation | Actual pixels through the real available pipeline, per-card field comparisons, incorrect digits and missing cards counted. Mocked tests may cover interfaces separately. |
| Review interface | Edit a field, add or remove another photo, return and verify edits stay with the right card. Inspect a narrow viewport. |
| Export | Download selected records, parse independently and compare exact count, values, Unicode and exclusion of unchecked contacts. |
| My card or sharing | Confirm only approved sender fields and the selected recipient appear in the intercepted draft. |
| Storage or privacy | Check retention, reload, clearing and network behavior with fictional data. |
| Build or dependencies | Run the repository’s existing static checks, tests and production build. Check affected browser journeys. |

If the project has no practical automated checks, start with one high-value regression test using the existing runtime. Add minimal test tooling only if justified. Provide truthful nonzero failure behavior. Document what remains manual. Browser emulation does not certify native camera capture, phone import or WhatsApp handoff.

### 7. Prove the workflow before handing it back

Select one already implemented path. Prefer two fictional contacts with a shared office number and distinct mobiles. Correct one mobile, deselect the other contact, export and inspect exactly one record. If that path does not exist, choose another working journey and explain the substitution. Do not add a product feature merely to complete the demonstration.

- Run the focused check successfully where possible. Demonstrate that an intentionally wrong expected value fails in an isolated temporary test copy, then discard that copy. Do not damage user work or leave a failing test behind.
- Run the full command once. Distinguish baseline failures from regressions. No green claim for blocked checks.
- Verify the skill has valid front matter, correct name, accurate paths and executable command examples. Confirm discovery in a fresh session if available. Otherwise label discovery unverified and give the operator a one-line smoke test.
- Inspect the final diff. Remove redundant scaffolding. The workflow should make a second task cheaper to explain and verify.

Return a concise handoff with actual files changed, reused Claude tooling, commands, timings, pass/fail evidence, gaps and three one-line requests the owner can use tomorrow. No generic setup tutorial.

## Maintenance policy

When a defect repeats, first improve the test, fixture or command that would have caught it. Add a permanent instruction only for stable project knowledge or a recurring decision. Keep one authoritative definition of each rule shared across tools. After five genuine changes compare time to first passing check, number of corrective prompts and reopened bugs. Remove workflow steps that add overhead without catching failures.

## Design references

- [Codex instruction discovery](https://developers.openai.com/codex/guides/agents-md/) — instruction scope and startup behavior.
- [Repository skills](https://developers.openai.com/codex/skills/) — reusable procedures and explicit invocation.
- [OpenAI harness engineering](https://openai.com/index/harness-engineering/) — short repository map, executable feedback and incremental improvements.
- [Peter Steinberger, Shipping at Inference-Speed](https://steipete.me/posts/2025/shipping-at-inference-speed) — practitioner experience with short requests and tooling. Treat throughput claims as anecdotal.
- [Codex CLI reference](https://developers.openai.com/codex/cli/slash-commands/) — optional review commands for supported environments.
