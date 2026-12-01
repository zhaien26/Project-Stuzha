import { BookOpen, Download, Moon, Sun } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { APP_VERSION, SITE_SHORT_NAME } from '../../config';
import { cn } from '../../lib/format';
import { useTheme } from '../../lib/hooks';
import { AccountSwitcher } from '../AccountSwitcher';
import { Logo } from '../Logo';
import { SIDEBAR_NAV } from './nav';

export function ThemeToggle({ className }: { className?: string }) {
  const { resolved, setPreference } = useTheme();
  const next = resolved === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      onClick={() => setPreference(next)}
      className={cn('btn btn-ghost size-10 p-0', className)}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
    >
      {resolved === 'dark' ? <Sun className="size-5" aria-hidden="true" /> : <Moon className="size-5" aria-hidden="true" />}
    </button>
  );
}

/** The desktop navigation: brand, account, five sections, and the import button always in reach. */
export function Sidebar() {
  const { pathname } = useLocation();
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-surface/70 backdrop-blur-xl lg:flex">
      <Link to="/" className="mx-4 mt-5 flex items-center gap-3 rounded-2xl px-2 py-1.5">
        <Logo size={40} className="rounded-[22%]" />
        <span className="leading-tight">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-faint">Project </span>
          <span className="block font-display text-xl font-semibold">{SITE_SHORT_NAME}</span>
        </span>
      </Link>

      <div className="mx-4 mt-5">
        <AccountSwitcher variant="sidebar" />
      </div>

      <nav aria-label="Main" className="mt-5 flex-1 overflow-y-auto px-3">
        <ul className="space-y-1">
          {SIDEBAR_NAV.map(({ to, label, icon: Icon, match }) => {
            const active = match(pathname);
            return (
              <li key={to}>
                <Link
                  to={to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition',
                    active ? 'bg-accent-soft font-semibold text-accent' : 'text-muted hover:bg-surface-2 hover:text-fg',
                  )}
                >
                  {active && <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1 rounded-full bg-accent" />}
                  <Icon className="size-[18px]" aria-hidden="true" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="space-y-3 border-t border-line p-4">
        <Link to="/import" className="btn btn-primary w-full">
          <Download className="size-4" aria-hidden="true" />
          Import wishes
        </Link>
        <div className="flex items-center justify-between">
          <Link to="/guide" className="btn btn-ghost btn-sm -ml-2">
            <BookOpen className="size-4" aria-hidden="true" />
            Guide
          </Link>
          <ThemeToggle className="size-9" />
        </div>
        <p className="text-[11px] text-faint">Version {APP_VERSION}</p>
      </div>
    </aside>
  );
}
