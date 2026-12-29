# Working in Taaruf

Read [task.md](docs/task.md) for ownership and checks, [architecture.md](docs/architecture.md) for boundaries and [todo.md](docs/todo.md) for open work. Respect the current user's scope and preserve other contributors' changes.

- Start with `git status --short` and `node card-workflow/run.mjs status`. The second command inventories checks. Run `node card-workflow/run.mjs check <node>` for the affected area and `npm run verify` for release evidence. Use Node 24 and `npm ci` in a fresh checkout.
- Run commands from the root. Use the single npm lockfile and [workspace exports](docs/architecture.md#workspace-boundaries). Keep Node-only diagnostics and asset copying out of browser entry points.
- Keep scanning local. Use fictional data in fixtures, diagnostics examples and screenshots. Preserve review, opt-in storage and explicit sharing. Never send messages during testing.
- Keep the frozen accuracy set and its expected results intact. Add separate regression cases. Edit source files, leaving generated assets in `apps/web/public/ocr/`, `apps/web/dist/` and `output/` out of version control.
- Report the commands run, failures and untested paths. Keep live ownership on the issue and measured outcomes in [EVIDENCE.md](card-workflow/EVIDENCE.md).
