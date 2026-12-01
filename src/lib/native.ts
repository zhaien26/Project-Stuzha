import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';

/** Where the on-phone link capture is. Mirrors the phase ids in the Android code. */
export type CapturePhase =
  | 'idle'
  | 'starting'
  | 'waiting-wireless-debugging'
  | 'waiting-pairing-dialog'
  | 'awaiting-code'
  | 'pairing'
  | 'connecting'
  | 'needs-connect-port'
  | 'listening'
  | 'captured'
  | 'error'
  | 'stopped';

export interface CaptureSnapshot {
  phase: CapturePhase;
  message: string;
  /** Something the person can fix. Never contains the pairing code or the link. */
  problem?: string;
  pairingPortFound: boolean;
  linesScanned: number;
  /** True while a captured link is waiting to be collected. */
  hasLink: boolean;
  updatedAt: number;
}

export interface NativeInfo {
  sdk: number;
  wirelessDebuggingSupported: boolean;
  notificationsEnabled: boolean;
  localNetworkGranted: boolean;
  appVersion: string;
  device: string;
  state: CaptureSnapshot;
}

/** What the Android side of the app offers to the screens. */
export interface WishbookNativePlugin {
  getInfo(): Promise<NativeInfo>;
  askPermissions(): Promise<{ notificationsEnabled: boolean; localNetworkGranted: boolean }>;
  openDeveloperSettings(): Promise<void>;
  startCapture(): Promise<void>;
  stopCapture(): Promise<void>;
  submitPairingCode(options: { code: string }): Promise<void>;
  submitPort(options: { kind: 'pairing' | 'connect'; port: number }): Promise<void>;
  resetPairing(): Promise<void>;
  /** Hands over the captured link once. */
  consumeLink(): Promise<{ link?: string }>;
  getDiagnostics(): Promise<{ lines: string[]; info: string }>;
  /** One request made by the phone itself: to HoYoverse’s wish history, or to Enka.Network for a Character Showcase. Nothing else is allowed. */
  httpGet(options: { url: string }): Promise<{ status: number; body: string }>;
  /** Opens Android's "Save as" picker. Send `text` for a text file, or `base64` for a picture. */
  saveFile(options: { filename: string; mimeType: string; text?: string; base64?: string }): Promise<{ saved: boolean }>;
  /** Opens Android's share sheet with a picture, so it can go to Discord, a chat or a feed. */
  shareImage(options: { filename: string; title: string; base64: string }): Promise<void>;
  setSystemBars(options: { dark: boolean }): Promise<void>;
  addListener(eventName: 'captureState', listener: (state: CaptureSnapshot) => void): Promise<PluginListenerHandle>;
}

/** True inside the Android app, false on the website. */
export const isNativeApp = Capacitor.isNativePlatform();

export const WishbookNative = registerPlugin<WishbookNativePlugin>('WishbookNative');
