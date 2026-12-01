import { cn } from '../../lib/format';
import type { ShowcaseDisplayEntry } from '../../lib/showcase/types';
import { describeCharacter, type CharacterView } from '../../lib/showcase/view';
import { CharacterPortrait, elementStyle } from './visuals';

const tile =
  'flex flex-col items-center gap-1.5 rounded-2xl border p-2 text-center transition';
const portrait =
  'block aspect-square w-full overflow-hidden rounded-xl bg-[color-mix(in_oklab,var(--el,var(--accent))_22%,var(--surface-2))]';

/** The characters in a showcase, as a row of picture buttons. The one on screen is marked in its element's colour. */
export function CharacterSwitcher({
  views,
  selected,
  onSelect,
}: {
  views: readonly CharacterView[];
  selected: number;
  onSelect: (avatarId: number) => void;
}) {
  return (
    <div role="group" aria-label="Characters in this showcase" className="grid grid-cols-4 gap-2.5 sm:grid-cols-8 sm:gap-3">
      {views.map((view) => {
        const active = view.raw.avatarId === selected;
        return (
          <button
            key={view.raw.avatarId}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(view.raw.avatarId)}
            style={elementStyle(view.element)}
            className={cn(
              tile,
              'min-w-0',
              active
                ? 'border-[var(--el,var(--accent))] bg-[color-mix(in_oklab,var(--el,var(--accent))_12%,var(--surface))] shadow-sm'
                : 'border-line bg-surface hover:bg-surface-2',
            )}
          >
            <span className={portrait}>
              <CharacterPortrait character={view.game} name={view.name} className="size-full" />
            </span>
            <span className="w-full truncate text-xs font-semibold">{view.name}</span>
            <span className="text-[11px] tabular-nums text-muted">
              {view.level !== null ? `Lv. ${view.level}` : 'Lv. –'} · C{view.constellation}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * The characters a player displays when the game hides their details: only the level is known, so these are plain
 * pictures, not buttons.
 */
export function DisplayedOnly({ entries }: { entries: readonly ShowcaseDisplayEntry[] }) {
  return (
    <ul aria-label="Characters on display" className="grid grid-cols-4 gap-2.5 sm:grid-cols-8 sm:gap-3">
      {entries.map((entry) => {
        const label = describeCharacter(entry.avatarId);
        return (
          <li key={entry.avatarId} style={elementStyle(label.element)} className={cn(tile, 'min-w-0 border-line bg-surface')}>
            <span className={portrait}>
              <CharacterPortrait character={label.game} name={label.name} className="size-full" />
            </span>
            <span className="w-full truncate text-xs font-semibold">{label.name}</span>
            <span className="text-[11px] tabular-nums text-muted">
              {entry.level !== null ? `Lv. ${entry.level}` : 'Lv. –'}
              {entry.constellation !== null ? ` · C${entry.constellation}` : ''}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
