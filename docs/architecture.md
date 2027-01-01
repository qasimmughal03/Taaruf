# Taaruf architecture

[Run locally](../README.md#local-setup) · [Claim work](task.md) · [Open problems](todo.md) · [Measurements](../card-workflow/EVIDENCE.md)

Taaruf uses a static React and TypeScript app. Android and iOS bundle that same build through [Capacitor](mobile.md). Browser sessions load the application and model files from the host. Installed apps carry the assets locally. Android packaging expands the backup OCR language file. The app passes that packaging choice to the reader without introducing a native dependency into the OCR workspace. The browser reads the photo, proposes fields and builds the contact file. The user reviews each person before export or sharing. There is no account service or shared contact store.

Only an explicit user action opens the system editor or a share sheet. The [shared projection](../packages/shared/src/export.ts) validates selection and review, normalizes phone numbers and explicitly selects output fields. The contact editor receives no candidate ID, image, OCR dump, unchecked details or employee number. The native plugin does not query contacts. The editor and its destination account control the final save and any account sync. A browser share returning successfully does not imply import.

A scan uses one active reader. Skipping closes that reader and resumes the queue with a fresh controller. Up to 12 skipped or failed jobs can retain up to 80 MB of input files or remaining crop photos in memory until retry, dismissal, clearing or page exit. A full queue leaves existing retries intact and prompts for reselection. A recoverable allocation failure during preparation gets one smaller decode attempt. A failed single-card retake preserves the previous card. Each scanner maintains its own queue. Android's app-specific camera JPEGs and temporary outbound vCards have separate [cleanup rules](mobile.md#temporary-files-and-cancellation). The local plugin manages those files on capture, sharing and startup. Manual perspective correction uses normalized corners of the original image and an inverse projective map in [perspective.ts](../packages/ocr/src/perspective.ts). The photo stays available for framing and retries.

## Workspace boundaries

The root [package.json](../package.json) orchestrates npm workspaces. Each workspace is private and consumes TypeScript source through explicit package exports. Vite builds the browser app and its workers. Node 24 loads the diagnostic plugin and the comparison tools. Shared packages need no separate compilation step.

| Workspace | Consumes | Owns |
| --- | --- | --- |
| [@taaruf/web](../apps/web/package.json) | UI, OCR and shared packages | Screens, React state, styling, scanner orchestration and browser entry point |
| [@taaruf/api](../apps/api/package.json) | Shared report definitions | Preview middleware, validation and temporary report storage |
| [@taaruf/ocr](../packages/ocr/package.json) | Shared contracts | Browser recognition and image processing. The separate [assets entry](../packages/ocr/src/assets.ts) runs only in Node. |
| [@taaruf/ui](../packages/ui/package.json) | Shared fields and React | Reusable editor and artwork |
| [@taaruf/shared](../packages/shared/package.json) | No other workspace | Contact rules, report shape, serialization, opt-in profile utilities and reply formatting |

The [web configuration](../apps/web/vite.config.ts) imports the API plugin as a development dependency and enables it in diagnostic and test previews. Browser code never imports the plugin. The diagnostic command serves the built web app with this middleware on the same origin. No separate production API deployment or database is needed.

## Follow one scan

```mermaid
flowchart TD
  A["Camera or gallery"] --> B["Validate, resize and find card regions"]
  B --> C["Crop one region and choose orientation"]
  C --> D["PaddleOCR in a browser worker"]
  C --> E["Local Tesseract fallback"]
  D --> F["Text lines, boxes and scores"]
  E --> F
  F --> G["Pair labels and values and parse contact fields"]
  G -->|"Ambiguous PaddleOCR text"| H["MiniLM suggestions in the worker"]
  H -->|"Reinterpret the original lines"| G
  G --> I["Editable candidate with source photo"]
  I -->|"Crop, split or retry"| C
  I -->|"Confirm"| J["Reviewed card"]
  J --> K["Selected vCard download"]
  J --> L["One mobile recipient and a draft preview"]
  M["Confirmed My card"] --> L
  L -->|"Explicit user action"| N["Open WhatsApp draft"]
  I -.->|"Diagnostic preview and explicit tap"| O["Redacted measurements on the laptop"]
```

The MiniLM step runs at most once per PaddleOCR reading. The arrows describe the runtime. The [dependency graph](../card-workflow/graph.json) orders engineering checks separately.

## Where to make a change

| Symptom or change | Start here | Check next |
| --- | --- | --- |
| Wrong card count, orientation or clipped digits | [photos.ts](../packages/ocr/src/photos.ts) | [Source.tsx](../apps/web/src/Source.tsx) for crop, split and rotate controls |
| Cancellation, missing edits, slow retries | [useScanner.ts](../apps/web/src/useScanner.ts) | [ocr.ts](../packages/ocr/src/ocr.ts) for worker selection and scoring |
| Printed letters or digits were read incorrectly | [paddle.ts](../packages/ocr/src/paddle.ts) and [paddle.worker.ts](../packages/ocr/src/paddle.worker.ts) | [Model assets](../models/README.md) and [Vite asset copy](../apps/web/vite.config.ts) |
| Readable text went into the wrong field | [layout.ts](../packages/ocr/src/layout.ts) | [discover.ts](../packages/ocr/src/discover.ts) for pairing, [semantics.ts](../packages/ocr/src/semantics.ts) for text similarity and [domain.ts](../packages/shared/src/domain.ts) for standard fields |
| Correcting or selecting a card is awkward | [Collect.tsx](../apps/web/src/Collect.tsx) and [Fields.tsx](../packages/ui/src/Fields.tsx) | [App.tsx](../apps/web/src/App.tsx) and [style.css](../apps/web/src/style.css) |
| Export format, validation or duplicates | [export.ts](../packages/shared/src/export.ts) and [domain.ts](../packages/shared/src/domain.ts) | [Independent parsing tests](../tests/export.test.ts) |
| My card, consent or a WhatsApp draft | [Mine.tsx](../apps/web/src/Mine.tsx) and [profile.ts](../packages/shared/src/profile.ts) | [App.tsx](../apps/web/src/App.tsx) owns the temporary draft. [ReplyForm.tsx](../apps/web/src/ReplyForm.tsx) and [reply.ts](../packages/shared/src/reply.ts) preview and address it. |
| Missing or rejected diagnostic report | [ScanReport.tsx](../apps/web/src/ScanReport.tsx) | [Report builder](../packages/shared/src/diagnostics.ts) and [preview validator](../apps/api/src/diagnostic-preview.ts) |

## Contracts to preserve

### Images and workers

- [App.tsx](../apps/web/src/App.tsx) holds separate scanners for Collect cards and My card. Each scanner owns its queue, current selection, edits and cancellation signal. A batch processes one crop at a time.
- A region uses normalized top-left coordinates and dimensions within the resized original. OCR line boxes use pixels relative to the rotated crop. A full-frame region can mean that detection could not isolate the card. Preserve the original for manual recovery.
- PaddleOCR uses PP-OCRv6 Tiny, OpenCV and ONNX Runtime Web. The page decodes the crop and transfers pixels to a worker. This avoids a dependency on worker canvas support in WebKit. Tesseract.js supplies an English backup. Both feed the same layout reader.
- PaddleOCR samples contrast transitions before handing pixels to the worker. A soft crop shows a retake hint. Only the user can move an unassigned number into a phone field. Unknown labels, ID-like values and low-confidence guesses require review.
- The review score for a scan is separate from OCR confidence. A high mean line score cannot prove that a word, digit or field assignment is correct. Never infer a missing digit from a plausible phone format.

- In a dense photograph [photos.ts](../packages/ocr/src/photos.ts) can propose a vertical split inside an unusually wide region when four or more similar neighbors establish scale, both halves contain ink and there is a clear gutter near the middle. Both regions retain an in-memory `suggestedSplit` flag for manual review. This cannot recover covered text.

### Camera, review and sharing

- [LiveCamera](../apps/web/src/LiveCamera.tsx) requests video only after user interaction. [Frame guidance](../packages/ocr/src/photos.ts) samples a small preview and requires a single steady, sharp region for auto-capture. Manual capture bypasses the guidance. Closing the dialog, hiding the page or taking a photo releases the stream. The resulting JPEG enters the existing scan queue.
- [Layout analysis](../packages/ocr/src/layout.ts) checks neighboring fragments for geometric proximity and valid phone or email formats. Raw OCR remains available. [Fields](../packages/ui/src/Fields.tsx) shows the weakest matching line score below 85, or below 95 for phone and employee numbers. Values without a matching reading have no score.
- [TwoSides](../apps/web/src/TwoSides.tsx) holds a second scan for approval. [combineSides](../packages/shared/src/sides.ts) preserves a front snapshot, deduplicates numbers with their extensions and invalidates review. Only the single merged candidate can be exported. Diagnostic reports cover the original front.
- [ImportContact](../apps/web/src/ImportContact.tsx) reads a single user-selected file locally. [readContact](../packages/shared/src/import.ts) uses a lazy-loaded ical.js parser for UTF-8 vCard 3.0/4.0, limited to 256 KiB and 24 phone entries. It projects a name, organization, title, phones and first email, website and postal address into the editor. No notes, photos, remote lookups or contact list. Optional fields start unchecked. Confirmation discards excluded data. Remembering the result requires separate consent.
- [reviewedContact](../packages/shared/src/export.ts) keeps the number and extension separate for native editors. For portable vCards the TEL value contains only the base number. An optional X-TAARUF-EXT parameter supports round trips and labeled extension text in NOTE supports readers that drop custom parameters. Embedding extension text inside TEL produced a different dialable number on Android.
- [CardQR](../apps/web/src/CardQR.tsx) renders the confirmed sender through the shared vCard serializer. The lazy-loaded encoder produces a local PNG. Above 1,400 UTF-8 bytes the screen offers the existing contact download instead.

### Field ownership and consent

| Data | Lifetime and allowed destinations |
| --- | --- |
| Source blobs, raw OCR and line text | In the current browser session for review. Keep them out of logs, reported metrics and sender storage. |
| Candidate | Holds original and editable fields, source, selection and review flags. Edits invalidate confirmation. Keep adjacent cards isolated. |
| Standard fields | [Fields](../packages/shared/src/domain.ts) drives validation, profile editing and vCard export. Pakistan is the editable default for local numbers. Extensions stay separate. |
| Employee number | Dedicated review-only value outside shared fields. Never add it automatically to notes, phone numbers or profiles. |
| Additional fields | Printed labels can be arbitrary. MiniLM ranks broad meanings for ambiguous text. Suggested pairs remain editable. Include only explicitly checked details in vCard notes or My card output. |
| Sender profile | Confirm commits the Remember choice. Cancel leaves the prior choice intact. Forget removes the sender key independently of the editor and reports storage failures. A downloaded file is under the device owner's control. |
| Reply draft | One edited message and selected mobile stay in memory for the reviewed card ID across navigation. An untouched introduction follows My card. Changing recipients, invalidating review, removing the sender or clearing the batch discards stale text. Message edits leave the separate confirmed contact file unchanged. |
| WhatsApp | Only a reviewed mobile recipient can be selected. Show the exact text and number before the user opens one draft. A file share is a separate action. |

### Runtime boundaries

The production build is the entire `apps/web/dist/` directory. [vite.config.ts](../apps/web/vite.config.ts) copies local model files into generated `apps/web/public/ocr/`. Change the source assets and matching digest checks together. The [model comparison](../tests/compare.mjs) may download extra test models. Normal scanning uses same-origin assets.

The optional [diagnostic preview](../README.md#optional-phone-diagnostics) runs on port 4174. It accepts only an explicit report from the diagnostic page. The server checks a fixed schema, keeps up to 12 reports in memory for one hour and restricts reads to the serving laptop. HTTP on a trusted LAN is unencrypted. The normal preview on port 4173 has no receiver. Restarting the diagnostic server clears its reports.

## Trace a reported failure

1. Check whether the crop includes every edge and is upright. Compare the original and the OCR input on the device.
2. Compare the visible text on the card with **Recognized text and fields on this phone**. A miss here points to image quality or recognition.
3. If the text is correct, check label pairing, field assignment and which optional fields were selected. If the form is correct, compare an independently parsed download.
4. Reproduce the shape of the failure with fictional text. Version 2 exposes geometry, an optional field category, original field-presence flags, a bounded additional-field count and a numeric-detail flag. Older formats fail validation. It cannot verify spellings, the employee number, company logo text or custom values. Keep observations separate from hypotheses.
