import { ArrowRight, BookOpen, Download, IdCard, LineChart, ScrollText, Sparkles } from 'lucide-react';
import { Link } from 'react-router';
import { SITE_SHORT_NAME } from '../config';
import { isNativeApp } from '../lib/native';
import { useWishStore } from '../lib/store';
import { Logo } from './Logo';
import { Badge, EmptyState } from './ui';

/** The first thing a new visitor sees: what this is, and how to begin, guide first. */
export function Welcome() {
  const loadSample = useWishStore((state) => state.loadSample);

  const steps = [
    {
      icon: BookOpen,
      title: 'Follow the quick guide',
      text: isNativeApp
        ? 'Turn on Developer options and Wireless debugging once. It takes about three minutes and the guide shows every tap.'
        : 'See how to get your wish link with the free Ascent app, or use the Android app to capture it for you.',
    },
    {
      icon: Download,
      title: 'Import your wishes',
      text: isNativeApp
        ? `Tap Start capturing, open Wish History in the game, and ${SITE_SHORT_NAME} saves your history on this phone.`
        : `Paste your link and ${SITE_SHORT_NAME} downloads your history and saves it in this browser.`,
    },
    {
      icon: LineChart,
      title: 'See where you stand',
      text: 'Pity, guarantees, 50/50 results and every pull, banner by banner. Then open Showcase to see your characters.',
    },
  ];

  return (
    <>
      <section className="card rise relative overflow-hidden px-6 py-10 sm:px-10 sm:py-14 lg:px-14">
        <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-32 size-[28rem] rounded-full bg-accent/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 right-24 size-80 rounded-full bg-[#6fe3ff]/15 blur-3xl" />

        <div className="relative grid items-center gap-10 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <Badge tone="soft">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Free · No sign-up · Stays {isNativeApp ? 'on your phone' : 'in your browser'}
            </Badge>
            <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.08] sm:text-5xl">
              Know exactly where your{' '}
              <span className="bg-gradient-to-r from-[var(--brand-a)] to-[var(--brand-b)] bg-clip-text text-transparent">pity</span>{' '}
              stands.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Import your Genshin Impact wish history once, then see every pull, your pity on each banner and how your 50/50s went.
              Your Character Showcase shows the stats, weapons and artifacts of the characters you display in the game.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/guide" className="btn btn-primary">
                <BookOpen className="size-4" aria-hidden="true" />
                Start the guide
              </Link>
              <Link to="/import" className="btn btn-soft">
                Import your wishes
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <button type="button" className="btn btn-ghost" onClick={() => void loadSample()}>
                Explore with sample data
              </button>
            </div>
          </div>

          <div aria-hidden="true" className="hidden justify-self-center lg:block">
            <div className="relative">
              <div className="absolute inset-0 -m-6 rounded-full bg-[var(--brand-a)]/20 blur-3xl" />
              <Logo size={176} className="relative rounded-[22%] shadow-2xl ring-1 ring-line-strong" />
            </div>
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-3" aria-label="How it works">
        {steps.map(({ icon: Icon, title, text }, index) => (
          <div key={title} className="card rise p-5 sm:p-6" style={{ animationDelay: `${(index + 1) * 80}ms` }}>
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="font-display text-sm font-semibold text-faint">Step {index + 1}</span>
            </div>
            <h2 className="mt-4 font-display text-lg font-semibold">{title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
          </div>
        ))}
      </section>

      <p className="mt-6 flex items-center justify-center gap-2 text-center text-sm text-muted">
        <IdCard className="size-4 text-accent" aria-hidden="true" />
        Just want to see your characters?{' '}
        <Link to="/showcase" className="font-semibold text-accent underline underline-offset-2">
          Open Showcase
        </Link>
      </p>
    </>
  );
}

/** Shown on pages that need wishes when there are none yet. */
export function NoData({ page }: { page: string }) {
  const loadSample = useWishStore((state) => state.loadSample);
  return (
    <EmptyState
      icon={page === 'history' ? ScrollText : Download}
      title="No wishes yet"
      actions={
        <>
          <Link to="/import" className="btn btn-primary">
            Import your wishes
          </Link>
          <Link to="/guide" className="btn btn-soft">
            Open the guide
          </Link>
          <button type="button" className="btn btn-ghost" onClick={() => void loadSample()}>
            Try sample data
          </button>
        </>
      }
    >
      Import your wish history to see your {page}. It only takes a minute, and everything stays{' '}
      {isNativeApp ? 'on this phone' : 'in your browser'}.
    </EmptyState>
  );
}
