import { downloadText } from './format';
import { isNativeApp, WishbookNative } from './native';

/**
 * Saves a text file. The website downloads it; the app opens Android's "Save as" picker, because a
 * WebView cannot download files on its own.
 */
export async function saveTextFile(filename: string, content: string, mime: string): Promise<void> {
  if (!isNativeApp) {
    downloadText(filename, content, mime);
    return;
  }
  await WishbookNative.saveFile({ filename, mimeType: mime.split(';')[0], text: content });
}
