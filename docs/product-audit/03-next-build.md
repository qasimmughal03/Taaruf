> Historical roadmap. TF-034 through TF-036 have implementation evidence. Resume from the [execution ledger](04-implementation.md) and [current checkpoint](../../card-workflow/PROGRESS.md).

**Fix Forget first.** In both tested engines a remembered sender came back after the page appeared to remove it. This has a short, reliable reproduction, affects privacy on shared devices and can be corrected without touching recognition or export.

# Next build

[Observed journeys and test results](01-current-state.md) · [Requirement decisions](02-feature-audit.csv) · [Existing device checklist](../../README.md#https-phone-checklist)

These are proposed local task IDs following TF-033. No GitHub issue, owner, implementation or release date is implied. Check for ID collisions when claiming work. Only the first task is recommended for immediate implementation.

**Critical path.** TF-034 establishes truthful consent. TF-035 establishes whether a real picker can be trusted and whether corrections survive. TF-036 depends on reliable recipient identity and confirmed sender state. Device checks can begin during isolation. Reassess remaining P0 gaps after these tasks. Pilot entry requires evidence across P0, including the device checks. Passing these three tasks alone will leave review and capture gaps.

## TF-034 · Make cancelled consent and Forget reliable

**OWN04, TRU04, TRU03, TRU02 · J5 · S.** One existing stateful view, one browser key, no schema change. No other work needs to land first.

**Reproduce.** In a fresh browser enter a fictional My card, enable Remember and confirm. Edit, clear Remember, then Cancel. Inspect the status and `localStorage.getItem("taaruf.sender.v1")`. Choose Forget and reload. Today the UI claims session-only storage, then appears empty, yet the key remains and the profile returns. With a session-only sender, checking Remember then cancelling also contaminates the next edit. See B5.

**Smallest change.** In `apps/web/src/Mine.tsx` initialize each edit from committed consent. Keep the pending checkbox independent of the displayed status. Commit only after successful confirmation. Use the existing deletion helper in `packages/shared/src/profile.ts` regardless of a cancelled choice. Preserve the current failure warning when confirmed removal cannot be completed. Accommodate session-only use with unavailable storage. No blanket storage clear, new persistence, migration, networking, OCR, QR or layout work.

**Acceptance and regression.** Add browser assertions in `tests/sprint.spec.ts` under a title containing “sender consent”. Reproduce the failure before changing the view. Keep the helper checks in `tests/mine.test.ts`.

- Remembered → edit off → cancel still reports remembered. Reopening the editor restores checked. Forget removes exactly the sender key and reload remains empty.
- Session-only → edit on → cancel remains session-only. Reopening starts unchecked and an unrelated confirmation never persists. Confirming a real opt-out removes the old record.
- Edit and reload preserve only approved fields. An unchecked extra stays out of storage, preview, parsed file and QR. A failed deletion shows recovery and never falsely reports removal. Unrelated site data and the active guest batch survive.

Run serially from the root. Use the new test title after adding the regression. A missing or skipped test does not count.

```sh
npm run build
npx vitest run tests/mine.test.ts
npm run test:browser -- sprint.spec.ts -g "sender consent" --project=chromium --project=webkit --workers=1
node card-workflow/run.mjs check mine
npm run verify
```

**Rollback.** Keep the state change isolated. If storage failure handling regresses, withdraw that change and hold the pilot. Retain the reproduction. Do not restore deleted profiles or clear unrelated data.

## TF-035 · Isolate lost photos and front corrections in WebKit

**CAP01, CAP02, CAP09, REV03, EXP02 · J1 · M.** Assumes the current fixtures, installed browsers and access to a physical iPhone for comparison. Engineering diagnosis can proceed independently of TF-034. Requires a current production build. This is the first follow-on because a partial batch and a reverted name can compromise address-book accuracy.

**Reproduce.** Run the commands below unchanged first. Two file-path journey attempts missed the ten-card screen. The retry produced seven photo errors and two people. One sides run returned Amber Birch instead of Edited front. Two of three repeats failed earlier. W1 shows the same nine images passed from memory, with three successful buffered front edits. Cause unresolved.

**Smallest change after isolation.** Start in `tests/journey.spec.ts`, `tests/sprint.spec.ts` and `tests/release.spec.ts`. Compare path inputs with identical named image buffers in fresh contexts. Capture per-photo failure stage, initial field, post-fill value, selected front option, combined field and parsed download. Check the change event and input reset in `apps/web/src/Collect.tsx`, asynchronous reads in `packages/ocr/src/photos.ts`, replacement by ID in `apps/web/src/useScanner.ts` and front selection in `TwoSides.tsx`. Change only the first proven fault. If the cause is limited to automation, constrain the change to the harness and retain explicit picker coverage. If independent faults emerge, report them separately. No model replacement, weaker assertions, silent retries, frozen truth edits or general timeout increase.

**Acceptance and regression.** Three consecutive fresh runs per supported engine must produce ten candidates from the nine files, preserve a corrected name before and after attaching and removing the back, keep the chosen email through merge, and parse exact 10/9 subsets with no swaps. Exercise sender upload through Confirm card and the rest of the release case. Compare path and byte delivery, record outstanding platform limitations, and verify native gallery entry separately before calling it resolved.

```sh
npm run build
npm run test:browser -- journey.spec.ts --project=webkit --reporter=list
npm run test:browser -- sprint.spec.ts --project=webkit -g "front edits" --repeat-each=3 --workers=1 --reporter=list
npm run test:browser -- release.spec.ts --project=webkit --reporter=list
npm run test:browser -- journey.spec.ts sprint.spec.ts release.spec.ts -g "ten through UI|front edits|camera recovery, memory" --project=chromium --project=webkit --repeat-each=3 --workers=1
npm run verify
```

**Rollback.** Revert only the isolated reader, state or harness delta if any accepted input or correction regresses. Keep failure-stage evidence and continue to flag the affected engine. Preserve original file-path reproduction.

## TF-036 · Return to the same edited introduction

**SHR02, SHR03, SHR04, OWN03, REV03 · J2 · M.** Assumes a single active, memory-only draft. Depends on reliable consent from TF-034 and a stable reviewed target from TF-035.

**Reproduce.** Review single.png → Share back. Personalize the greeting. Create My card with a business link and an unchecked extra, then return. Remove services from the introduction, switch to My card and back, then repeat via Back to cards. Both engines lost the edits. The separate file still contains the approved sender fields. A user can accidentally reintroduce information they removed from the text.

**Smallest change.** In `apps/web/src/App.tsx` and `ReplyForm.tsx`, keep the active text, edited flag, reviewed candidate ID and normalized mobile above the conditional view. Offer a return path to the existing `Mine.tsx` editor without requiring re-selection. Seed only an untouched draft from the newly confirmed profile. Make the separate file’s contents clear before its handoff. On recipient change, invalidation, sender removal or batch clear, discard stale personal content or require fresh review. No persistent draft, auto-attachment, external storage, new channel or automatic send.

**Acceptance and regression.** Extend `tests/journey.spec.ts` with a “draft return” case. Use the fictional pair, choose one mobile, edit Unicode and punctuation, cancel sender setup and revisit. Exact text, recipient and batch selection must survive. Repeat with confirmed setup. Confirm an untouched greeting can use approved sender details. Verify a second recipient cannot inherit the first draft, a changed number requires review and Clear drops the draft. Intercept every external request. Require zero before the explicit action, then exactly one expected target and exact decoded text. Independently parse the separately approved file. Block unapproved extras, neighbor data and stale sender reuse. No live send.

```sh
npm run build
npx vitest run tests/reply.test.ts tests/mine.test.ts
npm run test:browser -- journey.spec.ts -g "draft return" --project=chromium --project=webkit --workers=1
node card-workflow/run.mjs check reply
npm run verify
```

**Rollback.** Withdraw the in-memory restoration change on any stale-target or disclosure failure. Preserve explicit preview and fresh recipient selection. Keep the pilot blocked on an unsafe reply.

## Verification work, separate from implementation

1. **Native acceptance, existing TF-004.** Run `npm run phone:kit`. Print the fictional stack from `output/phone-kit.html` at 100%. Use a trusted HTTPS build and isolated contacts on iPhone Safari and Android Chrome. Record commit, OS, browser, first permission, denial, gallery, portrait rotation, narrow keyboard, cancellation and retry. Compare the ten, nine and individual imports against the key in clean address books. Verify count, association, all digits, labels, extension, Unicode and phone search. Record stage times including dialogs and failures. Test QR, clipboard, unsupported file sharing and an isolated draft handoff. Cancel before sending. Use a preloaded fictional conversation for recipient search, copy and forward-preview checks. Mark actual delivery unverified. Clear the batch, forget sender, reload, inspect storage and remove only test copies.
2. **Review and capture evidence.** After approval, use separate fictional development cases for a plausible obscured digit, unreadable glare, overlap, Urdu-only text, missing fields, addresses and a guest Services line. Keep the frozen set unchanged. Check every outgoing property against visible approved values, including NOTE. Count extras, misses, silent wrong digits, accidental merges and cross-person values. Repeat under slow first load and interrupted processing. Reassess per-photo cancel, perspective recovery and warning visibility. Any silent wrong-person or unchecked output blocks progression.
3. **Pilot decision, existing TF-006.** Recheck all P0 rows and the full runner. Once technically ready, start with five professionals and comparable fictional stacks. Alternate manual and app order. Compare first and repeat time to ten correct usable phone contacts, plus normal WhatsApp draft preparation. Record corrections, help, missed people, abandonment, failed runs and day-seven retrieval. If manual entry wins or people need rescue, identify the slowest or most error-prone stage first. Only then consider a 20–30 person voluntary reuse study. No P1 expansion or group build is scheduled.

## Copy-ready request

$ship Implement only TF-034 in docs/product-audit/03-next-build.md. Reproduce both cancelled consent paths first, prove Forget survives reload in Chromium and WebKit, preserve guest work, run the listed checks and report any remaining failures without committing or publishing.
