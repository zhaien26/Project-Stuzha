import { RefreshCw, Search, Trash2 } from 'lucide-react';
import { formatNumber, formatRelative } from '../../lib/format';
import type { ShowcaseProfile } from '../../lib/showcase/types';
import { profilePictureUrl } from '../../lib/showcase/view';
import { Spinner } from '../ui';
import { CharacterPortrait } from './visuals';

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-surface-2 px-3.5 py-2.5">
      <dt className="text-[11px] font-medium uppercase tracking-wider text-faint">{label}</dt>
      <dd className="mt-0.5 font-display text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

/** Who the showcase belongs to, when it was last read, and what can be done with it. */
export function PlayerCard({
  profile,
  waitSeconds,
  busy,
  onRefresh,
  onLookupOther,
  onRemove,
}: {
  profile: ShowcaseProfile;
  /** Seconds until a refresh would return anything new; zero when it can be pressed. */
  waitSeconds: number;
  busy: boolean;
  onRefresh: () => void;
  onLookupOther: () => void;
  onRemove: () => void;
}) {
  const { player } = profile;
  // Without a profile the game sends placeholders (a name of ??? and level 1), which would only mislead.
  const known = !profile.profileUnavailable;
  const abyss = player.abyssFloor ? `${player.abyssFloor}-${player.abyssChamber ?? 0}` : null;

  return (
    <section aria-labelledby="player-heading" className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
        <span className="block size-16 shrink-0 overflow-hidden rounded-full bg-surface-3 ring-2 ring-line-strong">
          <CharacterPortrait url={known ? profilePictureUrl(player) : null} name={player.nickname || 'Traveler'} className="size-full" />
        </span>
        <div className="min-w-0 flex-1 basis-56">
          <h2 id="player-heading" className="truncate font-display text-xl font-semibold sm:text-2xl">
            {known && player.nickname ? player.nickname : 'Player profile not shared'}
          </h2>
          {known && player.signature && <p className="mt-0.5 line-clamp-2 text-sm text-muted">{player.signature}</p>}
          <p className="mt-1 text-sm tabular-nums text-faint">UID {profile.uid}</p>
        </div>
        <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:items-end">
          <button type="button" className="btn btn-primary" disabled={busy || waitSeconds > 0} onClick={onRefresh}>
            {busy ? <Spinner /> : <RefreshCw className="size-4" aria-hidden="true" />}
            {busy ? 'Refreshing…' : 'Refresh'}
          </button>
          <p className="text-xs text-faint sm:text-right">
            Updated {formatRelative(profile.fetchedAt)}
            {waitSeconds > 0 && !busy && <> · you can refresh again in {waitSeconds} s</>}
          </p>
        </div>
      </div>

      {known && (
        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Fact label="Adventure Rank" value={player.level !== null ? String(player.level) : '–'} />
          <Fact label="World Level" value={player.worldLevel !== null ? String(player.worldLevel) : '–'} />
          <Fact label="Achievements" value={player.achievements !== null ? formatNumber(player.achievements) : '–'} />
          <Fact label="Spiral Abyss" value={abyss ?? '–'} />
        </dl>
      )}

      <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
        <button type="button" className="btn btn-soft btn-sm" onClick={onLookupOther}>
          <Search className="size-4" aria-hidden="true" />
          Look up another UID
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onRemove}>
          <Trash2 className="size-4" aria-hidden="true" />
          Remove saved copy
        </button>
      </div>
    </section>
  );
}
