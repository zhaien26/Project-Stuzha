import { useCallback, useRef, useState } from 'react';
import { BANNER_ORDER } from './banners';
import { importWishes, type ImportProgress, type ImportSummary } from './importer';
import { isNativeApp } from './native';
import { nativeCallRelay } from './nativeRelay';
import { useWishStore } from './store';

export type ImportPhase =
  | { kind: 'idle' }
  | { kind: 'running'; progress: ImportProgress }
  | { kind: 'done'; summary: ImportSummary }
  | { kind: 'error'; error: Error };

export const idleProgress = (): ImportProgress => ({
  current: null,
  banners: Object.fromEntries(BANNER_ORDER.map((key) => [key, { state: 'waiting', fetched: 0 }])) as ImportProgress['banners'],
});

/**
 * Runs an import and tracks its progress. On the website the wish link goes through the relay;
 * inside the Android app the phone asks HoYoverse itself.
 */
export function useWishImport() {
  const addPulls = useWishStore((state) => state.addPulls);
  const [phase, setPhase] = useState<ImportPhase>({ kind: 'idle' });
  const controller = useRef<AbortController | null>(null);

  /** @returns true when the import finished without an error */
  const start = useCallback(
    async (link: string, options: { full?: boolean } = {}): Promise<boolean> => {
      const abort = new AbortController();
      controller.current = abort;
      setPhase({ kind: 'running', progress: idleProgress() });

      // Judge "already saved" against what was saved before this import began.
      const snapshots = new Map<string, Set<string>>();
      const savedIds = (uid: string) => {
        if (!snapshots.has(uid)) {
          snapshots.set(uid, new Set(useWishStore.getState().pulls[uid]?.map((pull) => pull.id)));
        }
        return snapshots.get(uid)!;
      };

      try {
        const summary = await importWishes(link, {
          full: options.full,
          signal: abort.signal,
          getKnownIds: savedIds,
          callRelay: isNativeApp ? nativeCallRelay : undefined,
          onProgress: (progress) => setPhase({ kind: 'running', progress }),
          onBatch: async (batch) => {
            await addPulls(batch.uid, batch.pulls, { timezone: batch.timezone, region: batch.region });
          },
        });
        setPhase({ kind: 'done', summary });
        return true;
      } catch (error) {
        setPhase({ kind: 'error', error: error instanceof Error ? error : new Error('Something went wrong.') });
        return false;
      } finally {
        controller.current = null;
      }
    },
    [addPulls],
  );

  const cancel = useCallback(() => controller.current?.abort(), []);
  const reset = useCallback(() => setPhase({ kind: 'idle' }), []);

  return { phase, running: phase.kind === 'running', start, cancel, reset };
}
