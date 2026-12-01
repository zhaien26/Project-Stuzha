import { Share2 } from 'lucide-react';
import type { CharacterView } from '../../lib/showcase/view';
import { Badge } from '../ui';
import { ArtifactsCard, AttributesCard, ConstellationsCard, TalentsCard, WeaponCard } from './cards';
import { CharacterHero } from './CharacterHero';
import { NewerThanDataNotice } from './Notices';
import { ElementBadge, RarityStars, elementStyle } from './visuals';

/**
 * One character in full: a banner with their art, then stats, weapon, artifacts, talents and constellations.
 * On a phone these stack in the order people want them (stats first). On a wide screen the stats and talents sit in
 * a narrow column beside the weapon and artifacts. The columns use `display: contents` on small screens so the
 * cards can be reordered without repeating any markup.
 */
export function CharacterDetail({ view, onShare }: { view: CharacterView; onShare: () => void }) {
  return (
    <div style={elementStyle(view.element)} className="space-y-5">
      <CharacterHero character={view.game}>
        <div className="flex min-h-[10rem] flex-col justify-end gap-4 sm:min-h-[12rem] sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {view.element && <ElementBadge element={view.element} />}
              {view.rank !== null && <RarityStars rank={view.rank} />}
            </div>
            <h2 className="mt-2 font-display text-3xl font-semibold leading-tight sm:text-4xl">{view.name}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              <li>
                <Badge className="tabular-nums">
                  {view.level !== null ? `Lv. ${view.level}${view.maxLevel ? `/${view.maxLevel}` : ''}` : 'Level –'}
                </Badge>
              </li>
              <li>
                <Badge tone="soft" className="tabular-nums">
                  C{view.constellation}
                </Badge>
              </li>
              {view.friendship !== null && (
                <li>
                  <Badge className="tabular-nums">Friendship {view.friendship}</Badge>
                </li>
              )}
            </ul>
          </div>
          <button type="button" className="btn btn-soft shrink-0 self-start sm:self-auto" onClick={onShare}>
            <Share2 className="size-4" aria-hidden="true" />
            Share picture
          </button>
        </div>
      </CharacterHero>

      {view.incomplete && <NewerThanDataNotice />}

      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-5 lg:items-start">
        <div className="contents lg:col-span-2 lg:flex lg:flex-col lg:gap-5">
          <div className="order-1">
            <AttributesCard rows={view.attributes} />
          </div>
          <div className="order-4">
            <TalentsCard talents={view.talents} />
          </div>
          <div className="order-5">
            <ConstellationsCard constellations={view.constellations} unlocked={view.constellation} />
          </div>
        </div>
        <div className="contents lg:col-span-3 lg:flex lg:flex-col lg:gap-5">
          <div className="order-2">
            <WeaponCard weapon={view.weapon} />
          </div>
          <div className="order-3">
            <ArtifactsCard artifacts={view.artifacts} sets={view.sets} critValue={view.critValue} />
          </div>
        </div>
      </div>
    </div>
  );
}
