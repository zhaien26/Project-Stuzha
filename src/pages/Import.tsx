import {
  CircleCheck,
  ClipboardPaste,
  ExternalLink,
  FileJson,
  FileUp,
  Link2,
  ScanLine,
  ShieldCheck,
  Smartphone,
  TriangleAlert,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { parseWishLink } from '../../shared/wish-link.ts';
import { ImportOutcome, Notice } from '../components/ImportPanels';
import { NativeCaptureCard } from '../components/NativeCaptureCard';
import { Badge, Collapsible, PageHeader, Spinner } from '../components/ui';
import { APP_DOWNLOAD_URL, ASCENT_RELEASES_URL, SITE_SHORT_NAME } from '../config';
import { cn, formatNumber } from '../lib/format';
import { isNativeApp } from '../lib/native';
import { useWishStore } from '../lib/store';
import { parseUigf, UigfError, type ParsedUigf } from '../lib/uigf';
import { useWishImport } from '../lib/useWishImport';

const MAX_FILE_BYTES = 30 * 1024 * 1024;

type MethodKey = 'auto' | 'link' | 'file';

const METHODS = [
  { key: 'auto', label: 'Automatic capture', hint: 'One tap, nothing to copy', icon: ScanLine },
  { key: 'link', label: 'Paste wish link', hint: 'From Ascent or another tool', icon: Link2 },
  { key: 'file', label: 'Import file', hint: 'A UIGF file from another tracker', icon: FileUp },
] as const;

const isMethod = (value: string | null): value is MethodKey => METHODS.some((method) => method.key === value);

/* ------------------------------------------------------------------ */
/* The three options                                                    */
/* ------------------------------------------------------------------ */

/** Three clearly separate ways in. Arrow keys move between them, like any tab list. */
function MethodTabs({ value, onChange }: { value: MethodKey; onChange: (value: MethodKey) => void }) {
  const refs = useRef<Partial<Record<MethodKey, HTMLButtonElement | null>>>({});

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const target: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: METHODS.length - 1,
    };
    if (!(event.key in target)) return;
    event.preventDefault();
    const next = METHODS[(target[event.key] + METHODS.length) % METHODS.length].key;
    onChange(next);
    refs.current[next]?.focus();
  }

  return (
    <div role="tablist" aria-label="Import method" className="grid grid-cols-3 gap-2 sm:gap-3">
      {METHODS.map(({ key, label, hint, icon: Icon }, index) => {
        const selected = key === value;
        return (
          <button
            key={key}
            ref={(element) => {
              refs.current[key] = element;
            }}
            type="button"
            role="tab"
            id={`import-tab-${key}`}
            aria-selected={selected}
            aria-controls={`import-panel-${key}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(key)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              'flex flex-col items-center gap-2 rounded-2xl border p-3 text-center transition sm:flex-row sm:gap-3 sm:p-4 sm:text-left',
              selected ? 'border-accent/60 bg-accent-soft ring-1 ring-accent/30' : 'border-line bg-surface hover:bg-surface-2',
            )}
          >
            <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', selected ? 'bg-surface text-accent' : 'bg-surface-2 text-muted')}>
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold leading-tight">{label}</span>
              <span className="mt-0.5 hidden text-xs text-muted sm:block">{hint}</span>
              {key === 'auto' && !isNativeApp && <Badge className="mt-1.5">Android app</Badge>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** On the website there is no way to read the phone's log, so say so and point to what does work. */
function AutomaticUnavailable({ onChoose }: { onChoose: (method: MethodKey) => void }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
          <Smartphone className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold">Automatic capture is in the Android app</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            A website cannot read your phone’s log. The {SITE_SHORT_NAME} Android app finds your wish link by itself, then
            downloads your history straight from HoYoverse. Here on the website, paste a link from Ascent or import a file.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={() => onChoose('link')}>
              <Link2 className="size-4" aria-hidden="true" />
              Paste a link instead
            </button>
            {APP_DOWNLOAD_URL && (
              <a href={APP_DOWNLOAD_URL} className="btn btn-soft" rel="noreferrer noopener">
                Download the Android app
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            )}
            <Link to="/guide#android-app" className="btn btn-ghost">
              About the app
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function LinkImportCard() {
  const [link, setLink] = useState('');
  const [full, setFull] = useState(false);
  const [clipboardNote, setClipboardNote] = useState('');
  const importer = useWishImport();

  const parsed = useMemo(() => (link.trim() ? parseWishLink(link) : null), [link]);
  const canImport = parsed?.ok === true && !importer.running;

  async function pasteFromClipboard() {
    try {
      setLink(await navigator.clipboard.readText());
      setClipboardNote('');
    } catch {
      setClipboardNote(
        isNativeApp
          ? 'Android did not allow that. Long-press inside the box and choose Paste instead.'
          : 'Your browser did not allow that. Paste into the box with a long-press or Ctrl+V instead.',
      );
    }
  }

  async function start() {
    if (!canImport) return;
    if (await importer.start(link, { full })) setLink('');
  }

  return (
    <section id="paste" aria-labelledby="paste-title" className="card p-5 sm:p-6">
      <h2 id="paste-title" className="font-display text-xl font-semibold">
        Paste your wish link
      </h2>
      <p className="mt-1 flex items-start gap-2 text-sm text-muted">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-good" aria-hidden="true" />
        {isNativeApp
          ? 'The link goes from your phone straight to HoYoverse. It is used once and never saved.'
          : 'The link is used once to download your history. It is never saved or logged.'}
      </p>

      <div className="mt-5">
        <label htmlFor="wish-link" className="sr-only">
          Wish history link
        </label>
        <textarea
          id="wish-link"
          rows={4}
          value={link}
          disabled={importer.running}
          onChange={(event) => setLink(event.target.value)}
          placeholder="https://gs.hoyoverse.com/genshin/event/…&authkey=…"
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          className="input resize-none font-mono text-xs leading-relaxed"
        />
        <div aria-live="polite" className="mt-2 min-h-5 text-sm">
          {parsed?.ok && (
            <p className="flex items-center gap-1.5 text-good">
              <CircleCheck className="size-4" aria-hidden="true" />
              Looks good{parsed.region === 'cn' ? ' (mainland China server)' : ''}.
            </p>
          )}
          {parsed && !parsed.ok && (
            <p className="flex items-start gap-1.5 text-bad">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {parsed.message}
            </p>
          )}
          {clipboardNote && !parsed && <p className="text-muted">{clipboardNote}</p>}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" disabled={!canImport} onClick={() => void start()}>
          {importer.running ? <Spinner /> : null}
          {importer.running ? 'Importing…' : 'Import wishes'}
        </button>
        <button type="button" className="btn btn-soft" disabled={importer.running} onClick={() => void pasteFromClipboard()}>
          <ClipboardPaste className="size-4" aria-hidden="true" />
          Paste
        </button>
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={full}
            disabled={importer.running}
            onChange={(event) => setFull(event.target.checked)}
            className="size-4 accent-[var(--accent)]"
          />
          Fetch everything again
        </label>
      </div>

      <ImportOutcome phase={importer.phase} onCancel={importer.cancel} />

      <div className="mt-5 rounded-2xl border border-line bg-surface-2 p-4 text-sm">
        <p className="font-semibold">Where do I get a link?</p>
        {isNativeApp ? (
          <p className="mt-1.5 leading-relaxed text-muted">
            The <b className="font-semibold text-fg">Automatic capture</b> tab finds it for you. You can also paste one from
            Ascent or any other tool.
          </p>
        ) : (
          <>
            <ol className="mt-2 list-decimal space-y-1 pl-5 leading-relaxed text-muted">
              <li>
                Install the free{' '}
                <a href={ASCENT_RELEASES_URL} target="_blank" rel="noreferrer noopener" className="font-medium text-accent underline underline-offset-2">
                  Ascent
                </a>{' '}
                app on Android 11 or newer.
              </li>
              <li>Turn on Wireless debugging, pair and connect Ascent.</li>
              <li>Open Wish → History in the game, then copy the link in Ascent.</li>
              <li>Paste it above.</li>
            </ol>
            <Link to="/guide#ascent" className="mt-2 inline-block font-medium text-accent underline underline-offset-2">
              Step-by-step guide
            </Link>
          </>
        )}
      </div>
    </section>
  );
}

type FileState =
  | { kind: 'idle' }
  | { kind: 'preview'; fileName: string; parsed: ParsedUigf; fresh: Record<string, number> }
  | { kind: 'done'; added: number }
  | { kind: 'error'; message: string };

function FileImportCard() {
  const addPulls = useWishStore((state) => state.addPulls);
  const [state, setState] = useState<FileState>({ kind: 'idle' });
  const [dragging, setDragging] = useState(false);

  async function read(file: File) {
    if (file.size > MAX_FILE_BYTES) {
      setState({ kind: 'error', message: 'That file is too large to be a wish export.' });
      return;
    }
    try {
      const parsed = parseUigf(await file.text());
      const saved = useWishStore.getState().pulls;
      const fresh = Object.fromEntries(
        parsed.accounts.map((account) => {
          const known = new Set(saved[account.uid]?.map((pull) => pull.id));
          return [account.uid, account.pulls.filter((pull) => !known.has(pull.id)).length];
        }),
      );
      setState({ kind: 'preview', fileName: file.name, parsed, fresh });
    } catch (error) {
      setState({
        kind: 'error',
        message: error instanceof UigfError ? error.message : 'That file could not be read.',
      });
    }
  }

  async function confirm() {
    if (state.kind !== 'preview') return;
    let added = 0;
    for (const account of state.parsed.accounts) {
      added += await addPulls(account.uid, account.pulls, { timezone: account.timezone });
    }
    setState({ kind: 'done', added });
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void read(file);
  }

  return (
    <section aria-labelledby="file-title" className="card p-5 sm:p-6">
      <h2 id="file-title" className="font-display text-xl font-semibold">
        Import a file
      </h2>
      <p className="mt-1 text-sm text-muted">
        Export your history as <b className="font-semibold text-fg">UIGF (JSON)</b> from another tracker, or use a backup from
        here. Wishes you already have are never duplicated.
      </p>

      <label
        htmlFor="uigf-file"
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          'mt-5 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition focus-within:border-accent',
          dragging ? 'border-accent bg-accent-soft' : 'border-line-strong hover:border-accent/60 hover:bg-surface-2',
        )}
      >
        <Upload className="size-6 text-accent" aria-hidden="true" />
        <span className="text-sm font-semibold">Choose a UIGF file</span>
        <span className="text-xs text-muted">or drop it here</span>
        <input
          id="uigf-file"
          type="file"
          accept=".json,application/json"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void read(file);
            event.target.value = '';
          }}
        />
      </label>

      {state.kind === 'preview' && (
        <div className="rise mt-5 rounded-2xl border border-line bg-surface-2 p-4">
          <p className="flex items-center gap-2 font-semibold">
            <FileJson className="size-5 text-accent" aria-hidden="true" />
            <span className="truncate">{state.fileName}</span>
          </p>
          <ul className="mt-3 space-y-1.5 text-sm">
            {state.parsed.accounts.map((account) => (
              <li key={account.uid} className="flex justify-between gap-4">
                <span className="tabular-nums text-muted">UID {account.uid}</span>
                <span className="tabular-nums">
                  {formatNumber(account.pulls.length)} wishes · <b className="text-good">{formatNumber(state.fresh[account.uid])} new</b>
                </span>
              </li>
            ))}
          </ul>
          {state.parsed.skipped > 0 && (
            <p className="mt-3 text-xs text-warn">
              {formatNumber(state.parsed.skipped)} records could not be understood and will be skipped.
            </p>
          )}
          <div className="mt-4 flex gap-2">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => void confirm()}>
              Import
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setState({ kind: 'idle' })}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {state.kind === 'done' && (
        <Notice tone="good" icon={CircleCheck} title={state.added > 0 ? `Added ${formatNumber(state.added)} new wishes` : 'You are already up to date'}>
          <Link to="/" className="font-medium text-accent underline underline-offset-2">
            See your overview
          </Link>
        </Notice>
      )}
      {state.kind === 'error' && (
        <Notice tone="bad" icon={TriangleAlert} title="Could not import that file">
          <p>{state.message}</p>
          <p className="mt-1.5">Use a UIGF .json file exported from another tracker, or a backup saved from Settings.</p>
        </Notice>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Help that stays folded away until needed                              */
/* ------------------------------------------------------------------ */

const HELP: Record<MethodKey, { question: string; answer: ReactNode }[]> = {
  auto: [
    {
      question: 'Pairing does not work',
      answer:
        'Check the 6 digits in the pairing window. A code stops working when that window closes, so open “Pair device with pairing code” again for a fresh one. Still stuck? In Settings, under Link capture, tap Forget pairing, remove the old entry under Wireless debugging → Paired devices, and pair again.',
    },
    {
      question: `${SITE_SHORT_NAME} cannot find Wireless debugging`,
      answer:
        'Wireless debugging only works on Wi-Fi. Keep its page open, switch it off and on, and give it a few seconds. After a while the app asks for the number shown next to “IP address & Port”.',
    },
    {
      question: 'I do not see the pairing code box',
      answer: `Allow notifications for ${SITE_SHORT_NAME} in your phone’s app settings. Without them, type the code on this screen using split-screen.`,
    },
    {
      question: 'Capture stops when I open the game',
      answer: `Allow ${SITE_SHORT_NAME} to run in the background in your battery settings, and keep Wireless debugging switched on.`,
    },
  ],
  link: [
    {
      question: 'The link is cut short or never appears',
      answer:
        'Reopen Wish History in the game and copy the link again. In Developer options, set Logger buffer sizes to 256 KB, or 1 MB if the link is still incomplete.',
    },
    {
      question: 'It says the link has expired',
      answer: 'Links only work for a short time. Open Wish History in the game again and copy a fresh link.',
    },
    {
      question: 'It says the link is invalid',
      answer: 'Paste the whole link without editing it. It must contain “authkey=”. Pasting the whole message is fine; the link is found inside it.',
    },
  ],
  file: [
    {
      question: 'My file is not accepted',
      answer: 'Use a UIGF file in JSON format (version 3 or 4). Files from other trackers usually have an “Export UIGF” option. The limit is 30 MB.',
    },
    {
      question: 'Will this duplicate wishes I already have?',
      answer: 'No. Each wish has a unique id, so anything already saved is skipped and only new wishes are added.',
    },
  ],
};

function ImportHelp({ method }: { method: MethodKey }) {
  return (
    <Collapsible title="Troubleshooting" summary={`Common problems with ${METHODS.find((item) => item.key === method)?.label.toLowerCase()}`}>
      <div className="space-y-2">
        {HELP[method].map((item) => (
          <details key={item.question} className="group rounded-2xl border border-line bg-surface-2 px-4 py-3">
            <summary className="cursor-pointer text-sm font-semibold">{item.question}</summary>
            <p className="mt-2 text-sm leading-relaxed text-muted">{item.answer}</p>
          </details>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted">
        Need the whole story?{' '}
        <Link to="/guide#troubleshooting" className="font-medium text-accent underline underline-offset-2">
          Open the full guide
        </Link>
        .
      </p>
    </Collapsible>
  );
}

export function ImportPage() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('method');
  const method: MethodKey = isMethod(requested) ? requested : isNativeApp ? 'auto' : 'link';

  function choose(next: MethodKey) {
    const updated = new URLSearchParams(params);
    updated.set('method', next);
    setParams(updated, { replace: true });
  }

  return (
    <>
      <PageHeader
        title="Import wishes"
        description="Choose how to bring in your wish history. Anything already saved is skipped."
        className="mx-auto max-w-3xl"
      />
      <div className="mx-auto max-w-3xl space-y-5">
        <MethodTabs value={method} onChange={choose} />

        {/* All three stay mounted, so a half-typed link or a running import survives switching tabs. */}
        <div role="tabpanel" id="import-panel-auto" aria-labelledby="import-tab-auto" hidden={method !== 'auto'}>
          {isNativeApp ? <NativeCaptureCard /> : <AutomaticUnavailable onChoose={choose} />}
        </div>
        <div role="tabpanel" id="import-panel-link" aria-labelledby="import-tab-link" hidden={method !== 'link'}>
          <LinkImportCard />
        </div>
        <div role="tabpanel" id="import-panel-file" aria-labelledby="import-tab-file" hidden={method !== 'file'}>
          <FileImportCard />
        </div>

        <ImportHelp method={method} />
      </div>
    </>
  );
}
