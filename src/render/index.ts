import type { Listing, Settings, SizeKey } from '../types';
import type { Rect, Src } from './draw';
import { FONTS, WM_FONTS } from './fonts';
import { buildModel } from './model';
import { TEMPLATES } from './templates';

export { coverRect, srcSize, type Rect, type Src } from './draw';
export { FONTS, loadAllFonts, WM_FONTS, type FontKey, type WmFontKey } from './fonts';
export { autoLabel, formatHarga } from './model';
export { TEMPLATES, TEMPLATE_LIST, type TemplateId } from './templates';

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
  const rect = tpl.render(
    ctx,
    { W: o.W, H: o.H, s, pad: z.pad, top: z.top, bottom: z.bottom, size: o.size },
    { src, fx: o.fx, fy: o.fy, index: o.index, total: o.total },
    buildModel(o.listing, o.settings.harga),
    ft,
    {
      text: o.settings.watermark.trim(),
      pos: o.settings.wmPos,
      face: o.settings.wmFont && o.settings.wmFont !== 'auto' ? WM_FONTS[o.settings.wmFont]?.face ?? null : null,
    },
  );
  ctx.restore();
  return rect;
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
