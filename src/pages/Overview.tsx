import { ChevronRight, RefreshCw } from 'lucide-react';
import { Link } from 'react-router';
import { BannerCard } from '../components/BannerCard';
import { PityHistogram } from '../components/Charts';
import { combineFiftyFifty, FiftyFiftyBody, fiftyFiftyHeadline } from '../components/insights';
import { ItemAvatar } from '../components/ItemAvatar';
import { OutcomeBadge, PityBadge } from '../components/PullRow';
import { Collapsible, PageHeader, SectionHeader, StatTile } from '../components/ui';
import { Welcome } from '../components/Welcome';
import { BANNER_ORDER, BANNERS, type BannerKey } from '../lib/banners';
import { formatNumber, formatPercent, formatPullDate, formatRelative } from '../lib/format';
import { accountLabel, useActiveAccount, useAnalysis } from '../lib/hooks';
import { pityHistogram } from '../lib/stats';

const MAIN_BANNERS: readonly BannerKey[] = ['character', 'weapon', 'standard', 'chronicled'];
const STALE_AFTER_MS = 14 * 24 * 60 * 60 * 1000;

export function OverviewPage() {
  const account = useActiveAccount();
  const analysis = useAnalysis();
  if (!account || !analysis) return <Welcome />;

  const { summaries } = analysis;
  const beginner = summaries.beginner;
  const stale = !account.demo && Date.now() - account.updatedAt > STALE_AFTER_MS;

  const fifty = combineFiftyFifty([summaries.character.fiftyFifty, summaries.weapon.fiftyFifty]);
  const decided = fifty.won + fifty.lost;
  const fiveStarPities = BANNER_ORDER.flatMap((key) => analysis.banners[key])
    .filter((pull) => pull.rank === 5)
    .map((pull) => pull.pity);
  const averagePity = fiveStarPities.length ? fiveStarPities.reduce((sum, pity) => sum + pity, 0) / fiveStarPities.length : null;

  return (
    <>
      <PageHeader
        title="Overview"
        description={
          <>
            {accountLabel(account)} · Updated {formatRelative(account.updatedAt)}
            {stale && (
              <span className="text-warn">
                {' '}
                — it has been a while. HoYoverse only keeps the last 6 months of wishes, so update regularly.
              </span>
            )}
          </>
        }
        actions={
          <Link to="/import" className="btn btn-primary">
            <RefreshCw className="size-4" aria-hidden="true" />
            Update wishes
          </Link>
        }
      />

      <section aria-labelledby="pity-title">
        <SectionHeader id="pity-title" title="Your pity" />
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
          {MAIN_BANNERS.map((key, index) => (
            <BannerCard key={key} summary={summaries[key]} index={index} />
          ))}
        </div>

        {beginner.total > 0 && (
          <Link
            to="/history/beginner"
            className="card mt-4 flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-surface-2 sm:mt-5"
          >
            <div className="flex items-center gap-3">
              <span className="size-2.5 rounded-full" style={{ background: BANNERS.beginner.accent }} />
              <div>
                <p className="font-semibold">{BANNERS.beginner.label}</p>
                <p className="text-sm text-muted">{beginner.total} of 20 wishes used</p>
              </div>
            </div>
            <ChevronRight className="size-5 text-faint" aria-hidden="true" />
          </Link>
        )}
      </section>

      <section aria-labelledby="summary-title" className="mt-10">
        <SectionHeader
          id="summary-title"
          title="Summary"
          action={
            <Link to="/statistics" className="btn btn-ghost btn-sm -mr-2">
              All statistics
              <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatTile label="Wishes" value={formatNumber(analysis.total)} hint={`≈ ${formatNumber(analysis.primogems)} primogems`} />
          <StatTile
            label="5★ items"
            value={<span className="text-r5">{formatNumber(analysis.fiveStars)}</span>}
            hint={averagePity === null ? 'No 5★ yet' : `Average pity ${averagePity.toFixed(1)}`}
          />
          <StatTile
            label="4★ items"
            value={<span className="text-r4">{formatNumber(analysis.fourStars)}</span>}
            hint={`${formatPercent(analysis.fourStars / analysis.total, 1)} of wishes`}
          />
          <StatTile
            label="50/50 win rate"
            value={decided > 0 ? formatPercent(fifty.winRate ?? 0) : '–'}
            hint={decided > 0 ? `Won ${fifty.won} of ${decided}` : 'No 5★ to judge yet'}
          />
        </div>
      </section>

      {analysis.recentFiveStars.length > 0 && (
        <section aria-labelledby="recent-title" className="mt-10">
          <SectionHeader
            id="recent-title"
            title="Recent 5★ items"
            action={
              <Link to="/history/character?r=5" className="btn btn-ghost btn-sm -mr-2">
                All 5★
                <ChevronRight className="size-4" aria-hidden="true" />
              </Link>
            }
          />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {analysis.recentFiveStars.slice(0, 6).map((pull) => (
              <li key={pull.id} className="card flex items-center gap-4 p-4">
                <ItemAvatar name={pull.name} kind={pull.kind} rank={5} size={56} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-r5">{pull.name}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-faint">
                    <span className="size-1.5 shrink-0 rounded-full" style={{ background: BANNERS[pull.banner].accent }} />
                    <span className="truncate">
                      {BANNERS[pull.banner].short} · {formatPullDate(pull.time)}
                    </span>
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <PityBadge pull={pull} />
                    {pull.outcome && <OutcomeBadge outcome={pull.outcome} weapon={pull.banner === 'weapon'} />}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="insights-title" className="mt-10">
        <SectionHeader id="insights-title" title="More insights" />
        <div className="space-y-3">
          <Collapsible title="50/50 record" summary={fiftyFiftyHeadline(fifty)}>
            <FiftyFiftyBody record={fifty} />
          </Collapsible>
          <Collapsible
            title="5★ pity distribution"
            summary={
              fiveStarPities.length > 0
                ? `Best ${Math.min(...fiveStarPities)} · worst ${Math.max(...fiveStarPities)} · across all banners`
                : 'No 5★ yet'
            }
          >
            {fiveStarPities.length > 0 ? (
              <>
                <p className="mb-2 text-sm text-muted">
                  Each bar groups your 5★ by how many wishes they took (1–10, 11–20 and so on). Gold bars are inside soft pity.
                </p>
                <PityHistogram buckets={pityHistogram(fiveStarPities, 90)} softPity={74} />
              </>
            ) : (
              <p className="text-sm text-muted">No 5★ yet, so there is nothing to chart.</p>
            )}
          </Collapsible>
        </div>
      </section>
    </>
  );
}
