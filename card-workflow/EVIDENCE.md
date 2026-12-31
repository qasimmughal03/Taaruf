# Synthetic acceptance record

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

## Method and reproducibility

- The generator in `tests/fixtures.mjs` uses seed 17091, synthetic contacts and example.org. Development uses layout 3. Layouts 0, 1 and 2 each have four distinct clean held-out cards. The images and separate manifest were fixed before OCR work. No held-out tuning. Run the tests against the checked-in bytes. Regenerating on another machine can change fonts and rasterization.
- `tests/quality.spec.ts` verifies file hashes and reads the visible fields and normalized crop boxes. The app receives images alone. The scorer assigns the highest-overlap unused region at intersection over union ≥0.5. Missing records remain in denominators. Phones must match exactly after international normalization. Each match consumes a reference phone. Email uses exact string equality. Leakage counts fields equal to another source card’s unique phone, email, name or company within the photo. Shared names and OCR errors can hide leakage. See `output/results.json` for per-image results from the most recent run.
- In the ten-card journey, Chromium and WebKit at 360 px reviewed a pair plus eight singles, edited a Unicode label and downloaded all ten. An independent parser checked boundaries, names, and both numbers per contact, then a second download excluded one entry. The test creates a sender, checks exact text and recipient for one intercepted draft, returns to the selection, clears cards, reloads and forgets the sender. External requests were blocked. No draft was delivered.
- Results cannot estimate performance on real business cards or certify OS import behavior. Native camera, Urdu rendering, Contacts, share sheets, WhatsApp and the human pilot remain unverified. See the [checklists](../README.md).
