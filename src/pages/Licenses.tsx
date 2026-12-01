import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { PageHeader, Spinner } from '../components/ui';

const RULE = '='.repeat(78);
const URL_PATTERN = /(https?:\/\/[^\s)]+)/g;

interface Notices {
  /** The list of components, in plain paragraphs. */
  intro: string[];
  /** The full license texts, each shown folded away. */
  licenses: { title: string; note: string; body: string }[];
}

/** The text file holds the list first, then each license between two rows of "=" signs. */
function parseNotices(text: string): Notices {
  const [intro, ...rest] = text.split(new RegExp(`\\n${RULE}\\n([^]*?)\\n${RULE}\\n`));
  const licenses: Notices['licenses'] = [];
  for (let i = 0; i + 1 < rest.length; i += 2) {
    const [first, ...more] = rest[i].trim().split('\n');
    licenses.push({ title: first.replace(/^LICENSE TEXT:\s*/, ''), note: more.join(' '), body: rest[i + 1].trim() });
  }
  // The first paragraph is the page title, which the page header already shows.
  return { intro: intro.trim().split(/\n{2,}/).slice(1), licenses };
}

function Linked({ text }: { text: string }) {
  return (
    <>
      {text.split(URL_PATTERN).map((part, index) =>
        index % 2 === 1 ? (
          <a key={index} href={part} target="_blank" rel="noreferrer noopener" className="break-all font-medium text-accent underline underline-offset-2">
            {part}
          </a>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}

function Intro({ blocks }: { blocks: string[] }) {
  return (
    <div className="space-y-4 text-sm leading-relaxed text-muted [&_b]:font-semibold [&_b]:text-fg">
      {blocks.map((block, index) => {
        const lines = block.split('\n');
        if (lines.length === 1 && /^[A-Z][A-Z0-9 ()./-]+$/.test(lines[0])) {
          return (
            <h2 key={index} className="pt-4 font-display text-base font-semibold text-fg">
              {lines[0]}
            </h2>
          );
        }
        if (lines.length > 1) {
          return (
            <p key={index}>
              <b>{lines[0]}</b>
              <br />
              <Linked text={lines.slice(1).join(' ')} />
            </p>
          );
        }
        return (
          <p key={index}>
            <Linked text={block} />
          </p>
        );
      })}
    </div>
  );
}

/** The open-source notices, shown in the page so they are readable offline inside the app. */
export function LicensesPage() {
  const [notices, setNotices] = useState<Notices | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/third-party-notices.txt', { signal: controller.signal })
      .then((response) => (response.ok ? response.text() : Promise.reject(new Error(`HTTP ${response.status}`))))
      .then((text) => setNotices(parseNotices(text)))
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === 'AbortError')) setFailed(true);
      });
    return () => controller.abort();
  }, []);

  return (
    <>
      <PageHeader
        title="Open-source notices"
        description="Project Stuzha is built on the open-source software below."
        className="mx-auto max-w-3xl"
        actions={
          <Link to="/settings" className="btn btn-soft btn-sm">
            Back to settings
          </Link>
        }
      />
      <div className="mx-auto max-w-3xl">
        <section className="card p-5 sm:p-6" aria-label="Notices">
          {failed ? (
            <p role="alert" className="text-sm text-bad">
              The notices could not be loaded.
            </p>
          ) : notices === null ? (
            <p role="status" className="flex items-center gap-2 text-sm text-muted">
              <Spinner className="size-4" />
              Loading…
            </p>
          ) : (
            <>
              <Intro blocks={notices.intro} />
              <h2 className="mt-8 font-display text-lg font-semibold">Full license texts</h2>
              <div className="mt-3 space-y-2">
                {notices.licenses.map((license) => (
                  <details key={license.title} className="rounded-2xl border border-line bg-surface-2 p-4">
                    <summary className="cursor-pointer text-sm font-semibold">{license.title}</summary>
                    {license.note && <p className="mt-2 text-xs text-muted">{license.note}</p>}
                    <pre className="mt-3 whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-muted">{license.body}</pre>
                  </details>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}
