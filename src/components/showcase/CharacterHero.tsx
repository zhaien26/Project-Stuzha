import { useState, type ReactNode } from 'react';
import { characterSplashUrl, type GameCharacter } from '../../lib/gameData';
import { elementStyle } from './visuals';

/**
 * A wide banner with the character's key art fading in from the right, in the colour of their element.
 * The words sit on the left over a solid fade, so they stay readable in light and dark themes.
 */
export function CharacterHero({ character, children }: { character: GameCharacter | undefined; children: ReactNode }) {
  const [broken, setBroken] = useState(false);
  return (
    <section style={character ? elementStyle(character.element) : undefined} className="card relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-[radial-gradient(48rem_20rem_at_85%_0%,color-mix(in_oklab,var(--el,var(--accent))_32%,transparent),transparent_70%)]"
      />
      {character?.icon && !broken && (
        <img
          src={characterSplashUrl(character)}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className="absolute inset-y-0 right-0 -z-20 h-full w-full object-cover object-[50%_22%] opacity-60 sm:w-4/5 sm:opacity-80"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-surface via-surface/75 to-surface/20 sm:bg-gradient-to-r sm:from-surface sm:via-surface/80 sm:to-transparent"
      />
      <div className="relative p-5 sm:p-8">{children}</div>
    </section>
  );
}
