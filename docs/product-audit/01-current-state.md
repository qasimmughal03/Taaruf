> Historical audit before implementation. See [current progress](../../card-workflow/PROGRESS.md) and the [live inventory](../../FEATURE-AUDIT.csv) for subsequent repairs.

You can photograph or choose cards, correct them, download the people you selected and prepare a personal reply without signing up. **Hold the pilot.** A sender profile can come back after Forget. One tested browser repeatedly failed to load a batch, and neither phone platform has demonstrated ten correct imports. The first fix should make cancellation and removal trustworthy.

# Taaruf current state · 31 December 2026

[All 83 decisions](02-feature-audit.csv) · [Next build and acceptance checks](03-next-build.md) · [Engineering map](../task.md#choose-the-smallest-useful-check)

## Decision record

| Scope | Verified | Present, unverified | Partial | Broken | Absent | Blocked | Deferred | Total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| P0 | 8 | 5 | 12 | 3 | 0 | 0 | 0 | 28 |
| P1 | 0 | 0 | 8 | 0 | 10 | 0 | 0 | 18 |
| P2 | 0 | 1 | 3 | 0 | 16 | 0 | 0 | 20 |
| D and R | 0 | 0 | 0 | 0 | 0 | 0 | 17 | 17 |
| All | 8 | 6 | 23 | 3 | 26 | 0 | 17 | 83 |

The supplied v1.0 register controls scope. A verified browser output ends at the inspected file or intercepted request. Native import, receipt and physical capture need their own evidence. A reproducible failed path takes precedence over a working alternative on another platform. Partial means a specific behavior is missing. Present, unverified means proof is missing. The three broken rows describe two underlying problems. Effort estimates assume an engineer familiar with this stack. S fits a focused local change or proof, M spans several transitions or devices, L needs a new capability or a substantial dataset. Severity describes user impact. Later rows are assessments only.

### Five findings in priority order

1. **A cancelled checkbox can defeat Forget.** OWN04 and TRU04 failed in Chromium and WebKit. The same stale choice can carry consent into a later save. This is the highest risk on a shared browser. No external disclosure was observed.
2. **A corrected name and a whole batch are at risk in Windows WebKit.** CAP01 failed twice on a path-based nine-photo upload. REV03 showed the original name once after editing. Both succeeded in separate byte-buffer checks. Neither a Safari regression nor a defect specifically in the merge algorithm has been established.
3. **An edited reply resets on navigation.** SHR02 and OWN03. Both browsers restored the default introduction, including a service deliberately removed from the draft. The separately downloaded file retained the confirmed sender fields. No message was sent. Unconfirmed My card edits also disappeared on a tab switch in Chromium.
4. **A plausible wrong value can pass review.** CAP05, REV01 and REV02. Blank produced a false candidate. Blur lost all measured contact channels. Low-score warnings do not require resolution for every valid-looking number. A guest service line may reach NOTE without a corresponding editable field. That last concern is from source inspection and needs a pixel reproduction.
5. **Phone completion is unknown.** EXP03, REV04, SHR01 and SHR04. No measured physical camera, keyboard, native import, chat receipt or later retrieval. A working download leaves the most important user outcome unmeasured.

## What was assessed

Local checkout on branch `feat/tf-033-mobile-scanner-flow`, HEAD `c197bb8`. The local tracking reference for main was `c82b7a0`. The mobile flow in this branch is in scope. No assertion about a deployed site or live GitHub state. The initial index and worktree were clean, including untracked files. No separate pending Claude edits were found. Existing implementation and test history were preserved regardless of author.

Windows, PowerShell 7, Core i5-1345U, 15.6 GiB RAM, Node 24.20.0, npm 11.19.0, Playwright Chromium 153.0.8010.12 and WebKit 26.6. Tests ran locally against the production Vite build, using a temporary archive of HEAD plus the two workflow test changes. Prior outputs in the checkout were left alone. No new card samples, actual office badges, external inference, publication or live communications. Historic results in [EVIDENCE](../../card-workflow/EVIDENCE.md) and [backlog](../todo.md) are context. No known-good browser comparison on this machine before setup establishes a regression.

### Existing work worth keeping

**S1 · Inspection scope.** Tracked-file inventory, manifest and workspace exports, case-insensitive Git searches and direct reading of entry points, fields, actions, storage, endpoints and imports in `apps/web/src`, `apps/web/vite.config.ts`, `apps/api/src`, `packages/{ui,shared,ocr}/src`, package manifests and relevant `tests`. CSV S1 entries name the specific concepts traced for each absence. A missing keyword alone did not determine a status. Sibling file names in a CSV citation resolve beside the preceding full path. No separate application backend, hidden room implementation, hosted identity or alternative external ingestion path was found. The only API here is diagnostic preview middleware.

| Boundary | Production path and recovery |
|---|---|
| Entry | React and TypeScript on Vite. `apps/web/src/main.tsx` → `App.tsx` → Collect cards. My card and Share back are conditional views, with independent collector and sender scanner state. No onboarding or account dependency. |
| Capture | `Collect.tsx` exposes camera capture, multi-file picker and drag/drop. `LiveCamera.tsx` checks secure-context media availability, requests video without audio and handles denial or a late grant. Whole-photo and badge modes change how regions are selected. |
| Processing | `useScanner.ts` queues up to 12 photos / 80 MB and caps candidates at 24. `packages/ocr/src/photos.ts` validates JPEG/PNG headers, 14 MiB, 20 MP and 8,500 px limits, scales to at most 6 MP and 3,200 px, finds rectangles and can fall back to the full frame. One controller cancels remaining tasks. Earlier cards survive. |
| Recognition | `ocr.ts` scannerEngine loads same-origin Paddle PP-OCRv6 Tiny in a worker using OpenCV and ONNX Runtime Web. Local Tesseract English is a backup. `layout.ts`, `discover.ts`, `semantics.ts` and `packages/shared/src/domain.ts` combine line geometry, optional local MiniLM matching, label rules and phone parsing. Flexible extra fields coexist with fixed core fields. The product cannot reliably interpret arbitrary cards. |
| Review | Candidate ID, raw lines, source region, original and edited fields, review and selection are distinct. `Source.tsx` supports zoom, rectangular adjustment, rotate, split, add and retry. Overwriting changed fields prompts first. `Fields.tsx` offers text warnings based on matched line scores below 85, or 95 for phones and employee numbers. No calibration study. `TwoSides.tsx` and `sides.ts` expose conflicts and restoration. Combined cards have reduced crop controls. |
| Output | `Collect.accept` or the single-card download action approves the current record. Edits reset selection. `packages/shared/src/export.ts` rejects invalid or unreviewed selections, escapes text and folds UTF-8 vCard 3.0 lines with CRLF. A local Blob URL is scheduled for revocation after 1.5 s. Individual file buttons remain. The browser cannot attest to successful import. |
| Sender and reply | `Mine.tsx` → `profile.ts` → introduction, separate VCF or offline QR. `ReplyForm.tsx` → `reply.ts` checks reviewed status, Mobile label, normalized number and type. A fixed-or-mobile classification can qualify. Multiple choices require selection. `window.open` handles the explicit draft action. No automatic send or file attachment. |

The live stability detector, staff badge mode, employee-number isolation, discovered private fields, raw-line replacement with undo, two-sided reconciliation, optional diagnostic reporting and downloadable offline QR already add value. Keep these working capabilities. The roadmap’s earlier team and multilingual aspirations do not demonstrate delivery. New design guidance prioritizes Take photo and Choose photos. On a capable browser Live scan is the prominent first action. The app has no inline My card creator inside a reply. Groups, CRM, sync and hosted variants remain outside the pilot.

### Trust boundaries

- Normal scanning kept images, crops and recognized values in browser memory in observed sessions. Model, script, font and WASM requests go to the origin. Normal browser asset caching can occur. The Tesseract worker disables its own cache. No analytics SDK, account, remote OCR, contact-upload path or guest persistence was found. Chromium release checks saw no fixture identity in console output. Hosting logs and cache policy beyond this local preview are unknown.
- Clear resets the guest scanner. It leaves a remembered sender, downloads, clipboard, external drafts and prior reports under their separate controls. It cannot guarantee erasure of process memory. One approved sender can persist in origin-local storage under `taaruf.sender.v1`. No sync or automatic timeout. Unchecked extra details are filtered. The retention exception is reproduced below.
- `apps/api/src/diagnostic-preview.ts` activates only in test or diagnostics preview modes. Visiting `/diagnostics` adds a meta flag. `ScanReport.tsx` shows local OCR separately and previews the payload. An explicit tap posts bounded geometry, counts, flags, confidence, stage, timing and issue categories to `/__scan-report`. No free text, actual number or image in the accepted schema. Maximum 8,192 bytes, 12 in-memory reports, one-hour deletion timer, local socket and header restricted reads. LAN HTTP offers no transport confidentiality. Validation and redaction were exercised. Time expiry and hostile network behavior were not independently tested. Standard static hosting has no receiver.
- Copy writes text to the OS clipboard. Native Share receives a file when supported. The WhatsApp URL contains the target and personal text even before a user chooses Send in the other app. The page warns before opening. Tests blocked outbound navigation. No claim about remote retention, actual delivery or file recall. Browser mocks for media, clipboard and sharing are test-only. No test truth, simulated camera or demo contacts supply production OCR.

## Journey evidence and reproduction notes

The B and W references in the CSV are hands-on Playwright checks executed from stdin on the unchanged local build. Fresh contexts used 360 × 800 CSS pixels, downloads enabled, service workers blocked and external requests aborted. Reproduce with the actions below, using files in `tests/images`. Artifact names identify isolated run outputs. Their material results are recorded here because generated files are deliberately outside the repository.

**J1 · Stack to contacts — browser output demonstrated, import pending.** B1 (Chromium, batch.log). Start guest, choose two.jpeg, change Noor West’s last mobile digit from 0 to 8, confirm both people and add held0 through held7 in fixture order. Narrow Tara Brook’s right edge to the minimum and read crop. The name disappeared and there were zero phones. Choose Original & crop → Use full photo → Read crop, then finish review. Tara returned. Independently parse the downloaded bytes with ical.js, uncheck card 2 and repeat. Names, companies, emails and phones including the deliberate correction matched 10/10 then 9/9 expected records. The omitted person was absent. No guest local or session storage keys after Clear. Automation reached parsed files at 24.89 and 25.02 seconds from page start. These timings exclude human reading, actual photography and OS import. W1 below limits portability.

**B1a · Individual fallback.** In both engines supply pair.png as a buffer, confirm both people, deselect card 2 and click Download card 1 twice without rescanning (individual.log). Each file parsed as Robin Jade alone. No Kiran, identical bytes on retry, one selection retained and zero external requests.

**J2 · Reciprocate — working draft, failed return.** B2 (reply-ui.log and wk-reply.log). Choose single.png, Confirm card → Share back with no sender. A generic greeting appeared, without an inline editor for My card. Change it, visit My card, create Test Owner with services, an example.org link and an unchecked extra, confirm and return. The generated introduction replaced the edit. Replace it again with a customized line omitting services. Switch tabs and return, then repeat via Back to cards and reopen. Both routes lost the draft in both engines. After re-entering the intended text, one click produced one blocked wa.me navigation to the expected mobile ending 8468. The decoded message matched exactly including Urdu, plus, ampersand and hash. No private extra or neighboring contact. The separate VCF held the approved sender and services, without the recipient. Simulated cancellation and unavailable clipboard gave recovery text. The reviewed selection survived. WebKit required buffer input for the successful probe. Its prior path-based attempt timed out after 60 seconds with a damaged-image alert.

**J3 · Receive — only prerequisites demonstrated.** B2, B5 and the decoded PNG from `tests/sprint.spec.ts` establish readable output, independent contact data and offline QR generation. QR excluded the unchecked field in both engines. Over 1,400 bytes, the UI offers a download fallback. No recipient actually searched, copied, forwarded, scanned, saved or replied in a chat. No live registration or automatic attachment was assumed.

**J4 · Difficult batch — partial.** B4 (Chromium, difficult2.log). Select pair.png twice and glare.png once. Assign the same work line to the two distinct colleagues in the first pair. Repetition warned on four candidates. The clean proof in `tests/ship.spec.ts` showed no warning for the shared line alone. Skip both repeats, confirm the last and return to All cards. Skip returns to the list and skipped candidates can reappear for review. Three selected of five exported as Robin, Kiran and Dua, with two instances of the work line at 7.58 seconds. The glare sample remained readable with no glare warning. There is no frozen obscured-digit glare case. Correcting one record and keeping neighbors is covered. Complete per-field edit provenance remains open.

**J5 · Return — reproducibly broken.** B5 (storage.log, own2.log). In both engines remember Test Owner with a valid link and an unchecked Locker extra. Preview, stored object and parsed file omitted the extra. Edit to نور Lee and reload successfully. Edit → uncheck Remember → Cancel. The page now says the profile lasts only until reload while storage still contains it. Tap Forget. The empty screen appears, but the key remains and the name returns on reload. Normal Forget clears it. Reverse the sequence starting from a session-only card. A cancelled check is still ticked next edit and confirming then stores the profile. The single `opt` state controls draft, status and conditional deletion in `Mine.tsx`. Unit tests on `profile.ts` alone miss the transition.

A separate Chromium form check read back the Unicode name with comma, company, job title, mobile, email, catalogue URL and services note from one actual sender file. Simulating unsupported native file sharing produced identical downloaded bytes. Uncommitted form edits disappeared when switching away.

**J6 · Future meeting — absent.** S1 found no host package, room join, membership check, guest contribution, withdrawal or expiry workflow. Existing batch selection operates on images owned by one session. Neither local QR nor diagnostic report IDs authorize a guest. No two-client test is possible.

**V1 · Rendered review.** Inspected `output/playwright/chromiumhome.png`, `chromiumreview.png` and the two engine side-selection screenshots from the isolated runs. Live scan dominates the 360 px starting screen. Recovery, duplicate text and sticky controls were present. Review tests assert no horizontal overflow on sampled screens, initial button heights ≥44 px and reachable controls at 360 × 420. The 320 px mode/keyboard test passed both engines. No real software keyboard, screen reader, RTL traversal, camera optics or prolonged low-memory test.

**W1 · Separate loading from editing.** The initial WebKit sides screenshot already showed Amber Birch as the front choice before combining. The test expected Edited front afterward. Three unchanged repeats yielded one pass and two earlier failures waiting for the initial name, both with “The object can not be found here.” A separate unchanged journey retry stopped at Card 1 of 2. Its Playwright error-context.md recorded six object errors and one damaged-image error out of nine photos. No useful inference about digit accuracy can be drawn from these missing inputs.

On the same machine, single.png decoded from both file locations and a byte buffer in a separate check (57,197 bytes and width 1,120 each). Providing the original nine files as memory buffers in a fresh browser produced all ten names and independently matched 10 then 9 names, emails and phone sets at 17.85 and 18.13 seconds (wkbatch.log). Repeating the existing front/back setup with a buffered front and intermediate input reads preserved Edited front immediately after filling, after combining and in the parsed VCF 3/3 times (wkfront.log). A body-text check did not expose the selected option reliably. These probes differ in input delivery and timing. They narrow investigation without replacing the failing tests. Windows automation and real Safari must be distinguished.

## Pixel evidence

`tests/quality.spec.ts` verified SHA-256 for 20 non-development images, supplied only pixels to the app and read uncorrected review fields. `tests/score.ts` greedily matches each prediction to the highest-overlap unused source box at IoU ≥0.5. Numbers use libphonenumber-js/max with PK default and leading 00 converted to +. Every matching number consumes one expected occurrence. Missing values stay in the denominator. Emails, names and organizations are exact string matches. The email measure assumes one labeled address per card. Time runs from file selection to the first region in a single Chromium session. No individual-engine attribution per image is logged.

| Frozen cohort | Matched / expected | Phones | Emails | Names | Companies | Milliseconds |
|---|---:|---:|---:|---:|---:|---:|
| English held0–11, three layouts, four each | 12/12 | 24/24 | 12/12 | 12/12 | 12/12 | 2,874 mean, 3,440 first |
| two.jpeg | 2/2 | 4/4 | 2/2 | 2/2 | 2/2 | 3,966 |
| rotate.png | 1/1 | 2/2 | 1/1 | 1/1 | 1/1 | 3,446 |
| glare.png | 1/1 | 2/2 | 1/1 | 1/1 | 1/1 | 2,913 |
| shadow.png | 1/1 | 2/2 | 1/1 | 1/1 | 1/1 | 2,942 |
| mixed.png, Urdu and Latin | 1/1 | 2/2 | 1/1 | 0/1 | 0/1 | 5,442 |
| blur.png | 1/1 | 0/2 | 0/1 | 0/1 | 0/1 | 3,970 |
| blank.png | 0 expected, 1 empty output | — | — | — | — | 2,942 |
| dense.jpeg, separated grid | 10/10 | 20/20 | 10/10 | 10/10 | 10/10 | 8,554 |
| **All** | **29/29** | **56/58** | **28/29** | **27/29** | **27/29** | |

In isolated `output/results.json` there were 30 outputs, zero duplicate matches, 56 reported phones, zero wrong or extra phones, zero wrong unflagged phones and zero detected cross-card assignments. The clean thresholds of ≥90% for each channel and no observed leakage passed. The stricter two-card assertion also requires exactly two outputs, both names, companies, emails and four phones with no leakage. The blank candidate could not be confirmed. The scorer does not count surplus emails separately. Its generic “Check the digits” visibility test can match visually clipped `.review-help` text. No wrong predicted digits challenged that safeguard.

No Urdu-only, overlapping, true missing-digit glare or broad address, website and title ground truth. The badge test is fictional. The user’s actual badge was never processed. Simulating unavailable OCR assets after page load led to a retry/manual-entry notice, blank fields and disabled download (B4). That is a total asset failure simulation. Cold mobile connectivity, offline restart and slow networks remain unmeasured.

## Execution ledger

Ran from the root of the working tree or isolated copy using npm.cmd on Windows. The initial tree and baseline preceded setup. No product sources changed between phases. Only the three audit files were added in the second phase.

| Command or check | Observed result |
|---|---|
| `git status --short`, `node card-workflow/run.mjs status`, `npm test` | Clean, gates inventoried, 34/34 unit tests in six files passed in 3.50 s. Inventory alone runs no tests. |
| `npm ci --offline --no-audit --no-fund`, `node card-workflow/run.mjs check export` | Isolated install 23.97 s, core 5 and export 3 plus production build passed in 3.76 s. |
| `npm run test:browser -- ship.spec.ts --project=chromium` | First test draft assumed a local prefix. Corrected assertion to match printed formats. Warm pass 8.02 s. Disposable wrong last digit failed as intended in 7.94 s, exit 1. Removed copy. |
| `npm run verify` | Exit 1 at 178.76 s. Core, export, scan (19 unit and 10 browser), review (2) and ship (1) passed. Sprint 11/12. WebKit failed `tests/sprint.spec.ts:92`. Runner stopped at review. |
| `npm run test:workspaces` | Both workspace checks passed, 12.56 s. |
| `node card-workflow/gates/mine.mjs`, `node card-workflow/gates/reply.mjs` | Ran directly after stop. 4/4 in 0.96 s, 2/2 in 1.12 s. |
| `node card-workflow/gates/quality.mjs` | Exit 1 at 212.52 s. Scoring unit and frozen benchmark passed. Chromium journey passed in 14.4 s. WebKit failed at `tests/journey.spec.ts:53` after 120 s. |
| `node card-workflow/gates/release.mjs` | Exit 1 at 168.29 s. TypeScript, ESLint, asset and bundle checks reached browser stage. Chromium passed in 7.2 s. WebKit waited 150 s for Confirm card after sender upload at `tests/release.spec.ts:45`. Remaining WebKit assertions unexecuted. |
| `npm run test:browser -- sprint.spec.ts --project=webkit -g "front edits" --repeat-each=3 --workers=1 --reporter=list` | Exit 1, 80.96 s. Two initial-name failures at line 63 and one pass. |
| `npm run test:browser -- journey.spec.ts --project=webkit --reporter=list` | Exit 1, 123.75 s. Same missing ten-card screen. W1 documents the actual UI errors. |

Direct gates do not certify their prerequisites. Initial exploratory checks also exposed assumptions in the probes. A phone selector needed its combobox role, Skip returned to the list, and the app cleared the file input before a later read. Repeated with the correct control, list navigation and a change-event observation. Only actual observed outcomes are counted. No full pre-setup browser run was available to date the failures.

The setup reused the existing npm lock, runner, Vitest, Playwright, fictional fixtures and ical.js. No provider CI was present. [Workflow proof](../../card-workflow/EVIDENCE.md) records skill validation, discovery in a clean local Codex process and the negative control. The release check remains red.

## Five product bets

| Innovation | What the evidence supports today | Evidence that would weaken the case |
|---|---|---|
| I1 Relevant introductions | A custom draft and a link are possible. No audience variants, approved specification selection or durable draft. | Recipients prefer one profile or often get the wrong version. |
| I2 Product-linked introduction | A catalogue URL survives export. No approved item identity, representative mapping or product retrieval. | A normal product page yields the same answer as quickly. |
| I3 Portable introduction | Strongest artifacts are readable text, parsed VCF and decoded offline QR. Actual downstream search and forwarding are unknown. | A new recipient must join, loses essential details or cannot retrieve them later. |
| I4 Group exchange | Local batch selection offers reusable UI. No consented host session or multiclient access boundary. | Host setup takes longer than individual exchanges or exposes someone who opted out. |
| I5 Paper-to-digital conversion | Best-supported bet. Chromium demonstrated corrections, exact subsets and a safe draft target. Capture reliability, native completion and time saved remain open. | Manual entry wins on time or accuracy after retries and import, or users need rescue. |

The decision metric is time from opening with ten cards to finding ten correct, usable contacts in the phone. Record failed runs separately. No automated time above answers that question.
