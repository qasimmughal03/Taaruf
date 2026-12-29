# Working on a task

[Setup](../README.md#local-setup) · [Architecture](architecture.md) · [Backlog](todo.md) · [Release evidence](../card-workflow/EVIDENCE.md)

Use one task ID from start to finish. [todo.md](todo.md) orders the work and records what counts as done. Use the matching GitHub issue for the current owner, discussion and handoff. Use the pull request for the implementation and verification evidence. This keeps contributors from editing the same status table on every change.

## Start here

1. Pick a ready task. Search open issues and pull requests for its ID, such as `TF-001`. If someone is already working on it, coordinate there. If an issue is missing, use the [task template](../.github/ISSUE_TEMPLATE/task.md) and copy the acceptance checks from the backlog.
2. Claim the issue before coding. Name one owner, note the area being changed and list any blockers. If you are working offline, record the same claim in the team's shared handoff before splitting up. A branch on one person's laptop is invisible to the others.
3. Start from the latest shared `main` in a clean checkout. Use a branch such as `fix/tf-001-badge-header`. Run `git status --short` before editing. Use separate checkouts or worktrees for concurrent work and keep other people's edits intact.
4. Agree on shared types and data boundaries before changing the same interface. For example, agree on the meaning and default value of a new report flag before splitting the UI and server work.
5. Reproduce the failure with a fictional example, write a failing assertion and make the smallest complete change. Avoid unrelated formatting, fixture or dependency updates.

## Change a workspace

Run `npm ci` from the root to install and link every workspace. The root commands forward to the relevant app. For example, `npm run dev --workspace @taaruf/web` starts the frontend. After a build, `npm run diagnose --workspace @taaruf/api -- --host 127.0.0.1` serves the local diagnostic page.

- Put dependencies in the workspace that imports them. For example, use `npm install <package> --workspace @taaruf/ocr` for an OCR runtime dependency. Commit the workspace manifest and root lockfile together.
- Import another workspace through its exported name, such as `@taaruf/shared/domain`. Keep relative imports within a workspace. Add public entry points deliberately and coordinate changes to [shared contracts](architecture.md#workspace-boundaries).
- Run checks from the root. The browser tests and frozen fixtures cover interactions across workspaces. The deployable output is `apps/web/dist/`.

## Ownership and handoff

| State | What the current owner records on the issue |
| --- | --- |
| Ready | One user-visible outcome, testable checks and any dependency IDs |
| In progress | Assignee, branch and files or interfaces likely to overlap |
| Blocked | Specific blocker, who can resolve it and what can proceed independently |
| In review | Pull request, test results, limitations and a reviewer |
| Done | Merged change and acceptance evidence. Retire the backlog item in the same change or link the remaining follow-up. |

If switching owners, leave the branch and last commit, what works, the failing command or missing decision and the next action. The next person acknowledges the handoff before editing. Keep one issue per outcome. Give genuinely independent follow-ups new IDs.

## Choose the smallest useful check

Use Node 24 and the locked npm dependencies. See [local setup](../README.md#local-setup) for browser installation and Windows command names.

| Change | Fast check | Integration check |
| --- | --- | --- |
| Package exports, build paths or app commands | `npm run typecheck` and `npm run build` | `npm run test:workspaces` |
| Parsing and number validation | `npx vitest run tests/core.test.ts` | `node card-workflow/run.mjs check core` |
| Cropping, OCR or field discovery | `npx vitest run tests/scan.test.ts` | `node card-workflow/run.mjs check scan` |
| Review or manual corrections | `npm run build` then `npx playwright test review.spec --project chromium` | `node card-workflow/run.mjs check review` |
| vCard output | `npx vitest run tests/export.test.ts` | `node card-workflow/run.mjs check export` |
| Sender or reply | `npx vitest run tests/mine.test.ts tests/reply.test.ts` | `node card-workflow/run.mjs check reply` |
| Accuracy or end-to-end behavior | `npm run build` then `npx playwright test quality.spec --project chromium` | `node card-workflow/run.mjs check quality` |
| Documentation | Resolve changed links and run `git diff --check` | Test any changed setup instructions in a clean copy |

`node card-workflow/run.mjs status` lists gates and dependencies. It never proves a pass. A named check runs its dependencies. For release verification run `npm run verify` once from the repository root. Plain Playwright runs use the existing build. The test preview binds to `127.0.0.1:4198`, so serialize browser suites on the same host.

## Before review

- Compare the diff against the task. Include regression evidence and state what you did not verify. Ask a teammate familiar with the affected area to review.
- Keep acceptance fixtures and [ground truth](../tests/truth.json) frozen. Use new fictional development examples for tuning. Report missed cards, incorrect digits and cross-card leakage. Keep phone testing distinct from emulation.
- Use only synthetic screenshots, exports and test data. Never post a badge, raw OCR dump, personal contact, private LAN address or access token. Intercept external drafts in tests.
- Update [architecture.md](architecture.md) when a boundary changes. Update [PROGRESS.md](../card-workflow/PROGRESS.md) for engineering milestones and [EVIDENCE.md](../card-workflow/EVIDENCE.md) for measurements. Keep day-to-day status on the issue.
- Open a pull request using the [review checklist](../.github/pull_request_template.md). Reference the task ID and issue number. If any acceptance check remains open, identify the follow-up or leave the task in review.
