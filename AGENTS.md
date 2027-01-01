# Working in Taaruf

Use [PRODUCT-DESIGN.md](PRODUCT-DESIGN.md) for product intent, [FEATURE-AUDIT.csv](FEATURE-AUDIT.csv) for the current inventory and [PROGRESS.md](card-workflow/PROGRESS.md) for the next resumable check. The first-run audit instructions have been executed. Preserve the original audit as a dated baseline. Update the live inventory and evidence after changes. Keep the first four columns and all 83 IDs intact.

Read [task.md](docs/task.md) for ownership and checks, [architecture.md](docs/architecture.md) for boundaries and [todo.md](docs/todo.md) for open work. Respect the current user's scope and preserve other contributors' changes.

For a short change, bug, review or resume request, use `$ship`. Read the [repository skill](.agents/skills/ship/SKILL.md) if it was not selected automatically. Keep explanations, planning, design and review separate from implementation. Use the [engineering map](docs/task.md#choose-the-smallest-useful-check) and [product constraints](docs/architecture.md#contracts-to-preserve).

Guests can export without a profile. Preserve each person's crop, edits and selection, including after retries. A shared office line alone cannot prove a duplicate. Never invent digits. Preserve local and international formats, labels and extensions. Preview one recipient and message before an explicit draft handoff. Distinguish a downloaded file from an import and a draft from delivery.

- Start with `git status --short` and `node card-workflow/run.mjs status`. The second command inventories checks. Run `node card-workflow/run.mjs check <node>` for the affected area and `npm run verify` for release evidence. Use Node 24 and `npm ci` in a fresh checkout.
- Run commands from the root. Use the single npm lockfile and [workspace exports](docs/architecture.md#workspace-boundaries). Keep Node-only diagnostics and asset copying out of browser entry points.
- Keep scanning local. Use fictional data in fixtures, diagnostics examples and screenshots. Preserve review, opt-in storage and explicit sharing. Never send messages during testing.
- Keep the frozen accuracy set and its expected results intact. Add separate regression cases. Edit source files, leaving generated assets in `apps/web/public/ocr/`, `apps/web/dist/` and `output/` out of version control.
- Report the commands run, failures and untested paths. Keep live ownership on the issue and measured outcomes in [EVIDENCE.md](card-workflow/EVIDENCE.md).
