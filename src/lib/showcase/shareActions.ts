import { slug } from '../gameFacts';
import { isNativeApp, WishbookNative } from '../native';

export type ShareOutcome = 'done' | 'cancelled';

/** "stuzha-raiden-shogun.png" */
export const imageFileName = (characterName: string) => `stuzha-${slug(characterName, 'character')}.png`;

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error ?? new Error('The picture could not be read.'));
    reader.readAsDataURL(blob);
  });
}

/** Saves the picture: through Android's "Save as" picker in the app, as a download on the website. */
export async function saveImage(blob: Blob, filename: string): Promise<ShareOutcome> {
  if (isNativeApp) {
    const { saved } = await WishbookNative.saveFile({ filename, mimeType: 'image/png', base64: await blobToBase64(blob) });
    return saved ? 'done' : 'cancelled';
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'done';
}

/** Can this device hand a picture to its share sheet? Always in the app; in browsers that support file sharing. */
export function canSharePicture(): boolean {
  if (isNativeApp) return true;
  try {
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
}

export async function sharePicture(blob: Blob, filename: string, title: string): Promise<ShareOutcome> {
  if (isNativeApp) {
    await WishbookNative.shareImage({ filename, title, base64: await blobToBase64(blob) });
    return 'done';
  }
  try {
    await navigator.share({ files: [new File([blob], filename, { type: 'image/png' })], title });
    return 'done';
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    throw error;
  }
}

/** Copying a picture to the clipboard works in desktop browsers, not reliably inside the app's web view. */
export const canCopyPicture = () => !isNativeApp && typeof ClipboardItem !== 'undefined' && Boolean(navigator.clipboard?.write);

export async function copyPicture(blob: Blob): Promise<void> {
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
}
