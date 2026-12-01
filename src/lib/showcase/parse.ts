import type { ShowcasePayload } from '../../../shared/showcase-types.ts';
import { SLOTS, type ArtifactSlot, type StatEntry, type StatKey } from '../gameFacts';
import {
  PROFILE_VERSION,
  type ShowcaseArtifact,
  type ShowcaseCharacter,
  type ShowcaseDisplayEntry,
  type ShowcasePlayer,
  type ShowcaseProfile,
  type ShowcaseWeapon,
} from './types';

/** How the game names the stats an artifact or weapon can carry. */
const PROP_STAT: Record<string, StatKey> = {
  FIGHT_PROP_HP: 'hp',
  FIGHT_PROP_HP_PERCENT: 'hpPct',
  FIGHT_PROP_ATTACK: 'atk',
  FIGHT_PROP_ATTACK_PERCENT: 'atkPct',
  FIGHT_PROP_DEFENSE: 'def',
  FIGHT_PROP_DEFENSE_PERCENT: 'defPct',
  FIGHT_PROP_ELEMENT_MASTERY: 'em',
  FIGHT_PROP_CHARGE_EFFICIENCY: 'er',
  FIGHT_PROP_CRITICAL: 'critRate',
  FIGHT_PROP_CRITICAL_HURT: 'critDmg',
  FIGHT_PROP_HEAL_ADD: 'healing',
  FIGHT_PROP_FIRE_ADD_HURT: 'pyro',
  FIGHT_PROP_WATER_ADD_HURT: 'hydro',
  FIGHT_PROP_WIND_ADD_HURT: 'anemo',
  FIGHT_PROP_ELEC_ADD_HURT: 'electro',
  FIGHT_PROP_GRASS_ADD_HURT: 'dendro',
  FIGHT_PROP_ICE_ADD_HURT: 'cryo',
  FIGHT_PROP_ROCK_ADD_HURT: 'geo',
  FIGHT_PROP_PHYSICAL_ADD_HURT: 'physical',
};

const EQUIP_SLOT: Record<string, ArtifactSlot> = {
  EQUIP_BRACER: 'flower',
  EQUIP_NECKLACE: 'plume',
  EQUIP_SHOES: 'sands',
  EQUIP_RING: 'goblet',
  EQUIP_DRESS: 'circlet',
};

/** Picture names from an answer are only used when they look exactly like the game's own, never as free text. */
const WEAPON_ICON = /^UI_EquipIcon_[A-Za-z0-9_]{1,64}$/;
const ARTIFACT_ICON = /^UI_RelicIcon_\d{3,6}_\d$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function num(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : Number.NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

function int(value: unknown, min: number, max: number): number | null {
  const parsed = num(value);
  return parsed === null || parsed < min || parsed > max ? null : Math.round(parsed);
}

/** Free text from the game: one line, without control or direction-changing characters, and not too long. */
function text(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\p{Cc}\u2028\u2029\u202A-\u202E\u2066-\u2069]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function statEntry(propId: unknown, value: unknown): StatEntry | null {
  const stat = typeof propId === 'string' ? PROP_STAT[propId] : undefined;
  const amount = num(value);
  return stat && amount !== null && amount >= 0 && amount < 100_000 ? { stat, value: amount } : null;
}

/** A level or similar number the game keeps in a character's property list, such as 4001 for the level. */
function property(propMap: unknown, id: string): number | null {
  const entry = isRecord(propMap) ? propMap[id] : undefined;
  return isRecord(entry) ? (num(entry.val) ?? num(entry.ival)) : null;
}

/** Keeps the entries whose key is a number and whose value is a finite number. */
function numberTable(value: unknown, minValue: number, maxValue: number): Record<string, number> {
  const table: Record<string, number> = {};
  if (!isRecord(value)) return table;
  for (const [key, entry] of Object.entries(value)) {
    const parsed = num(entry);
    if (/^\d{1,6}$/.test(key) && parsed !== null && parsed >= minValue && parsed <= maxValue) table[key] = parsed;
  }
  return table;
}

function parseWeapon(equip: Record<string, unknown>): ShowcaseWeapon | null {
  const itemId = int(equip.itemId, 1, 99_999_999);
  if (itemId === null) return null;
  const weapon = isRecord(equip.weapon) ? equip.weapon : {};
  const flat = isRecord(equip.flat) ? equip.flat : {};

  let baseAtk: number | null = null;
  let sub: StatEntry | null = null;
  for (const entry of Array.isArray(flat.weaponStats) ? flat.weaponStats : []) {
    if (!isRecord(entry)) continue;
    if (entry.appendPropId === 'FIGHT_PROP_BASE_ATTACK') baseAtk = num(entry.statValue);
    else sub ??= statEntry(entry.appendPropId, entry.statValue);
  }
  // The game counts refinements from zero.
  const affix = isRecord(weapon.affixMap) ? Object.values(weapon.affixMap)[0] : undefined;

  return {
    itemId,
    icon: typeof flat.icon === 'string' && WEAPON_ICON.test(flat.icon) ? flat.icon : '',
    rarity: int(flat.rankLevel, 1, 5) ?? 1,
    level: int(weapon.level, 1, 100),
    ascension: int(weapon.promoteLevel, 0, 6),
    refinement: (int(affix, 0, 4) ?? 0) + 1,
    baseAtk: baseAtk !== null && baseAtk >= 0 && baseAtk < 5_000 ? baseAtk : null,
    sub,
  };
}

function parseArtifact(equip: Record<string, unknown>): ShowcaseArtifact | null {
  const flat = isRecord(equip.flat) ? equip.flat : {};
  const slot = typeof flat.equipType === 'string' ? EQUIP_SLOT[flat.equipType] : undefined;
  const itemId = int(equip.itemId, 1, 99_999_999);
  if (!slot || itemId === null) return null;
  const reliquary = isRecord(equip.reliquary) ? equip.reliquary : {};

  const main = isRecord(flat.reliquaryMainstat) ? statEntry(flat.reliquaryMainstat.mainPropId, flat.reliquaryMainstat.statValue) : null;
  const subs: StatEntry[] = [];
  for (const entry of Array.isArray(flat.reliquarySubstats) ? flat.reliquarySubstats : []) {
    const sub = isRecord(entry) ? statEntry(entry.appendPropId, entry.statValue) : null;
    if (sub && subs.length < 4) subs.push(sub);
  }

  return {
    slot,
    itemId,
    setId: int(flat.setId, 1, 99_999_999),
    icon: typeof flat.icon === 'string' && ARTIFACT_ICON.test(flat.icon) ? flat.icon : '',
    rarity: int(flat.rankLevel, 1, 5) ?? 1,
    // The game stores the level plus one.
    level: Math.min(20, Math.max(0, (int(reliquary.level, 1, 21) ?? 1) - 1)),
    main,
    subs,
  };
}

function parseCharacter(raw: Record<string, unknown>): ShowcaseCharacter | null {
  const avatarId = int(raw.avatarId, 1, 999_999_999);
  if (avatarId === null) return null;

  let weapon: ShowcaseWeapon | null = null;
  const artifacts = new Map<ArtifactSlot, ShowcaseArtifact>();
  for (const equip of Array.isArray(raw.equipList) ? raw.equipList : []) {
    if (!isRecord(equip)) continue;
    const kind = isRecord(equip.flat) ? equip.flat.itemType : undefined;
    if (kind === 'ITEM_WEAPON') weapon ??= parseWeapon(equip);
    else if (kind === 'ITEM_RELIQUARY') {
      const artifact = parseArtifact(equip);
      if (artifact && !artifacts.has(artifact.slot)) artifacts.set(artifact.slot, artifact);
    }
  }

  const fetter = isRecord(raw.fetterInfo) ? raw.fetterInfo : {};
  return {
    avatarId,
    skillDepotId: int(raw.skillDepotId, 1, 999_999),
    level: int(property(raw.propMap, '4001'), 1, 100),
    ascension: int(property(raw.propMap, '1002'), 0, 6),
    constellation: Array.isArray(raw.talentIdList) ? Math.min(6, raw.talentIdList.length) : 0,
    friendship: int(fetter.expLevel, 1, 10),
    skillLevels: numberTable(raw.skillLevelMap, 0, 30),
    extraLevels: numberTable(raw.proudSkillExtraLevelMap, 0, 10),
    stats: numberTable(raw.fightPropMap, -100_000, 10_000_000),
    weapon,
    artifacts: SLOTS.flatMap((slot) => artifacts.get(slot) ?? []),
  };
}

function parsePlayer(info: Record<string, unknown>): ShowcasePlayer {
  const picture = isRecord(info.profilePicture) ? info.profilePicture : {};
  return {
    nickname: text(info.nickname, 40),
    level: int(info.level, 1, 100),
    worldLevel: int(info.worldLevel, 0, 20),
    signature: text(info.signature, 120),
    achievements: int(info.finishAchievementNum, 0, 100_000),
    abyssFloor: int(info.towerFloorIndex, 0, 20),
    abyssChamber: int(info.towerLevelIndex, 0, 20),
    pictureAvatarId: int(picture.avatarId, 1, 999_999_999),
    pictureId: int(picture.id, 1, 99_999_999),
  };
}

function parseDisplay(list: unknown): ShowcaseDisplayEntry[] {
  const entries: ShowcaseDisplayEntry[] = [];
  for (const raw of Array.isArray(list) ? list : []) {
    if (!isRecord(raw)) continue;
    const avatarId = int(raw.avatarId, 1, 999_999_999);
    if (avatarId === null || entries.some((entry) => entry.avatarId === avatarId)) continue;
    entries.push({ avatarId, level: int(raw.level, 1, 100), constellation: int(raw.talentLevel, 0, 6) });
  }
  return entries.slice(0, 8);
}

/** Turns Enka's answer into the saved shape. Anything unexpected is dropped; nothing here can throw on odd input. */
export function parseShowcase(payload: ShowcasePayload, fetchedAt: number = Date.now()): ShowcaseProfile {
  const info = isRecord(payload.playerInfo) ? payload.playerInfo : {};
  const display = parseDisplay(info.showAvatarInfoList);
  const characters = (Array.isArray(payload.avatarInfoList) ? payload.avatarInfoList : []).flatMap((raw) =>
    isRecord(raw) ? (parseCharacter(raw) ?? []) : [],
  );

  // Show them in the order the player chose.
  const rank = (avatarId: number) => {
    const index = display.findIndex((entry) => entry.avatarId === avatarId);
    return index === -1 ? display.length : index;
  };
  characters.sort((a, b) => rank(a.avatarId) - rank(b.avatarId));

  return {
    version: PROFILE_VERSION,
    uid: payload.uid,
    fetchedAt,
    ttl: payload.ttl,
    profileUnavailable: payload.profileUnavailable,
    player: parsePlayer(info),
    display,
    characters: characters.slice(0, 8),
  };
}

/** Is this something `parseShowcase` produced, in the current shape? Used on what was saved on the device. */
export function isStoredProfile(value: unknown): value is ShowcaseProfile {
  return (
    isRecord(value) &&
    value.version === PROFILE_VERSION &&
    typeof value.uid === 'string' &&
    typeof value.fetchedAt === 'number' &&
    typeof value.ttl === 'number' &&
    isRecord(value.player) &&
    Array.isArray(value.display) &&
    Array.isArray(value.characters) &&
    value.characters.every((character) => isRecord(character) && typeof character.avatarId === 'number')
  );
}
