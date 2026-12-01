import { Copy, Download, ImageDown, RefreshCw, Share2, TriangleAlert, X } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { isNativeApp } from '../../lib/native';
import { buildShareCard } from '../../lib/showcase/card';
import { canCopyPicture, canSharePicture, copyPicture, imageFileName, saveImage, sharePicture } from '../../lib/showcase/shareActions';
import { renderShareImage } from '../../lib/showcase/shareImage';
import type { ShowcasePlayer } from '../../lib/showcase/types';
import type { CharacterView } from '../../lib/showcase/view';
import { Spinner } from '../ui';

type Preview =
  | { status: 'working' }
  | { status: 'ready'; blob: Blob; url: string; incomplete: boolean }
  | { status: 'error'; message: string };

/** Makes the shareable picture of a showcase character and offers to save, copy or share it. */
export function ShareCharacterDialog({
  view,
  player,
  open,
  onClose,
}: {
  view: CharacterView;
  player: Pick<ShowcasePlayer, 'nickname'>;
  open: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const nameToggle = useId();
  const [preview, setPreview] = useState<Preview>({ status: 'working' });
  const [note, setNote] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [showName, setShowName] = useState(true);
  const hasName = player.nickname.trim().length > 0;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let url: string | null = null;
    setPreview({ status: 'working' });
    setNote('');
    renderShareImage(buildShareCard(view, player, { showName: showName && hasName }))
      .then((result) => {
        if (cancelled) return;
        url = URL.createObjectURL(result.blob);
        setPreview({ status: 'ready', blob: result.blob, url, incomplete: result.incomplete });
      })
      .catch((error: unknown) => {
        if (!cancelled) setPreview({ status: 'error', message: error instanceof Error ? error.message : 'The picture could not be created.' });
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, view, player, showName, hasName, attempt]);

  const run = useCallback(async (task: () => Promise<string>) => {
    setBusy(true);
    setNote('');
    try {
      setNote(await task());
    } catch (error) {
      setNote(error instanceof Error && error.message ? `That did not work: ${error.message}` : 'That did not work. Try again.');
    } finally {
      setBusy(false);
    }
  }, []);

  const filename = imageFileName(view.name);
  const title = `${view.name} · Character showcase`;
  const ready = preview.status === 'ready' ? preview : null;
  const canShare = canSharePicture();
  const canCopy = canCopyPicture();

  return (
    <dialog
      ref={ref}
      aria-label="Share character picture"
      onClose={onClose}
      onClick={(event) => event.target === ref.current && onClose()}
      className="m-auto max-h-[94dvh] w-[min(96vw,56rem)] flex-col overflow-hidden rounded-3xl border border-line-strong bg-surface p-0 text-fg shadow-2xl open:flex"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold">Share picture</h2>
          <p className="truncate text-sm text-muted">{title}</p>
        </div>
        <button type="button" className="btn btn-ghost size-9 shrink-0 p-0" onClick={onClose} aria-label="Close">
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-surface-2 ring-1 ring-line">
          {preview.status === 'working' && (
            <div className="absolute inset-0 grid place-items-center text-sm text-muted" role="status">
              <span className="flex items-center gap-2.5">
                <Spinner className="size-5 text-accent" />
                Drawing your picture…
              </span>
            </div>
          )}
          {ready && <img src={ready.url} alt={`The shareable picture of ${title}`} className="size-full object-contain" />}
          {preview.status === 'error' && (
            <div className="absolute inset-0 grid place-items-center p-6 text-center" role="alert">
              <div>
                <TriangleAlert className="mx-auto size-7 text-bad" aria-hidden="true" />
                <p className="mt-2 font-semibold">The picture could not be made</p>
                <p className="mt-1 text-sm text-muted">{preview.message}</p>
                <button type="button" className="btn btn-soft btn-sm mt-4" onClick={() => setAttempt((count) => count + 1)}>
                  <RefreshCw className="size-4" aria-hidden="true" />
                  Try again
                </button>
              </div>
            </div>
          )}
        </div>

        {ready?.incomplete && (
          <p className="mt-3 flex items-start gap-2 rounded-2xl border border-warn/30 bg-warn/10 px-4 py-3 text-sm" role="status">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              Some pictures could not be loaded, so simple tiles stand in for them. Check your connection and{' '}
              <button type="button" className="font-semibold underline underline-offset-2" onClick={() => setAttempt((count) => count + 1)}>
                try again
              </button>
              .
            </span>
          </p>
        )}

        {hasName && (
          <div className="mt-4 flex items-start gap-3">
            <input
              id={nameToggle}
              type="checkbox"
              checked={showName}
              onChange={(event) => setShowName(event.target.checked)}
              className="mt-1 size-4 shrink-0 accent-[var(--accent)]"
            />
            <label htmlFor={nameToggle} className="text-sm">
              <span className="font-medium">Show my player name</span>
              <span className="block text-muted">Your UID is never put on the picture.</span>
            </label>
          </div>
        )}
      </div>

      <div className="border-t border-line px-5 py-4">
        <div className="flex flex-wrap items-center gap-2.5">
          {canShare && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={!ready || busy}
              onClick={() => ready && void run(async () => ((await sharePicture(ready.blob, filename, title)) === 'done' ? '' : ''))}
            >
              <Share2 className="size-4" aria-hidden="true" />
              Share
            </button>
          )}
          <button
            type="button"
            className={canShare ? 'btn btn-soft' : 'btn btn-primary'}
            disabled={!ready || busy}
            onClick={() =>
              ready &&
              void run(async () => {
                const outcome = await saveImage(ready.blob, filename);
                return outcome === 'done' ? (isNativeApp ? 'Saved.' : 'Downloaded.') : '';
              })
            }
          >
            {isNativeApp ? <ImageDown className="size-4" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
            {isNativeApp ? 'Save image' : 'Download image'}
          </button>
          {canCopy && (
            <button
              type="button"
              className="btn btn-soft"
              disabled={!ready || busy}
              onClick={() =>
                ready &&
                void run(async () => {
                  await copyPicture(ready.blob);
                  return 'Copied. Paste it into Discord or a post.';
                })
              }
            >
              <Copy className="size-4" aria-hidden="true" />
              Copy image
            </button>
          )}
          <p role="status" aria-live="polite" className="min-w-0 flex-1 text-sm text-muted">
            {note}
          </p>
        </div>
      </div>
    </dialog>
  );
}
