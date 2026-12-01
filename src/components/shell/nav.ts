import {
  ChartColumn,
  House,
  IdCard,
  LayoutDashboard,
  ScrollText,
  Settings,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Which addresses light this item up. */
  match: (pathname: string) => boolean;
}

const startsWith = (...prefixes: string[]) => (pathname: string) =>
  prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

/** The desktop sidebar: five sections. */
export const SIDEBAR_NAV: readonly NavItem[] = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, match: (pathname) => pathname === '/' },
  { to: '/history', label: 'Wish History', icon: ScrollText, match: startsWith('/history') },
  { to: '/statistics', label: 'Statistics', icon: ChartColumn, match: startsWith('/statistics') },
  { to: '/showcase', label: 'Showcase', icon: IdCard, match: startsWith('/showcase') },
  { to: '/settings', label: 'Settings', icon: Settings, match: startsWith('/settings', '/licenses') },
];

/**
 * The bottom bar on phones and tablets: the four places people go most. History and Statistics share
 * "Wishes" (a switcher at the top of both pages moves between them), and importing starts from Home
 * and the button in the top bar.
 */
export const BOTTOM_NAV: readonly NavItem[] = [
  { to: '/', label: 'Home', icon: House, match: (pathname) => pathname === '/' || startsWith('/import')(pathname) },
  { to: '/history', label: 'Wishes', icon: Sparkles, match: startsWith('/history', '/statistics') },
  { to: '/showcase', label: 'Showcase', icon: IdCard, match: startsWith('/showcase') },
  { to: '/settings', label: 'Settings', icon: Settings, match: startsWith('/settings', '/guide', '/licenses') },
];
