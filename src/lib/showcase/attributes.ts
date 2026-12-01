import { ELEMENT_LABEL, type ElementKey } from '../gameFacts';

/**
 * A character's attribute screen, from the numbers the game reports. The game gives each stat a number; these are
 * the ones used here. Percentages arrive as fractions (0.52 is 52%).
 */
const PROP = {
  baseHp: 1,
  flatHp: 2,
  hpPercent: 3,
  baseAtk: 4,
  flatAtk: 5,
  atkPercent: 6,
  baseDef: 7,
  flatDef: 8,
  defPercent: 9,
  critRate: 20,
  critDmg: 22,
  energyRecharge: 23,
  healingBonus: 26,
  elementalMastery: 28,
  physicalBonus: 30,
  cooldownReduction: 80,
  shieldStrength: 81,
  maxHp: 2000,
  atk: 2001,
  def: 2002,
} as const;

const ELEMENT_BONUS_PROP: Record<ElementKey, number> = {
  pyro: 40,
  electro: 41,
  hydro: 42,
  dendro: 43,
  anemo: 44,
  geo: 45,
  cryo: 46,
};

export type AttributeKey =
  | 'hp'
  | 'atk'
  | 'def'
  | 'em'
  | 'critRate'
  | 'critDmg'
  | 'er'
  | 'healing'
  | 'cooldown'
  | 'shield'
  | 'physical'
  | ElementKey;

export interface AttributeRow {
  key: AttributeKey;
  label: string;
  /** "20,485" or "52.3%". */
  value: string;
  /** For HP, ATK and DEF: the base number and what was added to it. */
  split?: { base: string; bonus: string };
  /** CRIT stats read in gold, like in the game. */
  crit?: boolean;
  /** The number behind the text (a fraction for percentages), for comparing rows. */
  rawValue: number;
}

const whole = new Intl.NumberFormat('en-US');
const flat = (value: number) => whole.format(Math.round(value));
const percent = (fraction: number) => `${(fraction * 100).toFixed(1)}%`;

/** The standard seven lines that every attribute screen has, in the game's order. */
export const CORE_ATTRIBUTES: readonly AttributeKey[] = ['hp', 'atk', 'def', 'em', 'critRate', 'critDmg', 'er'];

/**
 * The lines to show for a character. HP, ATK, DEF, Elemental Mastery, CRIT Rate, CRIT DMG and Energy Recharge always
 * appear; the rest only when they are above zero, except the character's own element's DMG bonus, which the game
 * always lists. Empty when the answer carried no stats at all.
 */
export function attributeRows(stats: Readonly<Record<string, number>>, element: ElementKey | null): AttributeRow[] {
  if (Object.keys(stats).length === 0) return [];
  const value = (id: number) => stats[String(id)] ?? 0;
  const has = (id: number) => stats[String(id)] !== undefined;

  // The game reports the finished numbers. If one is missing, build it from its parts the way the game does.
  const hp = has(PROP.maxHp) ? value(PROP.maxHp) : value(PROP.baseHp) * (1 + value(PROP.hpPercent)) + value(PROP.flatHp);
  const atk = has(PROP.atk) ? value(PROP.atk) : value(PROP.baseAtk) * (1 + value(PROP.atkPercent)) + value(PROP.flatAtk);
  const def = has(PROP.def) ? value(PROP.def) : value(PROP.baseDef) * (1 + value(PROP.defPercent)) + value(PROP.flatDef);

  const split = (base: number, total: number) =>
    base > 0 ? { base: flat(base), bonus: flat(Math.max(0, total - base)) } : undefined;

  const rows: AttributeRow[] = [
    { key: 'hp', label: 'Max HP', value: flat(hp), rawValue: hp, split: split(value(PROP.baseHp), hp) },
    { key: 'atk', label: 'ATK', value: flat(atk), rawValue: atk, split: split(value(PROP.baseAtk), atk) },
    { key: 'def', label: 'DEF', value: flat(def), rawValue: def, split: split(value(PROP.baseDef), def) },
    { key: 'em', label: 'Elemental Mastery', value: flat(value(PROP.elementalMastery)), rawValue: value(PROP.elementalMastery) },
    { key: 'critRate', label: 'CRIT Rate', value: percent(value(PROP.critRate)), rawValue: value(PROP.critRate), crit: true },
    { key: 'critDmg', label: 'CRIT DMG', value: percent(value(PROP.critDmg)), rawValue: value(PROP.critDmg), crit: true },
    {
      key: 'er',
      label: 'Energy Recharge',
      value: percent(has(PROP.energyRecharge) ? value(PROP.energyRecharge) : 1),
      rawValue: has(PROP.energyRecharge) ? value(PROP.energyRecharge) : 1,
    },
  ];

  const optional = (key: AttributeKey, label: string, amount: number, alwaysShow = false) => {
    if (amount > 0 || alwaysShow) rows.push({ key, label, value: percent(amount), rawValue: amount });
  };
  optional('healing', 'Healing Bonus', value(PROP.healingBonus));
  optional('cooldown', 'Cooldown Reduction', value(PROP.cooldownReduction));
  optional('shield', 'Shield Strength', value(PROP.shieldStrength));
  for (const [key, id] of Object.entries(ELEMENT_BONUS_PROP) as [ElementKey, number][]) {
    optional(key, `${ELEMENT_LABEL[key]} DMG Bonus`, value(id), key === element);
  }
  optional('physical', 'Physical DMG Bonus', value(PROP.physicalBonus));
  return rows;
}

/**
 * The one extra line worth putting beside the standard seven on a share picture: whichever of Healing Bonus, the
 * character's own element's DMG bonus or Physical DMG bonus is highest. Null when none is above zero.
 */
export function standoutBonus(rows: readonly AttributeRow[], element: ElementKey | null): AttributeRow | null {
  const candidates = rows.filter((row) => row.key === 'healing' || row.key === 'physical' || (element !== null && row.key === element));
  const best = candidates.reduce<AttributeRow | null>((top, row) => (top === null || row.rawValue > top.rawValue ? row : top), null);
  return best && best.rawValue > 0 ? best : null;
}
