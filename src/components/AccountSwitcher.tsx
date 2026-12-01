import { Check, ChevronDown, Plus, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { cn, formatNumber } from '../lib/format';
import { accountLabel } from '../lib/hooks';
import { useWishStore } from '../lib/store';

/**
 * Shows which account is on screen and lets people switch or add another.
 * "topbar" is the compact button for phones and tablets; "sidebar" is the full-width card on desktop.
 */
export function AccountSwitcher({ variant = 'topbar' }: { variant?: 'topbar' | 'sidebar' }) {
  const accounts = useWishStore((state) => state.accounts);
  const activeUid = useWishStore((state) => state.activeUid);
  const pulls = useWishStore((state) => state.pulls);
  const setActive = useWishStore((state) => state.setActive);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const sidebar = variant === 'sidebar';

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const ready = useWishStore((state) => state.ready);
  const active = accounts.find((account) => account.uid === activeUid);
  // Until the saved accounts have loaded, show nothing that could be wrong (or an empty box of the right size).
  if (!ready) return sidebar ? <div aria-hidden="true" className="h-[3.75rem] rounded-2xl bg-surface-2/50" /> : null;
  if (!active) {
    return sidebar ? (
      <p className="rounded-2xl border border-dashed border-line-strong px-3 py-2.5 text-sm text-muted">
        No account yet. Import your wishes to begin.
      </p>
    ) : null;
  }

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={
          sidebar
            ? 'flex w-full items-center gap-3 rounded-2xl border border-line bg-surface-2 px-3 py-2.5 text-left transition hover:bg-surface-3'
            : 'btn btn-soft btn-sm gap-2'
        }
      >
        {sidebar ? (
          <>
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
              <User className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-faint">Account</span>
              <span className="block truncate text-sm font-semibold tabular-nums">{accountLabel(active)}</span>
            </span>
          </>
        ) : (
          <>
            <User className="size-4 text-accent" aria-hidden="true" />
            <span className="max-w-[6.5rem] truncate tabular-nums min-[400px]:max-w-[8.5rem]">{accountLabel(active)}</span>
          </>
        )}
        <ChevronDown className={cn('size-4 shrink-0 text-faint transition', open && 'rotate-180')} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className={cn(
            'rise absolute top-full z-50 mt-2 rounded-2xl border border-line-strong bg-surface p-1.5 shadow-2xl',
            sidebar ? 'inset-x-0' : 'left-0 w-64',
          )}
        >
          <p className="px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-wider text-faint">Accounts</p>
          {accounts.map((account) => {
            const selected = account.uid === activeUid;
            return (
              <button
                key={account.uid}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  setActive(account.uid);
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition hover:bg-surface-2',
                  selected && 'bg-surface-2',
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium tabular-nums">{accountLabel(account)}</span>
                  <span className="block text-xs text-faint">{formatNumber(pulls[account.uid]?.length ?? 0)} wishes</span>
                </span>
                {selected && <Check className="size-4 shrink-0 text-accent" aria-hidden="true" />}
              </button>
            );
          })}
          <div className="my-1.5 border-t border-line" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              navigate('/import');
            }}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-muted transition hover:bg-surface-2 hover:text-fg"
          >
            <Plus className="size-4" aria-hidden="true" />
            Import another account
          </button>
        </div>
      )}
    </div>
  );
}
