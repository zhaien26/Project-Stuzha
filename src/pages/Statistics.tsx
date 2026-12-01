import { useState, type ReactNode } from 'react';
import { MonthlyChart, PityHistogram, RarityBar } from '../components/Charts';
import { combineFiftyFifty, FiftyFiftyBody, type FiftyFifty } from '../components/insights';
import { WishesTabs } from '../components/shell/WishesTabs';
import { PageHeader, Segmented, StatTile } from '../components/ui';
import { NoData } from '../components/Welcome';
import { BANNER_ORDER, BANNERS, type BannerKey } from '../lib/banners';
import { cn, formatNumber, formatPercent } from '../lib/format';
import { useAnalysis } from '../lib/hooks';
import { pityHistogram, pullsPerMonth } from '../lib/stats';

type Scope = 'all' | Exclude<BannerKey, 'beginner'>;

const SCOPE_OPTIONS = [
  { value: 'all', label: 'All banners' },
  { value: 'character', label: 'Character' },
  { value: 'weapon', label: 'Weapon' },
  { value: 'standard', label: 'Standard' },
  { value: 'chronicled', label: 'Chronicled' },
] as const;

function Panel({ title, note, className, children }: { title: string; note?: string; className?: string; children: ReactNode }) {
  return (
    <section className={cn('card flex flex-col p-5 sm:p-6', className)}>
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {note && <p className="mt-1 text-sm text-muted">{note}</p>}
      <div className="mt-5 flex-1">{children}</div>
    </section>
  );
}

/** "One 5★ every 68.1 wishes", a feel for the real-world rate. */
function RateLine({ label, total, count }: { label: string; total: number; count: number }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold tabular-nums">{count > 0 ? `${(total / count).toFixed(1)} wishes` : '–'}</dd>
    </div>
  );
}

function FiftyFiftyPanel({ record, weapon }: { record: FiftyFifty; weapon: boolean }) {
  return (
    <Panel title={`${weapon ? '75/25' : '50/50'} record`} className="lg:col-span-1">
      <FiftyFiftyBody record={record} />
    </Panel>
  );
}

export function StatisticsPage() {
  const analysis = useAnalysis();
  const [scope, setScope] = useState<Scope>('all');

  if (!analysis) {
    return (
      <>
        <WishesTabs />
        <PageHeader title="Statistics" description="How your luck has played out across banners." />
        <NoData page="statistics" />
      </>
    );
  }

  const pulls = scope === 'all' ? BANNER_ORDER.flatMap((key) => analysis.banners[key]) : analysis.banners[scope];
  const fiveStars = pulls.filter((pull) => pull.rank === 5);
  const fourStars = pulls.filter((pull) => pull.rank === 4).length;
  const threeStars = pulls.length - fiveStars.length - fourStars;
  const pities = fiveStars.map((pull) => pull.pity);
  const average = pities.length ? pities.reduce((sum, pity) => sum + pity, 0) / pities.length : null;

  const info = scope === 'all' ? null : BANNERS[scope];
  const buckets = pityHistogram(pities, info?.hardPity || 90);
  const months = pullsPerMonth(pulls).slice(-12);
  const { summaries } = analysis;
  const fifty =
    scope === 'character' || scope === 'weapon'
      ? summaries[scope].fiftyFifty
      : scope === 'all'
        ? combineFiftyFifty([summaries.character.fiftyFifty, summaries.weapon.fiftyFifty])
        : null;

  const rarity = (
    <>
      <RarityBar five={fiveStars.length} four={fourStars} three={threeStars} />
      <dl className="mt-6 space-y-2.5 border-t border-line pt-4 text-sm">
        <RateLine label="One 5★ every" total={pulls.length} count={fiveStars.length} />
        <RateLine label="One 4★ every" total={pulls.length} count={fourStars} />
      </dl>
    </>
  );
  const monthly = months.length > 0 ? <MonthlyChart months={months} /> : <p className="text-sm text-muted">No wishes yet.</p>;

  return (
    <>
      <WishesTabs />
      <PageHeader title="Statistics" description="How your luck has played out across banners." />
      <Segmented label="Banner" options={SCOPE_OPTIONS} value={scope} onChange={setScope} />

      <section aria-label="Key numbers" className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatTile label="Wishes" value={formatNumber(pulls.length)} hint={`≈ ${formatNumber(pulls.length * 160)} primogems`} />
        <StatTile
          label="5★ items"
          value={<span className="text-r5">{formatNumber(fiveStars.length)}</span>}
          hint={pulls.length ? `${formatPercent(fiveStars.length / pulls.length, 2)} of wishes` : undefined}
        />
        <StatTile
          label="4★ items"
          value={<span className="text-r4">{formatNumber(fourStars)}</span>}
          hint={pulls.length ? `${formatPercent(fourStars / pulls.length, 1)} of wishes` : undefined}
        />
        <StatTile
          label="Average 5★ pity"
          value={average === null ? '–' : average.toFixed(1)}
          hint={pities.length ? `Best ${Math.min(...pities)} · Worst ${Math.max(...pities)}` : 'No 5★ yet'}
        />
      </section>

      <div className="mt-4 grid gap-4 sm:mt-5 sm:gap-5 lg:grid-cols-3">
        <Panel
          title="5★ pity distribution"
          note={`Each bar groups your 5★ by how many wishes they took (1–10, 11–20 and so on). Gold bars are inside soft pity${
            info?.softPity ? `, from ${info.softPity}` : ''
          }.`}
          className="lg:col-span-2"
        >
          {fiveStars.length > 0 ? (
            <PityHistogram buckets={buckets} softPity={info?.softPity || 74} />
          ) : (
            <p className="text-sm text-muted">No 5★ yet, so there is nothing to chart.</p>
          )}
        </Panel>

        {fifty ? (
          <FiftyFiftyPanel record={fifty} weapon={scope === 'weapon'} />
        ) : (
          <Panel title="Rarity mix" note="Share of each rarity.">
            {rarity}
          </Panel>
        )}

        <Panel title="Wishes per month" note="The last 12 months. Gold stars count 5★ items." className="lg:col-span-2">
          {monthly}
        </Panel>

        {fifty && (
          <Panel title="Rarity mix" note="Share of each rarity.">
            {rarity}
          </Panel>
        )}
      </div>
    </>
  );
}
