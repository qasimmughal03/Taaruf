# Business introductions | Product design and gap audit

Version 1.0 · Pakistan-first mobile web · Product specification for an existing implementation

**First Codex run** — Read this document, inspect the current checkout including Claude’s changes, and execute section 7. Produce an evidence-based audit and ordered plan. Write only the audit deliverables. Do not implement features, install a workflow, rewrite existing product documents or change application code in this pass.

## 1. Product decision

A professional leaves a meeting with ten visiting cards. He wants to put the right people in his phone, find them later and send his own introduction to one of them. He has no reason to recruit the other nine, create an account or maintain another address book.

**First release promise** — Photograph the cards, verify the details, download the selected contacts and optionally share your own details back. The first user must benefit even if nobody else knows the service exists.

**Longer-term ambition** — Make a useful business introduction as easy to receive as a paper card. It can carry a product, a specific document and a next action. The recipient decides whether to keep, save, reply or forward it. A single gesture is an aspiration for prepared participants. Count setup, permissions, review, delivery and OS prompts when measuring friction.

### People and competing needs

| Person | Desired outcome | Failure that matters |
|---|---|---|
| Collector with ten cards | Accurate phone contacts before leaving the office | A plausible wrong number, missing person or repeated typing |
| Representative | Give a relevant, professional introduction | Recipient must register or sees private details |
| First-time recipient | Keep useful information without making a commitment | Forced exchange, app install or unwanted follow-up |
| Host or exhibitor, later | Share appropriate information once | Attendee list or documents reach unintended recipients |
| Company administrator, deferred | Keep approved business information current | An old contact is treated as current or a private relationship is exposed |

### Scope and precedence

This document defines product intent. The repository determines implementation status. CODEX-WORKFLOW.md, if present, describes engineering practice. Earlier build kits, roadmap checkmarks and demo screens are leads to investigate. Preserve Claude’s working choices. Record conflicts with newer product decisions explicitly. Do not infer that an undocumented feature should be deleted.

| Tier | Decision |
|---|---|
| P0 | Required for the first real-user pilot. Fix failures in these journeys first. |
| P1 | Next candidates once the pilot identifies friction. Sequence by evidence. |
| P2 | Wider use cases to validate before committing engineering time. |
| R | Research hypothesis. A feasibility experiment can reject it. |
| D | Deliberately deferred. Preserve evidence of existing work without scheduling expansion. |

The five innovations are product bets, not claims of market uniqueness. Each has a reason to stop.

| Bet | First useful behavior | Evidence that would weaken it |
|---|---|---|
| I1 Relevant introductions | A supplier shares the right specification with an engineer | Recipients prefer one generic profile or repeatedly receive the wrong variant |
| I2 Product-linked introduction | A buyer finds a product and its representative together | Existing product pages answer the same question equally well |
| I3 Portable introduction | A recipient keeps and forwards essential details in an existing channel | Recipients cannot find the introduction later or must join the service |
| I4 Group exchange | A host distributes several approved contacts together | Host preparation costs more time than individual exchange |
| I5 Paper-to-digital conversion | One person converts a stack and can reply | Correction and import take as long as typing or cause more wrong contacts |

## 2. Experience design

### First visit and navigation

Open directly on **Collect cards**. Give Take photo and Choose photos priority. Keep My card secondary. Show Share back only when meaningful, without interrupting export. No onboarding carousel, signup wall or empty dashboard. Equivalent existing navigation passes if it produces the same outcome.

| State | Main action | Recovery and completion |
|---|---|---|
| Empty | Take photo or choose images | Explain processing location accurately. Offer file selection if camera access fails. |
| Processing | See progress per photo | Cancel or retry one photo. Keep completed work. Never imply every card was detected. |
| Review | Compare crops and fields | Show detected count, warnings, selection and add-photo control. Let the user correct, split, omit or retry. |
| Ready | Download selected contacts with count | Explain import confirmation. Retain work for retry. Provide individual files if bulk import fails. |
| Share back | Choose one reviewed number | Create My card inline if missing. Preview what leaves the device, open draft, return to the same selection. |
| Finished | Clear this batch | Explain separately what happens to a remembered sender identity. Do not claim to remove downloaded or forwarded copies. |

### Golden journeys

**J1 · Ten cards, no network effect.** Start in a fresh browser. Capture ten distinct people across several photos including a two-card image. Correct a digit, add a photo, retry one failed crop and verify previous edits survive. Download ten contacts. Repeat with one deselected and inspect the nine actual records. Confirm the phone import separately on real devices. A single dense ten-card image is a stretch test.

**J2 · Reciprocate once.** Choose one reviewed mobile, build My card from a photograph or form, include one business link, omit a private field, edit the message and open a draft. Verify the target, encoding and absence of other people’s information. Cancel and return without losing edits. Never send during automated testing.

**J3 · Receive without joining.** A stranger receives the introduction in a normal chat. They can read the essential details and forward approved material without a login. Saving a contact or sharing back is optional. A text draft does not automatically attach a contact file. A hosted profile is a later enhancement.

**J4 · A difficult batch.** Two colleagues share a landline. One card appears twice. A glare patch obscures a mobile digit. Keep the colleagues separate, flag possible duplicates and uncertainty, allow a clean subset to export. Preserve source attribution for every correction.

**J5 · Return visit.** Remember only the sender’s approved fields with permission. Reopen, edit the profile, then forget it. Check actual storage after clearing. Explain local-only limits and any existing server retention.

**J6 · Future meeting.** A host distributes one approved package of contacts and relevant documents. Guests choose a subset and may opt into reciprocal sharing. Exclude nonparticipants. Expire the session and check access from another browser.

### Experience constraints

At 360 CSS pixels, keep labels, correction controls and the primary action usable with the keyboard open. Give warnings a text explanation and locate the affected crop. Preserve original spelling, Unicode, right-to-left text and user edits. Distinguish unreadable, missing and unverified. A successful file download, an opened draft and an actual import or sent message are different outcomes.

## 3. Feature register

Each row has a stable ID and a testable outcome. Assess each row independently. Where only part works, name the missing behaviors. Keep IDs stable in issues and plans. Future rows describe what to look for if implemented.


### Capture and extraction · I5

| ID | Tier | Capability | Acceptance evidence |
| --- | --- | --- | --- |
| CAP01 | P0 | Guest capture | Camera and multi-file upload start without profile creation. Denied camera permission leaves a working alternative. |
| CAP02 | P0 | Batch continuity | Add more photos, cancel one, retry one and retain completed cards and edits across the active session. |
| CAP03 | P0 | Card separation | Find two distinct cards in one clean photo, display boundaries and count, keep each field with its own card. |
| CAP04 | P0 | Crop recovery | Correct rotation and perspective. Manually crop, split, remove or add a missed region and retry without losing other cards. |
| CAP05 | P0 | Quality feedback | Explain blur, glare, unreadable text and no-card results. Offer a retake or smaller batch. |
| CAP06 | P0 | Real extraction | Actual pixels produce editable name, title, organization, phones, email, address and website. Missing values stay empty. |
| CAP07 | P0 | Phone accuracy | Handle Pakistani local, +92, 0092 and foreign formats. Keep raw values, multiple numbers, labels and extensions. Flag ambiguous country and type. |
| CAP08 | P0 | Independent duplicates | Warn about likely repeats. Never merge on a shared switchboard alone. Allow keep both, skip or correct. |
| CAP09 | P0 | Safe input handling | Recover from unsupported formats including HEIC where unsupported, corrupt files, excessive pixel counts and memory pressure. |
| CAP10 | P1 | Bilingual recognition | Measure Urdu, English and mixed layouts separately. Show source and preserve manual corrections when recognition fails. |
| CAP11 | P1 | Dense photograph | Measure ten cards in one shot including misses and overlap. Give smaller-batch guidance when needed. |
| CAP12 | P2 | Other physical material | Extract available facts from letterheads, product sheets, brochures, catalogues, packaging, labels, displays and signboards with source attribution. |
| CAP13 | P2 | Other digital material | Accept screenshots of WhatsApp, websites, email signatures and digital cards. Never invent people or enrich contacts silently. |

### Review, storage and native import · I5

| ID | Tier | Capability | Acceptance evidence |
| --- | --- | --- | --- |
| REV01 | P0 | Source comparison | Inspect original photo, zoom a crop and edit any field. Warnings are actionable and never presented as calibrated confidence without evidence. |
| REV02 | P0 | Review uncertain fields | Prevent unreviewed ambiguous fields from silently entering exports or drafts. Resolve, omit or skip. Let clean contacts proceed. |
| REV03 | P0 | Selection integrity | Stable IDs preserve edits and selections on reordering, deletion, late OCR results and retries. Count agrees with output. |
| REV04 | P0 | Mobile accessibility | Use readable labels, keyboard access, visible focus, adequate touch areas and non-color warnings at narrow widths. |
| EXP01 | P0 | Single contact | Parse the generated vCard independently. Preserve name, organization, Unicode, multiple fields, special characters and line boundaries. |
| EXP02 | P0 | Bulk import | Produce one multi-contact file containing exactly the selected people. Offer separate files and retry without rescanning. |
| EXP03 | P0 | Native handoff | Demonstrate actual iPhone and Android import or flag device verification pending separately. Do not label a download as saved. |
| EXP04 | P2 | Spreadsheet export | CSV and Excel retain leading zeros and Unicode. Protect against formula interpretation. |
| EXP05 | D | Address book integrations | Opt-in Google Contacts, Outlook or cloud sync shows duplicate handling, conflict resolution, permission boundaries and disconnect. |

### My card and rich introductions · I1 and I3

| ID | Tier | Capability | Acceptance evidence |
| --- | --- | --- | --- |
| OWN01 | P0 | Create once | Use a photograph or manual input, then edit and preview. The collector never has to create an identity to export. |
| OWN02 | P0 | Professional details | Include selected name, role, company, telephone, email, services and an optional validated website or catalogue URL. |
| OWN03 | P0 | Selective sharing | Hide private fields from every generated text, file, link and preview. Defaults favor work information. |
| OWN04 | P0 | Remember and forget | Offer explicit device-local persistence for sender fields. Verify edit, reload and removal. State actual sync behavior. |
| OWN05 | P1 | Existing contact import | Use supported contact selection or user-provided contact file. Provide manual fallback without reading the entire address book. |
| OWN06 | P2 | Assisted identity setup | Extract from an approved email signature, company website or Urdu or English voice introduction. Review before publishing. |
| OWN07 | P1 | Professional presentation | Support optional portrait, organization logo and branding. Verify layout without images and long names. |
| OWN08 | P2 | Multiple identities | Keep separate employers, businesses and personal profiles. Show current identity before every outgoing share. |
| OWN09 | P1 | Live address | Permanent shareable profile with edit and revoke controls. Distinguish live changes from old exported snapshots. |
| OWN10 | P2 | Business identifier | Optional username, short business address or company-domain path. Define ownership, collisions and impersonation handling. |
| RIC01 | P1 | Organization and access | Show department, branch, industry, business hours, office address, directions, professional links, phone, extension and WhatsApp. |
| RIC02 | P1 | Capabilities and credibility | Represent products, services, specializations, qualifications, certifications and experience. Distinguish self-reported from verified claims. |
| RIC03 | P2 | Commercial documents | Attach approved brochures, company profiles, portfolios, catalogues, manuals and technical data sheets. Check access after forwarding. |
| RIC04 | P2 | Relevant actions | Request a quote, book a meeting, contact the representative or get directions. Use only configured, working destinations. |
| RIC05 | P2 | Context variants | Default introduction plus optional customer, engineering, investor, supplier, recruiter and partnership variants. Demonstrate field isolation. |
| RIC06 | P2 | Meeting context | Retain date, source, product discussed and next step when requested. Keep private notes out of all shared formats. |

### Distribution and reciprocal exchange · I3 and I5

| ID | Tier | Capability | Acceptance evidence |
| --- | --- | --- | --- |
| SHR01 | P0 | Portable introduction | Recipient can read, search, copy and forward useful text in an existing channel. Provide vCard separately without requiring an account. |
| SHR02 | P0 | Reverse exchange | From a scanned card select one reviewed mobile and prepare a personalized introduction with selected business information. |
| SHR03 | P0 | Draft safety | Preview exact destination and editable message. Open one encoded WhatsApp draft on explicit action. Reject invalid numbers and fax. No automatic send. |
| SHR04 | P0 | Channel recovery | Copy text, download a contact or use supported native sharing. Handle cancellation, unavailable apps and unsupported file sharing. |
| SHR05 | P1 | Direct distribution | Share approved details by link, email, SMS or chat. Never force recipient registration or a return form to receive information. |
| SHR06 | P1 | Portable formats | Provide card image and optional PDF summary with essential readable details. Test forwarding without website access. |
| SHR07 | P1 | QR variants | Offer live profile QR and limited offline contact QR. Verify payloads on supported devices and describe fallback. |
| SHR08 | P1 | Wallet access | Assess Apple Wallet and Google Wallet independently. Verify pass retrieval and update behavior where available. |
| SHR09 | P1 | Guest exchange | Allow optional return through autofill, supported contact picker, paper card or minimal guest entry. Show destination and obtain confirmation. |
| SHR10 | P1 | Returning exchange | Offer remembered details with approval. Preview both sides, allow a one-way exchange and recover after browser storage is cleared. |
| SHR11 | P2 | Delivery through assistant | Optional official WhatsApp service for user-requested scanning, retrieval, profile updates and bulk file delivery. Never assume access to personal chats. |
| SHR12 | P2 | Live updates | Offer authorized update notifications and contact refresh. Never silently overwrite native contacts or imply exported copies can be recalled. |

### Product-linked exchange · I2

| ID | Tier | Capability | Acceptance evidence |
| --- | --- | --- | --- |
| OBJ01 | P2 | Product identification | Identify a product by approved identifier or photograph. Confirm ambiguous models before displaying claims. |
| OBJ02 | P2 | Representative and resources | A machine, property, vehicle, exhibition booth or brochure leads to its correct representative, specifications, catalogue and inquiry action. |
| OBJ03 | P2 | Retain the product context | A forwarded introduction retains the product name and rep. Demonstrate retrieval later without remembering the person’s name. |

### Meetings · I4

| ID | Tier | Capability | Acceptance evidence |
| --- | --- | --- | --- |
| GRP01 | P1 | Temporary session | Host creates an expiring room. Join by link, QR or short reference without permanent registration. A guessable reference alone grants no private access. |
| GRP02 | P1 | Mixed participation | Contribute an existing identity, guest fields or photographed card. Preview consent and allow receiving without contributing. |
| GRP03 | P1 | Contact tray | Show only permitted participants. Choose a subset or collect all authorized contacts in one verified export. |
| GRP04 | P2 | Prepared host package | Distribute approved staff profiles and meeting-specific documents together without creating a compulsory WhatsApp group. |
| GRP05 | P2 | Existing registration | Reuse permitted calendar, event or visitor registration fields only after review. Do not publish a full guest list by default. |
| GRP06 | P1 | Expiry and withdrawal | Check access from a second client before and after expiry, removal or withdrawal. Explain previously downloaded copies. |

### Trust throughout the lifecycle

| ID | Tier | Capability | Acceptance evidence |
| --- | --- | --- | --- |
| TRU01 | P0 | Processing disclosure | Trace actual data flows for photos, OCR, third parties, caches, logs and analytics. Explain processing before sensitive data leaves the device. |
| TRU02 | P0 | Clear and minimize | Guest batches are temporary by default. Clear removes app-controlled copies. Document exceptions, retention and recoverability. |
| TRU03 | P0 | No unintended disclosure | No unsolicited outreach, forced opt-in, hidden contact uploads or leakage across people. Treat extracted text and URLs as untrusted. |
| TRU04 | P0 | Honest outcomes | Distinguish inferred, missing and user-confirmed fields. No fabricated facts or claims of successful delivery or native import. |
| TRU05 | P1 | Publication boundaries | Support public versus restricted fields, revocable links, expiry and access controls. Check unauthorized, revoked and forwarded access. |
| TRU06 | P2 | Identity assurance | Separate self-asserted and organization-verified identities. Handle correction, revoked verification and ownership disputes. |

### Assistance and later organizational opportunities

| ID | Tier | Capability | Acceptance evidence |
| --- | --- | --- | --- |
| AID01 | P2 | Assisted interpretation | Classify documents, resolve entities and flag contradictory information with visible evidence. No silent merges. |
| AID02 | P2 | Suggested introductions | Suggest a short summary, suitable variant, relevant document or follow-up based on provided context. Require review. |
| AID03 | D | Relationship memory | Opt-in private meeting notes, voice capture, reminders and natural-language retrieval of people by context, company or capability. |
| ORG01 | D | Employee identities | Issue, verify, brand, edit and deactivate corporate cards centrally while protecting personal details. |
| ORG02 | D | Partner directories | Expose selected departments and contacts to authorized partners. Permit external correction requests without mandatory membership. |
| ORG03 | D | Responsibility continuity | Maintain persistent roles, primary contacts, backups, escalation routes, time-bounded substitutes and assignment history. |
| ORG04 | D | Handover | Transfer approved responsibilities and outstanding commitments. Confirm successor acceptance and notify authorized partners. |
| ORG05 | D | Relationship health | Flag stale, missing or unconfirmed contacts and single-person dependencies. Record verification date and owner. |
| ORG06 | D | Trusted discovery | Model authorized relationships, search capabilities and request introductions with approval on both sides. |
| ORG07 | D | CRM and teams | Share authorized business contacts, preserve ownership history and synchronize with an approved CRM without exposing private data. |

### Interaction research · experiments only

| ID | Tier | Capability | Acceptance evidence |
| --- | --- | --- | --- |
| LAB01 | R | Proximity | Compare native contact/file sharing, NFC and multi-purpose tap against a link. Record device, setup, permissions, information lost and fallback. |
| LAB02 | R | Acoustic pairing | Benchmark one-to-one and group sound-based pairing in noise. Count microphone consent, wrong joins and initial browser launch. |
| LAB03 | R | Optical pairing | Compare camera-to-screen signals and one-scan bidirectional QR against standard QR. Measure alignment and guest setup. |
| LAB04 | R | Nearby discovery | Assess Bluetooth Low Energy, Web Bluetooth and ultra-wideband separately on real platforms. Avoid assumptions about passive browser discovery. |
| LAB05 | R | Missed call | Test a simulated exchange number and requested reply. Account for missing caller ID, number discovery, routing, cost and consent. |
| LAB06 | R | Message-based initiation | Compare an existing chat, opt-in assistant and short business address. Identify precisely how a stranger reaches the first interaction. |
| LAB07 | R | Browser session | Test temporary codes or browser-to-browser transfer. Compare total setup for two strangers versus ten attendees. |
| LAB08 | R | Interoperable identity | Evaluate portable structured business information alongside vCard, plain text and HTML. Document losses across devices before proposing a new format. |

## 4. Data and interaction rules

Use these as observable invariants. Map them to the existing architecture without prescribing a new stack.

| Concept | Invariant |
| --- | --- |
| Source image and region | One photograph may yield several independent candidates. Each field can be traced to the right region or user edit. |
| Candidate | Stable identity, raw values, normalized values, labels, warnings, review state and selection are distinguishable. Late OCR cannot overwrite a human correction. |
| Batch | Contains candidates and per-image failures. Cancellation, skipping and reprocessing do not corrupt the rest. |
| Sender identity | Separate from collected contacts. Explicitly chosen fields form the shareable version. |
| Introduction | One allowed subset of person, company, content and actions. Private notes never travel implicitly. |
| Handoff | Export and draft are user-triggered, replayable actions with a visible destination or count. Previously exported copies remain outside app control. |
| Session, later | Membership, disclosure scope, expiry and withdrawal are independent of a permanent profile. |

A company or person printed on a card is data, not proof of authority. Never infer consent to publish a third party’s number from possession of a card. If the existing implementation uses server OCR, describe the actual configuration and exposure before proposing changes. Do not migrate stacks to satisfy a preference for local processing.

## 5. Evaluation and pilot decisions

**Primary measure** — elapsed time from opening the tool with a stack of ten cards to ten correct, usable contacts in the phone. Include correction, retries, OS dialogs and recovery. Report incomplete runs separately. A fast wrong contact is a failure.

### Technical checks

- Use existing authorized synthetic fixtures where possible. Keep the expected values outside the recognition path. Screen-level mock data cannot prove OCR.
- Proposed baseline from the earlier build plan: at least 12 clean held-out English cards across at least three layouts. Measure phone and email exact recall separately against all expected labeled values after documented normalization. Missing predictions count as misses. Report extra values and wrong unflagged digits separately. Do not count user corrections as OCR successes.
- Provisional clean-fixture targets are at least 90% recall for each field, zero observed cross-card assignments, one correctly separated two-card scene and 10/10 correct records after review. Match by source region, not by best phone match. Report numerators, denominators and fixture limitations. Keep stricter existing criteria visible.
- Report Urdu, mixed text, shadows, glare, blur, rotation, two colleagues sharing a number, repeated cards, many cards in one image and poor connectivity separately. Record device, processing path and time. If test material is missing, propose it in the plan rather than creating it during this audit.
- Verify the actual downloaded file with an independent reader when available. Test iPhone Safari and Android Chrome imports, real camera capture and share handoff separately from browser emulation. Never contact a real person in an audit.

### Human pilot after technical readiness

Start with five professionals using comparable fictional stacks. Alternate which method goes first. Compare manual entry, the current prototype and, for a reply, the person’s normal WhatsApp workflow. Record first-use and repeat-use times, cards missed, changed digits, help needed, abandonment and successful retrieval after seven days. Do not extrapolate an early usability test to market demand. If users cannot independently complete the task or manual entry wins, inspect capture, correction and native import before expanding. Next, validate voluntary reuse with a wider group of 20–30 professionals.

## 6. How to choose the next build

Use dependencies and observed failure costs. These are candidate paths, not an assumption of missing work.

| Evidence | Candidate next outcome | Keep out of that change |
| --- | --- | --- |
| Wrong recipient, cross-card leakage, lost edits or unapproved disclosure | Reproduce with two fictional people, correct the failure and prove isolation | New channels and rebranding |
| J1 incomplete | Restore the first broken transition from photo to inspected export | Hosted profiles or rooms |
| J1 works in browsers but import is unknown | Verify iOS and Android import and record exact compatibility | Rewriting OCR |
| J1 works but is slower than typing | Measure stage timings and reduce the largest verified delay | Unmeasured optimization |
| J2 or J3 fails | Make one optional reply safe, useful and recoverable | Bots and mass sharing |
| Core journeys pass | Pilot first, then choose one P1 experiment with a measurable payoff | Automatically building the entire register |

Prefer the smallest change that resolves the observed issue. Reuse working code. Do not schedule every P1 item. If a P2 or D implementation already exists, assess its quality and exposure without treating its removal as a requirement.

## 7. Codex audit protocol

**Run in audit-only mode.** Read applicable repository instructions, Claude guidance, existing product docs, relevant CI and tests. Do not execute the setup instructions in a separate workflow document. Do not modify source, tests, dependencies, lockfiles, CI, agent instructions or configuration. Use isolated temporary outputs for tests. No deployments, pushes, paid inference, live messaging, new external accounts or processing real cards. If safe inspection is limited, continue independent work and state the exact limitation.

1. Record the actual root, branch, commit if available, date, environment, pre-existing changes and relevant feature flags without secrets. Account for uncommitted Claude work. Do not reset, stash or overwrite it. If no application checkout exists, report that fact and stop before assigning feature statuses.
2. Map UI routes, user entry points, storage, processing, model calls, parsers, export, share channels, permission checks and tests. Trace both happy and recovery paths. Separate production, feature-flagged, dead, stub and demo code. Identify extra shipped features outside this register.
3. Use existing safe commands. Record what ran, what failed before changes, what was skipped and why. Inspect rendered screens and generated outputs where possible. A dependency in a manifest, a screenshot, an isolated helper or a passing mocked test alone cannot verify an end-to-end claim.
4. Give every register ID exactly one primary status. Split mixed outcomes by platform in notes. Check that every ID is covered exactly once, with no duplicates or unknown IDs. Missing evidence is not proof of absence.
5. Rank actual problems. Put privacy, wrong-person data, silent corruption and user work loss first. Then rank blocked P0 journeys, high-friction steps, missing proof and later bets. Label effort S, M or L with assumptions. Use dependencies and impact to break ties. Do not inflate completion percentages with deferred or research work.
6. Write the three deliverables below under docs/product-audit/ or the established equivalent. Preserve unrelated edits. If an audit already exists, retain historical evidence and record meaningful changes. Confirm the final diff contains only intended audit documents from this pass.

### Allowed audit outputs

**01-current-state.md** — Start with a plain-language verdict on what the user can do today. Include observed stack, existing Claude work worth keeping, short path map, J1–J6 results, commands and outcomes, platform gaps, actual data flows and significant additions outside scope. Distinguish regressions, incomplete implementation and missing proof. List the five highest-impact findings or fewer if warranted.

**02-feature-audit.csv** — Use the companion CSV if provided, otherwise derive rows from section 3. Preserve register order and the first four columns. Fill the remaining fields. Quote CSV safely. Evidence should cite repository-relative file paths with line ranges or stable symbols, relevant tests, exact runtime observations and sanitized artifact references. For absent rows, give the search scope. For research or deferred rows, a scoped inspection is sufficient. Do not schedule speculative work.

| Status | Minimum basis |
| --- | --- |
| VERIFIED | All stated outcomes demonstrated at the required level, with evidence |
| PRESENT_UNVERIFIED | Relevant implementation found, required proof unavailable |
| PARTIAL | Some outcomes work and specific missing behavior is identified |
| BROKEN | Reachable path fails reproducibly, with expected and actual behavior |
| ABSENT | Relevant entry points and code paths searched, no implementation located |
| BLOCKED | A named constraint prevents even a reliable assessment |
| DEFERRED | R or D only, no current delivery commitment. Note any existing implementation instead of concealing it. |

**03-next-build.md** — Recommend one next task and up to two follow-ons. Start with the strongest evidence. For each give a stable task ID, feature IDs, user impact, reproduction, current versus desired outcome, dependencies, likely files, smallest proposed change, explicit exclusions, regression test, exact verification command or manual procedure, effort and rollback. Show the critical path. Separate verification work from engineering. If all P0 outcomes are proven, recommend the pilot. Close with one copy-ready instruction for the first task. Do not execute it.

### Report back to the founder

Summarize what Claude already delivered, what is genuinely broken, what cannot yet be verified and what should be built first. Give counts by status for P0 with the exact denominator. Link the three deliverables. Explicitly state whether any user-facing code changed. No invented test results, device claims or launch dates.

## 8. Short requests after the audit

- **Refresh** — Refresh the product audit against the current checkout. Recheck changes and impacted journeys. Report new evidence and reprioritize. Documentation only.
- **Implement one task** — Implement only the first approved task in docs/product-audit/03-next-build.md. Follow repository guidance, verify its acceptance criteria and update the affected evidence.
- **Review** — Review the diff against the referenced feature IDs and related journeys. Report regressions and missing proof. Do not edit code.

If the repository already has a ship skill, it may be used for implementation. This document is self-contained and does not require the skill or the earlier runner for the initial audit.
