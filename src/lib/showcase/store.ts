import { create } from 'zustand';
import type { ShowcaseErrorCode } from '../../../shared/showcase-types.ts';
import * as storage from '../storage';
import { isStoredProfile } from './parse';
import { lookupShowcase } from './source';
import type { ShowcaseProfile } from './types';

/**
 * Enka.Network says how long its answer stays current (its "ttl"). Asking again before that only returns the same
 * data and counts against everyone's request limit, so a lookup waits for it, and never less than this.
 */
const MIN_WAIT_SECONDS = 30;

/** When another lookup of this saved copy could return anything new, in milliseconds since 1970. */
export const nextLookupAt = (profile: Pick<ShowcaseProfile, 'fetchedAt' | 'ttl'>) =>
  profile.fetchedAt + Math.max(profile.ttl, MIN_WAIT_SECONDS) * 1000;

export interface ShowcaseProblem {
  uid: string;
  code: ShowcaseErrorCode;
  message: string;
}

interface ShowcaseState {
  ready: boolean;
  /** Saved copies, by UID. */
  profiles: Record<string, ShowcaseProfile>;
  /** The UID on screen. */
  selected: string | null;
  /** The UID being looked up right now. */
  loading: string | null;
  problem: ShowcaseProblem | null;

  init: () => Promise<void>;
  select: (uid: string) => void;
  /** Asks Enka.Network for a UID and saves the answer. Resolves true when new data arrived. */
  lookup: (uid: string) => Promise<boolean>;
  dismissProblem: () => void;
  forget: (uid: string) => Promise<void>;
  forgetAll: () => Promise<void>;
}

export const useShowcaseStore = create<ShowcaseState>((set, get) => {
  /** Saving can fail (blocked storage, full disk). The screen keeps working from memory. */
  const persist = async (task: () => Promise<void>) => {
    try {
      await task();
    } catch {
      // A showcase is only a cache; losing the saved copy costs one more lookup.
    }
  };

  return {
    ready: false,
    profiles: {},
    selected: null,
    loading: null,
    problem: null,

    async init() {
      if (get().ready) return;
      try {
        const profiles: Record<string, ShowcaseProfile> = {};
        for (const saved of await storage.loadShowcases()) if (isStoredProfile(saved)) profiles[saved.uid] = saved;
        const remembered = await storage.loadShowcaseSelection();
        const newest = Object.values(profiles).sort((a, b) => b.fetchedAt - a.fetchedAt)[0]?.uid ?? null;
        set({ profiles, selected: remembered && profiles[remembered] ? remembered : newest, ready: true });
      } catch {
        set({ ready: true });
      }
    },

    select(uid) {
      set({ selected: uid, problem: null });
      void persist(() => storage.saveShowcaseSelection(uid));
    },

    async lookup(uid) {
      if (get().loading) return false;
      const known = get().profiles[uid];
      if (known && Date.now() < nextLookupAt(known)) {
        // Nothing newer exists yet; show what is saved.
        get().select(uid);
        return false;
      }

      set({ loading: uid, problem: null });
      const result = await lookupShowcase(uid);
      if (!result.ok) {
        set({ loading: null, problem: { uid, code: result.code, message: result.message } });
        return false;
      }
      set((state) => ({ profiles: { ...state.profiles, [uid]: result.profile }, selected: uid, loading: null }));
      await persist(async () => {
        await storage.saveShowcase(result.profile);
        await storage.saveShowcaseSelection(uid);
      });
      return true;
    },

    dismissProblem() {
      set({ problem: null });
    },

    // Deletions are saved before the screen updates, so a quick reload cannot bring a copy back.
    async forget(uid) {
      await persist(() => storage.deleteShowcase(uid));
      set((state) => {
        const { [uid]: _removed, ...profiles } = state.profiles;
        const selected = state.selected === uid ? (Object.keys(profiles)[0] ?? null) : state.selected;
        return { profiles, selected, problem: null };
      });
    },

    async forgetAll() {
      await persist(() => storage.deleteAllShowcases());
      set({ profiles: {}, selected: null, problem: null });
    },
  };
});
