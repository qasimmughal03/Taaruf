# Direct contact entry on installed phones

Taaruf uses the existing local web build with Capacitor 9. The Wi-Fi URL opens a normal browser, including when added to the home screen. To test direct entry install the platform build. Neither mobile project uses a hosted server URL. The initial development bundle ID is `app.taaruf.scanner`. Verify ownership before distribution.

## Build from the repository root

Use Node 24 and `npm ci` in a fresh checkout. Keep the single root lockfile. Repeat the sync for the target OS after web or plugin changes. Copied model files and native web assets are generated locally.

**Android** uses JDK 21 and Android SDK platform 37. Configure the SDK in Android Studio or set ANDROID_HOME. After accepting the relevant SDK licenses, run the following on Windows.

```powershell
npm run mobile:android
apps\web\android\gradlew.bat -p apps/web/android assembleDebug
java tests/AndroidBundle.java
& "$env:ANDROID_HOME\build-tools\37.0.0\apksigner.bat" verify --verbose apps/web/android/app/build/outputs/apk/debug/app-debug.apk
apps\web\android\gradlew.bat -p apps/web/android connectedDebugAndroidTest
```

The Java bundle check reads every web asset from the actual APK. AAPT expands `eng.traineddata.gz` to `eng.traineddata`. The Android backup reader must request the uncompressed file. Recheck this if packaging changes.

For a local test install, use the debug APK on a test phone. Open **Collect cards**, choose a fictional photo and compare the values with the source. Tap **Add to Contacts**, choose the device account if prompted and tap **Save** in Android. On an unknown result check Contacts before retrying. The debug build permits WebView debugging on an authorized development connection. Use test data, and keep the APK out of production distribution.

The device test inspects an insertion intent without opening Contacts. Select a development device in Android Studio using `apps/web/android`. The debug package is under `apps/web/android/app/build/outputs/apk/debug/`. Only a physical test can establish which fields an OEM editor keeps.

**iOS** requires macOS and Xcode. Run `npm run mobile:ios` to create the Swift package symlink and sync the app, then open `apps/web/ios/App/App.xcodeproj`. Set your development team and run on your test device. On Windows `npm run cap -w @taaruf/web -- copy ios` only copies the assets after a build. It cannot build the app. Check ContactsUI notes behavior on device including Apple's [notes entitlement](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.contacts.notes). Never silently omit an opted-in note or request access to read an address book to work around this.

## Temporary files and cancellation

The live camera runs in the WebView. The Android fallback still camera writes a JPEG to the app's Pictures directory. For a selected capture the scanner copies the bytes to memory and requests deletion of the temporary file. Startup also attempts to remove abandoned camera JPEGs. A cancelled picker, interrupted process or failed deletion may leave a file until a subsequent launch. The app cannot erase an original in the system gallery.

**Share contact** creates a separate, approved sender vCard in the app's cache on Android. The chooser uses a temporary read grant scoped to that URI. The app schedules removal after ten minutes and rechecks expired files on the next startup. Suspension can delay removal. Cancelling the chooser never triggers a download or a send. **Share text** uses a separate plain text intent. Android's chooser opening does not establish delivery. Clear cards removes the collected batch, in-memory retries and dependent drafts. Use **Forget** separately for My card. Externally saved contacts, copies, downloads and clipboard history remain under user or OS control.

## Reproduce the contact checks

Run `npm test -- tests/handoff.test.ts` from the root. Use fictional data in a dedicated, unsynced test address book. The two files in `output/handoff/` use different names and numbers so deduplication cannot mask errors. Test the actual OS importer and the installed editor separately. The importer reads a batch. The editor takes one reviewed card at a time.

| File | Expected results in Contacts |
| --- | --- |
| Corrected10.vcf | 10 distinct contacts numbered 200–209, including Test نور Cedar 200 |
| Corrected9.vcf | 9 distinct contacts numbered 190 and 192–199, including Test نور Cedar 190. No Cedar 191 |
| Both | For each three-digit suffix, check mobile `+923000000` and work `+922130000` followed by that suffix. Check the work extension 42 in notes. No appended 42 on either dialable number. No EXCLUDED note. |

Open the files via the browser's download flow too. Record the browser, importer, prompts, elapsed time, actual record counts, name fidelity, number types and missing fields. Save no personal contact data in the report. For the single-file sender flow, select one exported contact under **My card → Import contact**. Expect just the name in the introduction until selecting the work line. Verify its extension survives and the mobile stays hidden.

Use `introduction.txt` as a preloaded fictional incoming message in a separate offline test conversation. Search for Works, copy the whole message and compare an unsent Forward draft with the original. Discard the draft. Never send a message or use personal history.

## What to prove before release

1. Use a fresh isolated test address book and the fictional print kit from `npm run phone:kit`. Record build, device, OS, webview and contact editor. Start offline. Check startup, OCR worker loading, camera grant and denial, gallery fallback, rotation, keyboard and safe areas.
2. Change a digit. Check a flagged number and omit an unapproved detail. Tap Add to Contacts. Inspect the system editor with Unicode, multiple numbers, work fax, extension, website, email, organization, title, postal address and opted-in notes. No photo, raw text, employee ID, unchecked field, unsolicited message, file download or browser chooser may appear.
3. Cancel. Verify no new record, same edits and no success claim. Retry and save, then search Contacts by name and phone. Compare actual fields with the source. Check unknown, unavailable-editor and suspended-app recovery. Never assume a cancelled Android result means the contact was discarded.
4. With ten reviewed contacts, exclude one. Confirm each of the remaining nine once. The ready selection must shrink only on confirmed saves. Check exactly nine records, zero wrong associations and zero duplicates. Repeat in a clean book with all ten. Record the time including system screens, any unsupported fields, cancellations and prompts. Check browser bulk import separately under [TF-004](../README.md#https-phone-checklist).
5. Clear the local batch and forget the sender. Check storage and remove test copies explicitly. Log only aggregate results. Never send an introduction or share a real card.

The [Android insertion intent](https://developer.android.com/identity/providers/contacts-provider/modify-data) and [iOS new contact controller](https://developer.apple.com/documentation/contactsui/cncontactviewcontroller) let the user review the final entry. The code has no contact listing, cloud account integration or background synchronization. System contacts may use the user's configured account.

`npm run test:browser -- native.spec.ts --workers=1` exercises the UI against simulated responses. A green browser test alone does not establish native compilation, device import, note compatibility or real camera behavior.
