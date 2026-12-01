/**
 * Fixed facts about the game that the screens need: elements, weapon types, artifact slots and the stats
 * that weapons and artifacts can carry. Nothing here depends on the game data bundle, so it is cheap to import.
 */

export const ELEMENTS = ['pyro', 'hydro', 'anemo', 'electro', 'dendro', 'cryo', 'geo'] as const;
export type ElementKey = (typeof ELEMENTS)[number];
export const ELEMENT_LABEL: Record<ElementKey, string> = {
  pyro: 'Pyro',
  hydro: 'Hydro',
  anemo: 'Anemo',
  electro: 'Electro',
  dendro: 'Dendro',
  cryo: 'Cryo',
  geo: 'Geo',
};

export const WEAPON_TYPES = ['sword', 'claymore', 'polearm', 'bow', 'catalyst'] as const;
export type WeaponTypeKey = (typeof WEAPON_TYPES)[number];
export const WEAPON_TYPE_LABEL: Record<WeaponTypeKey, string> = {
  sword: 'Sword',
  claymore: 'Claymore',
  polearm: 'Polearm',
  bow: 'Bow',
  catalyst: 'Catalyst',
};

export const SLOTS = ['flower', 'plume', 'sands', 'goblet', 'circlet'] as const;
export type ArtifactSlot = (typeof SLOTS)[number];
export const SLOT_LABEL: Record<ArtifactSlot, string> = {
  flower: 'Flower of Life',
  plume: 'Plume of Death',
  sands: 'Sands of Eon',
  goblet: 'Goblet of Eonothem',
  circlet: 'Circlet of Logos',
};
export const SLOT_SHORT: Record<ArtifactSlot, string> = {
  flower: 'Flower',
  plume: 'Plume',
  sands: 'Sands',
  goblet: 'Goblet',
  circlet: 'Circlet',
};

export type StatKey =
  | 'hp'
  | 'hpPct'
  | 'atk'
  | 'atkPct'
  | 'def'
  | 'defPct'
  | 'em'
  | 'er'
  | 'critRate'
  | 'critDmg'
  | 'healing'
  | 'pyro'
  | 'hydro'
  | 'anemo'
  | 'electro'
  | 'dendro'
  | 'cryo'
  | 'geo'
  | 'physical';

export interface StatInfo {
  label: string;
  /** Short enough for a small badge. */
  short: string;
  /** Shown with a % sign. */
  percent: boolean;
}

export const STAT_INFO: Record<StatKey, StatInfo> = {
  hp: { label: 'HP', short: 'HP', percent: false },
  hpPct: { label: 'HP%', short: 'HP%', percent: true },
  atk: { label: 'ATK', short: 'ATK', percent: false },
  atkPct: { label: 'ATK%', short: 'ATK%', percent: true },
  def: { label: 'DEF', short: 'DEF', percent: false },
  defPct: { label: 'DEF%', short: 'DEF%', percent: true },
  em: { label: 'Elemental Mastery', short: 'EM', percent: false },
  er: { label: 'Energy Recharge', short: 'ER', percent: true },
  critRate: { label: 'CRIT Rate', short: 'CRIT Rate', percent: true },
  critDmg: { label: 'CRIT DMG', short: 'CRIT DMG', percent: true },
  healing: { label: 'Healing Bonus', short: 'Healing', percent: true },
  pyro: { label: 'Pyro DMG Bonus', short: 'Pyro DMG', percent: true },
  hydro: { label: 'Hydro DMG Bonus', short: 'Hydro DMG', percent: true },
  anemo: { label: 'Anemo DMG Bonus', short: 'Anemo DMG', percent: true },
  electro: { label: 'Electro DMG Bonus', short: 'Electro DMG', percent: true },
  dendro: { label: 'Dendro DMG Bonus', short: 'Dendro DMG', percent: true },
  cryo: { label: 'Cryo DMG Bonus', short: 'Cryo DMG', percent: true },
  geo: { label: 'Geo DMG Bonus', short: 'Geo DMG', percent: true },
  physical: { label: 'Physical DMG Bonus', short: 'Physical DMG', percent: true },
};

export const STAT_KEYS = Object.keys(STAT_INFO) as StatKey[];
export const isStatKey = (value: unknown): value is StatKey => typeof value === 'string' && value in STAT_INFO;

export interface StatEntry {
  stat: StatKey;
  value: number;
}

const whole = new Intl.NumberFormat('en-US');

/** "4,780" for flat stats and "46.6%" for percentages. */
export function formatStatValue(stat: StatKey, value: number): string {
  return STAT_INFO[stat].percent ? `${value.toFixed(1)}%` : whole.format(Math.round(value));
}

/** Crit stats read in gold, like in the game's own screens. */
export const isCritStat = (stat: StatKey) => stat === 'critRate' || stat === 'critDmg';

/** Safe for a file name: "Raiden Shogun" becomes "raiden-shogun". */
export function slug(text: string, fallback = 'picture'): string {
  return (
    text
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || fallback
  );
}
