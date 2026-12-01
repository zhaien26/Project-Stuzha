import { Circle, CircleCheck, TriangleAlert, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { BANNER_ORDER, BANNERS } from '../lib/banners';
import { cn, formatNumber } from '../lib/format';
import { accountLabel } from '../lib/hooks';
import { ImportError, type ImportProgress, type ImportSummary } from '../lib/importer';
import { isNativeApp } from '../lib/native';
import { useWishStore } from '../lib/store';
import type { ImportPhase } from '../lib/useWishImport';
import { Spinner } from './ui';

export function Notice({
  tone,
  icon: Icon,
  title,
  children,
}: {
  tone: 'good' | 'bad' | 'warn';
  icon: LucideIcon;
  title: string;
  children?: ReactNode;
}) {
  const style = {
    good: 'border-good/30 bg-good/10 text-good',
    bad: 'border-bad/30 bg-bad/10 text-bad',
    warn: 'border-warn/30 bg-warn/10 text-warn',
  }[tone];
  return (
    <div role={tone === 'good' ? 'status' : 'alert'} className={cn('rise mt-5 flex gap-3 rounded-2xl border p-4', style)}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        {children && <div className="mt-1.5 text-sm text-fg/80">{children}</div>}
      </div>
    </div>
  );
}

export function ProgressPanel({ progress, onCancel }: { progress: ImportProgress; onCancel: () => void }) {
  const found = BANNER_ORDER.reduce((sum, key) => sum + progress.banners[key].fetched, 0);
  return (
    <div role="status" aria-live="polite" className="rise mt-5 rounded-2xl border border-line bg-surface-2 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">Importing your wishes…</p>
          <p className="mt-1 text-sm text-muted">
            {formatNumber(found)} found so far. HoYoverse asks us to go slowly, so this can take a minute.
          </p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm -mr-2 -mt-1" onClick={onCancel}>
          Cancel
        </button>
      </div>
      <ul className="mt-4 space-y-2.5">
        {BANNER_ORDER.map((key) => {
          const { state, fetched } = progress.banners[key];
          return (
            <li key={key} className="flex items-center gap-3 text-sm">
              {state === 'done' ? (
                <CircleCheck className="size-5 text-good" aria-hidden="true" />
              ) : state === 'loading' ? (
                <Spinner className="size-5 text-accent" />
              ) : (
                <Circle className="size-5 text-faint" aria-hidden="true" />
              )}
              <span className={cn('flex-1', state === 'waiting' ? 'text-faint' : 'font-medium')}>{BANNERS[key].label}</span>
              <span className="tabular-nums text-muted">{state === 'waiting' ? '' : formatNumber(fetched)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const captureAgain = isNativeApp
  ? 'Open Wish History in the game again, then capture the link again.'
  : 'Open Wish History in the game again, then copy a fresh link from Ascent.';

interface ErrorHelp {
  /** The one thing to do next, in a sentence. */
  next: string;
  /** Extra detail, tucked away until asked for. */
  more?: string[];
}

const ERROR_HELP: Partial<Record<string, ErrorHelp>> = {
  LINK_EXPIRED: {
    next: captureAgain,
    more: [
      'A wish link only works for a short time, usually about a day.',
      isNativeApp
        ? 'If Wish History was already open, close it and open it again before capturing.'
        : 'Reopen Wish History in the game, then tap Copy again in Ascent.',
      'Make sure the link comes from the account you want to import.',
    ],
  },
  INVALID_LINK: {
    next: isNativeApp ? captureAgain : 'Check that you copied the whole link, or copy a fresh one from Ascent.',
    more: [
      'The link must contain “authkey=”. Do not shorten or edit it.',
      'If it looks cut off, set Logger buffer sizes to 256 KB (or 1 MB) in Developer options, then open Wish History again.',
      isNativeApp ? 'You can also paste a link from another tool on the Paste wish link tab.' : 'Paste the whole message; Stuzha finds the link inside it.',
    ],
  },
  RATE_LIMITED: {
    next: 'Wait about a minute, then try again.',
    more: ['HoYoverse limits how quickly history can be requested. Trying again straight away only makes the wait longer.'],
  },
  RELAY_MISSING: {
    next: 'You can still import a UIGF file.',
    more: ['This copy of the site has no import service. Deploy it with Cloudflare as the README describes, or use the Android app.'],
  },
  UPSTREAM_ERROR: {
    next: 'This is usually temporary. Try again in a little while.',
    more: ['HoYoverse’s servers may be busy or down for maintenance.', 'You can import a UIGF file in the meantime.'],
  },
  UNREACHABLE: {
    next: 'This is usually temporary. Try again in a little while.',
    more: ['Check that you are online.', 'HoYoverse’s servers may be busy or down for maintenance.', 'You can import a UIGF file in the meantime.'],
  },
  MIXED_ACCOUNTS: {
    next: 'Capture the link again from the account you want to import.',
    more: ['A wish link belongs to one account. Switch accounts in the game, then open Wish History again.'],
  },
};

/** Detail that stays folded until someone wants it, so errors stay short. */
export function MoreHelp({ items, label = 'More help' }: { items: ReactNode[]; label?: string }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="cursor-pointer font-semibold underline underline-offset-2">{label}</summary>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-fg/80">
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </details>
  );
}

export function ResultPanel({ summary }: { summary: ImportSummary }) {
  const account = useWishStore((state) => state.accounts.find((a) => a.uid === summary.uid));

  if (summary.uid === null) {
    return (
      <Notice tone="warn" icon={TriangleAlert} title="HoYoverse returned no wishes">
        Make sure the link comes from the account you wish on. HoYoverse only keeps the last 6 months of history.
      </Notice>
    );
  }

  return (
    <Notice
      tone="good"
      icon={CircleCheck}
      title={
        summary.totalAdded > 0
          ? `Added ${formatNumber(summary.totalAdded)} new ${summary.totalAdded === 1 ? 'wish' : 'wishes'}`
          : 'You are already up to date'
      }
    >
      <p>{account ? accountLabel(account) : `UID ${summary.uid}`} is saved on this {isNativeApp ? 'phone' : 'device'}.</p>
      {summary.totalAdded > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {BANNER_ORDER.filter((key) => summary.banners[key].added > 0).map((key) => (
            <li key={key} className="tabular-nums">
              {BANNERS[key].short}: <b>+{summary.banners[key].added}</b>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Link to="/" className="btn btn-primary btn-sm">
          See your overview
        </Link>
        <Link to="/history" className="btn btn-soft btn-sm">
          Browse history
        </Link>
      </div>
    </Notice>
  );
}

function ErrorPanel({ error }: { error: Error }) {
  const saved = error instanceof ImportError ? error.summary : undefined;

  if (error instanceof ImportError && error.code === 'ABORTED') {
    return (
      <Notice tone="warn" icon={TriangleAlert} title="Import cancelled">
        {saved && saved.totalAdded > 0
          ? `${formatNumber(saved.totalAdded)} wishes were already saved. Import again any time to finish.`
          : 'Nothing was changed.'}
      </Notice>
    );
  }

  const help = error instanceof ImportError ? ERROR_HELP[error.code] : undefined;
  return (
    <Notice tone="bad" icon={TriangleAlert} title={error.message}>
      {help && <p>{help.next}</p>}
      {saved && saved.totalAdded > 0 && (
        <p className="mt-1.5">
          {formatNumber(saved.totalAdded)} wishes from banners that finished are saved. Import again to get the rest.
        </p>
      )}
      {help?.more && <MoreHelp items={help.more} />}
    </Notice>
  );
}

/** Shows whatever the latest import is doing or has done. */
export function ImportOutcome({ phase, onCancel }: { phase: ImportPhase; onCancel: () => void }) {
  if (phase.kind === 'running') return <ProgressPanel progress={phase.progress} onCancel={onCancel} />;
  if (phase.kind === 'done') return <ResultPanel summary={phase.summary} />;
  if (phase.kind === 'error') return <ErrorPanel error={phase.error} />;
  return null;
}
