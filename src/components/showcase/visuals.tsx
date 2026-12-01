import {
  Crown,
  Droplets,
  Feather,
  Flame,
  Flower2,
  Hourglass,
  Leaf,
  Mountain,
  Snowflake,
  Star,
  Wind,
  Wine,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { cn, initials } from '../../lib/format';
import { characterIconUrl, type GameCharacter } from '../../lib/gameData';
import { ELEMENT_LABEL, SLOT_LABEL, type ArtifactSlot, type ElementKey } from '../../lib/gameFacts';

const ELEMENT_ICON: Record<ElementKey, LucideIcon> = {
  pyro: Flame,
  hydro: Droplets,
  anemo: Wind,
  electro: Zap,
  dendro: Leaf,
  cryo: Snowflake,
  geo: Mountain,
};

/** Sets --el to the element's colour, so children can use var(--el) for borders, glows and tints. */
export const elementStyle = (element: ElementKey | null | undefined) =>
  (element ? { '--el': `var(--el-${element})` } : undefined) as CSSProperties | undefined;

export function ElementIcon({ element, className }: { element: ElementKey; className?: string }) {
  const Icon = ELEMENT_ICON[element];
  return <Icon className={className} style={{ color: `var(--el-${element})` }} aria-hidden="true" />;
}

/** The element as a small pill. The label is real text, so it never relies on colour alone. */
export function ElementBadge({ element, className }: { element: ElementKey; className?: string }) {
  return (
    <span
      style={elementStyle(element)}
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[color-mix(in_oklab,var(--el)_16%,transparent)] px-2.5 py-1 text-xs font-semibold leading-none',
        className,
      )}
    >
      <ElementIcon element={element} className="size-3.5" />
      {ELEMENT_LABEL[element]}
    </span>
  );
}

export function RarityStars({ rank, className }: { rank: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-r5', className)} role="img" aria-label={`${rank} star`}>
      {Array.from({ length: Math.min(5, rank) }, (_, index) => (
        <Star key={index} className="size-3 fill-current" aria-hidden="true" />
      ))}
    </span>
  );
}

const FRAME: Record<number, string> = {
  5: 'from-r5/45 to-r5/10 ring-r5/60',
  4: 'from-r4/40 to-r4/10 ring-r4/50',
  3: 'from-r3/30 to-r3/5 ring-line-strong',
};
const frameFor = (rank: number) => FRAME[rank] ?? 'from-surface-3 to-surface-2 ring-line-strong';

/** A character's portrait, with initials when the picture is missing or offline. Give a url to show another picture. */
export function CharacterPortrait({
  character,
  url,
  name,
  className,
}: {
  character?: Pick<GameCharacter, 'icon'>;
  url?: string | null;
  name: string;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const source = url ?? (character?.icon ? characterIconUrl(character) : null);
  if (source && !broken) {
    return (
      <img
        src={source}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className={cn('object-cover object-top', className)}
      />
    );
  }
  return (
    <span className={cn('grid place-items-center font-display text-lg font-semibold text-fg/80', className)}>{initials(name)}</span>
  );
}

/** A weapon's picture in a rarity-coloured frame. */
export function WeaponIcon({
  url,
  rank,
  name,
  size = 48,
  className,
}: {
  url: string | null;
  rank: number;
  name?: string;
  size?: number;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  return (
    <span
      className={cn('relative grid shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br ring-1', frameFor(rank), className)}
      style={{ width: size, height: size }}
    >
      {url && !broken ? (
        <img
          src={url}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className="size-full object-contain p-1"
        />
      ) : (
        <span className="font-display text-sm font-semibold text-fg/70">{name ? initials(name) : '?'}</span>
      )}
    </span>
  );
}

const SLOT_ICON: Record<ArtifactSlot, LucideIcon> = {
  flower: Flower2,
  plume: Feather,
  sands: Hourglass,
  goblet: Wine,
  circlet: Crown,
};

export function SlotGlyph({ slot, className }: { slot: ArtifactSlot; className?: string }) {
  const Icon = SLOT_ICON[slot];
  return <Icon className={className} aria-hidden="true" />;
}

/** The picture of one artifact piece. Falls back to the slot's symbol when the picture is missing or offline. */
export function ArtifactIcon({
  url,
  rarity,
  slot,
  size = 48,
  className,
}: {
  url: string | null;
  rarity?: number;
  slot: ArtifactSlot;
  size?: number;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  return (
    <span
      title={SLOT_LABEL[slot]}
      className={cn('relative grid shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br ring-1', rarity ? frameFor(rarity) : 'from-surface-3 to-surface-2 ring-line-strong', className)}
      style={{ width: size, height: size }}
    >
      {url && !broken ? (
        <img
          src={url}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className="size-full object-contain p-1"
        />
      ) : (
        <SlotGlyph slot={slot} className="size-1/2 text-faint" />
      )}
    </span>
  );
}
