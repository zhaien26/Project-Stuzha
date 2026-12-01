import {
  artifactIconUrl,
  artifactPieceIcon,
  getArtifactSet,
  getCharacter,
  getKit,
  getWeapon,
  portraitUrl,
  profilePictureIcon,
  resolveCharacter,
  talentIconUrl,
  weaponIconUrl,
  type GameArtifactSet,
  type GameCharacter,
  type GameWeapon,
} from '../gameData';
import { SLOTS, type ArtifactSlot, type ElementKey, type StatEntry } from '../gameFacts';
import { attributeRows, type AttributeRow } from './attributes';
import type { ShowcaseArtifact, ShowcaseCharacter, ShowcasePlayer, ShowcaseWeapon } from './types';

/**
 * Joins what a showcase says (numbers) with what the game data bundle knows (names, pictures, set bonuses), once,
 * so screens and the share picture draw from the same finished facts. Anything the bundle does not know about, such
 * as a character released after it was made, still gets a card with its numbers.
 */

export const TALENT_KINDS = ['normal', 'skill', 'burst'] as const;
export type TalentKind = (typeof TALENT_KINDS)[number];
export const TALENT_LABEL: Record<TalentKind, string> = {
  normal: 'Normal Attack',
  skill: 'Elemental Skill',
  burst: 'Elemental Burst',
};
export const TALENT_SHORT: Record<TalentKind, string> = { normal: 'Attack', skill: 'Skill', burst: 'Burst' };

/** The highest level a character or weapon can have at each ascension. */
const CHARACTER_CAPS = [20, 40, 50, 60, 70, 80, 90] as const;
const WEAPON_CAPS = [20, 40, 50, 60, 70, 80, 90] as const;
const WEAPON_CAPS_LOW_RARITY = [20, 40, 50, 60, 70] as const;

export interface TalentView {
  kind: TalentKind;
  label: string;
  /** The talent's own name, when the bundle knows this character. */
  name: string | null;
  iconUrl: string | null;
  /** The level the player trained it to, if the answer said. */
  base: number | null;
  /** Levels added by constellations. */
  extra: number;
  /** What the game shows: trained level plus constellation levels. */
  total: number | null;
}

export interface ConstellationView {
  /** 1 to 6. */
  number: number;
  name: string;
  iconUrl: string | null;
  unlocked: boolean;
}

export interface WeaponView {
  name: string;
  data: GameWeapon | undefined;
  rarity: number;
  iconUrl: string | null;
  level: number | null;
  maxLevel: number | null;
  refinement: number;
  baseAtk: number | null;
  sub: StatEntry | null;
}

export interface ArtifactView {
  slot: ArtifactSlot;
  set: GameArtifactSet | undefined;
  setName: string;
  pieceName: string;
  rarity: number;
  iconUrl: string | null;
  level: number;
  main: StatEntry | null;
  subs: StatEntry[];
  /** CRIT Value of the substats: twice the CRIT Rate plus CRIT DMG. */
  critValue: number;
}

export interface SetSummary {
  setId: string;
  name: string;
  pieces: number;
  bonuses: { pieces: number; text: string; active: boolean }[];
}

export interface CharacterView {
  raw: ShowcaseCharacter;
  /** Null when this character is newer than the game data bundle. */
  game: GameCharacter | undefined;
  name: string;
  element: ElementKey | null;
  rank: number | null;
  level: number | null;
  maxLevel: number | null;
  constellation: number;
  friendship: number | null;
  attributes: AttributeRow[];
  talents: TalentView[];
  constellations: ConstellationView[];
  weapon: WeaponView | null;
  /** All five slots in the game's order; null where nothing is equipped. */
  artifacts: { slot: ArtifactSlot; piece: ArtifactView | null }[];
  sets: SetSummary[];
  /** CRIT Value of all equipped artifacts together. */
  critValue: number;
  /** True when the character, weapon or an artifact set is newer than the game data bundle, so some names are missing. */
  incomplete: boolean;
}

export const critValueOf = (subs: readonly StatEntry[]) =>
  subs.reduce((sum, sub) => sum + (sub.stat === 'critRate' ? sub.value * 2 : sub.stat === 'critDmg' ? sub.value : 0), 0);

function talentViews(raw: ShowcaseCharacter, game: GameCharacter | undefined): TalentView[] {
  const kit = getKit(game?.id);
  if (kit) {
    return kit.talents.map((talent, index) => {
      const kind = TALENT_KINDS[index];
      const trained = raw.skillLevels[String(talent.skillId)];
      const base = trained !== undefined && trained > 0 ? trained : null;
      const extra = raw.extraLevels[String(talent.proudSkillId)] ?? 0;
      return {
        kind,
        label: TALENT_LABEL[kind],
        name: talent.name,
        iconUrl: talentIconUrl(talent.icon),
        base,
        extra,
        total: base === null ? null : base + extra,
      };
    });
  }
  // A character the bundle does not know: the three levels the game lists, in order, with no names or bonuses.
  const listed = Object.entries(raw.skillLevels)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([, level]) => level)
    .filter((level) => level > 0);
  return TALENT_KINDS.map((kind, index) => ({
    kind,
    label: TALENT_LABEL[kind],
    name: null,
    iconUrl: null,
    base: listed[index] ?? null,
    extra: 0,
    total: listed[index] ?? null,
  }));
}

function weaponView(raw: ShowcaseWeapon | null): WeaponView | null {
  if (!raw) return null;
  const data = getWeapon(String(raw.itemId));
  const rarity = data?.rank ?? raw.rarity;
  const caps = rarity <= 2 ? WEAPON_CAPS_LOW_RARITY : WEAPON_CAPS;
  return {
    name: data?.name ?? 'Unknown weapon',
    data,
    rarity,
    iconUrl: data ? weaponIconUrl(data) : raw.icon ? weaponIconUrl({ icon: raw.icon }) : null,
    level: raw.level,
    maxLevel: raw.ascension === null ? null : (caps[Math.min(raw.ascension, caps.length - 1)] ?? null),
    refinement: raw.refinement,
    baseAtk: raw.baseAtk,
    sub: raw.sub,
  };
}

function artifactView(raw: ShowcaseArtifact): ArtifactView {
  const set = getArtifactSet(raw.setId === null ? null : String(raw.setId));
  const own = raw.icon ? artifactIconUrl(raw.icon) : null;
  return {
    slot: raw.slot,
    set,
    setName: set?.name ?? 'Unknown set',
    pieceName: set?.pieces[raw.slot]?.name ?? '',
    rarity: set?.rarity ?? raw.rarity,
    iconUrl: artifactPieceIcon(set, raw.slot) ?? own,
    level: raw.level,
    main: raw.main,
    subs: raw.subs,
    critValue: critValueOf(raw.subs),
  };
}

/** Which sets are worn, how many pieces of each, and which of their bonuses are switched on. */
export function setSummaries(artifacts: readonly ShowcaseArtifact[]): SetSummary[] {
  const counts = new Map<number, number>();
  for (const piece of artifacts) if (piece.setId !== null) counts.set(piece.setId, (counts.get(piece.setId) ?? 0) + 1);
  return [...counts.entries()]
    .map(([setId, pieces]) => {
      const set = getArtifactSet(String(setId));
      return {
        setId: String(setId),
        name: set?.name ?? 'Unknown set',
        pieces,
        bonuses: (set?.bonuses ?? []).map((bonus) => ({ ...bonus, active: pieces >= bonus.pieces })),
      };
    })
    .sort((a, b) => b.pieces - a.pieces || a.name.localeCompare(b.name));
}

/** How a set line reads in short form: "4 Gilded Dreams" or "2 Noblesse Oblige + 2 Gladiator's Finale". */
export function setHeadline(summaries: readonly SetSummary[]): string {
  const relevant = summaries.filter((summary) => summary.pieces >= 2 || summary.bonuses.some((bonus) => bonus.pieces === 1 && bonus.active));
  return relevant.map((summary) => `${summary.pieces >= 4 ? 4 : summary.pieces} ${summary.name}`).join(' + ');
}

export interface CharacterLabel {
  game: GameCharacter | undefined;
  name: string;
  element: ElementKey | null;
}

const TRAVELERS: Record<number, string> = { 10000005: 'Aether', 10000007: 'Lumine' };

/**
 * Just the name and element of a character, for when only their number is known (a player who hides their
 * details still shows who is on display). The Traveler's element is not known without their skill depot.
 */
export function describeCharacter(avatarId: number, skillDepotId: number | null = null): CharacterLabel {
  const game = resolveCharacter(avatarId, skillDepotId);
  return { game, name: game?.name ?? TRAVELERS[avatarId] ?? 'Unknown character', element: game?.element ?? null };
}

export function buildCharacterView(raw: ShowcaseCharacter): CharacterView {
  const game = resolveCharacter(raw.avatarId, raw.skillDepotId);
  const kit = getKit(game?.id);
  const equipped = new Map(raw.artifacts.map((piece) => [piece.slot, piece]));
  const weapon = weaponView(raw.weapon);
  const artifacts = SLOTS.map((slot) => {
    const piece = equipped.get(slot);
    return { slot, piece: piece ? artifactView(piece) : null };
  });

  return {
    raw,
    game,
    name: game?.name ?? 'Unknown character',
    element: game?.element ?? null,
    rank: game?.rank ?? null,
    level: raw.level,
    maxLevel: raw.ascension === null ? null : (CHARACTER_CAPS[Math.min(raw.ascension, CHARACTER_CAPS.length - 1)] ?? null),
    constellation: raw.constellation,
    friendship: raw.friendship,
    attributes: attributeRows(raw.stats, game?.element ?? null),
    talents: talentViews(raw, game),
    constellations: Array.from({ length: 6 }, (_, index) => ({
      number: index + 1,
      name: kit?.constellations[index]?.name ?? `Constellation ${index + 1}`,
      iconUrl: kit?.constellations[index] ? talentIconUrl(kit.constellations[index].icon) : null,
      unlocked: index < raw.constellation,
    })),
    weapon,
    artifacts,
    sets: setSummaries(raw.artifacts),
    critValue: raw.artifacts.reduce((sum, piece) => sum + critValueOf(piece.subs), 0),
    incomplete: !game || (weapon !== null && !weapon.data) || artifacts.some(({ piece }) => piece !== null && !piece.set),
  };
}

/** The character a player's profile picture shows, when it is one the bundle knows. */
export function profilePictureUrl(player: Pick<ShowcasePlayer, 'pictureAvatarId' | 'pictureId'>): string | null {
  if (player.pictureId !== null) {
    const icon = profilePictureIcon(player.pictureId);
    if (icon) return portraitUrl(icon);
  }
  const character = player.pictureAvatarId === null ? undefined : getCharacter(String(player.pictureAvatarId));
  return character ? portraitUrl(character.icon) : null;
}
