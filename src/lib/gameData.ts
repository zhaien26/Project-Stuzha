import raw from '../data/game-data.json';
import { ASSET_BASE } from './catalog';
import type { ArtifactSlot, ElementKey, StatKey, WeaponTypeKey } from './gameFacts';

export interface GameCharacter {
  id: string;
  name: string;
  rank: number;
  element: ElementKey;
  weapon: WeaponTypeKey;
  icon: string;
}

export interface GameWeapon {
  id: string;
  name: string;
  rank: number;
  type: WeaponTypeKey;
  icon: string;
  /** The weapon's secondary stat, if it has one. */
  subStat: StatKey | null;
}

export interface SetBonus {
  /** How many pieces switch this bonus on. */
  pieces: number;
  text: string;
}

export interface GameArtifactSet {
  id: string;
  name: string;
  rarity: number;
  bonuses: SetBonus[];
  pieces: Partial<Record<ArtifactSlot, { name: string; icon: string }>>;
}

/** One of a character's three main talents. */
export interface GameTalent {
  /** The id a showcase uses for this talent. */
  skillId: number;
  /** The id a showcase uses for the levels that constellations add to it. */
  proudSkillId: number;
  name: string;
  icon: string;
}

export interface GameConstellation {
  name: string;
  icon: string;
}

export interface GameKit {
  /** Normal attack, elemental skill, elemental burst. */
  talents: readonly [GameTalent, GameTalent, GameTalent];
  /** C1 to C6. */
  constellations: readonly GameConstellation[];
}

type RawCharacter = [string, string, number, ElementKey, WeaponTypeKey, string];
type RawWeapon = [string, string, number, WeaponTypeKey, string, StatKey | null];
interface RawSet {
  id: string;
  name: string;
  rarity: number;
  bonuses: [number, string][];
  pieces: Partial<Record<ArtifactSlot, [string, string]>>;
}
type RawKit = [[number, number, string, string][], [string, string][]];
interface RawGameData {
  generatedAt: string;
  characters: RawCharacter[];
  weapons: RawWeapon[];
  sets: RawSet[];
  kits: Record<string, RawKit>;
  /** Traveler skill depot ("10000007-704") to the Traveler's id in this bundle ("10000007-anemo"). */
  depots: Record<string, string>;
  /** Profile picture id to a character picture name. */
  pfps: Record<string, string>;
}

const data = raw as unknown as RawGameData;

export const CHARACTERS: readonly GameCharacter[] = data.characters.map(([id, name, rank, element, weapon, icon]) => ({
  id,
  name,
  rank,
  element,
  weapon,
  icon,
}));

export const WEAPONS: readonly GameWeapon[] = data.weapons.map(([id, name, rank, type, icon, subStat]) => ({
  id,
  name,
  rank,
  type,
  icon,
  subStat,
}));

export const ARTIFACT_SETS: readonly GameArtifactSet[] = data.sets.map((set) => ({
  id: set.id,
  name: set.name,
  rarity: set.rarity,
  bonuses: set.bonuses.map(([pieces, text]) => ({ pieces, text })),
  pieces: Object.fromEntries(Object.entries(set.pieces).map(([slot, [name, icon]]) => [slot, { name, icon }])),
}));

const charactersById = new Map(CHARACTERS.map((character) => [character.id, character]));
const weaponsById = new Map(WEAPONS.map((weapon) => [weapon.id, weapon]));
const setsById = new Map(ARTIFACT_SETS.map((set) => [set.id, set]));
const kitsById = new Map<string, GameKit>(
  Object.entries(data.kits).map(([id, [talents, constellations]]) => [
    id,
    {
      talents: talents.map(([skillId, proudSkillId, name, icon]) => ({ skillId, proudSkillId, name, icon })) as unknown as GameKit['talents'],
      constellations: constellations.map(([name, icon]) => ({ name, icon })),
    },
  ]),
);

export const GAME_DATA_DATE = data.generatedAt;
export const getCharacter = (id: string | null | undefined) => (id ? charactersById.get(id) : undefined);
export const getWeapon = (id: string | null | undefined) => (id ? weaponsById.get(id) : undefined);
export const getArtifactSet = (id: string | null | undefined) => (id ? setsById.get(id) : undefined);
export const getKit = (characterId: string | null | undefined) => (characterId ? kitsById.get(characterId) : undefined);

/**
 * A showcase names a character by the game's own number, and tells the Traveler apart by skill depot (which
 * carries their element). The bundle has one entry per Traveler element, so the two are joined here.
 */
export function resolveCharacter(avatarId: number, skillDepotId: number | null): GameCharacter | undefined {
  const direct = charactersById.get(String(avatarId));
  if (direct) return direct;
  const travelerId = skillDepotId === null ? undefined : data.depots[`${avatarId}-${skillDepotId}`];
  return travelerId ? charactersById.get(travelerId) : undefined;
}

/** The round profile picture a player chose, as the name of a character picture, when it is one we know. */
export const profilePictureIcon = (pictureId: number): string | undefined => data.pfps[String(pictureId)];

/** Small round-ish portrait, used in grids and lists. */
export const characterIconUrl = (character: Pick<GameCharacter, 'icon'>) => `${ASSET_BASE}/${character.icon}.png`;

/** Large wide key art. Every character has one, but it is a big file, so only detail views and share images use it. */
export const characterSplashUrl = (character: Pick<GameCharacter, 'icon'>) =>
  `${ASSET_BASE}/UI_Gacha_AvatarImg_${character.icon.replace(/^UI_AvatarIcon_/, '')}.png`;

export const weaponIconUrl = (weapon: Pick<GameWeapon, 'icon'>) => `${ASSET_BASE}/${weapon.icon}.png`;

export const artifactIconUrl = (icon: string) => `${ASSET_BASE}/reliquary/${icon}.png`;

/** The picture of a talent or constellation. */
export const talentIconUrl = (icon: string) => `${ASSET_BASE}/${icon}.png`;

/** The picture of a profile picture or character icon by name. */
export const portraitUrl = (icon: string) => `${ASSET_BASE}/${icon}.png`;

/** The picture of one piece of a set, if the set has that piece. */
export function artifactPieceIcon(set: GameArtifactSet | undefined, slot: ArtifactSlot): string | null {
  const piece = set?.pieces[slot];
  return piece ? artifactIconUrl(piece.icon) : null;
}
