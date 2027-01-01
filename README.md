# Taaruf

**Testing on two phones?** Follow the [iPhone and Android checklist](docs/partner-testing.md) for setup, fictional cards, transfers in both directions and a short results form.

Photograph visiting cards and check each crop. In the [installed Android app](docs/mobile.md), tap **Add to Contacts** and save in the system editor. Browser users can export selected contacts as UTF-8 vCard 3.0. Start with **Collect cards**. No account or sender profile is required. For a personal introduction, use **My card**. **Share back** opens one reviewed recipient at a time. Only the explicit draft action passes the number and text to WhatsApp. A contact file is a separate share.

To reuse a contact, open **My card → Import contact** and choose one UTF-8 vCard 3.0 or 4.0 file (up to 256 KiB). Check the name, choose the optional fields to share and confirm. The app reads only the file you select. Notes and photos stay out. You can also scan your own card or enter the details manually.

## Working on Taaruf

| If you want to… | Start here |
| --- | --- |
| Run the app for the first time | [Local setup](#local-setup) |
| Trace a scan from photo to contact file | [Architecture and data boundaries](docs/architecture.md) |
| Pick up an open problem | [Prioritized backlog](docs/todo.md) |
| Claim work, test a change or hand it off | [Contributor workflow](docs/task.md) |
| Check which scenarios have actually passed | [Test evidence](card-workflow/EVIDENCE.md) |

## Repository layout

The repository uses npm workspaces with a single [lockfile](package-lock.json). Run setup and verification from the repository root. After pulling the workspace migration, run `npm ci` again to link the five local packages.

| Workspace | Responsibility |
| --- | --- |
| [apps/web](apps/web) | React screens, scan queue, navigation and the Vite web build |
| [apps/api](apps/api) | Optional local diagnostics receiver for phone debugging and automated tests |
| [packages/ocr](packages/ocr) | Image preparation, OCR workers, layout analysis and model asset copying |
| [packages/shared](packages/shared) | Contact types, validation, diagnostic data, profiles, exports and replies |
| [packages/ui](packages/ui) | Reusable React field editor and card artwork |

The [models](models), [tests](tests), [engineering checks](card-workflow) and [team docs](docs) are shared across workspaces. The browser runs OCR locally. Production hosting needs only `apps/web/dist/`.

## Scan and save

The [product specification](PRODUCT-DESIGN.md), [live inventory](FEATURE-AUDIT.csv) and [implementation checkpoint](card-workflow/PROGRESS.md) supersede the initial audit for current implementation status. The browser works without installing anything. The [installed Android and iOS projects](docs/mobile.md) add a local, user-confirmed contact editor. Opening the web preview by QR still uses the browser.

In the installed app choose **Add to Contacts**, check the system editor and confirm there. Each successful result removes that person from the active selection to avoid adding them twice. If the editor does not report the outcome, check the address book before retrying. The app cannot search for existing contacts.

During a batch, **Skip this photo** continues with the next one. **Retry photo** retries the failed or skipped work from this session. **Dismiss** releases that retry. **Cancel** stops the batch. In **Original & crop**, choose **Correct perspective** and position each corner before reading a slanted card. A flagged number requires checking against the photo, editing or removal. You can still skip that card and save the others.

In **My card**, use **Choose what to share** before confirming. Mobile and other numbers from a photo start unchecked. Hidden details are discarded on confirmation. Any earlier copies shared outside the app remain with their recipients.

## Scan and download

Choose **Business card** or **Staff ID badge** before scanning. On localhost or trusted HTTPS, tap **Live scan** and allow the camera. Hold a single card steady inside the frame until it captures. Turn off **Auto-capture** to use the shutter manually. If the camera is unavailable or you are using a plain HTTP Wi-Fi link, select **Take photo** or **Choose photos**. For a staff badge, hold one badge upright. Badge mode keeps the entire frame, reads an employee number beside or below its label, and puts the name and title first. The employee number is only for review. The app leaves its value out of contact files, profiles and reports. An optional diagnostic report can indicate whether a number was found.

Check the crop and edit fields in place. To fix a missing name, title, company or employee number, open **Text from photo**, select a field and tap the printed line. Name is the default. The edit applies immediately. Use **Undo** before making another change to restore the previous value. When you have another card, choose **Keep & scan next**. This confirms the reviewed card for the current batch and opens the camera without creating a file. **Confirm card** moves through an existing batch or returns to the list. You can also choose **Scan another** from the list. Keep the tab open until you finish.

For one reviewed card or the selected batch, **Add to Contacts** opens the system share sheet on browsers that support sharing vCards. Choose Contacts if it appears. Cancelling leaves the review in place. **Download .vcf** is available separately. Where file sharing is unavailable, choose **Download contacts**. Open `contacts.vcf` in Contacts and confirm the import. The app cannot verify whether the phone saved anything.

If a crop looks blurred, retake it in good light and tap the text to focus. A number under an unfamiliar label can appear in **Additional fields**. When its format fits the selected country, compare it with the photo and choose **Use as phone** only if it is a phone number. This moves the original digits into a phone field. Verify its type before downloading.

A **Check** percentage shows a weak OCR reading for that value. Compare the field with the photo even when no warning appears. The score describes text recognition and cannot validate the field assignment.

For two-sided cards, scan the front, make corrections and tap **Add back**. Fill the photo with the other side. Review the two images and pick a side for conflicting values before **Combine sides**. You can switch between the images and download one contact. **Remove back** restores the front as it was before combining, including edits made before the merge.

To share your own details, confirm **My card** and tap **Show QR code**. Anyone who scans the code can read the contact, including notes you approved. **Hide QR code** removes it from the screen. **Save QR image** creates a separate PNG. Use **Download contacts** for a large contact.

### Fields discovered on the card

The review form keeps printed labels, including unfamiliar ones, in **Additional fields**. The reader pairs text separated by punctuation and uses the positions of neighboring lines and columns. When text is ambiguous, PaddleOCR can call a local MiniLM model for suggestions about job titles, organizations, places and headings. Printed labels are open-ended. Classification of unlabeled lines is approximate. Check suggested pairs against the image. You can edit both the label and the value, remove a field or use **Add field**. For a missing detail choose **Text from photo** → **New field** and tap the line.

Custom fields start unchecked. Select **Include in contact notes** to put a label and value in the downloaded vCard note. Other apps may display this as free text. With **My card**, only fields marked **Include on my card** appear in the introduction, exported notes or optional remembered profile. Treat any ID, access code or medical information as private. The separate employee-number box stays review-only. Diagnostic reports omit all custom labels and values.

## Local setup

Use Node 24 and npm. On Windows PowerShell use `npm.cmd` and `npx.cmd` if script execution is restricted.

```sh
npm ci
npx playwright install chromium webkit
npm run dev
```

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

After building, `npm run test:workspaces` checks the first scan on a cold development server and verifies that only the diagnostic preview accepts reports. This separate Chromium check uses local ports 4305–4307.

`npm run test:browser` starts an isolated test preview of the existing build. `node card-workflow/run.mjs verify` builds and runs all gates including real OCR, the ten-card download, privacy checks and intercepted drafts. For a subset run `node card-workflow/run.mjs check scan`. See [measurements](card-workflow/EVIDENCE.md) and [progress](card-workflow/PROGRESS.md). Test reports and screenshots go to `output/`.

For a phone preview on trusted Wi-Fi, run `npm run build` and then `npm run preview -- --host <laptop-Wi-Fi-IPv4> --port 4173` with the local address from `ipconfig`. Open the printed network link on the phone. Devices on the same network may reach the preview. Keep the laptop awake and press Ctrl+C in the server terminal to stop it. Plain HTTP can limit clipboard and file sharing.

## Optional phone diagnostics

Run `npm run diagnose -- --host <laptop-Wi-Fi-IPv4>` after building. On the same trusted network open `http://<laptop-Wi-Fi-IPv4>:4174/diagnostics`. Start with one photo and automatic cropping. Compare the outlined photo with the image the reader received. Inspect the text and extracted fields locally. Pick the issue and tap **Send report to laptop**. To isolate cropping problems, repeat the same photo with **Scan whole photo** enabled.

Only the diagnostic preview and automated test server accept reports. Each report carries an issue category, processing stage, image dimensions, crop boxes, rotation, timing, confidence, text line geometry, digit counts and field presence. Version 2 adds an optional affected field category for text and field errors, an employee-number presence flag, the extra field count (capped at 100) and whether any extra value contains digits. These describe the original scan. They cannot identify the number or prove it was placed in a particular extra field. No filenames, photo pixels, custom labels, contact values or raw OCR text go in the report. The receiver rejects older formats. Rebuild, restart the preview and reload the phone before retesting. HTTP traffic is unencrypted. The preview keeps at most 12 reports in laptop memory for one hour or until the server stops. Clearing a phone scan removes the local copy and leaves an already sent report until expiry.

Read reports on the serving laptop in PowerShell, substituting its address. Match the receipt code to `id`. Each box is left, top, width, height in thousandths of the photo. Each line is left, top, right, bottom in OCR input pixels, followed by confidence and digit count. The list is capped at 32 lines.

```powershell
Invoke-RestMethod -NoProxy -Uri 'http://<laptop-Wi-Fi-IPv4>:4174/__scan-report' -Headers @{'x-taaruf-read'='local'} | ConvertTo-Json -Depth 6
```

## Static hosting

Serve the complete `apps/web/dist/` folder at an HTTPS directory URL ending in a slash. Keep `ocr/` and `assets/` beside the HTML. Serve worker JavaScript as JavaScript and the already compressed training file as binary data. Allow same-origin workers and WebAssembly. No backend, external font host, OCR provider or keys are needed. Vite bundles PP-OCRv6 Tiny and ONNX Runtime Web. Serve .mjs as JavaScript, .wasm as application/wasm and .tar unchanged. Allow about 42 MB uncompressed for a cold scan including the worker, runtime and models. On ambiguous text, the language model and tokenizer add approximately 24 MB on first use. Serve the .onnx file as binary data and the tokenizer files as JSON. A local English Tesseract.js worker is the fallback if PaddleOCR fails or a scan needs a second reading. Both engines process images locally. Device and browser caching affect subsequent loads.

Run `node tests/compare.mjs` after building to repeat the separate, synthetic engine comparison. It downloads additional model files from Paddle's model host if missing and checks their hashes. No phone images are used. This command is separate from the app and release checks.

## Practical limits

- Place cards flat on a contrasting surface with space between them. If one card gets cut off, choose **Scan whole photo** and fill the frame with that card. Leave it unchecked for multiple cards in one shot. English OCR only. Unicode edits are preserved. Check the count against the original, zoom into digits, adjust the country for local numbers and split, rotate or retry poor crops. Warnings are heuristics. Blur, perspective, shadows, artistic layouts and other scripts can produce plausible errors.
- Use JPEG or PNG. Convert HEIC first. Limits are 14 MiB, 20 megapixels and 8,500 pixels on either axis per photo, 12 photos and 80 MB per selection, 24 candidates per session. The app resizes photos, processes one crop at a time and keeps edits in memory. Clearing or reloading loses guest work. Only confirmed sender fields with opt-in persist in this browser. Forget removes them. Downloads and copied text remain under device control.
- Downloading creates a file. Open it in Contacts and check import. Try individual files if batch import fails. Phone labels, extension handling and Unicode display can vary by importer. A valid mobile format cannot establish WhatsApp membership.

## HTTPS phone checklist

Run `npm run phone:kit` from the root and open `output/phone-kit.html`. Print three A4 pages at 100%. Cut out the ten fictional cards on page one. Keep the answer key and pilot worksheet with the facilitator. Record the commit, OS and browser versions on the second page. Use pass, fail or blocked per step. Record sanitized findings in [evidence](card-workflow/EVIDENCE.md).

The [Android test record](card-workflow/EVIDENCE.md#android-and-p0-follow-up) covers the installed app on an Android 16 emulator. Physical browser imports remain separate. All native checks below are **unverified** for both iPhone Safari and Android Chrome. Use an isolated device contact book and fictional printed cards. Do not send messages.

1. On first visit test camera permission, denial, portrait EXIF, gallery multi-select and low-memory cancellation. Capture ten cards across several photos. Verify each boundary, rotate and retry one crop, correct one digit and an Urdu name.
2. Open the batch file in Contacts. Count records and compare names, scripts, digits, labels and extensions. Repeat with one deselection and an individual file.
3. Create, edit and forget a sender. Check native file sharing and clipboard fallback. Verify one draft handoff using an isolated test destination, cancel before sending, then return and check edits. Clear cards and remove test imports and downloads.

## Five-person pilot

Pending recruitment. Give each participant the same ten printed synthetic cards in both conditions on their own phone. P1, P3 and P5 type first. P2 and P4 use Taaruf first. Reset the contact book and shuffle the cards between runs. Give the same goal without coaching. Start timing at first touch and stop when all ten correctly imported contacts are independently checked. Record unfinished runs at 15 minutes as incomplete.

For each run log participant code, device, order, method, seconds to correct import, wrong digits at first check, corrections made, missed cards and unaided completion. Compare paired times for successful runs and report all errors and incomplete runs. No participants or timings have been recorded.
