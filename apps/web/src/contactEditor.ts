import { Capacitor, registerPlugin } from "@capacitor/core";
import { reviewedContact } from "@taaruf/shared/export";
import type { Candidate } from "@taaruf/shared/domain";

export const installedApp = Capacitor.isNativePlatform();

const editor = registerPlugin<{
  discardCapture(options: { name: string }): Promise<void>;
  share(options: { text: string } | { vcard: string }): Promise<void>;
  open(contact: ReturnType<typeof reviewedContact>): Promise<{
    status: "saved" | "cancelled" | "unknown";
  }>;
}>("ContactEditor");

export const android = Capacitor.getPlatform() === "android";
export const shareOnAndroid = (content: { text: string } | { vcard: string }) =>
  editor.share(content);

// Capacitor's fallback camera returns a file in our external Pictures directory.
// Detach the bytes before deleting the temporary capture, including for retries.
export async function detachCapture(file: File) {
  if (!android || !/^JPEG_\d{8}_\d{6}_[\d-]+\.jpg$/.test(file.name))
    return file;
  try {
    if (file.size > 14 * 1024 * 1024)
      throw Error("Choose a photo under 14 MB.");
    return new File([await file.arrayBuffer()], file.name, { type: file.type });
  } finally {
    await editor.discardCapture({ name: file.name });
  }
}

export async function openContact(card: Candidate) {
  const result = await editor.open(reviewedContact(card));
  return result.status;
}
