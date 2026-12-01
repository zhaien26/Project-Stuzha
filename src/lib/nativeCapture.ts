import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { PluginListenerHandle } from '@capacitor/core';
import { WishbookNative, type CaptureSnapshot, type NativeInfo, type WishbookNativePlugin } from './native';

const IDLE: CaptureSnapshot = {
  phase: 'idle',
  message: 'Not started',
  pairingPortFound: false,
  linesScanned: 0,
  hasLink: false,
  updatedAt: 0,
};

export interface CaptureView {
  /** True once the app has been asked about the phone. */
  ready: boolean;
  info: NativeInfo | null;
  capture: CaptureSnapshot;
  /** A button press is being handled. */
  busy: boolean;
  /** Something that went wrong talking to the phone, not a capture problem. */
  error: string | null;
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : typeof error === 'string' ? error : 'Something went wrong.');

/**
 * Wraps the Android plugin for the screen: keeps the latest capture state, collects the captured link
 * exactly once, and turns button presses into plugin calls. No React in here, so it is easy to test.
 */
export class NativeCaptureController {
  private view: CaptureView = { ready: false, info: null, capture: IDLE, busy: false, error: null };
  private readonly listeners = new Set<() => void>();
  private handle: PluginListenerHandle | null = null;
  private generation = 0;
  private collecting = false;

  constructor(
    private readonly plugin: WishbookNativePlugin,
    private readonly onLink: (link: string) => void,
  ) {}

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  readonly getSnapshot = () => this.view;

  private set(patch: Partial<CaptureView>) {
    this.view = { ...this.view, ...patch };
    this.listeners.forEach((listener) => listener());
  }

  /** Starts listening to the phone. Safe to call again after dispose(), as React does in development. */
  async init(): Promise<void> {
    const generation = ++this.generation;
    try {
      const handle = await this.plugin.addListener('captureState', (state) => {
        if (generation === this.generation) this.accept(state);
      });
      if (generation !== this.generation) {
        void handle.remove();
        return;
      }
      this.handle = handle;
      const info = await this.plugin.getInfo();
      if (generation !== this.generation) return;
      this.set({ ready: true, info, capture: info.state, error: null });
      void this.collectLink(info.state);
    } catch (error) {
      if (generation === this.generation) this.set({ ready: true, error: messageOf(error) });
    }
  }

  dispose(): void {
    this.generation += 1;
    void this.handle?.remove();
    this.handle = null;
  }

  private accept(state: CaptureSnapshot) {
    this.set({ capture: state });
    void this.collectLink(state);
  }

  /** The link is never sent in an event; it is fetched once, here, when the phone says it is ready. */
  private async collectLink(state: CaptureSnapshot): Promise<void> {
    if (!state.hasLink || this.collecting) return;
    this.collecting = true;
    try {
      const { link } = await this.plugin.consumeLink();
      if (link) this.onLink(link);
    } catch (error) {
      this.set({ error: messageOf(error) });
    } finally {
      this.collecting = false;
    }
  }

  private async run(task: () => Promise<void>): Promise<void> {
    this.set({ busy: true, error: null });
    try {
      await task();
    } catch (error) {
      this.set({ error: messageOf(error) });
    } finally {
      this.set({ busy: false });
    }
  }

  /** Asks for permissions, then starts. Capture still works if a permission is refused. */
  start(): Promise<void> {
    return this.run(async () => {
      const granted = await this.plugin.askPermissions().catch(() => null);
      if (granted && this.view.info) this.set({ info: { ...this.view.info, ...granted } });
      await this.plugin.startCapture();
    });
  }

  stop(): Promise<void> {
    return this.run(() => this.plugin.stopCapture());
  }

  submitCode(code: string): Promise<void> {
    const digits = code.replace(/\D/g, '').slice(0, 6);
    return this.run(() => this.plugin.submitPairingCode({ code: digits }));
  }

  submitPort(kind: 'pairing' | 'connect', port: number): Promise<void> {
    return this.run(() => this.plugin.submitPort({ kind, port }));
  }

  openDeveloperSettings(): Promise<void> {
    return this.run(() => this.plugin.openDeveloperSettings());
  }

  resetPairing(): Promise<void> {
    return this.run(() => this.plugin.resetPairing());
  }

  /** A plain-text report to paste into a message. Holds no wish link and no pairing code. */
  async diagnostics(): Promise<string> {
    const { lines, info } = await this.plugin.getDiagnostics();
    const phase = this.view.capture;
    return [info, `phase: ${phase.phase} | lines scanned: ${phase.linesScanned}`, '', ...lines].join('\n');
  }
}

/** The capture controller as a React hook. `onLink` receives the captured link once. */
export function useNativeCapture(onLink: (link: string) => void) {
  const latest = useRef(onLink);
  latest.current = onLink;
  const [controller] = useState(() => new NativeCaptureController(WishbookNative, (link) => latest.current(link)));

  useEffect(() => {
    void controller.init();
    return () => controller.dispose();
  }, [controller]);

  const view = useSyncExternalStore(controller.subscribe, controller.getSnapshot);
  return { controller, view };
}
