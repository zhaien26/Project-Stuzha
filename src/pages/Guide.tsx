import {
  BookOpen,
  ChartColumn,
  ExternalLink,
  HardDrive,
  IdCard,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  ScanLine,
  ScrollText,
  ShieldCheck,
  Smartphone,
  Wifi,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Collapsible, PageHeader } from '../components/ui';
import { APP_DOWNLOAD_URL, ASCENT_RELEASES_URL, ASCENT_REPO_URL, SITE_NAME, SITE_SHORT_NAME } from '../config';
import { isNativeApp, WishbookNative } from '../lib/native';
import { ENKA_NAME, ENKA_URL, SHOWCASE_STEPS } from '../lib/showcase/help';

const accent = 'font-medium text-accent underline underline-offset-2';

/** One stage of the setup: a numbered card people can link straight to. */
function Stage({
  id,
  icon: Icon,
  step,
  title,
  lead,
  children,
}: {
  id: string;
  icon: LucideIcon;
  step?: number;
  title: string;
  lead?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="card p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          {step !== undefined && <p className="text-xs font-semibold uppercase tracking-wider text-accent">Step {step}</p>}
          <h2 id={`${id}-title`} className="font-display text-xl font-semibold">
            {title}
          </h2>
          {lead && <p className="mt-1 text-sm text-muted">{lead}</p>}
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** Numbered instructions, one action per line. */
function Steps({ items }: { items: ReactNode[] }) {
  return (
    <ol className="space-y-4">
      {items.map((item, index) => (
        <li key={index} className="flex gap-4">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-3 font-display text-sm font-semibold">
            {index + 1}
          </span>
          <div className="min-w-0 pt-0.5 text-sm leading-relaxed text-muted [&_b]:font-semibold [&_b]:text-fg">{item}</div>
        </li>
      ))}
    </ol>
  );
}

function Tip({ children }: { children: ReactNode }) {
  return (
    <p className="mt-5 rounded-2xl border border-accent/25 bg-accent-soft px-4 py-3 text-sm leading-relaxed text-fg/90 [&_b]:font-semibold">
      {children}
    </p>
  );
}

const PHONE_BRANDS: { name: string; steps: string[] }[] = [
  {
    name: 'Pixel and most Android phones',
    steps: ['Open Settings → About phone.', 'Tap Build number seven times and enter your PIN if asked.', 'Go back to Settings → System → Developer options.'],
  },
  {
    name: 'Samsung',
    steps: [
      'Open Settings → About phone → Software information.',
      'Tap Build number seven times and enter your PIN if asked.',
      'Go back to Settings and scroll to the very bottom. Developer options appears there.',
    ],
  },
  {
    name: 'Xiaomi, Redmi and POCO',
    steps: [
      'Open Settings → About phone.',
      'Tap OS version (or MIUI version) seven times.',
      'Open Settings → Additional settings → Developer options.',
    ],
  },
  {
    name: 'OnePlus, OPPO, realme and vivo',
    steps: [
      'Open Settings → About device (or About phone) → Version.',
      'Tap Build number seven times and enter your PIN if asked.',
      'Open Settings → System settings (or Additional settings) → Developer options.',
    ],
  },
];

const FAQ: { question: string; answer: ReactNode }[] = [
  {
    question: 'I cannot find Developer options',
    answer:
      'They stay hidden until Build number has been tapped seven times in About phone. Menus differ between brands, so try typing “build number” into the search box at the top of Settings. Samsung puts Developer options at the very bottom of Settings.',
  },
  {
    question: 'There is no “Pair device with pairing code” button',
    answer:
      'Wireless debugging needs Android 11 or newer and a Wi-Fi connection. On Android 10 or older, use the Paste wish link option instead.',
  },
  {
    question: 'The pairing code is not accepted',
    answer: `A code stops working when the pairing window closes. Open “Pair device with pairing code” again to get a fresh one and type the new code. If it keeps failing, open Settings in ${SITE_SHORT_NAME}, tap Forget pairing under Link capture, remove the old entry under Wireless debugging → Paired devices, and pair again.`,
  },
  {
    question: `${SITE_SHORT_NAME} stays on “Looking for Wireless debugging”`,
    answer:
      'Check that you are on Wi-Fi and that Wireless debugging is switched on. Keep the Wireless debugging page open, switch it off and on again, and wait a few seconds. After a while the app asks for the number next to “IP address & Port”; type it in.',
  },
  {
    question: 'I do not get the pairing code box in my notifications',
    answer: `Allow notifications for ${SITE_SHORT_NAME} in your phone’s app settings. Without them, put the two screens side by side with split-screen and type the code on the app’s own screen.`,
  },
  {
    question: 'Capture stops when I open the game',
    answer: `Allow ${SITE_SHORT_NAME} to run in the background in your battery settings. Some phones also close apps when a game starts; if yours does, reconnect in split-screen or a floating window.`,
  },
  {
    question: 'It says the link has expired',
    answer: 'Wish links only work for a short time, usually about a day. Open Wish History in the game again and capture or copy a fresh link.',
  },
  {
    question: 'The link looks cut off or is never found',
    answer:
      'In Developer options, set Logger buffer sizes to 256 KB (or 1 MB), then close and reopen Wish History in the game.',
  },
  {
    question: 'The app will not install (Samsung)',
    answer: 'Samsung’s Auto Blocker can stop apps from outside the store. Switch it off in Settings → Security and privacy → Auto Blocker while you install, then switch it back on.',
  },
  {
    question: 'Showcase says no characters are found or their details are hidden',
    answer: 'The game only shares what the player has chosen to show. Open the Paimon menu, tap the pencil next to your name, choose Edit Profile, turn on Show Character Details and pick your characters under Character Showcase. Wait about five minutes (or log out and back in), then press Refresh. The steps are in “Show your characters” above.',
  },
  {
    question: 'I changed my showcase in the game but nothing changed here',
    answer: 'The game takes a few minutes to publish a change, and a lookup is only repeated after about a minute. Wait five minutes, or go into your Serenitea Pot and back out, or log out and in again, then press Refresh.',
  },
  {
    question: 'Showcase says no player with that UID was found',
    answer: 'Check the number for a typo. You can see your own UID in the game by tapping the pencil next to your name in the Paimon menu. Only accounts that the game itself knows about can be looked up.',
  },
  {
    question: 'Showcase says Enka.Network is having trouble, or asks me to slow down',
    answer: 'The showcase comes from a free community service. If it is busy, down, or the game is under maintenance, wait a few minutes (or an hour, after a game update) and press Refresh. Anything you loaded before stays saved and is still shown.',
  },
  {
    question: 'A character, weapon or set shows as “Unknown”, or is missing its picture',
    answer: 'It is newer than the game data built into this version, so its name and picture are not known yet. The numbers shown are still the real ones. Update the app, or reload the website after it has been updated, to get the new names.',
  },
  {
    question: 'My saved data is gone',
    answer: `${SITE_SHORT_NAME} keeps everything on this ${isNativeApp ? 'phone' : 'browser'}. Uninstalling the app, clearing its storage or clearing site data deletes it. Restore wishes from a backup with Import → Import file, and back up regularly from Settings. A showcase needs no backup: load it again from the Showcase screen.`,
  },
];

export function GuidePage() {
  return (
    <>
      <PageHeader
        title="Guide"
        description={`Everything you need to set up ${SITE_NAME} and get the most out of it.`}
        className="mx-auto max-w-3xl"
      />

      <div className="mx-auto max-w-3xl space-y-5 sm:space-y-6">
        <section aria-labelledby="quick-title" className="card p-5 sm:p-6">
          <h2 id="quick-title" className="font-display text-xl font-semibold">
            Quick start
          </h2>
          <p className="mt-1 text-sm text-muted">
            Capturing your wishes automatically takes about three minutes the first time and a few seconds after that. You need
            Android 11 or newer and a Wi-Fi connection.
          </p>
          <ol className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {[
              ['developer-options', 'Turn on Developer options', 'One time'],
              ['wireless-debugging', 'Turn on Wireless debugging', 'Each time you capture'],
              ['pairing', `Pair ${SITE_SHORT_NAME}`, 'One time'],
              ['capture', 'Capture your wish link', 'Open Wish History in the game'],
              ['using', `Explore ${SITE_SHORT_NAME}`, 'Overview, statistics and showcase'],
              ['showcase', 'Show your characters', 'Turn on your Character Showcase'],
              ['troubleshooting', 'Something not working?', 'Fixes for common problems'],
            ].map(([id, title, note], index, all) => (
              <li key={id} className={index === all.length - 1 && all.length % 2 === 1 ? 'sm:col-span-2' : undefined}>
                <a
                  href={`#${id}`}
                  className="flex items-center gap-3 rounded-2xl border border-line bg-surface-2 px-4 py-3 transition hover:bg-surface-3"
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft font-display text-sm font-semibold text-accent">
                    {index + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{title}</span>
                    <span className="block text-xs text-muted">{note}</span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
          {!isNativeApp && (
            <p className="mt-5 text-sm text-muted">
              On the website the steps below are the same, but your phone’s log is read by{' '}
              <a href="#ascent" className={accent}>
                Ascent
              </a>{' '}
              instead, and you paste the link here. The{' '}
              <a href="#android-app" className={accent}>
                Android app
              </a>{' '}
              does it all in one place.
            </p>
          )}
        </section>

        <Stage
          id="developer-options"
          icon={Wrench}
          step={1}
          title="Turn on Developer options"
          lead="Android hides its developer tools until you unlock them. Unlocking them changes nothing else on your phone."
        >
          <Steps
            items={[
              <>
                Open <b>Settings → About phone</b>.
              </>,
              <>
                Tap <b>Build number</b> seven times. Enter your PIN, pattern or password if asked.
              </>,
              <>
                You see “You are now a developer!”. <b>Developer options</b> now appears in Settings, usually under <b>System</b>.
              </>,
            ]}
          />
          <div className="mt-5 space-y-2">
            {PHONE_BRANDS.map((brand) => (
              <details key={brand.name} className="group rounded-2xl border border-line bg-surface-2 px-4 py-3">
                <summary className="cursor-pointer text-sm font-semibold">{brand.name}</summary>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-muted">
                  {brand.steps.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ol>
              </details>
            ))}
          </div>
          <Tip>
            <b>Cannot find it?</b> Menus differ a little between phones. Type “build number” into the search box at the top of
            Settings.
          </Tip>
        </Stage>

        <Stage
          id="wireless-debugging"
          icon={Wifi}
          step={2}
          title="Turn on Wireless debugging"
          lead="This lets the app read your phone’s log over Wi-Fi, to spot the wish link."
        >
          <Steps
            items={[
              <>
                Connect to a <b>Wi-Fi</b> network. Wireless debugging does not work on mobile data.
              </>,
              <>
                Open <b>Settings → System → Developer options</b> and make sure the switch at the top is on.
                {isNativeApp && (
                  <>
                    {' '}
                    <button
                      type="button"
                      className="btn btn-soft btn-sm ml-1 align-middle"
                      onClick={() => void WishbookNative.openDeveloperSettings().catch(() => undefined)}
                    >
                      Open Developer options
                    </button>
                  </>
                )}
              </>,
              <>
                Scroll to <b>Wireless debugging</b> and switch it on. If Android asks <b>Allow wireless debugging on this network?</b>,
                tap <b>Allow</b>.
              </>,
              <>
                Tap the words <b>Wireless debugging</b> (not the switch) to open its page. You will need it for pairing.
              </>,
            ]}
          />
          <Tip>
            Android switches Wireless debugging off by itself when you leave the Wi-Fi network. Turn it back on when you return.
            You can also switch it off after importing.
          </Tip>
        </Stage>

        <Stage
          id="pairing"
          icon={KeyRound}
          step={3}
          title={`Pair ${SITE_SHORT_NAME}`}
          lead="First time only. Pairing tells your phone that this app may use Wireless debugging."
        >
          <Steps
            items={[
              <>
                In {SITE_SHORT_NAME}, open <b>Import → Automatic capture</b> and tap <b>Start capturing</b>. Allow notifications when
                asked.
              </>,
              <>
                On the Wireless debugging page tap <b>Pair device with pairing code</b>. A box shows a 6-digit code. Leave it open.
              </>,
              <>
                Pull down your notifications. Find <b>Pairing code needed</b> from {SITE_SHORT_NAME}, tap <b>Enter pairing code</b>,
                type the 6 digits and send.
              </>,
              <>
                After a few seconds the app says <b>Paired. Connecting…</b> and then <b>Connected</b>.
              </>,
            ]}
          />
          <Tip>
            You only pair once. Android remembers {SITE_SHORT_NAME} under <b>Wireless debugging → Paired devices</b>, and you can
            remove it there at any time.
          </Tip>
        </Stage>

        <Stage
          id="capture"
          icon={ScanLine}
          step={4}
          title="Capture your wish link"
          lead="With Wireless debugging on and the app connected, the link is picked up as soon as the game shows it."
        >
          <Steps
            items={[
              <>
                Open <b>Genshin Impact</b>.
              </>,
              <>
                Open the Paimon menu, then <b>Wish</b>, then <b>History</b> (bottom left).
              </>,
              <>
                {SITE_SHORT_NAME} spots the link, shows a notification and imports your wishes. Open the app to watch it work.
              </>,
            ]}
          />
          <Tip>
            <b>Already on Wish History?</b> Close it and open it again, so the game creates the link afresh.{' '}
            <b>Next time</b> it is just: Wireless debugging on, <b>Start capturing</b>, open Wish History.
          </Tip>
        </Stage>

        {!isNativeApp && (
          <Stage
            id="ascent"
            icon={Smartphone}
            title="On the website: use Ascent"
            lead="A website cannot read your phone’s log, so a free Android app called Ascent does that part."
          >
            <Steps
              items={[
                <>
                  Install{' '}
                  <a href={ASCENT_RELEASES_URL} target="_blank" rel="noreferrer noopener" className={accent}>
                    Ascent
                    <ExternalLink className="ml-1 inline size-3" aria-hidden="true" />
                  </a>{' '}
                  from its GitHub releases page. You need Android 11 or newer.
                </>,
                <>Turn on Wireless debugging, as in step 2 above.</>,
                <>
                  In Ascent, open the <b>Pair</b> tab and tap <b>Start Pairing</b>. In Wireless debugging choose <b>Pair device with pairing
                  code</b> and type the pairing port and the 6-digit code into the notification.
                </>,
                <>
                  In the <b>Connect</b> tab tap <b>Connect!</b> (enter the connection port if it asks). Then open Genshin Impact →
                  Wish → History.
                </>,
                <>
                  Back in Ascent, tap <b>Copy</b> on the <b>Wish history link</b>, then paste it on{' '}
                  <Link to="/import?method=link" className={accent}>
                    Import → Paste wish link
                  </Link>
                  .
                </>,
              ]}
            />
            <p className="mt-4 text-sm text-muted">
              More help is on{' '}
              <a href={ASCENT_REPO_URL} target="_blank" rel="noreferrer noopener" className={accent}>
                Ascent’s GitHub page
              </a>
              .
            </p>
          </Stage>
        )}

        {!isNativeApp && (
          <Stage
            id="android-app"
            icon={Smartphone}
            title={`The ${SITE_SHORT_NAME} Android app`}
            lead="The same screens, with its own link capture built in. No second app, no copying, no server."
          >
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted">
              <li>Finds your wish link by itself and imports it straight from HoYoverse.</li>
              <li>Reads your Character Showcase straight from {ENKA_NAME} on your phone, with no server in between.</li>
              <li>Keeps your wishes and showcase on your phone, and works offline once imported.</li>
              <li>Installs from an APK file, because it is not on the Play Store.</li>
            </ul>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              To install it, open the APK on your phone and allow installs from the app you opened it with. If Play Protect
              warns, choose <b className="text-fg">Install anyway</b>. On Samsung phones, switch off Auto Blocker first.
            </p>
            {APP_DOWNLOAD_URL && (
              <a href={APP_DOWNLOAD_URL} className="btn btn-primary mt-4" rel="noreferrer noopener">
                Download the Android app
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            )}
          </Stage>
        )}

        <Stage id="using" icon={BookOpen} title={`Using ${SITE_SHORT_NAME}`} lead="Where to find things once your wishes are in.">
          <ul className="space-y-4">
            {(
              [
                [LayoutDashboard, 'Overview', 'Your pity on every banner, whether the next 5★ is guaranteed, totals and your latest 5★ items. Open “More insights” for the 50/50 record and pity chart.'],
                [ScrollText, 'Wish History', 'Every wish, newest first. Switch banners, filter by rarity and search by name.'],
                [ChartColumn, 'Statistics', 'Pity distribution, 50/50 record and wishes per month, for one banner or all of them.'],
                [IdCard, 'Showcase', 'Your characters from the in-game Character Showcase: level, constellation, weapon, all five artifacts, attributes and talents. Share any character as a picture.'],
                [HardDrive, 'Backups', 'Settings has a backup for your wishes (UIGF). Restore it with Import → Import file. A showcase needs no backup, because you can load it again at any time.'],
              ] as [LucideIcon, string, string][]
            ).map(([Icon, title, text]) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-accent">
                  <Icon className="size-[18px]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-muted">
            HoYoverse only keeps the <b className="text-fg">last 6 months</b> of wish history, so import now and then. Anything
            already saved is never duplicated.
          </p>
        </Stage>

        <Stage
          id="showcase"
          icon={IdCard}
          title="Show your characters"
          lead="See the stats, weapons and artifacts of the characters you display in the game. It works on your own UID, or a friend’s."
        >
          <p className="mb-4 text-sm leading-relaxed text-muted">
            Genshin Impact only shares a character’s details if you allow it. Switch that on once in the game:
          </p>
          <Steps items={SHOWCASE_STEPS.map((step) => <>{step}</>)} />
          <p className="mt-5 text-sm leading-relaxed text-muted">
            Then open{' '}
            <Link to="/showcase" className={accent}>
              Showcase
            </Link>
            , enter your UID and press <b className="text-fg">Load showcase</b>. Your characters appear with their level, constellation, weapon,
            artifacts, attributes and talents, and you can share any of them as a picture.
          </p>
          <Tip>
            <b>Only your UID is sent.</b> Pressing the button asks{' '}
            <a href={ENKA_URL} target="_blank" rel="noreferrer noopener" className={accent}>
              {ENKA_NAME}
            </a>
            , a free community service, for the public showcase of that UID. It never happens on its own, and the result is saved only on this{' '}
            {isNativeApp ? 'phone' : 'browser'}.
          </Tip>
        </Stage>

        <Stage id="troubleshooting" icon={LifeBuoy} title="Troubleshooting" lead="Tap a problem to see the fix.">
          <div className="space-y-2">
            {FAQ.map((item) => (
              <details key={item.question} className="group rounded-2xl border border-line bg-surface-2 px-4 py-3">
                <summary className="cursor-pointer text-sm font-semibold">{item.question}</summary>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.answer}</p>
              </details>
            ))}
          </div>
          {isNativeApp && (
            <p className="mt-4 text-sm text-muted">
              Still stuck? On the Import page, open <b className="text-fg">Troubleshooting</b> or copy the diagnostic report from{' '}
              <Link to="/settings" className={accent}>
                Settings
              </Link>{' '}
              to share it. It never contains your wish link or pairing code.
            </p>
          )}
        </Stage>

        <Collapsible title="Privacy in short" summary="Your data stays on your device">
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted">
            <li>
              Wishes and showcases are saved only on this {isNativeApp ? 'phone' : 'browser'}. There are no accounts and no database.
            </li>
            <li>
              {isNativeApp
                ? 'The wish link is found on your phone and goes straight to HoYoverse. It is used once and never saved.'
                : 'The wish link is used once to download your history and is never saved or logged.'}
            </li>
            <li>
              Showcase lookups send your UID, and nothing else, to {ENKA_NAME}, only when you press Load or Refresh.
            </li>
            <li>Item pictures load from a community site, which can see your IP address, like any site you visit.</li>
          </ul>
          <p className="mt-3 text-sm text-muted">
            The full details are in{' '}
            <Link to="/settings#privacy" className={accent}>
              Settings → Privacy
            </Link>
            .
          </p>
          <p className="mt-3 flex items-center gap-2 text-sm text-muted">
            <ShieldCheck className="size-4 text-good" aria-hidden="true" />
            Treat your wish link like a password and do not share it.
          </p>
        </Collapsible>
      </div>
    </>
  );
}
