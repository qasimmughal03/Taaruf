# Taaruf architecture

[Run locally](README.md#local-setup) · [Claim work](task.md) · [Open problems](todo.md) · [Measurements](card-workflow/EVIDENCE.md)

Taaruf is a static React and TypeScript app. The phone downloads the application and model files from the host. The browser reads the photo, proposes fields and builds the contact file. The user reviews each person before export or sharing. There is no account service or shared contact store.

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

The MiniLM step runs at most once per PaddleOCR reading. The arrows describe the runtime. The [dependency graph](card-workflow/graph.json) orders engineering checks separately.

## Where to make a change

| Symptom or change | Start here | Check next |
| --- | --- | --- |
| Wrong card count, orientation or clipped digits | [photos.ts](src/photos.ts) | [Source.tsx](src/Source.tsx) for crop, split and rotate controls |
| Cancellation, missing edits, slow retries | [useScanner.ts](src/useScanner.ts) | [ocr.ts](src/ocr.ts) for worker selection and scoring |
| Printed letters or digits were read incorrectly | [paddle.ts](src/paddle.ts) and [paddle.worker.ts](src/paddle.worker.ts) | [Model assets](models/README.md) and [Vite asset copy](vite.config.ts) |
| Readable text went into the wrong field | [layout.ts](src/layout.ts) | [discover.ts](src/discover.ts) for pairing, [semantics.ts](src/semantics.ts) for text similarity and [domain.ts](src/domain.ts) for standard fields |
| Correcting or selecting a card is awkward | [Collect.tsx](src/Collect.tsx) and [Fields.tsx](src/Fields.tsx) | [App.tsx](src/App.tsx) and [style.css](src/style.css) |
| Export format, validation or duplicates | [export.ts](src/export.ts) and [domain.ts](src/domain.ts) | [Independent parsing tests](tests/export.test.ts) |
| My card, consent or a WhatsApp draft | [Mine.tsx](src/Mine.tsx) and [profile.ts](src/profile.ts) | [ReplyForm.tsx](src/ReplyForm.tsx) and [reply.ts](src/reply.ts) |
| Missing or rejected diagnostic report | [ScanReport.tsx](src/ScanReport.tsx) | [Report builder](src/diagnostics.ts) and [preview validator](diagnostic-preview.ts) |

## Contracts to preserve

### Images and workers

- [App.tsx](src/App.tsx) holds separate scanners for Collect cards and My card. Each scanner owns its queue, current selection, edits and cancellation signal. A batch processes one crop at a time.
- A region uses normalized top-left coordinates and dimensions within the resized original. OCR line boxes use pixels relative to the rotated crop. A full-frame region can mean that detection could not isolate the card. Preserve the original for manual recovery.
- PaddleOCR uses PP-OCRv6 Tiny, OpenCV and ONNX Runtime Web. The page decodes the crop and transfers pixels to a worker. This avoids a dependency on worker canvas support in WebKit. Tesseract.js supplies an English backup. Both feed the same layout reader.
- The review score for a scan is separate from OCR confidence. A high mean line score cannot prove that a word, digit or field assignment is correct. Never infer a missing digit from a plausible phone format.

### Field ownership and consent

| Data | Lifetime and allowed destinations |
| --- | --- |
| Source blobs, raw OCR and line text | In the current browser session for review. Keep them out of logs, reported metrics and sender storage. |
| Candidate | Holds original and editable fields, source, selection and review flags. Edits invalidate confirmation. Keep adjacent cards isolated. |
| Standard fields | [Fields](src/domain.ts) drives validation, profile editing and vCard export. Pakistan is the editable default for local numbers. Extensions stay separate. |
| Employee number | Dedicated review-only value outside shared fields. Never add it automatically to notes, phone numbers or profiles. |
| Additional fields | Printed labels can be arbitrary. MiniLM ranks broad meanings for ambiguous text. Suggested pairs remain editable. Include only explicitly checked details in vCard notes or My card output. |
| Sender profile | Confirmed sender fields persist in browser storage only after opt-in. Forget removes the saved profile. A downloaded file is under the device owner's control. |
| WhatsApp | Only a reviewed mobile recipient can be selected. Show the exact text and number before the user opens one draft. A file share is a separate action. |

### Runtime boundaries

The production build is the entire `dist/` directory. [vite.config.ts](vite.config.ts) copies local model files into generated `public/ocr/`. Change the source assets and matching digest checks together. The [model comparison](tests/compare.mjs) may download extra test models. Normal scanning uses same-origin assets.

The optional [diagnostic preview](README.md#optional-phone-diagnostics) runs on port 4174. It accepts only an explicit report from the diagnostic page. The server checks a fixed schema, keeps up to 12 reports in memory for one hour and restricts reads to the serving laptop. HTTP on a trusted LAN is unencrypted. The normal preview on port 4173 has no receiver. Restarting the diagnostic server clears its reports.

## Trace a reported failure

1. Check whether the crop includes every edge and is upright. Compare the original and the OCR input on the device.
2. Compare the visible text on the card with **Recognized text and fields on this phone**. A miss here points to image quality or recognition.
3. If the text is correct, check label pairing, field assignment and which optional fields were selected. If the form is correct, compare an independently parsed download.
4. Reproduce the shape of the failure with fictional text. A report exposes geometry and a few field-presence flags. It cannot verify spellings, the employee number, company logo text or custom values. Keep observations separate from hypotheses.
