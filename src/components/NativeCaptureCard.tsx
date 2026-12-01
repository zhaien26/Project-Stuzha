import { BookOpen, Check, Circle, Copy, Minus, ShieldCheck, TriangleAlert } from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { SITE_SHORT_NAME } from '../config';
import { cn } from '../lib/format';
import type { CapturePhase } from '../lib/native';
import { useNativeCapture } from '../lib/nativeCapture';
import { useWishImport } from '../lib/useWishImport';
import { ImportOutcome, MoreHelp, Notice } from './ImportPanels';
import { Spinner } from './ui';

type StepState = 'pending' | 'active' | 'done' | 'skipped';

const STEPS = [
  { key: 'debugging', label: 'Turn on Wireless debugging' },
  { key: 'pairing', label: `Pair ${SITE_SHORT_NAME} with your phone (first time only)` },
  { key: 'connect', label: 'Connect' },
  { key: 'game', label: 'Open Wish History in the game' },
] as const;

const PAIRING_PHASES: CapturePhase[] = ['waiting-pairing-dialog', 'awaiting-code', 'pairing'];
const RUNNING_PHASES: CapturePhase[] = [
  'starting',
  'waiting-wireless-debugging',
  'waiting-pairing-dialog',
  'awaiting-code',
  'pairing',
  'connecting',
  'needs-connect-port',
  'listening',
];

/** Which step is current, from the capture phase. */
function activeStep(phase: CapturePhase, pairingSeen: boolean): number {
  switch (phase) {
    case 'waiting-pairing-dialog':
    case 'awaiting-code':
    case 'pairing':
      return 1;
    case 'needs-connect-port':
      return 2;
    case 'connecting':
      return pairingSeen ? 2 : 0;
    case 'listening':
      return 3;
    case 'captured':
      return 4;
    default:
      return 0;
  }
}

function stepState(index: number, active: number, pairingSeen: boolean): StepState {
  if (index === active) return 'active';
  if (index > active) return 'pending';
  return index === 1 && !pairingSeen ? 'skipped' : 'done';
}

function StepIcon({ state }: { state: StepState }) {
  if (state === 'done') return <Check className="size-4 text-good" aria-hidden="true" />;
  if (state === 'skipped') return <Minus className="size-4 text-faint" aria-hidden="true" />;
  if (state === 'active') return <Spinner className="size-4 text-accent" />;
  return <Circle className="size-4 text-faint" aria-hidden="true" />;
}

function Instruction({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="status" aria-live="polite" className="rise mt-4 rounded-2xl border border-accent/30 bg-accent-soft p-4 sm:p-5">
      <p className="font-semibold">{title}</p>
      <div className="mt-1.5 space-y-3 text-sm leading-relaxed text-fg/85">{children}</div>
    </div>
  );
}

function NumberForm({
  label,
  placeholder,
  action,
  maxLength,
  onSubmit,
  disabled,
}: {
  label: string;
  placeholder: string;
  action: string;
  maxLength: number;
  onSubmit: (value: string) => void;
  disabled?: boolean;
}) {
  const [value, setValue] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!value) return;
    onSubmit(value);
    setValue('');
  };
  return (
    <form onSubmit={submit} className="flex gap-2">
      <label className="sr-only" htmlFor={`field-${label}`}>
        {label}
      </label>
      <input
        id={`field-${label}`}
        value={value}
        onChange={(event) => setValue(event.target.value.replace(/\D/g, '').slice(0, maxLength))}
        inputMode="numeric"
        autoComplete="off"
        placeholder={placeholder}
        className="input min-w-0 flex-1 py-2.5 font-mono tracking-widest"
      />
      <button type="submit" className="btn btn-primary" disabled={disabled || value.length === 0}>
        {action}
      </button>
    </form>
  );
}

/** Finds the wish link on this phone by itself, then imports it. The app's replacement for Ascent. */
export function NativeCaptureCard() {
  const importer = useWishImport();
  const { controller, view } = useNativeCapture((link) => {
    void importer.start(link);
  });
  const { capture, info, busy, error } = view;
  const [pairingSeen, setPairingSeen] = useState(false);
  const [copied, setCopied] = useState(false);

  const running = RUNNING_PHASES.includes(capture.phase);
  const unsupported = info !== null && !info.wirelessDebuggingSupported;
  const step = activeStep(capture.phase, pairingSeen);

  useEffect(() => {
    if (PAIRING_PHASES.includes(capture.phase)) setPairingSeen(true);
    if (capture.phase === 'starting') setPairingSeen(false);
  }, [capture.phase]);

  async function copyDiagnostics() {
    try {
      await navigator.clipboard.writeText(await controller.diagnostics());
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  const startLabel = capture.phase === 'error' ? 'Try again' : capture.phase === 'captured' ? 'Capture again' : 'Start capturing';

  return (
    <section id="capture" aria-labelledby="capture-title" className="card p-5 sm:p-6">
      <h2 id="capture-title" className="font-display text-xl font-semibold">
        Capture your wish link
      </h2>
      <p className="mt-1 flex items-start gap-2 text-sm text-muted">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-good" aria-hidden="true" />
        {SITE_SHORT_NAME} finds the link on this phone, with nothing to copy. It only looks for the wish link in your phone’s
        log. Every other line is ignored and never saved.
      </p>

      {unsupported && (
        <Notice tone="warn" icon={TriangleAlert} title="This needs Android 11 or newer">
          Wireless debugging, which {SITE_SHORT_NAME} uses to find your link, is not available on older versions. You can still paste a
          link below or import a UIGF file.
        </Notice>
      )}
      {error && (
        <Notice tone="bad" icon={TriangleAlert} title="Something went wrong">
          {error}
        </Notice>
      )}

      {!running && !unsupported && (
        <>
          {capture.phase === 'error' && capture.problem && (
            <Notice tone="bad" icon={TriangleAlert} title="The capture stopped">
              <p>{capture.problem}</p>
              <MoreHelp
                items={[
                  'Make sure you are on Wi-Fi and Wireless debugging is switched on.',
                  `Allow ${SITE_SHORT_NAME} to run in the background in your battery settings.`,
                  <>
                    Still stuck? Open the{' '}
                    <Link to="/guide#troubleshooting" className="font-medium text-accent underline underline-offset-2">
                      troubleshooting guide
                    </Link>
                    .
                  </>,
                ]}
              />
            </Notice>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || importer.running || !view.ready}
              onClick={() => {
                importer.reset();
                void controller.start();
              }}
            >
              {busy ? <Spinner /> : null}
              {startLabel}
            </button>
            <p className="text-sm text-muted">Takes about a minute the first time, a few seconds after that.</p>
          </div>
          <Link to="/guide#developer-options" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-accent underline underline-offset-2">
            <BookOpen className="size-4" aria-hidden="true" />
            First time? Follow the setup guide
          </Link>
        </>
      )}

      {running && (
        <>
          <ol className="mt-5 space-y-2.5" aria-label="Steps">
            {STEPS.map((item, index) => {
              const state = stepState(index, step, pairingSeen);
              return (
                <li key={item.key} className="flex items-center gap-3 text-sm">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-2">
                    <StepIcon state={state} />
                  </span>
                  <span className={cn(state === 'active' ? 'font-semibold' : state === 'pending' || state === 'skipped' ? 'text-faint' : 'text-muted')}>
                    {item.label}
                    {state === 'skipped' && ' · not needed'}
                  </span>
                </li>
              );
            })}
          </ol>

          {(capture.phase === 'starting' || (capture.phase === 'connecting' && !pairingSeen)) && (
            <Instruction title="Looking for your phone’s debugging service…">
              <p>This takes a few seconds.</p>
            </Instruction>
          )}

          {capture.phase === 'waiting-wireless-debugging' && (
            <Instruction title="Turn on Wireless debugging">
              <p>
                Open <b>Settings, Developer options, Wireless debugging</b> and switch it on. Your phone must be on Wi-Fi.{' '}
                {SITE_SHORT_NAME} keeps looking and carries on by itself.
              </p>
              <p className="text-muted">
                No Developer options?{' '}
                <Link to="/guide#developer-options" className="font-medium text-accent underline underline-offset-2">
                  See how to turn them on
                </Link>
                .
              </p>
              <button type="button" className="btn btn-soft btn-sm" onClick={() => void controller.openDeveloperSettings()}>
                Open Developer options
              </button>
            </Instruction>
          )}

          {capture.phase === 'waiting-pairing-dialog' && (
            <Instruction title="Tap “Pair device with pairing code”">
              <p>
                In Wireless debugging, tap <b>Pair device with pairing code</b> and leave that window open. A notification from{' '}
                {SITE_SHORT_NAME} lets you type the 6-digit code without leaving it.
              </p>
              {info && !info.notificationsEnabled && (
                <p className="text-warn">
                  Notifications are off for {SITE_SHORT_NAME}, so you will not see the code box. Switch them on in the app’s
                  settings, or type the code in this screen using split-screen.
                </p>
              )}
              {capture.problem && <p className="font-semibold text-bad">{capture.problem}</p>}
            </Instruction>
          )}

          {capture.phase === 'awaiting-code' && (
            <Instruction title="Type the 6-digit pairing code">
              <p>
                Type the code from the pairing window into the {SITE_SHORT_NAME} notification, or enter it here if both are on
                screen.
              </p>
              {capture.problem && <p className="font-semibold text-bad">{capture.problem}</p>}
              <NumberForm label="Pairing code" placeholder="123456" action="Pair" maxLength={6} disabled={busy} onSubmit={(code) => void controller.submitCode(code)} />
            </Instruction>
          )}

          {capture.phase === 'pairing' && (
            <Instruction title="Pairing…">
              <p>Checking the code with your phone.</p>
            </Instruction>
          )}

          {capture.phase === 'connecting' && pairingSeen && (
            <Instruction title="Paired. Connecting…">
              <p>This takes a few seconds.</p>
            </Instruction>
          )}

          {capture.phase === 'needs-connect-port' && (
            <Instruction title="Enter the connection port">
              <p>
                {SITE_SHORT_NAME} could not find your phone’s debugging service on its own. On the Wireless debugging screen, look at{' '}
                <b>IP address &amp; Port</b> and type the number after the colon.
              </p>
              <NumberForm label="Connection port" placeholder="e.g. 41234" action="Connect" maxLength={5} disabled={busy} onSubmit={(port) => void controller.submitPort('connect', Number(port))} />
            </Instruction>
          )}

          {capture.phase === 'listening' && (
            <Instruction title="Connected. Now open the game.">
              <p>
                Open Genshin Impact, then <b>Wish</b>, then <b>History</b>. If History is already open, close it and open it again.{' '}
                {SITE_SHORT_NAME} picks the link up by itself and sends you a notification.
              </p>
              <p className="text-muted tabular-nums">Listening… {capture.linesScanned.toLocaleString()} log lines checked so far.</p>
              <p className="text-muted">
                If the capture stops whenever the game opens, allow {SITE_SHORT_NAME} to run in the background in your phone’s
                battery settings.
              </p>
            </Instruction>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-ghost btn-sm -ml-2" disabled={busy} onClick={() => void controller.stop()}>
              Stop
            </button>
            {(capture.phase === 'waiting-pairing-dialog' || capture.phase === 'awaiting-code') && (
              <details className="text-sm">
                <summary className="cursor-pointer text-muted">Pairing window not detected?</summary>
                <div className="mt-2 space-y-2">
                  <p className="text-muted">Type the port shown in the pairing window, next to the IP address.</p>
                  <NumberForm label="Pairing port" placeholder="e.g. 37123" action="Use port" maxLength={5} disabled={busy} onSubmit={(port) => void controller.submitPort('pairing', Number(port))} />
                </div>
              </details>
            )}
          </div>
        </>
      )}

      {capture.phase === 'captured' && importer.phase.kind === 'idle' && (
        <Notice tone="good" icon={Check} title="Wish link captured">
          Starting your import…
        </Notice>
      )}
      <ImportOutcome phase={importer.phase} onCancel={importer.cancel} />

      <details className="mt-5 text-sm">
        <summary className="cursor-pointer text-muted">Having trouble?</summary>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-soft btn-sm" onClick={() => void copyDiagnostics()}>
            <Copy className="size-4" aria-hidden="true" />
            {copied ? 'Copied' : 'Copy diagnostic report'}
          </button>
          <p className="min-w-0 flex-1 text-muted">A short step-by-step trail to paste into a message. It never contains your wish link or pairing code.</p>
        </div>
      </details>
    </section>
  );
}
