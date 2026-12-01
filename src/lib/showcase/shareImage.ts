import { SITE_DOMAIN, SITE_NAME } from '../../config';
import { characterIconUrl, characterSplashUrl } from '../gameData';
import { ELEMENT_LABEL, SLOT_SHORT, STAT_INFO, formatStatValue, isCritStat, type ElementKey } from '../gameFacts';
import type { ShareCard } from './card';

/** A wide 16:9 picture, the shape Discord and social feeds show without cropping. */
export const SHARE_WIDTH = 1600;
export const SHARE_HEIGHT = 900;

const SORA = '"Sora Variable", "Inter Variable", system-ui, sans-serif';
const INTER = '"Inter Variable", system-ui, -apple-system, "Segoe UI", sans-serif';

const COLOR = {
  bg: '#090b13',
  bgLift: '#141a33',
  panel: 'rgba(255,255,255,0.055)',
  panelLine: 'rgba(255,255,255,0.10)',
  text: '#eef0fb',
  muted: '#a9b0cc',
  faint: '#8b93b5',
  accent: '#8089ff',
  gold: '#ffc94d',
  purple: '#c88cff',
  blue: '#86b2ff',
};

/** The same element colours as the dark theme of the app. */
const ELEMENT_COLOR: Record<ElementKey, string> = {
  pyro: '#ff8a4c',
  hydro: '#43b9ff',
  anemo: '#52d9ae',
  electro: '#b98bff',
  dendro: '#9fdc3a',
  cryo: '#8fdcff',
  geo: '#f6bd4a',
};

const RARITY_COLOR: Record<number, string> = { 5: COLOR.gold, 4: COLOR.purple, 3: COLOR.blue };

/* ------------------------------------------------------------------ */
/* Pictures                                                             */
/* ------------------------------------------------------------------ */

type Picture = HTMLImageElement | null;

/** Loads a picture for drawing. Resolves to null instead of failing, so one missing icon never stops a share. */
function loadPicture(url: string | null, timeoutMs = 20_000): Promise<Picture> {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.referrerPolicy = 'no-referrer';
    const timer = setTimeout(() => {
      image.onload = image.onerror = null;
      resolve(null);
    }, timeoutMs);
    image.onload = () => {
      clearTimeout(timer);
      resolve(image);
    };
    image.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    image.src = url;
  });
}

/* ------------------------------------------------------------------ */
/* Drawing helpers                                                      */
/* ------------------------------------------------------------------ */

type Ctx = CanvasRenderingContext2D;

function roundedPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function panel(ctx: Ctx, x: number, y: number, w: number, h: number, r = 22, fill = COLOR.panel) {
  roundedPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = COLOR.panelLine;
  ctx.stroke();
}

interface TextOptions {
  size: number;
  weight?: number;
  color?: string;
  family?: string;
  align?: CanvasTextAlign;
  maxWidth?: number;
  /** The smallest the text may shrink to before it is cut with an ellipsis. */
  minSize?: number;
  tracking?: number;
}

/** Draws one line of text, shrinking and then trimming it to fit. Returns the width used. */
function drawText(ctx: Ctx, text: string, x: number, y: number, options: TextOptions): number {
  const { weight = 500, color = COLOR.text, family = INTER, align = 'left', maxWidth, minSize = options.size, tracking = 0 } = options;
  let size = options.size;
  const setFont = () => {
    ctx.font = `${weight} ${size}px ${family}`;
    (ctx as Ctx & { letterSpacing?: string }).letterSpacing = tracking ? `${tracking}px` : '0px';
  };
  setFont();
  let shown = text;
  if (maxWidth) {
    while (ctx.measureText(shown).width > maxWidth && size > minSize) {
      size -= 1;
      setFont();
    }
    if (ctx.measureText(shown).width > maxWidth) {
      let end = shown.length;
      while (end > 1 && ctx.measureText(`${shown.slice(0, end).trimEnd()}…`).width > maxWidth) end -= 1;
      shown = `${shown.slice(0, end).trimEnd()}…`;
    }
  }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(shown, x, y);
  const width = ctx.measureText(shown).width;
  (ctx as Ctx & { letterSpacing?: string }).letterSpacing = '0px';
  return width;
}

/** Splits text into at most `maxLines` lines that fit; the last line ends in an ellipsis if it had to be cut. */
function wrapLines(ctx: Ctx, text: string, maxWidth: number, maxLines: number, font: string): string[] {
  ctx.font = font;
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const [index, word] of words.entries()) {
    const attempt = current ? `${current} ${word}` : word;
    if (ctx.measureText(attempt).width <= maxWidth || !current) {
      current = attempt;
    } else if (lines.length < maxLines - 1) {
      lines.push(current);
      current = word;
    } else {
      current = [current, ...words.slice(index)].join(' ');
      break;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

/** Fills a rectangle with a picture scaled to cover it, keeping the chosen part (0 to 1) in view. */
function drawCover(ctx: Ctx, image: HTMLImageElement, x: number, y: number, w: number, h: number, focusX = 0.5, focusY = 0.5) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const sw = w / scale;
  const sh = h / scale;
  const sx = Math.min(Math.max(0, (image.naturalWidth - sw) * focusX), image.naturalWidth - sw);
  const sy = Math.min(Math.max(0, (image.naturalHeight - sh) * focusY), image.naturalHeight - sh);
  ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h);
}

function drawContain(ctx: Ctx, image: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.min(w / image.naturalWidth, h / image.naturalHeight);
  const dw = image.naturalWidth * scale;
  const dh = image.naturalHeight * scale;
  ctx.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

/** A square tile for a weapon or artifact: rarity-coloured background and the picture, or a plain fallback. */
function iconTile(ctx: Ctx, picture: Picture, x: number, y: number, size: number, rank: number, fallback: string) {
  const color = RARITY_COLOR[rank] ?? COLOR.faint;
  roundedPath(ctx, x, y, size, size, size * 0.2);
  const gradient = ctx.createLinearGradient(x, y, x + size, y + size);
  gradient.addColorStop(0, `${color}73`);
  gradient.addColorStop(1, `${color}1a`);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = `${color}99`;
  ctx.stroke();
  if (picture) {
    ctx.save();
    roundedPath(ctx, x, y, size, size, size * 0.2);
    ctx.clip();
    drawContain(ctx, picture, x + size * 0.06, y + size * 0.06, size * 0.88, size * 0.88);
    ctx.restore();
  } else {
    drawText(ctx, fallback, x + size / 2, y + size / 2 + size * 0.12, { size: size * 0.36, weight: 600, family: SORA, align: 'center', color: COLOR.muted });
  }
}

function pill(ctx: Ctx, text: string, x: number, y: number, color: string, fill: string): number {
  ctx.font = `600 22px ${INTER}`;
  const width = ctx.measureText(text).width + 32;
  roundedPath(ctx, x, y, width, 38, 19);
  ctx.fillStyle = fill;
  ctx.fill();
  drawText(ctx, text, x + 16, y + 26, { size: 22, weight: 600, color });
  return width;
}

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || '?';

/* ------------------------------------------------------------------ */
/* The picture                                                          */
/* ------------------------------------------------------------------ */

interface Pictures {
  splash: Picture;
  portrait: Picture;
  weapon: Picture;
  artifacts: Picture[];
  logo: Picture;
}

async function loadPictures(card: ShareCard, remote: boolean): Promise<{ pictures: Pictures; missing: number }> {
  const requests: (string | null)[] = [
    remote && card.character ? characterSplashUrl(card.character) : null,
    remote && card.character ? characterIconUrl(card.character) : null,
    remote ? (card.weapon?.iconUrl ?? null) : null,
    ...card.artifacts.map(({ piece }) => (remote ? (piece?.iconUrl ?? null) : null)),
  ];
  const [loaded, logo] = await Promise.all([Promise.all(requests.map((url) => loadPicture(url))), loadPicture('/logo.png')]);
  const missing = requests.filter((url, index) => url && loaded[index] === null).length;
  return {
    missing,
    pictures: { splash: loaded[0], portrait: loaded[1], weapon: loaded[2], artifacts: loaded.slice(3, 8), logo },
  };
}

async function loadFonts() {
  if (!('fonts' in document)) return;
  const sample = 'Lv. 0123456789 % × ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz ’\'-·…';
  await Promise.all(
    [`700 72px ${SORA}`, `600 30px ${SORA}`, `500 22px ${INTER}`, `600 22px ${INTER}`].map((font) =>
      document.fonts.load(font, sample).catch(() => []),
    ),
  );
}

function draw(card: ShareCard, pictures: Pictures): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = SHARE_WIDTH;
  canvas.height = SHARE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This device cannot draw pictures.');

  const elementColor = card.element ? ELEMENT_COLOR[card.element] : COLOR.accent;
  const weapon = card.weapon;

  /* ---- background */
  const background = ctx.createLinearGradient(0, 0, SHARE_WIDTH, SHARE_HEIGHT);
  background.addColorStop(0, COLOR.bgLift);
  background.addColorStop(1, COLOR.bg);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, SHARE_WIDTH, SHARE_HEIGHT);
  const glow = ctx.createRadialGradient(300, 200, 0, 300, 200, 760);
  glow.addColorStop(0, `${elementColor}40`);
  glow.addColorStop(1, `${elementColor}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SHARE_WIDTH, SHARE_HEIGHT);
  const glowB = ctx.createRadialGradient(1500, 880, 0, 1500, 880, 640);
  glowB.addColorStop(0, `${COLOR.accent}30`);
  glowB.addColorStop(1, `${COLOR.accent}00`);
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, SHARE_WIDTH, SHARE_HEIGHT);

  /* ---- character art */
  const ART_W = 620;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, ART_W, SHARE_HEIGHT);
  ctx.clip();
  if (pictures.splash) {
    // The key art is a wide 2:1 picture with the character in the middle; show that middle part.
    drawCover(ctx, pictures.splash, 0, 0, ART_W, SHARE_HEIGHT, 0.5, 0.5);
  } else {
    const fallback = ctx.createLinearGradient(0, 0, ART_W, SHARE_HEIGHT);
    fallback.addColorStop(0, `${elementColor}66`);
    fallback.addColorStop(1, `${elementColor}12`);
    ctx.fillStyle = fallback;
    ctx.fillRect(0, 0, ART_W, SHARE_HEIGHT);
    if (pictures.portrait) {
      ctx.globalAlpha = 0.9;
      drawCover(ctx, pictures.portrait, 90, 120, 440, 440, 0.5, 0.2);
      ctx.globalAlpha = 1;
    } else {
      drawText(ctx, initialsOf(card.name), ART_W / 2, 430, { size: 220, weight: 700, family: SORA, align: 'center', color: `${elementColor}aa` });
    }
  }
  const fadeBottom = ctx.createLinearGradient(0, 430, 0, SHARE_HEIGHT);
  fadeBottom.addColorStop(0, 'rgba(9,11,19,0)');
  fadeBottom.addColorStop(1, 'rgba(9,11,19,0.94)');
  ctx.fillStyle = fadeBottom;
  ctx.fillRect(0, 0, ART_W, SHARE_HEIGHT);
  const fadeRight = ctx.createLinearGradient(ART_W - 160, 0, ART_W, 0);
  fadeRight.addColorStop(0, 'rgba(12,16,32,0)');
  fadeRight.addColorStop(1, 'rgba(12,16,32,1)');
  ctx.fillStyle = fadeRight;
  ctx.fillRect(ART_W - 160, 0, 160, SHARE_HEIGHT);
  ctx.restore();

  /* ---- who it is */
  drawText(ctx, card.eyebrow.toUpperCase(), 52, 716, { size: 22, weight: 700, color: elementColor, maxWidth: 520, minSize: 16, tracking: 2.5 });
  drawText(ctx, card.name, 52, 790, { size: 72, weight: 700, family: SORA, maxWidth: 540, minSize: 40 });
  let x = 52;
  for (const chip of card.chips) x += pill(ctx, chip, x, 818, COLOR.text, 'rgba(255,255,255,0.14)') + 10;
  if (card.element) pill(ctx, ELEMENT_LABEL[card.element], x, 818, elementColor, `${elementColor}2a`);

  /* ---- weapon */
  const COL_A = 656;
  const COL_A_W = 372;
  panel(ctx, COL_A, 40, COL_A_W, 196);
  iconTile(ctx, pictures.weapon, COL_A + 18, 58, 104, weapon?.rarity ?? 0, initialsOf(weapon?.name ?? 'W'));
  const wx = COL_A + 140;
  const nameColor = weapon?.rarity === 5 ? COLOR.gold : weapon?.rarity === 4 ? COLOR.purple : COLOR.text;
  const nameLines = wrapLines(ctx, weapon?.name ?? 'No weapon', COL_A_W - 140 - 18, 2, `700 25px ${SORA}`);
  nameLines.forEach((line, index) => drawText(ctx, line, wx, 88 + index * 30, { size: 25, weight: 700, family: SORA, color: nameColor, maxWidth: COL_A_W - 140 - 18, minSize: 16 }));
  const levelLine = weapon
    ? [weapon.level !== null ? `Lv. ${weapon.level}${weapon.maxLevel ? `/${weapon.maxLevel}` : ''}` : null, `R${weapon.refinement}`].filter(Boolean).join(' · ')
    : '';
  drawText(ctx, levelLine || ' ', wx, 92 + nameLines.length * 30, { size: 22, color: COLOR.muted });
  const weaponStats: [string, string, string][] = [];
  if (weapon?.baseAtk !== null && weapon?.baseAtk !== undefined) weaponStats.push(['Base ATK', String(Math.round(weapon.baseAtk)), COLOR.text]);
  if (weapon?.sub) {
    weaponStats.push([STAT_INFO[weapon.sub.stat].short, formatStatValue(weapon.sub.stat, weapon.sub.value), isCritStat(weapon.sub.stat) ? COLOR.gold : COLOR.text]);
  }
  weaponStats.forEach(([label, value, color], index) => {
    const cx = COL_A + 20 + index * 176;
    drawText(ctx, label, cx, 190, { size: 18, color: COLOR.faint, maxWidth: 160, minSize: 13 });
    drawText(ctx, value, cx, 222, { size: 28, weight: 700, family: SORA, color, maxWidth: 160, minSize: 18 });
  });

  /* ---- attributes */
  panel(ctx, COL_A, 252, COL_A_W, 508);
  drawText(ctx, 'ATTRIBUTES', COL_A + 24, 288, { size: 16, weight: 700, color: COLOR.faint, tracking: 2.5 });
  if (card.attributes.length === 0) {
    drawText(ctx, 'Stats were not shared.', COL_A + 24, 340, { size: 22, color: COLOR.muted });
  }
  // Seven lines fit with room to spare; an eighth squeezes the rows together a little.
  const pitch = Math.min(62, 434 / Math.max(1, card.attributes.length));
  const compact = card.attributes.length > 7;
  card.attributes.forEach((row, index) => {
    const rowY = 308 + index * pitch;
    if (index > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(COL_A + 24, rowY - 3, COL_A_W - 48, 1.5);
    }
    drawText(ctx, row.label, COL_A + 24, rowY + pitch * 0.62, { size: compact ? 20 : 22, color: COLOR.muted, maxWidth: 190, minSize: 15 });
    drawText(ctx, row.value, COL_A + COL_A_W - 24, rowY + pitch * 0.68, {
      size: compact ? 28 : 32,
      weight: 700,
      family: SORA,
      align: 'right',
      color: row.crit ? COLOR.gold : COLOR.text,
      maxWidth: 150,
      minSize: 18,
    });
  });

  /* ---- talents */
  panel(ctx, COL_A, 776, COL_A_W, 52);
  card.talents.forEach(({ label, value }, index) => {
    const center = COL_A + (COL_A_W / 3) * (index + 0.5);
    ctx.font = `500 19px ${INTER}`;
    const labelWidth = ctx.measureText(label).width;
    ctx.font = `700 24px ${SORA}`;
    const valueWidth = ctx.measureText(value).width;
    const left = center - (labelWidth + 8 + valueWidth) / 2;
    drawText(ctx, label, left, 809, { size: 19, color: COLOR.faint });
    drawText(ctx, value, left + labelWidth + 8, 810, { size: 24, weight: 700, family: SORA });
  });

  /* ---- sets and artifacts */
  const COL_B = 1056;
  const COL_B_W = 496;
  // "Gilded Dreams (4pc)", or for two sets "Noblesse Oblige + Pale Flame (2+2)", which fits the width better.
  const worn = card.sets.filter((set) => set.pieces >= 2 || set.bonuses.some((bonus) => bonus.pieces === 1 && bonus.active));
  const setLine =
    worn.length === 1
      ? `${worn[0].name} (${worn[0].pieces >= 4 ? 4 : worn[0].pieces}pc)`
      : worn.length > 1
        ? `${worn.map((set) => set.name).join(' + ')} (${worn.map((set) => (set.pieces >= 4 ? 4 : set.pieces)).join('+')})`
        : '';
  const cvText = card.critValue > 0 ? `CV ${card.critValue.toFixed(1)}` : '';
  const cvWidth = cvText ? 112 : 0;
  drawText(ctx, setLine || 'No full set bonus', COL_B, 66, { size: 26, weight: 700, family: SORA, color: setLine ? COLOR.text : COLOR.faint, maxWidth: COL_B_W - cvWidth - 12, minSize: 14 });
  if (cvText) {
    roundedPath(ctx, COL_B + COL_B_W - 104, 40, 104, 38, 19);
    ctx.fillStyle = `${COLOR.gold}26`;
    ctx.fill();
    drawText(ctx, cvText, COL_B + COL_B_W - 52, 66, { size: 21, weight: 700, color: COLOR.gold, align: 'center' });
  }

  const CARD_H = 134;
  card.artifacts.forEach(({ slot, piece }, index) => {
    const y = 92 + index * (CARD_H + 8);
    panel(ctx, COL_B, y, COL_B_W, CARD_H, 20);
    iconTile(ctx, pictures.artifacts[index], COL_B + 14, y + 18, 96, piece?.rarity ?? 0, initialsOf(SLOT_SHORT[slot]));
    const tx = COL_B + 126;
    if (!piece) {
      drawText(ctx, SLOT_SHORT[slot], tx, y + 62, { size: 24, weight: 700, family: SORA, color: COLOR.muted });
      drawText(ctx, 'Nothing equipped', tx, y + 96, { size: 20, color: COLOR.faint });
      return;
    }

    drawText(ctx, `${SLOT_SHORT[slot]} +${piece.level}  ·  ${piece.setName}`, tx, y + 32, {
      size: 19,
      color: COLOR.muted,
      maxWidth: COL_B_W - 126 - 16,
      minSize: 14,
    });
    if (piece.main) {
      drawText(ctx, STAT_INFO[piece.main.stat].short, tx, y + 72, { size: 21, color: COLOR.faint, maxWidth: 120, minSize: 14 });
      drawText(ctx, formatStatValue(piece.main.stat, piece.main.value), COL_B + COL_B_W - 18, y + 74, { size: 34, weight: 700, family: SORA, align: 'right', color: COLOR.accent });
    }
    piece.subs.slice(0, 4).forEach((sub, subIndex) => {
      const column = subIndex % 2;
      const row = Math.floor(subIndex / 2);
      const sx = tx + column * 182;
      const sy = y + 99 + row * 24;
      drawText(ctx, STAT_INFO[sub.stat].short, sx, sy, { size: 17, color: COLOR.faint, maxWidth: 92, minSize: 12 });
      drawText(ctx, formatStatValue(sub.stat, sub.value), sx + 166, sy, { size: 19, weight: 700, align: 'right', color: isCritStat(sub.stat) ? COLOR.gold : COLOR.text });
    });
  });

  /* ---- footer */
  if (pictures.logo) {
    ctx.save();
    roundedPath(ctx, COL_A, 848, 40, 40, 9);
    ctx.clip();
    ctx.drawImage(pictures.logo, COL_A, 848, 40, 40);
    ctx.restore();
  }
  drawText(ctx, SITE_NAME, COL_A + 52, 876, { size: 22, weight: 700, family: SORA });
  drawText(ctx, SITE_DOMAIN, COL_B + COL_B_W, 876, { size: 22, weight: 600, color: COLOR.faint, align: 'right' });

  return canvas;
}

export interface RenderedImage {
  blob: Blob;
  width: number;
  height: number;
  /** True when some pictures could not be included, for example when offline. */
  incomplete: boolean;
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be created.'))), 'image/png');
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Draws a showcase character as one shareable PNG: character art, name and level, weapon, the five artifacts with
 * their stats, the attributes and talents. Pictures come from the same community asset host as the rest of the app.
 * If a picture cannot be loaded the image is still made, with simple tiles in its place.
 */
export async function renderShareImage(card: ShareCard): Promise<RenderedImage> {
  await loadFonts();

  const withPictures = await loadPictures(card, true);
  try {
    const blob = await toBlob(draw(card, withPictures.pictures));
    return { blob, width: SHARE_WIDTH, height: SHARE_HEIGHT, incomplete: withPictures.missing > 0 };
  } catch (error) {
    // A picture that does not allow drawing would block saving; fall back to tiles rather than fail.
    if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error;
    const plain = await loadPictures(card, false);
    const blob = await toBlob(draw(card, plain.pictures));
    return { blob, width: SHARE_WIDTH, height: SHARE_HEIGHT, incomplete: true };
  }
}
