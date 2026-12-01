import type { GameCharacter } from '../gameData';
import type { ArtifactSlot, ElementKey } from '../gameFacts';
import { CORE_ATTRIBUTES, standoutBonus, type AttributeRow } from './attributes';
import type { ShowcasePlayer } from './types';
import { TALENT_SHORT, type ArtifactView, type CharacterView, type SetSummary, type WeaponView } from './view';

/** Everything the share picture shows, already worked out, so drawing it is only a matter of layout. */
export interface ShareCard {
  /** The small line above the name: the player's name if they chose to include it. */
  eyebrow: string;
  name: string;
  character: GameCharacter | undefined;
  element: ElementKey | null;
  /** "Lv. 90" and "C6". */
  chips: string[];
  weapon: WeaponView | null;
  artifacts: { slot: ArtifactSlot; piece: ArtifactView | null }[];
  /** The standard seven lines, plus the character's standout bonus when there is one. */
  attributes: AttributeRow[];
  talents: { label: string; value: string }[];
  sets: SetSummary[];
  critValue: number;
}

export interface ShareOptions {
  /** Put the player's in-game name on the picture. The UID is never drawn. */
  showName: boolean;
}

export function buildShareCard(view: CharacterView, player: Pick<ShowcasePlayer, 'nickname'>, options: ShareOptions): ShareCard {
  const core = CORE_ATTRIBUTES.flatMap((key) => view.attributes.find((row) => row.key === key) ?? []);
  const standout = standoutBonus(view.attributes, view.element);
  const name = options.showName ? player.nickname.trim() : '';

  return {
    eyebrow: name || 'Character showcase',
    name: view.name,
    character: view.game,
    element: view.element,
    chips: [view.level !== null ? `Lv. ${view.level}` : null, `C${view.constellation}`].flatMap((chip) => chip ?? []),
    weapon: view.weapon,
    artifacts: view.artifacts,
    attributes: standout ? [...core, standout] : core,
    talents: view.talents.map((talent) => ({ label: TALENT_SHORT[talent.kind], value: talent.total === null ? '–' : String(talent.total) })),
    sets: view.sets,
    critValue: view.critValue,
  };
}
