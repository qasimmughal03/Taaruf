# Synthetic acceptance record

## Contact handoff and first P1 checks

1 January 2027 · Local Android 1.1.0 (3) build at `output/Taaruf-1.1.0-debug.apk`. SHA-256 `8af116a21d1ed6902cfcf9a9582d72b7467d68f1e2a3c8d77705f700e4712a28`. Debug signing and WebView inspection are enabled. Use fictional details only. No upload or permanent distribution. See the [device checklist](../docs/mobile.md#reproduce-the-contact-checks).

**EXP03 · partial.** The stock Android 16 AOSP Contacts importer opened two vCard 3.0 batches on an isolated emulator. Counts alone hid an error. For a work line ending in 100 with extension 42, the importer appended 42 to the phone itself. The portable file now keeps the dialable number in TEL, an extension in a custom parameter and a labeled extension in NOTE. The installed editor continues to take separate fields.

With new distinct fixture IDs, the Contacts provider confirmed 10 and 9 matching rows, 19 distinct IDs, exact names including both Urdu examples, matching email identifiers, 38 exact mobile and work numbers with the correct types, 19 labeled extension notes and zero records for excluded Cedar 191. These are OS file imports. The prior installed-editor checks are recorded below. No attached physical Android or iPhone, no Xcode on this host. OEM behavior, Chrome and Safari handoff, iOS import and actual phone timings remain open.

**SHR01 · verified for an offline Android conversation.** `tests/handoff.test.ts` generated the approved introduction and independently parsed the separate files. A fictional incoming SMS was preloaded only on the offline emulator. Stock Messaging displayed it but lacked search. In [Fossify Messages 1.10.3](https://github.com/FossifyOrg/Messages/releases/tag/1.10.3), searching for Works found the existing conversation. The copied text pasted into an unsent draft and the separate Forward preview both exactly matched the generated multiline introduction. Discarded drafts, confirmed only the initial incoming row remained, restored the stock SMS client and removed the temporary client. No account, network delivery, messages sent or real conversations. Separate contact opening, client-specific search and actual delivery are different checks.

**OWN05 · verified for one file.** `tests/import.test.ts` and `tests/sender-import.spec.ts` exercise a user-selected UTF-8 vCard, structured and folded fields, a blocked URL, invalid inputs, cancellation, manual recovery, Unicode edits, no implicit persistence and independent parsing of the approved output. Android DocumentsUI opened a single test .vcf in the installed APK. The initial preview contained only Test نور Cedar 200. Checking Work and confirming added only the work number with extension 42. The mobile, email, other optional values and imported note stayed out. No request to read contacts. Multi-contact, legacy and oversized files require another file or manual entry.

**CAP11 · verified on two controlled layouts.** `tests/scan-coverage.spec.ts` uses separate synthetic development images. Before the change, one overlapping pair yielded only 8 matching regions out of 10. With the conditional vertical split, both the separate and overlapping layouts yielded 10/10 source matches, names, companies, emails and phones with zero missed, duplicate or crossed results. The overlap warning blocks immediate confirmation. Smaller batches are suggested. This says nothing about hidden text or arbitrary stacks. See `output/dense-study.json`. Frozen accuracy fixtures were kept separate.

**CAP10 · partial.** Chromium processed separate English, Urdu and mixed samples with 3/3 exact phone lines in the form, 1/3 names and 2/3 companies. The two Urdu names and the Urdu company failed. Original images remained visible on request and manual edits survived navigation in all three. See `output/scripts-study.json`.

After the coverage test, run `node tests/experiments/urdu.mjs --extended --fetch` once to cache the digest-pinned [fast](https://github.com/tesseract-ocr/tessdata_fast/blob/main/urd.traineddata) and [best](https://github.com/tesseract-ocr/tessdata_best/blob/main/urd.traineddata) Urdu weights. Omit `--fetch` on subsequent runs. A SIMD runtime error on the floating-point model required a common scalar worker. The isolated lab adds six varied synthetic layouts to the three above. The table counts exact lines in raw OCR from 45 runs. It does not measure field assignment, app-level extraction or general accuracy.

| Reader | Names / 9 | Companies / 9 | Titles / 9 | Full phones / 9 |
| --- | ---: | ---: | ---: | ---: |
| Bundled Tesseract English control | 1 | 5 | 5 | 9 |
| Urdu fast or best, each | 8 | 4 | 2 | 0 |
| Urdu + English fast or best, each | 9 | 9 | 7 | 1 |

Transliterating Eastern Arabic and Arabic-Indic digits and checking complete digit sequences did not improve phone counts. Keep both experimental models outside the app. Next compare region-linked text suggestions with the normal phone reader on independent data, including false assignments, latency and device memory. Never substitute digits from an unrelated region. See `output/urdu-prototype.json`.

**Frozen data.** The unchanged clean set matched all 12 contacts, 24 phones and 12 emails. The separate two-card case matched both people and all four numbers. The difficult group matched 28/30 phones, 14/15 emails and 13/15 names and companies. No wrong or crossed phone results were measured. Blur lost all fields, mixed print lost the name and company, and the blank image opened an empty candidate. These are controlled samples. Do not extrapolate to office badges or phone photos.

**Checks and failures.** Node 24.20.0 on Windows. The first `npm run verify` stopped on two obsolete temporary-sender message locators in Chromium and WebKit. Changed the expected text and retained the consent, storage and recovery checks. The second run passed core, export, scan, review, mine, reply and quality. At release, TypeScript inferred a plain rectangle for the fallback in `regions`, dropping the optional split flag in the test. Added an explicit `Box[]` return annotation. `node card-workflow/gates/release.mjs` then passed TypeScript, ESLint, asset checks and four browser cases. The eight gates together cover 44 unit and 84 browser cases across those runs. `npm run test:workspaces` passed 2/2 and `npm run test:labs` passed 6/6. Android debug assembly and instrumentation passed 1/1. `npm run inventory` validated all 83 entries. Final repeat of `node card-workflow/run.mjs check scan`, `java tests/AndroidBundle.java` and `node card-workflow/gates/release.mjs` passed. All 28 rebuilt web assets matched the APK. `git diff --check` passed. The physical-device gap is unchanged.

## Android and P0 follow-up

31 December 2026 · local debug APK `app.taaruf.scanner` version 1.0.1 (2), min SDK 26, target 37. SHA-256 `4bb8e569a0f92911278d31dd923ddd3c43ae97c135d06f5d34146d330cc03087`. The phone artifact is `output/Taaruf-debug.apk`. It is a development build with WebView debugging available. Keep personal cards out of debugging sessions. The locally generated QR points to a time-limited Wi-Fi download. No permanent hosting or publication.

### Native checks

- Windows, JDK 21, Gradle 9.8.2, Android platform 37.0, SDK build tools 36 and 37, AOSP Android 16 x86_64 emulator, WebView 133, 720 × 1440 at 320 dpi. Installed locally after SDK license acceptance. The initial CLI split package identifiers. Gradle provisioned its required packages. Restarting the Gradle daemon resolved stale paths after duplicate SDK folders were consolidated.
- Ran `npm run mobile:android`, `assembleDebug assembleDebugAndroidTest`, `adb install -r` and `adb shell am instrument -w app.taaruf.scanner.test/androidx.test.runner.AndroidJUnitRunner`. One native draft assertion test passed. Android v2 debug signature verified with apksigner. AAPT reported camera, internet and the app's own receiver permission. No contacts read/write permission. No hosted URL or Capacitor logging in the synced config.
- The first byte comparison exposed AAPT expanding the English language file. The installed reader now asks for the uncompressed asset. A separate Vite output under `output/android-build/web-final` kept the running browser suite stable while the Android package was updated. `java tests/AndroidBundle.java output/android-build/web-final` compared all 27 web assets, decompressing the expected language file. The SHA-256 of a full local HTTP download matched the APK. The QR decoded independently. Physical phone download remains unobserved.
- In the emulator only, disabled Wi-Fi and cellular data. On the initial build denied camera access, recovered to the photo picker, then granted access. The 1080px live stream stopped after the shutter. The two-photo picker run with the corrected assets produced Amber Birch, Robin Jade and Kiran Moon in order. Compared with the untouched development truth, 6/6 phones and 3/3 emails matched. 360px review had no horizontal overflow. The numeric keyboard left 385 CSS pixels of height and the focused field visible with a text label and focus outline. Local screenshot in `output/android-keyboard.png`.
- On the first installed build, injected the original fictional PNG at the WebView file input. Edited the first phone's last digit from 8 to 9 before using Add to Contacts. Android showed the edited number. Discard left zero provider rows and retained the edit with an unconfirmed result. Retry and Save produced exactly one contact. The emulator shell read back the correct name, mobile, work line, company, title and email. Taaruf reported success and zero remaining selections. Local screenshots in `output/android-editor.png` and `output/android-saved.png`.
- With the corrected web assets, deliberately blocked only the primary worker in the debug WebView. Tesseract completed the offline scan. Changed the test name, both phone numbers and email and added a website and postal address. A separate saved contact retained every field including the HTTPS website. Guest storage remained empty. The system text and vCard choosers opened independently and were dismissed. No share destination was selected. The cached approved vCard contained only the fictional sender name and was absent after ten minutes across an app update. This is an explicit sharing copy, separate from the collected batch.
- The still camera initially opened the gallery because Capacitor could not resolve the camera activity. Added a single image capture intent query. Installed version 1.0.1 over the prior build, repeated the intent test and verified actual system camera capture. Observed the temporary app JPEG and its removal when the scanner received it. A final direct native plugin case saved a third fictional record through the OS editor. Provider readback included work fax type, wait separator and extension 42, selected note, organization, title, mobile, email, website and address. This last case isolated the plugin from OCR. No physical phone, real contacts or live messages were used.

### Browser and pixel checks

The new `tests/p0.spec.ts` joined the release runner. Eight cases across Chromium and WebKit exercised recovery after transient and persistent allocation failures, clearing retry state, preserving edits on an invalid retake, fresh review on replacement, visible keyboard focus at 320px, explicit text or file sharing, clipboard denial, cancellation and glare with the primary worker blocked. The clipboard and recipient surface were isolated substitutes. No messages were sent. Unit regressions check hostile authorities, control characters, bare local phone values and low-score text on the reverse side.

The unchanged Chromium set in `output/results.json` gave 24/24 exact phones, 12/12 emails and zero observed cross-card leaks over 12 clean cards. Clean timings were 7.445–12.777 seconds with other checks running. Two separated cards produced four correct numbers and two emails. Ten cards in one image gave 20/20 phones, 10/10 emails and 10/10 names in 25.915 seconds. Rotation, glare and shadow retained each expected phone and email. Mixed script missed name and company despite retaining both phones and email. Blur missed both phones and the email. A blank input still produces an empty review candidate. Do not use these times as physical phone measurements.

### Release runner and rebuild

`npm run verify` passed core, export, scan, review, mine, reply, quality and release in 1,720.49 seconds while the emulator and Android builds shared the host. The gate logs total 39 unit and 78 browser cases with no skipped or flaky cases accepted. This includes the eight P0 cases. The suite uses the web build from its core gate. During that run the Android packaging option and camera and session wording changed. The final installed web assets were built separately, including the updated wording and Android-only backup path. The initial P0 test run had a quoting error in the isolated recipient fixture, which was corrected before both browser runs. Static checks passed. Gradle emitted deprecation warnings and Vite reported OpenCV browser externalization warnings.

`node card-workflow/run.mjs check export` rebuilt and passed both prerequisites. The strict APK comparison against this fresh build initially stopped at a different browser chunk filename. Across both builds the only byte differences were three hash-based JavaScript filenames and references to them. Replacing those references in memory accounted for all differences in the 27 files. Restored the exact APK web build (`index-CORiJRA1.js`) to the ignored dist folder. The unchanged `java tests/AndroidBundle.java` then passed for all 27 files without normalization. The iOS copy command succeeded on Windows. No Xcode compilation was possible.

On the exact APK web assets, `npm run test:browser -- p0.spec.ts --reporter=list` passed all eight in 1.6 minutes. `npm run test:workspaces` passed 2/2 in 28.4 seconds. `npm run test:labs` passed 6/6 in 1.3 minutes. Both browser engines blocked a fully covered digit, read the partially obscured sample correctly and produced zero valid wrong numbers in that small study. The group experiments are loopback only. `npm run inventory` preserved all 83 requirements. `git diff --check` passed with the repository's Windows settings. Logs and timings are under ignored `output/android-build` in verify, camera, package and post2 logs.

### Verification scope

Two P0 rows are partial. EXP03 needs physical Android and iOS, browser imports and subset timing. SHR01 needs an existing authorized conversation for recipient-side search, copy and forwarding. The isolated recipient page and chooser cancellation tests do not demonstrate actual retrieval. The emulator was slow under concurrent builds, so these times cannot measure a phone pilot. Check platform-specific exposure and retention, real lighting, memory pressure and accessibility services before piloting.

## Earlier synthetic baseline

Measured with `node card-workflow/run.mjs verify` on Windows, Intel Core i5-1345U, 15.6 GiB RAM, Chromium 153.0.8010.12. The benchmark feeds the built app actual PNG/JPEG files through its photo input. Times run from selection through the first review crop, including all recognition for that photo. The first clean image took 9.377 s with a fresh browser context. The next 11 averaged 5.852 s in that context with a new worker per selection. The first read includes loading the OCR assets from a local preview. These are desktop measurements. The separate 360 px review test uses 4× CPU throttling in Chromium.

| Scene | Detection precision | Detection recall | Exact phones | Exact emails | Wrong phones without warning / shown | Time |
|---|---:|---:|---:|---:|---:|---:|
| Clean held-out | 12/12 | 12/12 | 24/24 | 12/12 | 0/24 | 5.14–9.38 s each |
| Two separated | 2/2 | 2/2 | 4/4 | 2/2 | 0/4 | 7.34 s |
| Quarter turn | 1/1 | 1/1 | 2/2 | 1/1 | 0/2 | 5.15 s |
| Glare | 1/1 | 1/1 | 2/2 | 1/1 | 0/2 | 5.79 s |
| Shadow | 1/1 | 1/1 | 2/2 | 1/1 | 0/2 | 6.33 s |
| Mixed script | 1/1 | 1/1 | 2/2 | 1/1 | 0/2 | 8.22 s |
| Blur | 1/1 | 1/1 | 0/2 | 0/1 | 0/0 | 8.57 s |
| Blank | 0/1 | No card | None | None | 0 shown | 7.12 s |
| Dense ten | 10/10 | 10/10 | 20/20 | 10/10 | 0/20 | 21.09 s |

Across 29 true cards there were 30 outputs, 0/29 missing regions, 0/30 duplicate regions and 0/30 outputs with detected cross-card leakage. The blank area produced the one extra output. A detected region can still be unusable. Blur lost both numbers and the email. The reader missed the name and company on the mixed-script card. The clean layouts also matched 12/12 names and 12/12 companies. Across the 29 cards there were 56/58 exact phones and 28/29 exact emails. There were no wrong phone numbers among the 56 displayed. The previous build returned one correct and one incorrect phone on the blurred scene, so recall fell by one on this set. The warning to check digits is a general precaution, not calibrated confidence.

## OCR engine selection

The [PaddleX recognition benchmark](https://paddlepaddle.github.io/PaddleX/3.8/en/pipeline_usage/tutorials/ocr_pipelines/OCR.html) reports higher general recognition accuracy for PP-OCRv6 Small (81.3%) than Tiny (73.5%). These module results do not measure exact contact fields. To choose a phone-browser model, `node tests/compare.mjs` generated six fictional staff badges and six different visiting cards for a development comparison. Variants included modest skew, light blur, reversed contrast and a serif font. Every reader saw the same twelve JPEGs. The test passed the badge setting for badge photos, used the app's field parser, and compared extracted fields to the separately held answers. Phone matches require exact normalized numbers. All other strings require exact spelling. This test covers reading and field mapping with preframed inputs. The separate frozen evaluation above includes automatic crops.

| Reader | Names | Titles | Employee numbers | Phones | Emails | Total | Setup | Mean read |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PP-OCRv6 Tiny | 12/12 | 12/12 | 6/6 | 6/6 | 6/6 | 42/42 | 4.83 s | 1.34 s |
| PP-OCRv6 Small | 12/12 | 12/12 | 6/6 | 6/6 | 6/6 | 42/42 | 5.61 s | 3.83 s |
| PP-OCRv5 Mobile | 12/12 | 12/12 | 5/6 | 6/6 | 6/6 | 41/42 | 5.63 s | 3.41 s |
| Tesseract.js 7 English best_int | 11/12 | 12/12 | 6/6 | 6/6 | 5/6 | 40/42 | 0.57 s | 0.28 s |

Initial model-selection run in desktop Chromium, one new page per reader, one worker per set, localhost assets and external requests blocked during inference. Setup runs from engine creation to readiness, excluding the initial page bundle. Mean read excludes setup and JPEG fetch. The five fields occur in different combinations. An employee number and a phone number are scored separately. Each model saw only six examples of either. A perfect score here cannot establish accuracy on real cards. Chose Tiny for the smaller download and lower latency of the two tied readers. Tesseract remains the local fallback.

A second comparison using the final worker repeated the same field scores for all four models. The mean read times were 1.67 s for Tiny, 4.69 s for Small, 3.95 s for v5 Mobile and 0.35 s for Tesseract while release checks were running. Separate first reads of a fictional business card at 360 px took 7.11 s in Chromium and 8.39 s in WebKit, including model setup. Both loaded Tiny without requesting the Tesseract language asset. Treat single-run timings as approximate.

## Dynamic fields and local interpretation

The initial test showed that a long code under an unfamiliar label became a mobile number. Another regression showed that information from the second column of an employee badge disappeared. The updated tests exercise printed labels with Unicode, repeated labels, multiple fields per line, numeric values with leading zeroes and reordered columns. Extra fields stay unchecked by default. Unit tests check exclusion from sender storage and introductions and escaping in the downloaded vCard note.

A separate fictional PNG contains an unfamiliar occupation and two custom labels. Chromium and WebKit both loaded MiniLM from the local preview, recognized the occupation, exposed editable Habitat zone and Dive code fields and downloaded only the selected note after correction. The tests also check the diagnostic payload for leaks and assert that requests stay on the local preview. The first two browser tests took 18.4 and 20.3 seconds respectively for the full interaction, including loading, recognition, editing and download. These times include other work beyond OCR.

In a 360 px Chromium preview using a second fictional badge, the printed Branch, Safety tier and Team colour labels became three editable fields. The reader resolved the layout without requesting MiniLM. Renaming, adding, removing and reopening after confirmation preserved the edited data. Unlabeled text can still be ambiguous. The classifier ranks broad meanings by text similarity and can misclassify unfamiliar occupations, organizations or a heading with no delimiter.

## Diagnostic regression

A generated 2268 × 4032 JPEG places an upright fictional card inside a portrait frame with no detectable edge contrast. The previous auto mode rotated it by 270° and missed both numbers. The revised full-frame path preserved 0° and returned both exact numbers, the name and the email in Chromium. A separate WebKit preview check verified the upright orientation, name and both numbers. These checks used the development card, outside the benchmark. The diagnostic report test also checks explicit sending, rejection of raw text and denial of remote browser reads.

## Issue follow-up measurements

**TF-001 and TF-002.** The initial layout test lost the name beside a margin caption. A misread staff label sent the number to the wrong field. In a separate generated portrait badge, a weak semantic guess initially suppressed the employer even though the printed text was read correctly. Chromium and WebKit now show the fictional employer, name, title, zero-prefixed ID and unfamiliar Wing pass value in their expected fields. Tests cover competing headers, one- and two-word captions, sender storage and vCard exclusion. The original phone report omitted text, so this cannot establish what was printed on the real badge.

Version 2 diagnostic tests check the explicit tap, original ID presence, additional field metadata, optional affected category and rejection of raw text, invalid categories, invalid types and old versions. Only the phone displays the actual labels and values.

**TF-003.** At 360 × 800 on the development single-card example with an incorrect name, replacing it from a recognized line and downloading took four taps on the previous build and three with inline Undo. Opening the line picker, picking the name and downloading are the three actions. A correct single card still takes one tap. Browser tests checked the corrected file, Undo, neighboring edits and invalidating confirmation. A 360 × 420 viewport simulated reduced space for a keyboard. Real keyboard behavior remains unverified.

**TF-005.** On the synthetic blurred scene the crop included the printed lines. The reader damaged both labels and dropped a digit from the work number despite 92% mean confidence. The mobile digits were intact but appeared under an unfamiliar label. The app now flags soft text and lets the reviewer move a valid number into a phone field explicitly. The missing digit stays missing. New development examples cover blurred strokes, blank paper, a valid number under a custom label and a phone-shaped code that must stay separate.

| Frozen scene | Exact phones before → after | Wrong phones shown | Cross-card matches | Selection to review before → after |
| --- | --- | --- | --- | --- |
| Dense ten | 20/20 → 20/20 | 0 → 0 | 0 → 0 | 20.46 s → 15.20 s |
| Blur | 0/2 → 0/2 | 0 → 0 | 0 → 0 | 8.05 s → 4.93 s |

The previous monorepo run and this run both returned 56/58 exact phone numbers and 28/29 emails over 29 synthetic cards before any manual edits. Timings are single desktop observations under different loads. They do not establish a speedup.

**TF-004 and TF-006.** The [print kit](../README.md#https-phone-checklist) provides ten fictional cards, a separate answer key, native device checks and an ordered pilot worksheet. Physical iPhone Safari and Android Chrome tests remain blocked pending devices and an HTTPS test build. The pilot depends on verified native import and five volunteers. No participant results are recorded.

## Sprint 1 verification

[PR #34](https://github.com/qasimmughal03/Taaruf/pull/34) covers TF-007 through TF-011, TF-021 and TF-032. All inputs are fictional. The reader still uses the existing OCR engines. The extraction change joins short, adjacent phone or email fragments with compatible labels and geometry. It cannot recover missing digits.

- The [unit cases](../tests/scan.test.ts) check separation across columns, confidence after correction, camera stability resets, private IDs and normalized number deduplication. Initially a detached seven-digit fragment became a phone. It now stays out of the phone list.
- The [sprint browser suite](../tests/sprint.spec.ts) passed five cases in each of Chromium and WebKit at 360 px. It exercises automatic capture, permission denial and late grants, merging and undoing a second side, and independent decoding of the exported PNG. A first run exposed an unlabeled conflict selector and missing WebKit stream support. The revised tests select a named control and simulate video frames on Windows WebKit. Chromium uses a canvas stream. Neither test operates a physical camera.
- The merged vCard contains one contact with the edited front name and the selected back email. Removing the back restores the pre-merge edit. The QR test found the confirmed mixed-script name and email and excluded the unchecked field. QR encoding is independent of OCR language support.
- The frozen image benchmark matched all 12 clean regions, 12 names, 12 companies, 24 phones and 12 emails. The two-card photo had four exact phones, two exact emails and no detected leakage. The mixed-script image missed both name and company despite recovering the contact channels. See [language support #13](https://github.com/qasimmughal03/Taaruf/issues/13). The blurred card lost both phones and its email. A blank image still yielded one empty review. These results do not measure accuracy on a real staff badge.
- Across all 29 cards in 20 images the reader matched 27 names, 27 companies, 56 of 58 phone numbers and 28 emails. The dense ten-card image matched all names, companies, phone numbers and emails. No field from a neighboring card was detected in another contact.

The release run passed all eight stages with 27 browser cases, including the corrected ten-card journey on both engines. `npm test` passed 34 unit tests including one added after the scan stage. The final `npm run build` and both `npm run test:workspaces` checks passed. Vite emitted existing OpenCV and Lucide warnings. The first verification attempt overlapped the standalone browser run on port 4198. The successful verification ran after that port was free.

## Mobile scan flow

`npm run verify` passed all eight stages with 34 unit tests and 29 browser cases. The fixed image set matched 27 of 29 names, 27 of 29 companies, 56 of 58 phone numbers and 28 of 29 emails, unchanged from Sprint 1.

[TF-033](https://github.com/qasimmughal03/Taaruf/pull/36) checks the existing flow with fewer repeated instructions and a distinct choice between a business card and a badge. A keyboard test switches modes at 320 × 640, simulates camera denial and opens the library directly from that dialog. Both engines retained badge mode. The first permission test matched both the photo tips and a button. The revised checks identify the actual buttons by accessible name.

- Nine viewport sizes from 320 to 1,366 CSS pixels, two modes and two browser engines produced 36 landing layouts with no horizontal document overflow and no visible button shorter than 44 CSS pixels. Portrait and landscape shutter placement, the review form and the post-download action were inspected with synthetic inputs.
- A 360 × 420 viewport simulates limited room while typing. The name, zoom and download controls remained reachable. This does not exercise an actual phone keyboard.
- A QR decoder verified the local HTTPS preview address. Desktop Chromium opened a simulated 1,920 pixel video stream with test permission and certificate overrides. That check cannot confirm mobile certificate trust, camera permission, native picker behavior or contact import. No certificate was installed, and the preview used no public relay.

## Local ship workflow proof · 2026-12-31

At `c197bb8` on Windows with Node 24.20.0 and npm 11.19.0 the initial tree was clean. Before workflow edits, `npm test` passed 34 tests in six files in 3.50 s. An isolated archive of HEAD with `npm ci --offline --no-audit --no-fund` (23.97 s) passed `node card-workflow/run.mjs check export` in 3.76 s including a build. No previous browser run was assumed current.

The added [proof](../tests/ship.spec.ts) runs via `npm run test:browser -- ship.spec.ts --project=chromium`. The first draft assumed a local prefix where the fixture uses +92. After matching the printed +92 and 0092 formats, the warm command passed in 8.02 s (5.7 s in the case). Two development crops received the same work number by manual edit. Both stayed independent. After correcting Robin’s last mobile digit and deselecting Kiran, the actual download parsed as one Robin record with the work line ending 0001, corrected mobile ending 0298 and expected email. The old mobile and Kiran’s details were absent. A disposable test copy expecting 0299 failed on that exact value with exit 1 in 7.94 s. The copy was deleted. No fixture changed.

`npm run verify` exited 1 after 178.76 s. Core, export, scan, both review cases and the new proof passed. Of twelve sprint cases, WebKit alone failed the front-edit expectation in [sprint.spec.ts](../tests/sprint.spec.ts) at line 92. Its pre-combine screenshot already showed Amber Birch instead of Edited front. This is a failure in an existing scenario with unchanged product sources. A browser cause, an automation race and the commit introducing it are unproven. The runner correctly stopped. `npm run test:workspaces` passed both checks in 12.56 s. See the audit for the remaining gates and independent retests. The suite result remains red.

The skill validator passed. A fresh Codex CLI 0.172.0 app-server process with an empty temporary home and forced local skills rescan returned `ship` enabled at the repository path with zero discovery errors. No model calls were made. Example requests for a new session follow.

- `$ship Review only. Trace which fields reach a shared sender vCard.`
- `$ship Keep my corrected name when I attach the back of a card.`
- `$ship Resume the interrupted export fix from its handoff and rerun the last failing check.`

After five real changes compare time to first passing check, corrective prompts and reopened bugs against prior tasks. Remove steps that add time without finding problems.

## TF-034 to TF-036 · 2026-12-31

Local changes on top of `c197bb8`, Windows, Node 24.20.0. This updates the evidence behind [the original findings](../docs/product-audit/01-current-state.md). The audit and its CSV remain the pre-fix snapshot. All cases used fictional contacts. External draft requests were intercepted and aborted.

### Consent and deletion · TF-034

- Before the fix, four browser cases failed. Cancelling an opt-out left a record after Forget and cancelling an opt-in could persist a later edit. Both directions failed in both engines.
- `npx vitest run tests/mine.test.ts tests/reply.test.ts` passed 6/6. The first focused consent run passed 6/6 including a simulated deletion error and preservation of the active guest. An additional check found that completely blocked storage prevented clearing a temporary sender. The final suite also tests this case. The app clears temporary memory and shows the storage warning. If deletion of a remembered profile fails it keeps recovery available.
- An independent browser check on both engines edited an opted-in Unicode name and reloaded. Storage, preview, a parsed VCF and the decoded QR all contained the approved name and service and omitted the unchecked field. Cancel → Forget → reload left no sender key. The first probe waited on a button. Targeting the QR download link resolved the probe timeout.

### File input and early edits · TF-035

- The unchanged WebKit journey, three front/back repeats and release case passed in the normal checkout. Isolated the archive failure on an otherwise empty file input. Ten identical test files with their checkout timestamps all decoded. With whole-second modification times Windows WebKit intermittently failed at the sliced header read with NotFoundError or at bitmap decode with InvalidStateError, even without resetting the input. Moving disposable copies by 1 ms or 500 ms yielded 10/10 decodes in each of the two reset conditions. Buffer inputs passed too. This isolates an environment-specific failure independent of the OCR code. The Windows WebKit helper changes only timestamps on test-output copies of affected paths. The original path scenario remains reproducible with the same files supplied directly to setInputFiles without the helper.
- An early focus on the newly mounted name field moved to the counter in both browser probes. The early-edit test failed its WebKit focus assertion. Moving initial focus before paint removed the race. The original single lost value has no historical input trace, so the exact cause of that original event remains uncertain.
- After the fix, `npm run test:browser -- journey.spec.ts sprint.spec.ts release.spec.ts -g "ten through UI|front edits|camera recovery, memory" --project=chromium --project=webkit --repeat-each=3 --workers=1` passed 18/18. Build plus test took 250.70 s. The real Choose photos button opened a multiple file chooser. Both 10 and 9 parsed records matched each expected name, organization, email and phone set in order. The corrected front survived conflict selection, merge, download and removal of the back. Sender scan and blank-image recovery passed.

### One active reply · TF-036

- Before the change, both engines replaced a customized reply with the greeting and returned to Choose one number after cancelled setup. The regression checks the chosen mobile, Unicode text, cancelled and confirmed setup, explicit URL handoff, separate file contents, recipient switch, correction and reapproval, Forget and batch clearing. The draft is memory-only. Changing confirmed sender details resets an old personalized message to avoid retaining previously shared fields.
- Two initial draft workers were stopped after an exact label selector stalled. Selecting the introduction textbox by accessible role corrected the test. An exploratory 3 s wait expired during the second OCR pass. The complete rerun using the repository’s original test timeouts of `npm run test:browser -- journey.spec.ts sprint.spec.ts release.spec.ts -g "draft return|archived path|sender consent" --project=chromium --project=webkit --workers=1` passed 12/12 in 55.8 s. At 360 px both rendered file previews showed the approved sender and service while the message omitted that service. One click produced one intercepted destination and exact encoded text. No message was sent.

### Integrated verification

- `node card-workflow/run.mjs check reply` passed in 169.94 s including the mine, review, scan, export and core prerequisites.
- `npm run verify` passed all eight stages in 340.00 s with 34 unit tests and 42 browser cases. Browser reports had zero unexpected, skipped or flaky results. This included production build, type checking, lint, frozen benchmark, asset inspection and the shared-office proof. The build emitted an existing lucide-react directive warning.
- On the 12 clean held-out cards, 24/24 phones and 12/12 emails matched. Across 20 frozen images, 29/29 regions matched, 56/58 phones and 28/29 emails matched, with zero detected cross-card assignments. The blurred card still lost both phones and its email. Mixed-script name and company still missed.
- `npm run test:workspaces` passed 2/2 in 12.34 s. The developer scan started without a reload and only the diagnostics preview enabled report handling.
- Physical Safari and Android gallery entry, actual camera capture, OS contact import and native sharing remain unverified under [TF-004](../docs/todo.md#tf-004). Desktop Windows WebKit cannot establish iPhone behavior. No real contacts, live delivery or remote deployment.

## TF-004 phone test · 2026-12-31

Prepared the local working build based on `c197bb8` with TF-034 through TF-036 applied. The bundle entry was `index-D8_dI7I3.js`. Ran `npm run phone:kit` and `npm run build`. Chromium rendered ten fictional cards and three A4 pages. A local QR decode matched the Wi-Fi HTTPS preview. The page served the current build without diagnostics.

Chromium on Windows at 360 px, using a test-only certificate override, opened a simulated 1920 × 1080 camera. A separate synthetic stream fed single.png through Live scan. It captured once, released the track and recognized the expected name. After editing the name to نور Demo and adding work extension 42, the downloaded VCF preserved both. The phone must still prove import into Contacts. See the [device checklist](../README.md#https-phone-checklist).

| Device check | iPhone Safari | Android Chrome |
| --- | --- | --- |
| OS, browser version and certificate acceptance | Pending | Pending |
| Camera grant, denial, orientation and automatic capture | Pending | Pending |
| Gallery, cancel, retry, rotate and correct ten | Pending | Pending |
| Import 10, then 9 excluding card 2, then 1 | Pending | Pending |
| Verify labels, digits, Unicode, work extension 42 and email | Pending | Pending |
| Remember, reopen, edit, Forget and reload | Pending | Pending |
| Native file sharing, clipboard fallback and cancelled draft | Pending | Pending |
| Remove test imports, downloads and saved sender | Pending | Pending |

No physical phone result yet. The preview certificate is self-signed and no device trust settings were changed.

### TF-004 follow-up · Contact import friction

On the original build, even a simulated browser accepting vCards received no native share request. The new handoff test initially failed because Add to Contacts was absent. After the change, `npm run test:browser -- sprint.spec.ts -g "contact handoff|keep and scan next" --workers=1` passed 4/4 in 37.7 s. Both engines used simulated share APIs. Cancellation preserved the edit without a download. A blocked sheet on a batch of three left two selected people. The explicit fallback downloaded the identical VCF with the excluded person absent.

Checked the same Wi-Fi URL at 320 px on the updated local build. The actual file was parsed, and a separate simulated sheet check kept the review after closing the next camera. `node card-workflow/run.mjs check export` and `npm run verify` passed in 391.07 s combined. The full run included 34 unit and 46 browser cases. Physical share targets, import and the number of OS steps remain unverified. The default file path remains available when vCard sharing is unavailable.

## Product implementation · 2026-12-31

See [live inventory](../FEATURE-AUDIT.csv), [device procedure](../docs/mobile.md) and [execution ledger](../docs/product-audit/04-implementation.md). Windows, Node 24, fictional data only. Local working tree based on `c197bb8`. No phone or personal contact used. Browser interactions with a draft were intercepted. No messages sent.

**Final verification.** `npm run verify` passed all eight gates with 37 unit and 70 browser tests, zero unexpected, skipped or flaky browser results. The serial job took 570.86 s including its wait for the prior focused checks. `npm run test:workspaces` then passed 2/2 in 11.4 s. `npm run inventory` matched the 83 requirement definitions and found 16 verified P0 rows, seven partial and five present without sufficient proof. No original image or truth data changed.

The clean set matched 12/12 regions, names, companies and emails, and 24/24 normalized phones with zero observed leakage or wrong numbers. The pair matched 4/4 phones and both emails. The dense separated grid matched 20/20 phones and ten emails. Rotation, shadow and the supplied glare example each matched both phones and one email. Mixed script missed name and company. Blur missed both phones and the email. The blank image yielded one empty review candidate. Both desktop engines passed the corrected ten and nine record journeys with phone label and number assertions. None of these synthetic counts establish field accuracy on real cards.

### Installed editor · TF-004

- `npm run mobile:android` built and synced. Windows rejected the Swift package symlink in `cap add ios` with EPERM. Separate platform commands let Android sync normally. `npm run cap -w @taaruf/web -- copy ios` copied the assets. The final Android sync and iOS copy matched all 27 files in the production build byte for byte. Config checks found no remote server URL, disabled bridge logging and no Android Contacts read/write permissions.
- `npm run test:browser -- native.spec.ts --workers=1` passed four cases using injected bridge results. Tests use actual fixture pixels and the Capacitor JS bridge contract. They verify disabled invalid input, changed Unicode and digits, status after cancellation, no editor, uncertain result, confirmed save, exclusion, per-person progression and zero downloads. A mock cannot prove platform method registration or an address-book write.
- Compiled `ContactDraft.java` and `ContactEditorTest.java` directly with a portable JDK 21 using `javac -encoding utf-8`, Robolectric android-all 16-robolectric-13921718, JUnit 4.13.2 and Hamcrest Core 1.3. `org.junit.runner.JUnitCore app.taaruf.scanner.ContactEditorTest` passed 1/1. The test inspects real Android Intent fields in a JVM without launching the editor. The legacy parcelable getter produced a deprecation warning. The first JDK checksum URL returned HTML. The version-specific Microsoft checksum matched before extraction.
- No Android SDK license acceptance, Android application build, instrumentation runner, macOS build, device signing, installation, address-book lookup, Camera permission flow or actual contact import verified. Keep EXP03 open. System editors can omit fields, especially custom notes, extensions and phone types. Validate actual stored values and OS return codes before pilot entry.

### Recovery, review and sender privacy · TF-037 through TF-040

- `node card-workflow/run.mjs check export` passed five core and four export cases. The new mapper test rejects unreviewed and excluded records and inspects normalized phone, extension, URL and approved notes. `npm run typecheck`, `npm run lint` and `git diff --check` passed. Native compilation is outside those commands.
- `npm run test:browser -- continuity.spec.ts --workers=1` passed 10/10 across Chromium and WebKit. Held a decode until after cancellation, deletion and a new correction. The resulting file contained exactly one new person. Corrected a rotated scan without changing another person. Oversized dimensions, truncated PNG and simulated decoder failure were recoverable. Skipping one photo continued the next and retry restored only missing work. Parsed output matched the reordered selection. Clear dropped two failed retries.
- The first corner test stalled on an exact label query that included nested option text. Stopped those test workers, checked the accessible role and reran against the named combobox. The geometry check and both browser runs then passed. A slanted fixture retained its original photo and four positions. Crossed or collapsed geometry disabled the action. The glare heuristic passed white background, single pixel and bounded clipped spot tests before use in primary OCR.
- `approval.spec.ts` passed 10/10 in the first complete review run. Real synthetic PNG pixels produced all seven target fields plus a service. Edited NOTE round-tripped. A separate PNG left absent fields empty. Two browsers required resolving mixed-region and ambiguous phone types. A correction invalidated the confirmation. Omitted sender fields stayed out of the preview, retained profile and parsed contact. The QR test independently decoded the approved payload. A clipped highlight is a heuristic, not a guarantee of glare detection.
- In a separate Playwright probe of the same Wi-Fi production preview, both engines displayed the current build at 320 CSS pixels without horizontal overflow. All nine selection controls on a pair were at least 44 × 44 CSS pixels. The warning shortcut focused the number checks at 320 × 455. Screenshots used fictional cards. A resized viewport cannot establish actual mobile keyboard or accessibility-service behavior.
- The first full run exposed a stale assertion for a confidence percentage. The replacement checks the exact underlying score of 91/100, the action cue, absence of a percent claim and cue removal after correction. The next run passed the frozen set but stopped during the ten-person flow. A trace showed that the driver rewrote a correct office-first pair in mobile-first order without changing labels. The approval guard correctly blocked the mismatched type on card 5. Stopped the stale workers. The updated driver matches normalized numbers, corrects only unmatched values, checks the displayed labels and parses the types of every telephone on both exports. The revised Chromium journey passed individually. No fixture or accuracy threshold changed.

### Isolated studies

`npm run test:labs` passed six of six in 39.7 s across both engines against the built app and a separate loopback-only experiment. No experiment is imported by the product.

- J4 used three independent PNGs with a shared landline. With zero, complete and 45% masking of a mobile digit, both engines recovered the clean and partly masked numbers, missed the fully masked mobile, blocked confirmation of that affected record and produced zero valid wrong numbers across the three cases. The approved parsed output contained exactly one person with two correct numbers. Shared landlines produced zero duplicate warnings. The tiny set does not estimate general recall or simulate all plausible wrong digits.
- The J6 study rejected a guessed reference, unapproved model and guest withdrawal. Standard and engineering previews differed by the selected specification. One exported contact retained its product context. A second client could not re-export after host withdrawal or simulated expiry. Existing downloads survived. Two then ten sequential guest contexts took 479 and 2,193 ms in Chromium and 1,151 and 5,270 ms in WebKit in one run. These are automated loopback costs, with no people, distribution or real network. See [experiment limits](../docs/product-audit/04-implementation.md#isolated-feasibility-experiment).

## Method and reproducibility

- The generator in `tests/fixtures.mjs` uses seed 17091, synthetic contacts and example.org. Development uses layout 3. Layouts 0, 1 and 2 each have four distinct clean held-out cards. The images and separate manifest were fixed before OCR work. No held-out tuning. Run the tests against the checked-in bytes. Regenerating on another machine can change fonts and rasterization.
- `tests/quality.spec.ts` verifies file hashes and reads the visible fields and normalized crop boxes. The app receives images alone. The scorer assigns the highest-overlap unused region at intersection over union ≥0.5. Missing records remain in denominators. Phones must match exactly after international normalization. Each match consumes a reference phone. Email uses exact string equality. Leakage counts fields equal to another source card’s unique phone, email, name or company within the photo. Shared names and OCR errors can hide leakage. See `output/results.json` for per-image results from the most recent run.
- In the ten-card journey, Chromium and WebKit at 360 px reviewed a pair plus eight singles, edited a Unicode label and downloaded all ten. An independent parser checked boundaries, names, and both numbers per contact, then a second download excluded one entry. The test creates a sender, checks exact text and recipient for one intercepted draft, returns to the selection, clears cards, reloads and forgets the sender. External requests were blocked. No draft was delivered.
- Results cannot estimate performance on real business cards or certify OS import behavior. Native camera, Urdu rendering, Contacts, share sheets, WhatsApp and the human pilot remain unverified. See the [checklists](../README.md).
