/**
 * What a showcase lookup hands back. The same shapes are used by the website's relay and by the Android app,
 * which makes the request from the phone itself.
 */

/** Genshin Impact UIDs are nine digits, or ten on the newest servers. */
export const UID_PATTERN = /^[1-9]\d{8,9}$/;
export const isValidUid = (value: unknown): value is string => typeof value === 'string' && UID_PATTERN.test(value);

export const SHOWCASE_ERROR_CODES = [
  'BAD_REQUEST',
  'WRONG_UID',
  'NOT_FOUND',
  'PROFILE_UNAVAILABLE',
  'MAINTENANCE',
  'RATE_LIMITED',
  'UPSTREAM_ERROR',
  'UNREACHABLE',
] as const;
export type ShowcaseErrorCode = (typeof SHOWCASE_ERROR_CODES)[number];

export interface ShowcaseFailure {
  ok: false;
  code: ShowcaseErrorCode;
  message: string;
}

/**
 * The parts of Enka.Network's answer that the app reads. Anything else it sends, such as details of
 * its own accounts, is dropped before it reaches the screen or the device's storage.
 */
export interface ShowcasePayload {
  uid: string;
  /** Seconds until Enka will look the player up again; asking sooner only returns the same answer. */
  ttl: number;
  /** The game returned the player's characters but not their profile. */
  profileUnavailable: boolean;
  playerInfo: Record<string, unknown>;
  avatarInfoList: Record<string, unknown>[];
}

export interface ShowcaseSuccess {
  ok: true;
  data: ShowcasePayload;
}

export type ShowcaseResponse = ShowcaseSuccess | ShowcaseFailure;
