import { BookOpen, ChevronRight, FileSpreadsheet, HardDrive, IdCard, Monitor, Moon, Sun, Trash2, TriangleAlert, Upload } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ConfirmDialog, PageHeader, Segmented } from '../components/ui';
import { APP_VERSION, ASCENT_REPO_URL, SITE_NAME, SITE_SHORT_NAME } from '../config';
import { BANNER_ORDER } from '../lib/banners';
import { exportCsv, exportUigf } from '../lib/exporters';
import { formatNumber, formatRelative } from '../lib/format';
import { saveTextFile } from '../lib/download';
import { isNativeApp, WishbookNative } from '../lib/native';
import { accountLabel, useTheme } from '../lib/hooks';
import { useShowcaseStore } from '../lib/showcase/store';
import { annotate } from '../lib/stats';
import { deleteLegacyBuilds, loadLegacyBuilds } from '../lib/storage';
import { useWishStore } from '../lib/store';
import type { ThemePreference } from '../lib/theme';

const THEME_OPTIONS = [
  { value: 'system', label: <span className="flex items-center gap-2"><Monitor className="size-4" aria-hidden="true" />System</span> },
  { value: 'light', label: <span className="flex items-center gap-2"><Sun className="size-4" aria-hidden="true" />Light</span> },
  { value: 'dark', label: <span className="flex items-center gap-2"><Moon className="size-4" aria-hidden="true" />Dark</span> },
] as const;

function Section({ id, title, description, children }: { id?: string; title: string; description?: string; children: ReactNode }) {
  return (
    <section id={id} className="card p-5 sm:p-6">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

const today = () => new Date().toISOString().slice(0, 10);
const where = isNativeApp ? 'this phone' : 'this browser';

export function SettingsPage() {
  const { preference, setPreference } = useTheme();
  const accounts = useWishStore((state) => state.accounts);
  const pulls = useWishStore((state) => state.pulls);
  const persistent = useWishStore((state) => state.persistent);
  const removeAccount = useWishStore((state) => state.removeAccount);
  const clearAll = useWishStore((state) => state.clearAll);
  const showcasesReady = useShowcaseStore((state) => state.ready);
  const showcases = useShowcaseStore((state) => state.profiles);
  const forgetShowcase = useShowcaseStore((state) => state.forget);
  const forgetAllShowcases = useShowcaseStore((state) => state.forgetAll);
  const [confirming, setConfirming] = useState<
    { kind: 'account'; uid: string } | { kind: 'all' } | { kind: 'showcase'; uid: string } | { kind: 'showcases' } | { kind: 'old-builds' } | null
  >(null);
  const [captureNote, setCaptureNote] = useState('');
  const [oldBuilds, setOldBuilds] = useState<unknown[]>([]);
  const [oldBuildsNote, setOldBuildsNote] = useState('');

  // Version 2.0 had a Builds screen. If anyone saved builds there, they are still on the device; offer to keep or delete them.
  useEffect(() => {
    void loadLegacyBuilds().then(setOldBuilds, () => setOldBuilds([]));
  }, []);

  const realAccounts = accounts.filter((account) => !account.demo);

  function backup() {
    const file = exportUigf(
      realAccounts.map((meta) => ({ meta, pulls: pulls[meta.uid] ?? [] })),
      APP_VERSION,
    );
    void saveTextFile(`stuzha-backup-${today()}.json`, file, 'application/json');
  }

  function exportAccountCsv(uid: string) {
    const annotated = annotate(pulls[uid] ?? []);
    void saveTextFile(`stuzha-${uid}-${today()}.csv`, exportCsv(BANNER_ORDER.flatMap((key) => annotated[key])), 'text/csv;charset=utf-8');
  }

  function saveOldBuilds() {
    // The same file the old Builds screen made, so nothing is lost if it is ever wanted again.
    const file = JSON.stringify(
      { app: 'project-stuzha-builds', version: 1, exportedAt: new Date().toISOString(), appVersion: APP_VERSION, builds: oldBuilds },
      null,
      2,
    );
    void saveTextFile(`stuzha-old-builds-${today()}.json`, file, 'application/json');
    setOldBuildsNote(`${oldBuilds.length} ${oldBuilds.length === 1 ? 'build' : 'builds'} saved to a file.`);
  }

  async function forgetPairing() {
    try {
      await WishbookNative.resetPairing();
      setCaptureNote('Done. Your phone will ask for a new pairing code the next time you capture.');
    } catch {
      setCaptureNote('That did not work. Try again.');
    }
  }

  async function copyDiagnostics() {
    try {
      const { lines, info } = await WishbookNative.getDiagnostics();
      await navigator.clipboard.writeText([info, '', ...lines].join('\n'));
      setCaptureNote('Copied. Paste it into a message to share it.');
    } catch {
      setCaptureNote('Could not copy the report.');
    }
  }

  const target = confirming?.kind === 'account' ? accounts.find((account) => account.uid === confirming.uid) : null;

  return (
    <>
      <PageHeader
        title="Settings"
        description="Appearance, your saved data, and how your privacy is handled."
        className="mx-auto max-w-3xl"
      />

      <div className="mx-auto max-w-3xl space-y-5 sm:space-y-6">
        <Link to="/guide" className="card flex items-center gap-4 p-5 transition hover:bg-surface-2 sm:p-6">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
            <BookOpen className="size-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-lg font-semibold">Guide</span>
            <span className="mt-0.5 block text-sm text-muted">
              Turn on Developer options and Wireless debugging, pair, capture your wishes, and fix common problems.
            </span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-faint" aria-hidden="true" />
        </Link>

        <Section title="Appearance">
          <Segmented
            label="Theme"
            options={THEME_OPTIONS}
            value={preference}
            onChange={(value) => setPreference(value as ThemePreference)}
          />
        </Section>

        <Section
          title="Your wishes"
          description={
            isNativeApp
              ? 'Saved on this phone only. Uninstalling the app or clearing its storage deletes them, so keep a backup file of anything you care about.'
              : 'Saved in this browser only. Browsers can clear site data, so keep a backup file of anything you care about.'
          }
        >
          {!persistent && (
            <div role="alert" className="mb-5 flex gap-3 rounded-2xl border border-warn/30 bg-warn/10 p-4 text-sm">
              <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warn" aria-hidden="true" />
              <p>
                {isNativeApp ? (
                  <>
                    <b className="font-semibold">The app could not save your data.</b> What you import now may be lost when you
                    close the app, so export a backup before leaving.
                  </>
                ) : (
                  <>
                    <b className="font-semibold">Your browser is not saving data.</b> This often happens in private windows.
                    What you import now will be lost when you close the page, so export a backup before leaving.
                  </>
                )}
              </p>
            </div>
          )}

          {accounts.length === 0 ? (
            <p className="text-sm text-muted">
              Nothing saved yet.{' '}
              <Link to="/import" className="font-medium text-accent underline underline-offset-2">
                Import your wishes
              </Link>
            </p>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
              {accounts.map((account) => (
                <li key={account.uid} className="flex flex-wrap items-center gap-x-4 gap-y-3 bg-surface-2/40 px-4 py-3.5">
                  <div className="min-w-[11rem] flex-1">
                    <p className="font-semibold tabular-nums">{accountLabel(account)}</p>
                    <p className="text-sm text-muted">
                      {formatNumber(pulls[account.uid]?.length ?? 0)} wishes · updated {formatRelative(account.updatedAt)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {!account.demo && (
                      <button type="button" className="btn btn-soft btn-sm" onClick={() => exportAccountCsv(account.uid)}>
                        <FileSpreadsheet className="size-4" aria-hidden="true" />
                        CSV
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setConfirming({ kind: 'account', uid: account.uid })}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary" disabled={realAccounts.length === 0} onClick={backup}>
              <HardDrive className="size-4" aria-hidden="true" />
              {isNativeApp ? 'Save backup (UIGF)' : 'Download backup (UIGF)'}
            </button>
            <Link to="/import?method=file" className="btn btn-soft">
              <Upload className="size-4" aria-hidden="true" />
              Restore or import a file
            </Link>
            <button
              type="button"
              className="btn btn-danger ml-auto"
              disabled={accounts.length === 0}
              onClick={() => setConfirming({ kind: 'all' })}
            >
              Delete all wishes
            </button>
          </div>
          <p className="mt-3 text-xs text-faint">
            The backup uses UIGF, the standard format, so other wish trackers can read it too.
          </p>
        </Section>

        <Section
          id="showcase-data"
          title="Your showcase"
          description={
            showcasesReady
              ? `${Object.keys(showcases).length === 0 ? 'No showcases saved yet' : `${formatNumber(Object.keys(showcases).length)} saved`} on ${where}. A saved showcase is only a copy of what Enka.Network last reported, so removing one loses nothing: you can load it again.`
              : 'Checking what is saved…'
          }
        >
          {Object.keys(showcases).length > 0 && (
            <ul className="mb-5 divide-y divide-line overflow-hidden rounded-2xl border border-line">
              {Object.values(showcases).map((profile) => (
                <li key={profile.uid} className="flex flex-wrap items-center gap-x-4 gap-y-3 bg-surface-2/40 px-4 py-3.5">
                  <div className="min-w-[11rem] flex-1">
                    <p className="font-semibold tabular-nums">UID {profile.uid}</p>
                    <p className="text-sm text-muted">
                      {profile.player.nickname && !profile.profileUnavailable ? `${profile.player.nickname} · ` : ''}
                      {formatNumber(profile.characters.length || profile.display.length)}{' '}
                      {(profile.characters.length || profile.display.length) === 1 ? 'character' : 'characters'} · updated{' '}
                      {formatRelative(profile.fetchedAt)}
                    </p>
                  </div>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirming({ kind: 'showcase', uid: profile.uid })}>
                    <Trash2 className="size-4" aria-hidden="true" />
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-3">
            <Link to="/showcase" className="btn btn-soft">
              <IdCard className="size-4" aria-hidden="true" />
              Open Showcase
            </Link>
            <button
              type="button"
              className="btn btn-danger ml-auto"
              disabled={Object.keys(showcases).length === 0}
              onClick={() => setConfirming({ kind: 'showcases' })}
            >
              Remove all saved showcases
            </button>
          </div>
        </Section>

        {oldBuilds.length > 0 && (
          <Section
            id="old-builds"
            title="Builds from the old version"
            description={`Version 2.0 had a Builds screen, which has been replaced by Showcase. The ${formatNumber(oldBuilds.length)} ${oldBuilds.length === 1 ? 'build' : 'builds'} you saved there ${oldBuilds.length === 1 ? 'is' : 'are'} still on ${where}, untouched.`}
          >
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn btn-primary" onClick={saveOldBuilds}>
                <HardDrive className="size-4" aria-hidden="true" />
                {isNativeApp ? 'Save them as a file' : 'Download them as a file'}
              </button>
              <button type="button" className="btn btn-danger ml-auto" onClick={() => setConfirming({ kind: 'old-builds' })}>
                Delete them
              </button>
            </div>
            {oldBuildsNote && (
              <p role="status" className="mt-3 text-sm text-good">
                {oldBuildsNote}
              </p>
            )}
            <p className="mt-3 text-xs text-faint">They are not shown anywhere in the app. Delete them once you no longer need them.</p>
          </Section>
        )}

        {isNativeApp && (
          <Section
            title="Link capture"
            description={`${SITE_SHORT_NAME} pairs with your phone's Wireless debugging once, so it can find your wish link by itself.`}
          >
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn btn-soft" onClick={() => void forgetPairing()}>
                Forget pairing
              </button>
              <button type="button" className="btn btn-soft" onClick={() => void copyDiagnostics()}>
                Copy diagnostic report
              </button>
            </div>
            {captureNote && (
              <p role="status" className="mt-3 text-sm text-muted">
                {captureNote}
              </p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-faint">
              Forgetting makes {SITE_SHORT_NAME} ask your phone to pair again next time. You can also remove it under Wireless
              debugging, Paired devices. After importing you can switch Wireless debugging off.
            </p>
          </Section>
        )}

        <Section id="privacy" title="Privacy">
          <ul className="space-y-3 text-sm leading-relaxed text-muted [&_b]:font-semibold [&_b]:text-fg">
            <li>
              <b>Your data stays on your device.</b> {SITE_NAME} has no accounts and no database. Everything you import, and every
              showcase you load, is stored {isNativeApp ? 'on this phone' : 'in this browser'}.
            </li>
            {isNativeApp ? (
              <>
                <li>
                  <b>Your wish link goes straight to HoYoverse.</b> The app picks the link up on this phone and asks HoYoverse
                  for your history itself. No {SITE_NAME} server is involved, and the link is never saved.
                </li>
                <li>
                  <b>Link capture reads one thing.</b> To find the link, the app reads your phone’s system log through Wireless
                  debugging. It looks for the wish link only. Every other line is ignored the moment it is checked, and none is
                  saved or sent anywhere.
                </li>
              </>
            ) : (
              <li>
                <b>Your wish link is used once.</b> HoYoverse does not let websites read your history directly, so the link is
                sent to this site’s small relay, which passes it on to HoYoverse and returns your wishes. The relay does not
                store or log it, and this page never keeps it after the import.
              </li>
            )}
            <li>
              <b>Showcase lookups go to Enka.Network.</b> When you press Load or Refresh on the Showcase screen, your UID is sent to{' '}
              <a href="https://enka.network" target="_blank" rel="noreferrer noopener" className="font-medium text-accent underline underline-offset-2">
                Enka.Network
              </a>
              , a free community service that reads the public Character Showcase from the game.{' '}
              {isNativeApp
                ? 'The request goes straight from this phone, so Enka.Network can see its IP address, like any site you visit.'
                : 'The request passes through this site’s small relay, which does not store or log it.'}{' '}
              Only the UID is sent, never your wish link. It happens only when you press the button, and the result is saved only on
              this device.
            </li>
            <li>
              <b>Treat the link like a password.</b> It carries a temporary key meant only for reading your wish history, and it
              expires. Even so, do not share it.
            </li>
            <li>
              <b>Pictures come from a community site.</b> Item and character pictures load from{' '}
              <span className="font-mono text-xs">gi.yatta.moe</span>, which can see your IP address, like any site you visit.
              Shared character pictures are drawn on your device and go nowhere until you choose to share them.
            </li>
          </ul>
        </Section>

        <Section title="About">
          <p className="text-sm leading-relaxed text-muted">
            {SITE_NAME} {APP_VERSION}. An unofficial fan project, not affiliated with HoYoverse. Genshin Impact, its characters
            and artwork are trademarks and property of HoYoverse.{' '}
            {isNativeApp ? 'Finding the wish link through Wireless debugging is the approach pioneered by' : 'Wish links are found with'}{' '}
            <a href={ASCENT_REPO_URL} target="_blank" rel="noreferrer noopener" className="font-medium text-accent underline underline-offset-2">
              Ascent
            </a>
            , {isNativeApp ? `a separate open-source app. ${SITE_SHORT_NAME} has its own implementation and shares no code with it.` : 'a separate open-source app.'}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Showcase data comes from{' '}
            <a href="https://enka.network" target="_blank" rel="noreferrer noopener" className="font-medium text-accent underline underline-offset-2">
              Enka.Network
            </a>
            . Character, weapon and artifact names and pictures come from Project Amber.
          </p>
          <p className="mt-3 text-sm">
            <Link to="/licenses" className="font-medium text-accent underline underline-offset-2">
              Open-source notices
            </Link>
          </p>
        </Section>
      </div>

      <ConfirmDialog
        open={confirming !== null}
        title={
          confirming?.kind === 'all'
            ? 'Delete all wishes?'
            : confirming?.kind === 'showcases'
              ? 'Remove all saved showcases?'
              : confirming?.kind === 'showcase'
                ? `Remove the saved copy of UID ${confirming.uid}?`
                : confirming?.kind === 'old-builds'
                  ? 'Delete the old builds?'
                  : `Delete ${target ? accountLabel(target) : 'this account'}?`
        }
        confirmLabel={confirming?.kind === 'showcase' || confirming?.kind === 'showcases' ? 'Remove' : 'Delete'}
        danger
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          if (confirming?.kind === 'all') void clearAll();
          else if (confirming?.kind === 'showcases') void forgetAllShowcases();
          else if (confirming?.kind === 'showcase') void forgetShowcase(confirming.uid);
          else if (confirming?.kind === 'old-builds') {
            void deleteLegacyBuilds().then(() => {
              setOldBuilds([]);
              setOldBuildsNote('');
            });
          } else if (confirming?.kind === 'account') void removeAccount(confirming.uid);
          setConfirming(null);
        }}
      >
        {confirming?.kind === 'all'
          ? `All saved wishes and accounts are removed from ${where}. Your saved showcases are not touched. This cannot be undone, so save a backup first if you want to keep a copy.`
          : confirming?.kind === 'showcases' || confirming?.kind === 'showcase'
            ? `${confirming.kind === 'showcases' ? 'Every saved showcase is' : 'It is'} removed from ${where}. Your wishes are not touched, and you can load a showcase again at any time.`
            : confirming?.kind === 'old-builds'
              ? `The builds saved by the old version are removed from ${where}. This cannot be undone, so save them as a file first if you want to keep a copy.`
              : `Its saved wishes are removed from ${where}. This cannot be undone, so save a backup first if you want to keep a copy.`}
      </ConfirmDialog>
    </>
  );
}
