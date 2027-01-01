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

Run `npm run inventory` for the 83-row status check. Keep the live inventory in the root, with the original feature order and acceptance text. Use [the execution ledger](product-audit/04-implementation.md) for dependencies and later experiments. `npm run test:labs` exercises fictional loopback experiments separately from the shipping build.

## Choose the smallest useful check

Use Node 24, the root lockfile and [local setup](../README.md#local-setup). On Windows use `npm.cmd` and `npx.cmd` if necessary. Run from the repository root. Build first with `npm run build` for a new checkout or after changing browser code. Fast browser checks reuse that build. No hosted CI configuration is present. Local verification is the source of evidence.

| User outcome | Entry → owning code | Focused command | Integration gate and manual proof |
| --- | --- | --- | --- |
| Pick or capture a card | `Collect` → `LiveCamera`, OCR `liveFrame`, `prepare`, `regions` | `npm run test:browser -- sprint.spec.ts -g camera --project=chromium` | review · test physical camera, permission denial and portrait framing |
| Recover each person's fields | `useScanner.scan` → `scannerEngine`, `readLayout`, `pairLines`, `extract` | `npx vitest run tests/core.test.ts tests/scan.test.ts` | scan · compare source, raw digits, language, rotation and worker failures |
| Correct a crop, retry or add another photo | `Source`, `Collect` → `useScanner`, `Editor`, `combineSides` | `npm run test:browser -- review.spec.ts --project=chromium` | review · preserve neighbors and inspect controls with a phone keyboard |
| Contact editor on installed phones | `ContactAction` → `reviewedContact` → `ContactEditorPlugin` | `npm run test:browser -- native.spec.ts --workers=1` | review · simulated bridge only. See [device checks](mobile.md) |
| Retry, perspective and sensitive values | `useScanner`, `Source`, `phoneChecks`, `Mine` | `npm run test:browser -- continuity.spec.ts approval.spec.ts --workers=1` | review and scan · check edited identities, warnings, opt-outs and parsed output |
| Download selected contacts | `Collect` → `ContactAction` → `download`, `contactFile`, `vcards` | `npm run test:browser -- ship.spec.ts --project=chromium` | export for serializer, review for browser · parse the VCF and verify OS import separately |
| Approve, remember or forget a sender | `Mine.accept` → `remember`, `load`, `forget`, `CardQR` | `npm run test:browser -- sprint.spec.ts -g "sender consent"` | mine and review · run `npx vitest run tests/mine.test.ts`, inspect storage after reload and decode QR with a second device |
| Preview one introduction | `App` → `Reply`, `Share` → `introduction`, `mobiles`, `link` | `npm run test:browser -- journey.spec.ts -g "draft return"` | reply and quality · run `npx vitest run tests/reply.test.ts`, intercept the destination and cancel any native handoff |
| Check accuracy and the ten-person flow | OCR worker → `score`, `Collect`, `Reply` | `npx vitest run tests/quality.test.ts` checks scoring only | quality · inspect `output/results.json`, imports, retrieval and elapsed time |
| Report a scan problem privately | `Diagnostics` → `makeReport`, preview middleware | `npm run test:browser -- scan.spec.ts -g diagnosis --project=chromium` | scan · verify opt-in, redaction and expiry on an isolated preview |
| Start each workspace safely | root scripts → Vite config, OCR assets, optional API | `npm run typecheck` and `npm run test:workspaces` | release · check the production asset paths and that reporting is off |
| Keep docs usable | [Architecture](architecture.md) and [workflow skill](../.agents/skills/ship/SKILL.md) | `git diff --check` and verify local links | check setup instructions in a clean copy |

**Shortest end-to-end proof.** [ship.spec.ts](../tests/ship.spec.ts) sends the development pair through OCR at 360 px. The reviewer corrects one digit, enters the same office line on both records and excludes the second. The test independently parses the downloaded bytes with ical.js. A shared office line must leave two separate candidates. The one exported person must retain the corrected mobile, office number and email. The command in the download row skips the image benchmark.

For a gate named above run `node card-workflow/run.mjs check <node>`. The [graph](../card-workflow/graph.json) includes prerequisites. `node card-workflow/run.mjs status` inventories gates only. Run `npm run verify` for all stages including the expensive benchmark, ten-card journey, type check, lint and bundle inspection. Run the workspace smoke check separately after build when changing startup or dependencies. Serialize browser commands using port 4198, Vite locks or shared output. Check nonzero test counts, errors and skips. Use [the phone checklist](../README.md#https-phone-checklist) for physical acceptance. Keep task records local when publication has not been authorized.

## Before review

- Compare the diff against the task. Include regression evidence and state what you did not verify. Ask a teammate familiar with the affected area to review.
- Keep acceptance fixtures and [ground truth](../tests/truth.json) frozen. Use new fictional development examples for tuning. Report missed cards, incorrect digits and cross-card leakage. Keep phone testing distinct from emulation.
- Use only synthetic screenshots, exports and test data. Never post a badge, raw OCR dump, personal contact, private LAN address or access token. Intercept external drafts in tests.
- Update [architecture.md](architecture.md) when a boundary changes. Update [PROGRESS.md](../card-workflow/PROGRESS.md) for engineering milestones and [EVIDENCE.md](../card-workflow/EVIDENCE.md) for measurements. Keep day-to-day status on the issue.
- Open a pull request using the [review checklist](../.github/pull_request_template.md). Reference the task ID and issue number. If any acceptance check remains open, identify the follow-up or leave the task in review.
