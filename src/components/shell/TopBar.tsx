import { CircleHelp, Download } from 'lucide-react';
import { Link } from 'react-router';
import { SITE_NAME, SITE_SHORT_NAME } from '../../config';
import { AccountSwitcher } from '../AccountSwitcher';
import { Logo } from '../Logo';

/** The bar across the top of phones and tablets: brand, account, import and help. */
export function TopBar() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl lg:hidden">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-4 sm:gap-3 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label={`${SITE_NAME} home`}>
          <Logo size={32} className="rounded-[22%]" />
          <span className="hidden font-display text-lg font-semibold sm:inline">{SITE_SHORT_NAME}</span>
        </Link>

        <div className="min-w-0">
          <AccountSwitcher variant="topbar" />
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <Link to="/import" className="btn btn-primary btn-sm">
            <Download className="size-4" aria-hidden="true" />
            Import
          </Link>
          <Link to="/guide" className="btn btn-ghost size-10 p-0" aria-label="Open the guide" title="Guide">
            <CircleHelp className="size-5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
