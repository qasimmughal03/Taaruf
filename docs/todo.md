# Taaruf backlog

[Claim and hand off a task](task.md) · [Find the code](architecture.md) · [Run locally](../README.md#local-setup)

Pick the highest priority ready task you can verify. Search GitHub for the ID before starting. The issue records the owner and live status. This file records priorities, dependencies and acceptance checks. Assign the next unused ID to new work and keep retired IDs in Git history.

## First team checkout

The maintainer should verify that shared `main` includes the app, lockfile, model files and licenses, test fixtures, workflow and team docs. Follow [local setup](../README.md#local-setup) from a fresh checkout and run `npm run verify`. A source archive works for local evaluation. Use the shared Git history for pull requests.

## GitHub tracking

[Badge fields #1](https://github.com/qasimmughal03/Taaruf/issues/1) · [Diagnostics #2](https://github.com/qasimmughal03/Taaruf/issues/2) · [Review #3](https://github.com/qasimmughal03/Taaruf/issues/3) · [Native import #4](https://github.com/qasimmughal03/Taaruf/issues/4) · [Missed digits #5](https://github.com/qasimmughal03/Taaruf/issues/5) · [Pilot #6](https://github.com/qasimmughal03/Taaruf/issues/6)

## Feature roadmap

[Sprint 1](https://github.com/qasimmughal03/Taaruf/milestone/1) groups seven issues into five deliverables. The links below contain acceptance checks, dependencies and ownership. Future work that involves storage, publishing or third-party services needs a separate consent and data design. Live scans and QR generation stay on the device.

| Issue | Outcome | Group |
| --- | --- | --- |
| [TF-007 · #8](https://github.com/qasimmughal03/Taaruf/issues/8) | Detect card boundaries in a live camera preview | Sprint 1 |
| [TF-008 · #9](https://github.com/qasimmughal03/Taaruf/issues/9) | Capture a stable, focused card automatically | Sprint 1 |
| [TF-009 · #10](https://github.com/qasimmughal03/Taaruf/issues/10) | Improve OCR and context-aware field extraction | Sprint 1 |
| [TF-010 · #11](https://github.com/qasimmughal03/Taaruf/issues/11) | Flag uncertain fields during review | Sprint 1 |
| [TF-011 · #12](https://github.com/qasimmughal03/Taaruf/issues/12) | Combine front and back scans into one contact | Sprint 1 |
| [TF-012 · #13](https://github.com/qasimmughal03/Taaruf/issues/13) | Read Urdu and Arabic visiting cards | Capture |
| [TF-013 · #14](https://github.com/qasimmughal03/Taaruf/issues/14) | Correct perspective on angled card photos | Capture |
| [TF-014 · #15](https://github.com/qasimmughal03/Taaruf/issues/15) | Save and search contact history with consent | Contacts |
| [TF-015 · #16](https://github.com/qasimmughal03/Taaruf/issues/16) | Find and merge duplicates across sessions | Contacts |
| [TF-016 · #17](https://github.com/qasimmughal03/Taaruf/issues/17) | Organize saved contacts with tags and categories | Contacts |
| [TF-017 · #18](https://github.com/qasimmughal03/Taaruf/issues/18) | Add private meeting notes to a contact | Contacts |
| [TF-018 · #19](https://github.com/qasimmughal03/Taaruf/issues/19) | Export selected contacts as CSV and Excel files | Contacts |
| [TF-019 · #20](https://github.com/qasimmughal03/Taaruf/issues/20) | Save reviewed contacts to Google Contacts | Contacts |
| [TF-020 · #21](https://github.com/qasimmughal03/Taaruf/issues/21) | Offer optional encrypted cloud backup and restore | Contacts |
| [TF-021 · #22](https://github.com/qasimmughal03/Taaruf/issues/22) | Share a personal digital contact card by QR code | Sprint 1 |
| [TF-022 · #23](https://github.com/qasimmughal03/Taaruf/issues/23) | Publish a revocable profile link | Sharing |
| [TF-023 · #24](https://github.com/qasimmughal03/Taaruf/issues/24) | Customize WhatsApp introduction templates | Sharing |
| [TF-024 · #25](https://github.com/qasimmughal03/Taaruf/issues/25) | Add LinkedIn and social profile links | Sharing |
| [TF-025 · #26](https://github.com/qasimmughal03/Taaruf/issues/26) | Switch between personal and business identities | Sharing |
| [TF-026 · #27](https://github.com/qasimmughal03/Taaruf/issues/27) | Set follow-up reminders for saved contacts | Sharing |
| [TF-027 · #28](https://github.com/qasimmughal03/Taaruf/issues/28) | Share an address book with a team | Teams |
| [TF-028 · #29](https://github.com/qasimmughal03/Taaruf/issues/29) | Support rapid scanning at exhibitions and conferences | Teams |
| [TF-029 · #30](https://github.com/qasimmughal03/Taaruf/issues/30) | Connect approved contacts to a CRM | Teams |
| [TF-030 · #31](https://github.com/qasimmughal03/Taaruf/issues/31) | Review bulk contact enrichment suggestions | Teams |
| [TF-031 · #32](https://github.com/qasimmughal03/Taaruf/issues/32) | Manage team roles and permissions | Teams |
| [TF-032 · #33](https://github.com/qasimmughal03/Taaruf/issues/33) | Simplify the mobile scan review screen | Sprint 1 |
| [TF-033 · #35](https://github.com/qasimmughal03/Taaruf/issues/35) | Make capture, review and download easier on a phone | Capture |

## Implementation and remaining checks

| Priority | Task | Main area | Evidence or remaining dependency |
| --- | --- | --- | --- |
| P0 | [TF-001 · Fix badge field assignment](#tf-001) | Layout and field discovery | [Badge regressions](../card-workflow/EVIDENCE.md#issue-follow-up-measurements) |
| P1 | [TF-002 · Explain missing scan fields](#tf-002) | Diagnostic reports | [Report tests](../tests/scan.spec.ts) |
| P1 | [TF-003 · Reduce correction steps](#tf-003) | Mobile review | [Correction tests](../tests/review.spec.ts) · Check physical keyboards in TF-004 |
| P1 | [TF-004 · Check native contact import](#tf-004) | Device testing | HTTPS test build and phones |
| P2 | [TF-005 · Investigate missed digits](#tf-005) | Image quality and OCR | [Measured limitation and recovery](../card-workflow/EVIDENCE.md#issue-follow-up-measurements) |
| P2 | [TF-006 · Measure ten-card completion](#tf-006) | Usability study | TF-004 and five volunteers |

Next, record the revision for TF-004 and check both platforms with the [print kit](../README.md#https-phone-checklist). Keep TF-006 blocked until the native imports have passed. Acceptance criteria below remain available for regression checks.

## TF-001

**Keep staff badge details in the right fields.** A phone scan reported a full-frame crop, ten lines, 96% OCR confidence, a detected name and title and an empty company. The user reported several incorrect fields. The report omits text and values, so the exact mistakes remain unknown.

Use [readLayout](../packages/ocr/src/layout.ts) with fictional lines. Put “Pine Labs” above “Avery Noor” and “Site Engineer”. Add “Employee ID” above “01234” and an unrelated line near the right edge. Try “Employee lD” with a lowercase L. In synthetic trials a company became an extra field and a misread label moved the number into an additional field. Check the two failures separately.

- [ ] Add failing cases to [scan tests](../tests/scan.test.ts). Exercise both plain layout and semantic suggestions, with a second organization and an unfamiliar printed label.
- [ ] Recover the expected company, name, title and employee number for the clear example. Preserve leading zeros. Keep ambiguous text available for correction without silently assigning it to a person or phone.
- [ ] Verify no automatic export or profile storage of the ID and no duplicate custom field for a resolved label. Run the scan and review checks from [task.md](task.md).

## TF-002

**Make field assignment failures diagnosable without sharing card contents.** Today a report cannot distinguish a missing employee number from one placed in an extra field.

- [ ] Agree on a small set of signals, such as a dedicated ID presence flag, number of additional fields and a choice of affected field category. Never send labels, values, images or raw lines.
- [ ] Update [report creation](../packages/shared/src/diagnostics.ts), [phone disclosure](../apps/web/src/ScanReport.tsx) and [receiver validation](../apps/api/src/diagnostic-preview.ts) together. Define how older reports are handled.
- [ ] Test that reports require an explicit tap, unexpected keys and arbitrary text are rejected and the normal preview has no report endpoint. Document exactly what a report can establish.

## TF-003

**Make a single correction quicker on a phone.** Start with a fictional card whose name needs replacing with an existing recognized line.

- [ ] Count taps from the review screen to download on the current build. Reduce the count for that correction and preserve one-action download for an accurate single card.
- [ ] Verify that the crop, field and save action remain reachable with the keyboard open. Editing a confirmed card must invalidate its confirmation.
- [ ] Cover the corrected file and an unchanged neighboring card in [review tests](../tests/review.spec.ts). Record viewport, before and after counts and any untested native behavior.

## TF-004

**Verify actual contact import.** Generate the three printable sheets with `npm run phone:kit`. Split the [HTTPS phone checklist](../README.md#https-phone-checklist) by platform on one issue.

- [ ] Record iPhone Safari and Android Chrome versions, revision and pass, fail or blocked for each step. Use isolated contact books and fictional cards. Cancel any draft before sending.
- [ ] Check imported counts, exact digits, extensions, Unicode, deselection and individual file fallback. Remove test data. Record anonymized results in [evidence](../card-workflow/EVIDENCE.md) and update the README status.

## TF-005

**Investigate blurred numbers and dense layouts.** Start with [measured misses](../card-workflow/EVIDENCE.md) and build separate synthetic development examples.

- [ ] Identify whether the error comes from cropping, recognition or interpretation. Demonstrate a correct read or an actionable retry warning on the new cases.
- [ ] Compare digit errors, cross-card leakage and scan time before and after. Run the quality check on the unchanged acceptance set. Never fill missing digits by guessing.

## TF-006

**Measure whether scanning saves time.** Use the unmodified ten cards and worksheet from `npm run phone:kit`. Follow the [five-person pilot](../README.md#five-person-pilot) after native import is verified.

- [ ] Run both methods with the same fictional cards and record completion, time, corrections and wrong digits by participant code. Include incomplete attempts.
- [ ] Publish only anonymized results and limitations in [evidence](../card-workflow/EVIDENCE.md). Convert the largest observed obstacle into a reproducible follow-up.
