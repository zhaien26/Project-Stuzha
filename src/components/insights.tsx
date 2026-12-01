import { formatPercent } from '../lib/format';
import type { BannerSummary } from '../lib/stats';

export type FiftyFifty = NonNullable<BannerSummary['fiftyFifty']>;

/** Adds several banners' 50/50 records together. */
export function combineFiftyFifty(parts: (FiftyFifty | null)[]): FiftyFifty {
  const real = parts.filter((part): part is FiftyFifty => part !== null);
  const won = real.reduce((sum, part) => sum + part.won, 0);
  const lost = real.reduce((sum, part) => sum + part.lost, 0);
  const guaranteed = real.reduce((sum, part) => sum + part.guaranteed, 0);
  return { won, lost, guaranteed, winRate: won + lost > 0 ? won / (won + lost) : null };
}

/** "Won 7 of 11 · 64%", the line shown while the 50/50 card is folded. */
export function fiftyFiftyHeadline(record: FiftyFifty): string {
  const decided = record.won + record.lost;
  return decided === 0 ? 'No 5★ to judge yet' : `Won ${record.won} of ${decided} · ${formatPercent(record.winRate ?? 0)}`;
}

/** The detail behind a 50/50 record: rate, bar, and won / lost / guaranteed counts. */
export function FiftyFiftyBody({ record }: { record: FiftyFifty }) {
  const decided = record.won + record.lost;
  return (
    <>
      {decided === 0 ? (
        <p className="text-sm text-muted">No 5★ on this banner to judge yet.</p>
      ) : (
        <>
          <div className="flex items-end gap-3">
            <p className="font-display text-5xl font-semibold tabular-nums">{formatPercent(record.winRate ?? 0)}</p>
            <p className="pb-1.5 text-sm text-muted">
              won {record.won} of {decided}
            </p>
          </div>
          <div className="mt-4 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
            <div className="bg-good" style={{ width: `${(record.won / decided) * 100}%` }} />
            <div className="bg-bad/70" style={{ width: `${(record.lost / decided) * 100}%` }} />
          </div>
          <dl className="mt-5 grid grid-cols-3 gap-3 text-sm">
            <div>
              <dt className="text-muted">Won</dt>
              <dd className="font-display text-xl font-semibold tabular-nums text-good">{record.won}</dd>
            </div>
            <div>
              <dt className="text-muted">Lost</dt>
              <dd className="font-display text-xl font-semibold tabular-nums text-bad">{record.lost}</dd>
            </div>
            <div>
              <dt className="text-muted">Guaranteed</dt>
              <dd className="font-display text-xl font-semibold tabular-nums text-accent">{record.guaranteed}</dd>
            </div>
          </dl>
        </>
      )}
      <p className="mt-5 text-xs leading-relaxed text-faint">
        How often your 5★ was the featured item, when it was not already guaranteed. A 5★ from the standard pool counts as a
        loss. Capturing Radiance can turn a would-be loss into a win, so a few wins here may be Radiance.
      </p>
    </>
  );
}
