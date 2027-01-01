# Taaruf · iPhone and Android test checklist

The goal is to find out whether the right contact actually reaches the other phone. A preview, download, share sheet or success banner alone cannot prove a save. Open Contacts and check the stored record every time.

## Before starting

- Record both phone models, OS versions, browser versions, build or commit and the Contacts app used. Use the same branch on both phones. See [setup](#setup-for-the-person-preparing-the-phones) below.
- Use isolated test address books with no shared sync account. If the contact already appears on the second phone through cloud sync, the transfer test is invalid. If you cannot isolate the test records, stop at preview and mark saving blocked.
- Use only the fictional [single card](../tests/images/single.png) and [pair](../tests/images/pair.png). Save the images to the gallery, print them or show them on the other phone. Never call, message or email these numbers or addresses. Keep notifications and personal contacts out of screenshots.
- Run **A** on the installed Android app, **B** in Safari and Chrome, then **C** in both directions. An iPhone can do the Safari and receiving tests without a Mac. An installed iOS test requires a signed build.

## A · Installed app

- [ ] **Capture.** Open Collect cards. Deny camera access once. Confirm you can still select the single card from the gallery. Restore permission and try the camera in portrait. One card should produce one person. Repeat offline after reopening the installed app.
- [ ] **Read before correcting.** Compare the crop and raw results with Amber Birch, Cedar Works, amber@example.org, mobile `+923009248468` and work `+922138242229`. Record misses before editing. Try the pair separately. Robin Jade belongs to Delta Trading and Kiran Moon to Summit Textiles. No field may cross cards.
- [ ] **Make a visible correction.** On the single card change the name to **Test نور Cedar 200**, mobile to `+923000000200`, work to `+922130000200`, work extension to **42** and email to `cedar200@example.org`. Set the company to Cedar Works and the job title to Sales Manager. Use **Add field** to add **Test / Demo only** and check **Include in contact notes**. Add **Private / EXCLUDED** and leave it unchecked. Resolve the review warnings against these targets.
- [ ] **Cancel.** Tap Add to Contacts. Expect the phone's new-contact editor, with no file download. Inspect the fields, cancel and discard. Check for zero new records and intact Taaruf edits. If a save is unconfirmed, search Contacts before retrying.
- [ ] **Save.** Retry and save once in the test account. Reopen Contacts and search by name and number. Expect exactly one new person. Verify both phone types, digits, name, organization, title, email and note. The extension can appear after a wait separator such as `;42`. A work number ending in `20042` without separation is a failure. Report missing notes or labels, even if everything else works.
- [ ] **Repeat on installed iOS** if a signed build is available. Otherwise mark this case blocked. Keep browser results separate.

## B · Browser import on each phone

- [ ] **Safari on iPhone, then Chrome on Android.** Start with no matching record. Repeat the same scan and edits. Tap Add to Contacts if available and inspect the offered destinations. If needed, choose Download .vcf or Download contacts and open the saved file in Contacts. Record the actual route and prompts.
- [ ] **Cancel before import.** Verify zero additions. Retry, import once, reopen Contacts and check every field from A. In portable files expect the work number alone and the extension in Notes. Never count a downloaded file as an import.
- [ ] **Separate capture from import.** If OCR fails, correct the fields manually and continue. If the browser cannot open a file, try the supplied fixture from the phone's Files app. Report each path separately.

## C · Exchange in both directions

- [ ] Remove previous Test نور Cedar 200 records from both test books before starting. If you need to reset a sender between trials, use Forget in My card.

- [ ] On the sending phone open **My card → Enter manually**. Use the corrected name, company, title, phone numbers, extension and email in A. Alternatively choose **Import contact** and select the single `ImportMe.vcf` from the kit. For an import, first check that only the name appears in the introduction.
- [ ] Include only **Company** and **Work** with the extension alongside the name. Uncheck Mobile, Email, Job title, Services and Remember. Confirm My card. Check the preview before each handoff.
- [ ] **QR.** Tap Show QR code. Use the other phone's system camera or QR reader to scan the displayed code. Open the contact preview, save it and inspect Contacts. Do not photograph the QR as a paper visiting card. Record a missing contact action separately from an incorrect import.
- [ ] **File.** Remove just the previous test record and confirm it is gone. Use Share contact → save to files if offered, or use Download contacts in the browser. Transfer that new file via a computer or other local file transfer. Open it on the receiver and import it. Do not substitute a fixture for the sender's actual export.
- [ ] **Check the result four times.** Each run should add one Test نور Cedar 200 with Cedar Works, work `+922130000200` and extension 42. No mobile, email, job title, private note or photo. A hidden value appearing is a privacy failure. Remove the fixture after each run. If a route is unavailable, record it and continue with the others.

| Sender → receiver | QR | Contact file |
| --- | --- | --- |
| iPhone → Android | ____ | ____ |
| Android → iPhone | ____ | ____ |

## D · Batch, recovery and cleanup

- [ ] **Real scan.** Use page one of the print kit. Scan all ten, review and correct against page two. Save all ten. Repeat in an empty test book excluding the second printed card, Neel Grey. Expect exactly nine. On installed phones confirm one at a time. A cancelled editor must not silently drop a person. In browsers record the number actually imported from each batch file.
- [ ] **Importer alone.** On each phone, also open `Corrected10.vcf` and `Corrected9.vcf` separately. Expect 200–209 and then 190 plus 192–199. No Cedar 191, duplicate or joined extension digits. See [expected values](mobile.md#reproduce-the-contact-checks). Record time through the last verified contact.
- [ ] **Sharing and cleanup.** Check Copy text in an empty offline note. Open Share text and cancel without sending. Clear cards, use Forget under My card and reload. Verify the batch and profile are gone and external contacts still exist until you remove them. Remove only the test records, images, note and downloaded files.

## Report back

- Use **Pass**, **Fail**, **Blocked** or **Not run** for every case. Include the sender and receiver for transfers. A fallback working does not erase a failure in the original path.
- Copy this line for each result. Include a redacted screenshot only if useful.

> Case and direction | Phone models and OS | App or browser and version | Build | Result | Expected vs actual | Count | Seconds | Steps to repeat

## Setup for the person preparing the phones

- A GitHub branch contains source code. Give the tester the Android debug APK separately and a trusted HTTPS test URL for both browsers. Keep the host running. A private Wi-Fi URL works only on that network. Do not bypass certificate warnings. No hosting account or APK is supplied by the branch.
- With Node 24 installed, run the following from a terminal. The commands create the fictional files locally. Print `output/phone-kit.html` at 100%. The single contact ImportMe.vcf and two batch files are in `output/handoff`.

```sh
git clone --branch feat/mobile-contact-handoff --single-branch https://github.com/qasimmughal03/Taaruf.git
cd Taaruf
git rev-parse --short HEAD
npm ci
npm run phone:kit
npm test -- tests/handoff.test.ts
npm run build
```

- For the browser tests, serve only `apps/web/dist` from the root of a trusted HTTPS test host. See [web setup](../README.md#local-setup). A local gallery-only check can use `npm run preview -- --host 0.0.0.0` on a trusted private network. Open the printed Network URL on the phones. Camera and sharing can be unavailable over plain HTTP.
- For the Android APK or the optional signed iOS build use [installed app instructions](mobile.md#build-from-the-repository-root). iOS requires a Mac, Xcode and signing. Adding a Safari page to the home screen still tests the browser path.
