import { createStore, del, delMany, get, keys, set, type UseStore } from 'idb-keyval';
import type { ShowcaseProfile } from './showcase/types';
import type { AccountMeta, Pull } from './types';

/**
 * Everything is saved in the browser's IndexedDB, which has room for tens of thousands of
 * wishes. Nothing here ever leaves the device.
 */

export interface StoredMeta {
  accounts: AccountMeta[];
  activeUid: string | null;
}

export interface Snapshot extends StoredMeta {
  pulls: Record<string, Pull[]>;
}

const META_KEY = 'meta';
const pullsKey = (uid: string) => `pulls:${uid}`;

let database: UseStore | undefined;
const db = () => (database ??= createStore('wishbook', 'data'));

export async function loadSnapshot(): Promise<Snapshot> {
  const meta = (await get<StoredMeta>(META_KEY, db())) ?? { accounts: [], activeUid: null };
  const pulls: Record<string, Pull[]> = {};
  for (const account of meta.accounts) {
    pulls[account.uid] = (await get<Pull[]>(pullsKey(account.uid), db())) ?? [];
  }
  return { ...meta, pulls };
}

export const saveMeta = (meta: StoredMeta) => set(META_KEY, meta, db());

export const savePulls = (uid: string, pulls: Pull[]) => set(pullsKey(uid), pulls, db());

export const deletePulls = (uid: string) => del(pullsKey(uid), db());

/**
 * The Character Showcase keeps a saved copy of what Enka.Network last said about each UID, so the screen opens
 * instantly and works offline. It is only a cache: it can always be fetched again, and it sits under its own keys.
 */
const SHOWCASE_PREFIX = 'showcase:';
const SHOWCASE_SELECTED_KEY = 'showcase-selected';
const showcaseKey = (uid: string) => `${SHOWCASE_PREFIX}${uid}`;

const showcaseKeys = async () =>
  (await keys(db())).filter((key): key is string => typeof key === 'string' && key.startsWith(SHOWCASE_PREFIX));

export async function loadShowcases(): Promise<unknown[]> {
  return Promise.all((await showcaseKeys()).map((key) => get<unknown>(key, db())));
}

export const saveShowcase = (profile: ShowcaseProfile) => set(showcaseKey(profile.uid), profile, db());

export const deleteShowcase = (uid: string) => del(showcaseKey(uid), db());

export async function deleteAllShowcases(): Promise<void> {
  await delMany([...(await showcaseKeys()), SHOWCASE_SELECTED_KEY], db());
}

export const loadShowcaseSelection = async (): Promise<string | null> => (await get<string>(SHOWCASE_SELECTED_KEY, db())) ?? null;

export const saveShowcaseSelection = (uid: string) => set(SHOWCASE_SELECTED_KEY, uid, db());

/**
 * Version 2.0 had a Builds screen. It is gone, but whatever people saved there is still under this key, untouched.
 * Settings offers to save it as a file or delete it; nothing else reads or writes it.
 */
const LEGACY_BUILDS_KEY = 'builds';

export const loadLegacyBuilds = async (): Promise<unknown[]> => {
  const saved = await get<unknown>(LEGACY_BUILDS_KEY, db());
  return Array.isArray(saved) ? saved : [];
};

export const deleteLegacyBuilds = () => del(LEGACY_BUILDS_KEY, db());

export async function deleteEverything(accountIds: readonly string[]): Promise<void> {
  await delMany([META_KEY, ...accountIds.map(pullsKey)], db());
}

/** Asks the browser not to clear saved data when space runs low. Best effort. */
export async function requestPersistence(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
