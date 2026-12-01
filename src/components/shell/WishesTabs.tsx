import { Link, useLocation } from 'react-router';
import { cn } from '../../lib/format';

const TABS = [
  { to: '/history', label: 'History', match: '/history' },
  { to: '/statistics', label: 'Statistics', match: '/statistics' },
] as const;

/**
 * History and Statistics both live under "Wishes" in the bottom bar on phones. This switcher, shown
 * above both pages on small screens, moves between them. The desktop sidebar lists them separately.
 */
export function WishesTabs() {
  const { pathname } = useLocation();
  return (
    <nav aria-label="Wishes" className="mb-5 lg:hidden">
      <div className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-surface-2 p-1 sm:inline-grid sm:w-72">
        {TABS.map((tab) => {
          const active = pathname.startsWith(tab.match);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'rounded-xl px-4 py-2 text-center text-sm font-medium transition',
                active ? 'bg-surface text-fg shadow-sm ring-1 ring-line-strong' : 'text-muted hover:text-fg',
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
