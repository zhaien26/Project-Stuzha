import { Info } from 'lucide-react';
import { Suspense, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { SITE_NAME } from '../config';
import { useActiveAccount } from '../lib/hooks';
import { isNativeApp } from '../lib/native';
import { useWishStore } from '../lib/store';
import { PageErrorBoundary } from './PageErrorBoundary';
import { BottomNav } from './shell/BottomNav';
import { Sidebar } from './shell/Sidebar';
import { TopBar } from './shell/TopBar';
import { Spinner } from './ui';

/**
 * Starts each page at the top, or at the step a link points to (such as /guide#pairing). Screens are loaded the
 * first time they are opened, so the target may not exist yet: keep looking for a few seconds.
 */
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    const target = decodeURIComponent(hash.slice(1));
    const scroll = () => {
      const element = document.getElementById(target);
      element?.scrollIntoView();
      return element !== null;
    };
    if (scroll()) return;
    const observer = new MutationObserver(() => {
      if (scroll()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    const giveUp = setTimeout(() => observer.disconnect(), 5000);
    return () => {
      observer.disconnect();
      clearTimeout(giveUp);
    };
  }, [pathname, hash]);
  return null;
}

/** A slim reminder, shown on every page, while the fake sample account is open. */
function SampleNotice() {
  const account = useActiveAccount();
  const removeAccount = useWishStore((state) => state.removeAccount);
  if (!account?.demo) return null;
  return (
    <div className="rise mb-6 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-accent/30 bg-accent-soft px-4 py-3 text-sm">
      <Info className="size-4 shrink-0 text-accent" aria-hidden="true" />
      <p className="min-w-0 flex-1">
        <strong className="font-semibold">You are viewing sample data.</strong>{' '}
        <span className="hidden text-muted sm:inline">It is made up and is not a real account.</span>
      </p>
      <div className="flex gap-2">
        <Link to="/import" className="btn btn-primary btn-sm">
          Import your wishes
        </Link>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void removeAccount(account.uid)}>
          Remove sample
        </button>
      </div>
    </div>
  );
}

function Footer() {
  return (
    <footer className="mx-auto max-w-6xl px-4 pb-28 pt-2 text-xs leading-relaxed text-faint sm:px-6 lg:px-10 lg:pb-10">
      <div className="border-t border-line pt-6">
        <p>
          {SITE_NAME} is an unofficial fan project and is not affiliated with HoYoverse. Genshin Impact, its characters and
          artwork are trademarks and property of HoYoverse.
        </p>
        <p className="mt-1.5">
          Everything you save is kept only {isNativeApp ? 'on this phone' : 'in this browser'}.{' '}
          <Link to="/settings#privacy" className="underline underline-offset-2 hover:text-muted">
            How your data is handled
          </Link>
        </p>
      </div>
    </footer>
  );
}

const PageSpinner = () => (
  <div className="grid place-items-center py-40 text-muted" role="status" aria-label="Loading">
    <Spinner className="size-6" />
  </div>
);

export function AppShell() {
  const ready = useWishStore((state) => state.ready);
  const { pathname } = useLocation();
  return (
    <div className="min-h-dvh lg:pl-64">
      <ScrollToTop />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-accent focus:px-4 focus:py-2 focus:text-on-accent"
      >
        Skip to content
      </a>
      <Sidebar />
      <TopBar />
      <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-10 pt-6 sm:px-6 lg:px-10 lg:pt-10">
        {ready ? (
          <>
            <SampleNotice />
            <PageErrorBoundary key={pathname}>
              <Suspense fallback={<PageSpinner />}>
                <Outlet />
              </Suspense>
            </PageErrorBoundary>
          </>
        ) : (
          <PageSpinner />
        )}
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}
