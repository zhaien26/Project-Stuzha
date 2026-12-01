import type { ArtifactSlot, StatEntry } from '../gameFacts';

/**
 * A player's Character Showcase, reduced to what the screens use. This is also the shape saved on the device,
 * so it holds game numbers (ids, levels, stats) and no names or pictures: those come from the game data bundle
 * when something is drawn, which means a data update improves already-saved showcases too.
 */

/** Bump when the shape changes. A saved showcase with another version is only a cache, so it is simply fetched again. */
export const PROFILE_VERSION = 1;

export interface ShowcasePlayer {
  nickname: string;
  /** Adventure Rank. */
  level: number | null;
  worldLevel: number | null;
  signature: string;
  achievements: number | null;
  abyssFloor: number | null;
  abyssChamber: number | null;
  /** The profile picture, as a character number (older accounts)... */
  pictureAvatarId: number | null;
  /** ...or as a profile picture number (newer accounts). */
  pictureId: number | null;
}

/** One of the characters the player put on display. Present even when they hide the details. */
export interface ShowcaseDisplayEntry {
  avatarId: number;
  level: number | null;
  constellation: number | null;
}

export interface ShowcaseWeapon {
  /** The game's number for this weapon; the same one the game data bundle uses. */
  itemId: number;
  /** The picture's name when the answer carried a trustworthy one. */
  icon: string;
  rarity: number;
  level: number | null;
  ascension: number | null;
  /** 1 to 5. */
  refinement: number;
  baseAtk: number | null;
  sub: StatEntry | null;
}

export interface ShowcaseArtifact {
  slot: ArtifactSlot;
  itemId: number;
  setId: number | null;
  /** The picture's name when the answer carried a trustworthy one. */
  icon: string;
  rarity: number;
  /** 0 to 20. */
  level: number;
  main: StatEntry | null;
  subs: StatEntry[];
}

export interface ShowcaseCharacter {
  /** The game's character number. */
  avatarId: number;
  /** Tells the Traveler's elements apart; the game has no other use for it here. */
  skillDepotId: number | null;
  level: number | null;
  /** 0 to 6. */
  ascension: number | null;
  /** 0 to 6. */
  constellation: number;
  friendship: number | null;
  /** Talent levels by the game's skill id, before the constellation bonus. */
  skillLevels: Record<string, number>;
  /** Levels the constellations add, by the game's proud-skill id. */
  extraLevels: Record<string, number>;
  /** Final numbers by the game's stat number. Percentages are fractions, as the game keeps them. */
  stats: Record<string, number>;
  weapon: ShowcaseWeapon | null;
  artifacts: ShowcaseArtifact[];
}

export interface ShowcaseProfile {
  version: typeof PROFILE_VERSION;
  uid: string;
  /** When this copy was fetched, in milliseconds since 1970. */
  fetchedAt: number;
  /** Seconds before another lookup would return anything new. */
  ttl: number;
  profileUnavailable: boolean;
  player: ShowcasePlayer;
  /** The characters on display, in the player's order. */
  display: ShowcaseDisplayEntry[];
  /** The ones with full details. Empty when the player hides them. */
  characters: ShowcaseCharacter[];
}
