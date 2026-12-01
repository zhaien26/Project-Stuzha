import { ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CharacterDetail } from '../components/showcase/CharacterDetail';
import { CharacterSwitcher, DisplayedOnly } from '../components/showcase/CharacterSwitcher';
import { LookupForm } from '../components/showcase/LookupForm';
import { ProblemNotice, ShowcaseHelp } from '../components/showcase/Notices';
import { PlayerCard } from '../components/showcase/PlayerCard';
import { ShareCharacterDialog } from '../components/showcase/ShareDialog';
import { ConfirmDialog, PageHeader, Spinner } from '../components/ui';
import { GAME_DATA_DATE } from '../lib/gameData';
import { ENKA_NAME, ENKA_URL } from '../lib/showcase/help';
import { nextLookupAt, useShowcaseStore } from '../lib/showcase/store';
import { buildCharacterView } from '../lib/showcase/view';
import { useWishStore } from '../lib/store';

/** Seconds left until a moment, ticking once a second only while there is something to count down. */
function useCountdown(until: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (until === null) return;
    setNow(Date.now());
    if (Date.now() >= until) return;
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= until) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);
  return until === null ? 0 : Math.max(0, Math.ceil((until - now) / 1000));
}

const Privacy = () => (
  <p className="flex items-start gap-2 text-xs leading-relaxed text-faint">
    <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
    <span>
      Pressing the button sends this UID, and nothing else, to{' '}
      <a href={ENKA_URL} target="_blank" rel="noreferrer noopener" className="underline underline-offset-2 hover:text-muted">
        {ENKA_NAME}
      </a>
      , a free community service that reads the public Character Showcase from the game. It never happens on its own. The result is saved only on
      this device.
    </span>
  </p>
);

export function ShowcasePage() {
  const accounts = useWishStore((state) => state.accounts);
  const activeUid = useWishStore((state) => state.activeUid);
  const ready = useShowcaseStore((state) => state.ready);
  const profiles = useShowcaseStore((state) => state.profiles);
  const selected = useShowcaseStore((state) => state.selected);
  const loading = useShowcaseStore((state) => state.loading);
  const problem = useShowcaseStore((state) => state.problem);
  const select = useShowcaseStore((state) => state.select);
  const lookup = useShowcaseStore((state) => state.lookup);
  const dismissProblem = useShowcaseStore((state) => state.dismissProblem);
  const forget = useShowcaseStore((state) => state.forget);

  const [pickedId, setPickedId] = useState<number | null>(null);
  const [askingOther, setAskingOther] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  // The UIDs worth offering: the ones with wishes saved here, and any that were looked up before.
  const wishUids = useMemo(() => accounts.filter((account) => !account.demo).map((account) => account.uid), [accounts]);
  const known = useMemo(() => [...new Set([...wishUids, ...Object.keys(profiles)])], [wishUids, profiles]);
  const uid =
    selected && known.includes(selected)
      ? selected
      : activeUid && wishUids.includes(activeUid)
        ? activeUid
        : (known[0] ?? null);
  const profile = uid ? profiles[uid] : undefined;
  const busy = loading !== null;
  const busyHere = loading !== null && loading === uid;

  const views = useMemo(() => profile?.characters.map(buildCharacterView) ?? [], [profile]);
  const view = views.find((entry) => entry.raw.avatarId === pickedId) ?? views[0];

  const waitSeconds = useCountdown(profile ? nextLookupAt(profile) : null);

  useEffect(() => {
    setPickedId(null);
    setAskingOther(false);
  }, [uid]);

  async function load(value: string) {
    const updated = await lookup(value);
    if (updated) setAnnouncement(`Showcase for UID ${value} updated.`);
    if (useShowcaseStore.getState().problem === null) setAskingOther(false);
  }

  const header = (
    <PageHeader
      title="Showcase"
      description="Your characters from the in-game Character Showcase: their stats, weapons, artifacts and talents."
      actions={
        known.length > 1 ? (
          <label className="flex items-center gap-2 text-sm text-muted">
            <span>Showing</span>
            <select
              className="input w-auto py-2 pr-9 tabular-nums"
              value={uid ?? ''}
              onChange={(event) => select(event.target.value)}
              aria-label="Which UID to show"
            >
              {known.map((value) => (
                <option key={value} value={value}>
                  UID {value}
                </option>
              ))}
            </select>
          </label>
        ) : undefined
      }
    />
  );

  if (!ready) {
    return (
      <div className="grid place-items-center py-40 text-muted" role="status" aria-label="Loading">
        <Spinner className="size-6" />
      </div>
    );
  }

  const noPicture = profile && profile.characters.length === 0;

  return (
    <>
      {header}
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <div className="space-y-5 sm:space-y-6">
        {problem && (!profile || problem.uid === uid || askingOther) && (
          <ProblemNotice problem={problem} keepsSavedCopy={profiles[problem.uid] !== undefined} onDismiss={dismissProblem} />
        )}

        {!profile || askingOther ? (
          <section aria-labelledby="lookup-heading" className="card p-5 sm:p-6">
            <h2 id="lookup-heading" className="font-display text-lg font-semibold">
              {profile ? 'Look up another UID' : 'Load your showcase'}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {profile
                ? 'You can read anyone’s showcase if they have turned it on in the game. Their copy is saved here too, until you remove it.'
                : 'Enter your UID to see the characters you display in the game: their levels, weapons, artifacts and stats. It only needs to be done once, and you can refresh whenever you change something.'}
            </p>
            <div className="mt-5">
              <LookupForm
                initialUid={profile ? '' : (uid ?? '')}
                busy={busy}
                label={profile ? 'Look up' : 'Load showcase'}
                onSubmit={(value) => void load(value)}
              />
            </div>
            <div className="mt-4">
              <Privacy />
            </div>
          </section>
        ) : null}

        {profile && (
          <>
            <PlayerCard
              profile={profile}
              waitSeconds={waitSeconds}
              busy={busyHere}
              onRefresh={() => void load(profile.uid)}
              onLookupOther={() => setAskingOther((value) => !value)}
              onRemove={() => setRemoving(true)}
            />

            {noPicture ? (
              <>
                {profile.display.length > 0 && <DisplayedOnly entries={profile.display} />}
                <ShowcaseHelp variant={profile.display.length > 0 ? 'hidden' : 'empty'} />
              </>
            ) : (
              view && (
                <>
                  <CharacterSwitcher views={views} selected={view.raw.avatarId} onSelect={setPickedId} />
                  <CharacterDetail view={view} onShare={() => setSharing(true)} />
                </>
              )
            )}

            <p className="text-xs leading-relaxed text-faint">
              Showcase data from{' '}
              <a href={ENKA_URL} target="_blank" rel="noreferrer noopener" className="underline underline-offset-2 hover:text-muted">
                {ENKA_NAME}
              </a>
              . Names and pictures come from the game data in this version, last updated {GAME_DATA_DATE}.
            </p>
          </>
        )}
      </div>

      {profile && view && (
        <ShareCharacterDialog view={view} player={profile.player} open={sharing} onClose={() => setSharing(false)} />
      )}

      <ConfirmDialog
        open={removing}
        title={`Remove the saved copy of UID ${uid ?? ''}?`}
        confirmLabel="Remove"
        danger
        onCancel={() => setRemoving(false)}
        onConfirm={() => {
          if (uid) void forget(uid);
          setRemoving(false);
        }}
      >
        It is only removed from this device. Your wishes are not touched, and you can load the showcase again at any time.
      </ConfirmDialog>
    </>
  );
}
