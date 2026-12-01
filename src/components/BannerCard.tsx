import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { BANNERS } from '../lib/banners';
import { cn, formatNumber } from '../lib/format';
import type { BannerSummary } from '../lib/stats';
import { PityGauge } from './PityGauge';
import { Badge } from './ui';

/** Ten small segments showing how close the next guaranteed 4★ is. */
function FourStarMeter({ pity }: { pity: number }) {
  const filled = Math.min(pity, 10);
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-medium text-muted">4★ guarantee</span>
        <span className="font-semibold tabular-nums text-r4">{filled} / 10</span>
      </div>
      <div className="mt-1.5 grid grid-cols-10 gap-1" aria-hidden="true">
        {Array.from({ length: 10 }, (_, index) => (
          <span key={index} className={cn('h-1.5 rounded-full transition-colors', index < filled ? 'bg-r4' : 'bg-surface-3')} />
        ))}
      </div>
    </div>
  );
}

/** One banner at a glance: the pity dial, whether the next 5★ is guaranteed, and the 4★ meter. */
export function BannerCard({ summary, index = 0 }: { summary: BannerSummary; index?: number }) {
  const info = BANNERS[summary.banner];
  const odds = summary.banner === 'weapon' ? '75/25' : '50/50';
  const fiveStars = summary.fiveStars.length;

  return (
    <article className="card rise relative overflow-hidden p-5" style={{ animationDelay: `${index * 70}ms` }}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-28 size-72 rounded-full opacity-[0.14] blur-3xl"
        style={{ background: info.accent }}
      />

      <header className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: info.accent, boxShadow: `0 0 12px ${info.accent}` }} />
            <h3 className="truncate font-display text-lg font-semibold">{info.label}</h3>
          </div>
          <p className="mt-1 text-sm text-muted">{info.blurb}</p>
        </div>
        <Link to={`/history/${info.key}`} className="btn btn-ghost btn-sm -mr-2 -mt-1.5 shrink-0">
          History
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      </header>

      <div className="relative mt-4 flex items-center gap-5 sm:gap-6">
        <PityGauge value={summary.currentPity} hard={info.hardPity} soft={info.softPity} color={info.accent} size={116} />
        <div className="min-w-0 flex-1 space-y-4">
          {info.fiftyFifty &&
            (summary.guaranteed ? <Badge tone="accent">Next 5★ is guaranteed</Badge> : <Badge>{odds} on your next 5★</Badge>)}
          <FourStarMeter pity={summary.currentFourPity} />
        </div>
      </div>

      <p className="relative mt-4 border-t border-line pt-3 text-sm tabular-nums text-muted">
        {formatNumber(summary.total)} {summary.total === 1 ? 'wish' : 'wishes'} · {formatNumber(fiveStars)} × 5★
        {summary.avgPity !== null && <> · average pity {summary.avgPity.toFixed(1)}</>}
      </p>
    </article>
  );
}
