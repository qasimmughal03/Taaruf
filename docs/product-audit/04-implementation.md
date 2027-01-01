# Implementation ledger

[Product intent](../../PRODUCT-DESIGN.md) · [Live inventory](../../FEATURE-AUDIT.csv) · [Measurements](../../card-workflow/EVIDENCE.md) · [Current checkpoint](../../card-workflow/PROGRESS.md)

**Current decision.** Hold the pilot until the physical handoff checks pass. On 1 January 2027, 27 of 28 P0 rows have verification evidence. SHR01 passed in a preloaded offline Android conversation, including search, copy and unsent forwarding. EXP03 remains partial. The Android emulator imported both batches after an extension fix. P1 implementation has started on independent local capabilities at the user's request. See [the measurements](../../card-workflow/EVIDENCE.md#contact-handoff-and-first-p1-checks) and [device checklist](../mobile.md).

**Remaining dependencies**

1. EXP03 needs physical Android and iPhone runs, including a macOS/Xcode iOS build. Test the installed editor separately from Chrome and Safari file import. Discard must leave zero new records. Compare corrected digits, labels, extensions, notes, Unicode and exclusions. Repeat with the nine and ten contact subsets. Record elapsed time, missing fields and duplicate counts.
2. Recheck camera focus, storage pressure, keyboard, screen reader and sharing compatibility. Repeat the fictional recipient check on target chat clients. Do not send messages or use personal history.
3. OWN05 and CAP11 passed in their tested environments. CAP10 needs wider recognition evidence. Keep the Urdu model comparison separate from the app until it can preserve numbers and correctly assign text on a new development set.

The first three audit files are historical. Their failures explain why work was prioritized. The CSV at the root carries the current assessment, with the original 83 rows in specification order. Run `npm run inventory` for counts and a check of all four requirement columns. Status refers to the row's acceptance evidence. An OS handoff, a browser simulation and a successful import are separate observations.

## Execution order

| Work | Depends on | Acceptance and next check |
| --- | --- | --- |
| TF-034 through TF-036 · J1, J2, J5 | Original audit | Retain sender consent and edits, exact parsed ten and nine record sets, one recipient and no external message. See the original roadmap and dated regressions. |
| TF-004 · EXP03, CAP01, REV04, SHR01, SHR04 | Validated local export, physical phones, permission and signing on test devices | Run [mobile checks](../mobile.md) and browser checklist. Record actual app and OS versions, first grant, denial, gallery, keyboard, cold offline launch where packaged, ten then nine correct searchable contacts, extension and Unicode fidelity, cancellation and separate sharing. Use a preloaded fictional chat for search and forward preview. Zero sends. |
| TF-037 · CAP02, CAP09, REV03, TRU02 | Stable IDs and per-photo abort | Interrupted photo does not drop the next one. Retry only skipped work, preserve edits and review, parse the exact reordered subset. Exercise delayed results, oversized input and clearing. Verify mobile memory pressure separately. |
| TF-038 · CAP07, REV01, REV02, TRU03, TRU04 | TF-037 and review invalidation | Ambiguous type and local region require resolution. Edits invalidate approval. Unchecked notes, badge data and neighboring fields cannot leave. Compare glare over digits against an independent truth set and count silent errors. |
| TF-039 · CAP04, CAP05, CAP06 | Source region identity and TF-038 | Prove manual corner recovery, no crossed corners, exact seven-field extraction, blank handling and warning on a clipped spot. Measure missed spots on white stock, real glare and dark layouts with a fresh set. Never tune on the frozen set. |
| TF-040 · OWN03 and J2 | TF-034, TF-036 | Scanned mobile defaults off. Changing another number cannot unhide it. Confirmed subset alone appears in storage, preview, QR, contact file and reply. Exercise physical clipboard and recovery independently. |
| TF-006 · first pilot | All P0 gates including physical devices | Compare five users against manual entry using matched stacks, including prompts, rework and seven-day retrieval. No contact upload or automatic sending. If assistance is required or manual wins, fix the observed stage before expansion. |

These are local task references. Check the issue tracker for ID collisions before assigning work. No task is closed by a browser-only check where physical evidence is required.

## Innovation decisions

| Bet | Current proof | Before production expansion |
| --- | --- | --- |
| I5 · paper conversion | Real browser OCR, review, retry and parsed subsets | TF-004 and TF-006, including time spent in system editors |
| I3 · portability | Approved QR and file plus one intercepted text draft | Verify native rendering, search and forward preview without registering or sending |
| I1 · relevance | Profile field choices. Lab separates standard and engineering information | Test a specific recipient task with a relevant variant and a generic profile. Count wrong recipients and unintended fields |
| I4 · groups | Loopback host and guest experiment only | Publication boundaries and consent precede room creation. Compare host setup plus two and ten guest joins to manual exchange. Check withdrawal and expiry from an independent device |
| I2 · product association | Fictional model selection and retained model name in a locally parsed note | Validate a real approved catalog, ambiguous identifiers and forwarding without context loss. Compare retrieval against existing product pages |

## Isolated feasibility experiment

`npm run build` followed by `npm run test:labs` exercises [separate obscured-digit fixtures](../../tests/experiments/digits.lab.ts) in a local production preview on port 4321. The same command runs [the meeting experiment](../../tests/experiments/room.lab.ts) in Chromium and WebKit. It starts an ephemeral loopback-only server from the test process, with separate random host and guest references, an injected clock and fictional catalog. Nothing imports the experiment into the product.

The question is whether authorized guests can receive a relevant subset without seeing other information, and whether a stale browser can download a withdrawn contact. The test denies an arbitrary short reference, an unapproved model and a guest withdrawal. It compares standard and engineering text, downloads one selected contact, parses the representative and product, withdraws access from the host, then expires the remaining room. Earlier downloaded bytes remain readable. The separate join timing test opens two and then ten fresh guest contexts sequentially. It measures automated browser overhead only.

This setup cannot demonstrate realistic distribution, independent host authentication, document security, participant consent, model identification, reliable multi-device expiry, usability or adoption. A copied bearer link would grant the same rights. Do not expose it beyond loopback. Reject this approach for private rooms without per-participant authorization. Do not count lab code as delivery of OBJ01–03, GRP01–06 or RIC05.

## Next tier conditions

Continue local P1 work without treating the pilot as complete. Next check SHR10 with remembered and cleared browser storage, explicit preview of both people and a receive-only exit. Test SHR05 draft destinations with intercepted navigation and verify no automatic send. Continue measuring CAP10 and CAP11 separately. For live sharing, establish TRU05, ownership, revocation and retention before OWN09, SHR07 or GRP01. Evaluate platform wallet support separately. Test receiving without giving data before any returning exchange. Only pursue a P2 use case after its stated dependency and a measurable pilot need. The live CSV retains every remaining acceptance criterion, dependency and proposed action.

The nine D rows stay out of the delivery queue. The eight R rows remain research only. Screen feasibility for setup, explicit permission, failure recovery and supported devices. Run isolated fictional prototypes before any production integration. Stop an experiment when a simpler supported flow performs as well or better.
