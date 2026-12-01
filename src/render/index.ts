import type { Listing, Settings, SizeKey } from '../types';
import type { Rect, Src } from './draw';
import { capH } from './elegant';
import { setFont, spacing, withShadow, type Ctx } from './draw';
import { FONTS, WM_FONTS, type FontPair } from './fonts';
import { buildModel } from './model';
import { TEMPLATES } from './templates';

export { coverRect, srcSize, type Rect, type Src } from './draw';
export { FONTS, loadAllFonts, WM_FONTS, type FontKey, type WmFontKey } from './fonts';
export { autoLabel, formatHarga } from './model';
export { TEMPLATES, TEMPLATE_LIST, type TemplateId } from './templates';
export { renderClosing } from './closing';

export const SIZES: Record<SizeKey, { w: number; h: number; hint: string }> = {
  '3:4': { w: 1080, h: 1440, hint: 'Feed 3:4' },
  '4:5': { w: 1080, h: 1350, hint: 'Feed' },
  '1:1': { w: 1080, h: 1080, hint: 'Kotak' },
  '9:16': { w: 1080, h: 1920, hint: 'Story' },
};

export interface RenderOpts {
  W: number;
  H: number;
  size: SizeKey;
  index: number;
  total: number;
  listing: Listing;
  settings: Settings;
  fx: number;
  fy: number;
  room?: string; // label ruangan (foto selain cover)
}

/** Area aman: story 9:16 punya UI Instagram di atas & bawah. */
function safeZone(size: SizeKey, s: number) {
  const pad = 64 * s;
  return size === '9:16' ? { pad, top: 220 * s, bottom: 320 * s } : { pad, top: pad, bottom: pad };
}

export function resolveFont(settings: Settings) {
  const tpl = TEMPLATES[settings.template] ?? TEMPLATES.elegan;
  return settings.font === 'auto' ? tpl.defaultFont : settings.font;
}

/** Gambar satu slide. Mengembalikan area foto dalam koordinat kanvas. */
export function renderSlide(ctx: CanvasRenderingContext2D, src: Src, o: RenderOpts): Rect {
  const s = o.W / 1080;
  const z = safeZone(o.size, s);
  const tpl = TEMPLATES[o.settings.template] ?? TEMPLATES.elegan;
  const ft = FONTS[resolveFont(o.settings)] ?? FONTS.klasik;
  ctx.save();
  ctx.clearRect(0, 0, o.W, o.H);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const wm = {
    text: o.settings.watermark.trim(),
    pos: o.settings.wmPos,
    face: o.settings.wmFont && o.settings.wmFont !== 'auto' ? WM_FONTS[o.settings.wmFont]?.face ?? null : null,
  };
  const rect = tpl.render(
    ctx,
    { W: o.W, H: o.H, s, pad: z.pad, top: z.top, bottom: z.bottom, size: o.size },
    { src, fx: o.fx, fy: o.fy, index: o.index, total: o.total },
    buildModel(o.listing, o.settings.harga),
    ft,
    wm,
  );
  if (o.index > 0 && o.room?.trim()) drawRoomLabel(ctx, o.room.trim(), rect, o, s, z, ft, wm.pos === 'pojok' && !!wm.text);
  ctx.restore();
  return rect;
}

/**
 * Label ruangan di kiri bawah foto, mis. "— LIVING ROOM".
 * Lebarnya dibatasi agar tidak menabrak watermark di kanan bawah.
 */
function drawRoomLabel(
  ctx: Ctx,
  text: string,
  photo: Rect,
  o: RenderOpts,
  s: number,
  z: { pad: number; top: number; bottom: number },
  ft: FontPair,
  wmCorner: boolean,
) {
  const fullBleed = photo.x <= 0.5 && photo.w >= o.W - 1;
  const x = fullBleed ? z.pad : photo.x + 32 * s;
  const base = fullBleed ? o.H - z.bottom : photo.y + photo.h - 32 * s;
  const right = fullBleed ? o.W - z.pad : photo.x + photo.w - 32 * s;
  // Sisakan ruang untuk watermark pojok kanan bawah (perkiraan lebar watermark terbesar + jarak)
  const reserve = wmCorner && fullBleed ? 400 * s : 0;
  const ruleW = 30 * s;
  const gap = 14 * s;
  const maxW = Math.max(80 * s, right - x - reserve - ruleW - gap);
  const label = text.toUpperCase();
  ctx.save();
  spacing(ctx, 4 * s);
  let size = 26 * s;
  setFont(ctx, 500, size, ft.body);
  while (size > 12 * s && ctx.measureText(label).width > maxW) {
    size -= 1;
    setFont(ctx, 500, size, ft.body);
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  withShadow(ctx, 'rgba(0,0,0,0.55)', 12 * s, () => {
    ctx.fillStyle = 'rgba(230,211,163,0.95)';
    ctx.fillRect(x, base - capH(size) / 2 - 0.75 * s, ruleW, 1.5 * s);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(label, x + ruleW + gap, base);
  });
  ctx.restore();
}

let placeholder: HTMLCanvasElement | null = null;

/** Foto contoh (siluet gedung apartemen) saat belum ada foto yang di-upload. */
export function placeholderPhoto(): HTMLCanvasElement {
  if (placeholder) return placeholder;
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 1500;
  const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 0, c.height);
  g.addColorStop(0, '#8FA9C2');
  g.addColorStop(0.55, '#D9C4A8');
  g.addColorStop(1, '#6F6458');
  x.fillStyle = g;
  x.fillRect(0, 0, c.width, c.height);
  const towers: [number, number, number, string][] = [
    [60, 520, 220, '#5E6C7C'],
    [300, 260, 260, '#47525F'],
    [600, 420, 230, '#56626F'],
    [860, 330, 280, '#3F4955'],
  ];
  towers.forEach(([tx, ty, tw, col]) => {
    x.fillStyle = col;
    x.fillRect(tx, ty, tw, c.height - ty);
    x.fillStyle = 'rgba(255,236,190,0.55)';
    for (let wy = ty + 30; wy < c.height - 40; wy += 46) {
      for (let wx = tx + 22; wx < tx + tw - 30; wx += 44) {
        if ((wx * 7 + wy * 3) % 5 < 3) x.fillRect(wx, wy, 22, 26);
      }
    }
  });
  placeholder = c;
  return c;
}
