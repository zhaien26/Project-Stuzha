import { CircleHelp, EyeOff, TriangleAlert, X } from 'lucide-react';
import { Link } from 'react-router';
import type { ShowcaseErrorCode } from '../../../shared/showcase-types.ts';
import { GAME_DATA_DATE } from '../../lib/gameData';
import { SHOWCASE_STEPS } from '../../lib/showcase/help';
import type { ShowcaseProblem } from '../../lib/showcase/store';

const PROBLEMS: Record<ShowcaseErrorCode, { title: string; help: string }> = {
  BAD_REQUEST: {
    title: 'That UID does not look right',
    help: 'A UID is 9 or 10 digits. In the game you can find yours in the Paimon menu, under your name.',
  },
  WRONG_UID: {
    title: 'That is not a valid UID',
    help: 'A UID is 9 or 10 digits. In the game you can find yours in the Paimon menu, under your name.',
  },
  NOT_FOUND: {
    title: 'No player with that UID was found',
    help: 'Check the number for a typo. Only players the game itself knows about can be looked up.',
  },
  PROFILE_UNAVAILABLE: {
    title: 'The game has nothing to show for this UID',
    help: 'This can happen to accounts that have not been online lately. Open the game for a moment, then try again in a few minutes.',
  },
  MAINTENANCE: {
    title: 'The game is being updated',
    help: 'Showcases cannot be read during maintenance or just after an update. Try again in an hour or so.',
  },
  RATE_LIMITED: {
    title: 'Too many requests right now',
    help: 'Enka.Network asked for a short pause. Wait a minute or two and try again.',
  },
  UPSTREAM_ERROR: {
    title: 'Enka.Network is having trouble',
    help: 'This is on their side, not yours. Try again later.',
  },
  UNREACHABLE: {
    title: 'Could not connect',
    help: 'Check your internet connection and try again.',
  },
};

/** What went wrong with a lookup, in plain words, and what to do about it. */
export function ProblemNotice({
  problem,
  keepsSavedCopy,
  onDismiss,
}: {
  problem: ShowcaseProblem;
  keepsSavedCopy: boolean;
  onDismiss: () => void;
}) {
  const { title, help } = PROBLEMS[problem.code];
  return (
    <div role="alert" className="flex items-start gap-3 rounded-2xl border border-bad/30 bg-bad/10 p-4 text-sm">
      <TriangleAlert className="mt-0.5 size-5 shrink-0 text-bad" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-muted">
          {help}
          {keepsSavedCopy && ' The copy saved on this device is still shown below.'}
        </p>
      </div>
      <button type="button" className="btn btn-ghost size-8 shrink-0 p-0" onClick={onDismiss} aria-label="Dismiss this message">
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

/** What to do in the game when a showcase has no character details to read. */
export function ShowcaseHelp({ variant }: { variant: 'hidden' | 'empty' }) {
  return (
    <section aria-labelledby="showcase-help-heading" className="card p-5 sm:p-6">
      <div className="flex items-start gap-3.5">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
          {variant === 'hidden' ? <EyeOff className="size-5" aria-hidden="true" /> : <CircleHelp className="size-5" aria-hidden="true" />}
        </span>
        <div className="min-w-0">
          <h2 id="showcase-help-heading" className="font-display text-lg font-semibold">
            {variant === 'hidden' ? 'The details of these characters are hidden' : 'No characters are on display'}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {variant === 'hidden'
              ? 'The game shares which characters this player displays, but not their stats, weapons or artifacts. Showing them is a setting in the game:'
              : 'The game did not share any characters. To show some, change this setting in the game:'}
          </p>
        </div>
      </div>
      <ol className="mt-4 list-decimal space-y-2 pl-6 text-sm leading-relaxed marker:font-semibold marker:text-accent">
        {SHOWCASE_STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <p className="mt-4 text-sm text-muted">
        More help is in the{' '}
        <Link to="/guide#showcase" className="font-medium text-accent underline underline-offset-2">
          Guide
        </Link>
        .
      </p>
    </section>
  );
}

/** Shown when a character, weapon or artifact set is newer than the names this version knows. */
export function NewerThanDataNotice() {
  return (
    <p role="note" className="flex items-start gap-2.5 rounded-2xl border border-line-strong bg-surface-2 px-4 py-3 text-sm text-muted">
      <CircleHelp className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
      <span>
        Something here is newer than the game data in this version (from {GAME_DATA_DATE}), so a name or picture is missing. The numbers
        are still right. An updated version of the app or website fills in the rest.
      </span>
    </p>
  );
}
