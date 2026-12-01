import { Check, Lock } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cn } from '../../lib/format';
import { SLOT_LABEL, STAT_INFO, formatStatValue, isCritStat, type ArtifactSlot } from '../../lib/gameFacts';
import type { AttributeRow } from '../../lib/showcase/attributes';
import type { ArtifactView, ConstellationView, SetSummary, TalentView, WeaponView } from '../../lib/showcase/view';
import { setHeadline } from '../../lib/showcase/view';
import { ArtifactIcon, RarityStars, WeaponIcon } from './visuals';

const Card = ({ id, title, aside, children }: { id: string; title: string; aside?: ReactNode; children: ReactNode }) => (
  <section aria-labelledby={id} className="card p-5 sm:p-6">
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h3 id={id} className="font-display text-lg font-semibold">
        {title}
      </h3>
      {aside}
    </div>
    {children}
  </section>
);

/**
 * Talent and constellation pictures are pale line art drawn for the game's dark discs, so they always sit on one:
 * on a white page they would disappear.
 */
function Disc({ url, label, size = 44, dim }: { url: string | null; label: string; size?: number; dim?: boolean }) {
  const [broken, setBroken] = useState(false);
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center rounded-full bg-[color-mix(in_oklab,var(--el,var(--accent))_28%,#161a2e)] ring-1 ring-line-strong',
        dim && 'opacity-45 grayscale',
      )}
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
          className="size-[78%] object-contain"
        />
      ) : (
        <span className="font-display text-xs font-semibold text-white/70">{label}</span>
      )}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Attributes                                                           */
/* ------------------------------------------------------------------ */

export function AttributesCard({ rows }: { rows: readonly AttributeRow[] }) {
  return (
    <Card id="attributes-heading" title="Attributes">
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted">The game did not include stats for this character.</p>
      ) : (
        <dl className="mt-3 divide-y divide-line">
          {rows.map((row) => (
            <div key={row.key} className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-sm text-muted">{row.label}</dt>
              <dd className="text-right">
                <span className={cn('font-display text-lg font-semibold tabular-nums', row.crit && 'text-r5')}>{row.value}</span>
                {row.split && (
                  <span className="block text-xs tabular-nums text-faint">
                    Base {row.split.base} <span className="text-good">+{row.split.bonus}</span>
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Talents and constellations                                           */
/* ------------------------------------------------------------------ */

export function TalentsCard({ talents }: { talents: readonly TalentView[] }) {
  return (
    <Card id="talents-heading" title="Talents">
      <ul className="mt-4 space-y-3.5">
        {talents.map((talent) => (
          <li key={talent.kind} className="flex items-center gap-3.5">
            <Disc url={talent.iconUrl} label={talent.label.split(' ').map((word) => word[0]).join('')} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug">{talent.name ?? talent.label}</p>
              {talent.name && <p className="text-xs text-muted">{talent.label}</p>}
            </div>
            <p className="text-right">
              <span className={cn('font-display text-xl font-semibold tabular-nums', talent.extra > 0 && 'text-accent')}>{talent.total ?? '–'}</span>
              {talent.extra > 0 && talent.base !== null ? (
                <span className="block text-xs tabular-nums text-faint">
                  {talent.base} <span className="text-accent">+{talent.extra}</span>
                </span>
              ) : null}
              <span className="sr-only">
                {talent.total === null ? 'Level not shown.' : talent.extra > 0 ? ` Level ${talent.total}: trained to ${talent.base}, plus ${talent.extra} from constellations.` : ` Level ${talent.total}.`}
              </span>
            </p>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function ConstellationsCard({ constellations, unlocked }: { constellations: readonly ConstellationView[]; unlocked: number }) {
  return (
    <Card
      id="constellations-heading"
      title="Constellations"
      aside={<span className="text-sm tabular-nums text-muted">{unlocked} of 6 unlocked</span>}
    >
      <ul className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-1">
        {constellations.map((entry) => (
          <li key={entry.number} className={cn('flex items-center gap-3', !entry.unlocked && 'text-faint')}>
            <Disc url={entry.iconUrl} label={`C${entry.number}`} size={38} dim={!entry.unlocked} />
            <span className="min-w-0 flex-1 text-sm leading-snug">
              <span className="block text-xs text-muted tabular-nums">C{entry.number}</span>
              <span className={cn('block font-medium', entry.unlocked && 'text-fg')}>{entry.name}</span>
            </span>
            {entry.unlocked ? (
              <Check className="size-4 shrink-0 text-good" aria-label="Unlocked" />
            ) : (
              <Lock className="size-4 shrink-0 text-faint" aria-label="Locked" />
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Weapon                                                               */
/* ------------------------------------------------------------------ */

export function WeaponCard({ weapon }: { weapon: WeaponView | null }) {
  return (
    <Card id="weapon-heading" title="Weapon">
      {!weapon ? (
        <p className="mt-3 text-sm text-muted">No weapon information was included.</p>
      ) : (
        <div className="mt-4 flex items-center gap-4">
          <WeaponIcon url={weapon.iconUrl} rank={weapon.rarity} name={weapon.name} size={84} className="rounded-2xl" />
          <div className="min-w-0 flex-1">
            <p className={cn('line-clamp-2 font-display text-lg font-semibold leading-snug', weapon.rarity === 5 ? 'text-r5' : weapon.rarity === 4 ? 'text-r4' : '')}>
              {weapon.name}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted">
              <RarityStars rank={weapon.rarity} />
              <span className="tabular-nums">
                {weapon.level !== null ? `Lv. ${weapon.level}${weapon.maxLevel ? `/${weapon.maxLevel}` : ''}` : 'Level –'} · R{weapon.refinement}
              </span>
            </p>
            <dl className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <div className="flex gap-1.5">
                <dt className="text-muted">Base ATK</dt>
                <dd className="font-semibold tabular-nums">{weapon.baseAtk !== null ? Math.round(weapon.baseAtk) : '–'}</dd>
              </div>
              {weapon.sub && (
                <div className="flex gap-1.5">
                  <dt className="text-muted">{STAT_INFO[weapon.sub.stat].short}</dt>
                  <dd className={cn('font-semibold tabular-nums', isCritStat(weapon.sub.stat) && 'text-r5')}>
                    {formatStatValue(weapon.sub.stat, weapon.sub.value)}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Artifacts                                                            */
/* ------------------------------------------------------------------ */

function ArtifactPiece({ piece }: { piece: ArtifactView }) {
  return (
    <div className="rounded-2xl bg-surface-2 p-3.5 sm:p-4">
      <div className="flex items-start gap-3.5">
        <ArtifactIcon url={piece.iconUrl} rarity={piece.rarity} slot={piece.slot} size={60} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-snug">{piece.setName}</p>
              <p className="text-xs text-muted">
                {piece.pieceName || SLOT_LABEL[piece.slot]}
                <span className="tabular-nums"> · +{piece.level}</span>
              </p>
            </div>
            {piece.critValue > 0 && (
              <span
                title="Crit Value: twice the CRIT Rate plus CRIT DMG, from substats"
                className="shrink-0 rounded-full bg-r5/15 px-2 py-0.5 text-xs font-semibold tabular-nums text-r5"
              >
                CV {piece.critValue.toFixed(1)}
              </span>
            )}
          </div>
          {piece.main && (
            <p className="mt-1.5 flex items-baseline gap-2">
              <span className="font-display text-xl font-semibold tabular-nums text-accent">{formatStatValue(piece.main.stat, piece.main.value)}</span>
              <span className="text-sm text-muted">{STAT_INFO[piece.main.stat].label}</span>
            </p>
          )}
        </div>
      </div>
      {piece.subs.length > 0 && (
        <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 border-t border-line pt-3 text-sm sm:grid-cols-2">
          {piece.subs.map((sub) => (
            <li key={sub.stat} className="flex items-baseline justify-between gap-3">
              <span className="text-muted">{STAT_INFO[sub.stat].label}</span>
              <span className={cn('font-semibold tabular-nums', isCritStat(sub.stat) && 'text-r5')}>{formatStatValue(sub.stat, sub.value)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EmptySlot({ slot }: { slot: ArtifactSlot }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line-strong px-4 py-3.5 text-sm text-muted">
      <ArtifactIcon url={null} slot={slot} size={44} />
      <span>
        <span className="block font-semibold text-fg/80">{SLOT_LABEL[slot]}</span>
        Nothing equipped.
      </span>
    </div>
  );
}

export function SetBonusList({ summaries }: { summaries: readonly SetSummary[] }) {
  if (summaries.length === 0) return <p className="text-sm text-muted">No artifact sets are equipped.</p>;
  return (
    <ul className="space-y-4">
      {summaries.map((summary) => (
        <li key={summary.setId}>
          <p className="text-sm font-semibold">
            {summary.name} <span className="font-normal text-muted">({summary.pieces} {summary.pieces === 1 ? 'piece' : 'pieces'})</span>
          </p>
          {summary.bonuses.length === 0 ? (
            <p className="mt-1 text-sm text-muted">Bonus details are not available for this set.</p>
          ) : (
            <ul className="mt-1.5 space-y-1.5">
              {summary.bonuses.map((bonus) => (
                <li key={bonus.pieces} className={cn('flex gap-2.5 text-sm leading-relaxed', bonus.active ? 'text-fg/90' : 'text-faint')}>
                  <span
                    className={cn(
                      'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-bold',
                      bonus.active ? 'bg-good/15 text-good' : 'bg-surface-3 text-faint',
                    )}
                  >
                    {bonus.active ? <Check className="size-3" aria-label="Active" /> : bonus.pieces}
                  </span>
                  <span>
                    <b className="font-semibold">{bonus.pieces}-piece:</b> {bonus.text}
                    {!bonus.active && <span className="sr-only"> (not active)</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

export function ArtifactsCard({
  artifacts,
  sets,
  critValue,
}: {
  artifacts: readonly { slot: ArtifactSlot; piece: ArtifactView | null }[];
  sets: readonly SetSummary[];
  critValue: number;
}) {
  const headline = setHeadline(sets);
  return (
    <Card
      id="artifacts-heading"
      title="Artifacts"
      aside={
        critValue > 0 ? (
          <span
            title="Crit Value of all artifacts together: twice the CRIT Rate plus CRIT DMG, from substats"
            className="rounded-full bg-r5/15 px-2.5 py-1 text-xs font-semibold tabular-nums text-r5"
          >
            Total CV {critValue.toFixed(1)}
          </span>
        ) : undefined
      }
    >
      {headline && <p className="mt-1 text-sm text-muted">{headline}</p>}
      <ul className="mt-4 space-y-3">
        {artifacts.map(({ slot, piece }) => (
          <li key={slot}>{piece ? <ArtifactPiece piece={piece} /> : <EmptySlot slot={slot} />}</li>
        ))}
      </ul>
      <div className="mt-6 border-t border-line pt-5">
        <h4 className="mb-3 font-display text-base font-semibold">Set bonuses</h4>
        <SetBonusList summaries={sets} />
      </div>
    </Card>
  );
}
