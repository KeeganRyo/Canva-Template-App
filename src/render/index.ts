import type { Listing, Settings, SizeKey } from '../types';
import type { Rect, Src } from './draw';
import { capH } from './elegant';
import { setFont, setWmFont, spacing, withShadow, wmFace, wmLabel, wmTrack, WM_SIZE_K, type Ctx, type Watermark } from './draw';
import type { WmFace } from './fonts';
import { FONTS, WM_FONTS, type FontPair } from './fonts';
import { buildModel } from './model';
import { TEMPLATES } from './templates';

export { coverRect, srcSize, type Rect, type Src } from './draw';
export { FONTS, loadAllFonts, WM_FONTS, type FontKey, type WmFontKey } from './fonts';
export {
  activeVariants,
  areaRange,
  autoLabel,
  effectiveListing,
  formatHarga,
  formatLocation,
  minPriceRaw,
  multiUnits,
  periodText,
  PERIODS,
  PRICE_NOTES,
  priceSuffix,
  unitsJoined,
  variantUnitText,
  unitText,
} from './model';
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

type Box = { x1: number; y1: number; x2: number; y2: number };

/**
 * Catat semua teks & kotak yang digambar template (untuk mencegah watermark menabrak).
 * Latar penuh satu kanvas dan gradasi diabaikan; panel/pita lebar tetap dicatat.
 */
function captureBoxes(ctx: Ctx, W: number, H: number) {
  const boxes: Box[] = [];
  const c = ctx as Ctx & { fillText: Ctx['fillText']; fillRect: Ctx['fillRect'] };
  const ft = CanvasRenderingContext2D.prototype.fillText;
  const fr = CanvasRenderingContext2D.prototype.fillRect;
  c.fillText = function (text: string, x: number, y: number, maxW?: number) {
    const m = this.measureText(text);
    boxes.push({ x1: x - m.actualBoundingBoxLeft, x2: x + m.actualBoundingBoxRight, y1: y - m.actualBoundingBoxAscent, y2: y + m.actualBoundingBoxDescent });
    return maxW === undefined ? ft.call(this, text, x, y) : ft.call(this, text, x, y, maxW);
  };
  c.fillRect = function (x: number, y: number, w: number, h: number) {
    const fullCanvas = w >= W * 0.97 && h >= H * 0.95;
    if (typeof this.fillStyle === 'string' && !fullCanvas && this.getTransform().isIdentity) boxes.push({ x1: x, y1: y, x2: x + w, y2: y + h });
    return fr.call(this, x, y, w, h);
  };
  return {
    boxes,
    stop() {
      delete (c as Partial<typeof c>).fillText;
      delete (c as Partial<typeof c>).fillRect;
    },
  };
}

const isAuto = (p: Settings['wmPos'] | undefined) => !p || p === 'otomatis' || p === 'pojok';

/**
 * Tempatkan watermark di posisi pilihan, relatif terhadap area foto.
 * Mengembalikan false bila bertabrakan dengan teks/kotak template (lalu dipakai posisi otomatis).
 */
function placeWatermark(ctx: Ctx, place: string, text: string, face: WmFace, photo: Rect, o: RenderOpts, s: number, z: { pad: number; top: number; bottom: number }, tplId: string, boxes: Box[]) {
  const full = photo.x <= 0.5 && photo.y <= 0.5 && photo.w >= o.W - 1 && photo.h >= o.H - 1;
  // Selalu di dalam margin aman kanvas DAN minimal 32px dari tepi foto
  const L = Math.max(z.pad, photo.x + 32 * s);
  const R = Math.min(o.W - z.pad, photo.x + photo.w - 32 * s);
  const T = Math.max(z.top, photo.y + 32 * s);
  const B = Math.min(o.H - z.bottom, photo.y + photo.h - 32 * s);
  const [h, v] = place.split('-');
  ctx.save();
  setWmFont(ctx, face, 28 * s, s);
  const label = wmLabel(face, text);
  const m = ctx.measureText(label);
  const tw = m.width - wmTrack(face) * s;
  const asc = m.actualBoundingBoxAscent;
  const desc = m.actualBoundingBoxDescent;
  const x = h === 'kiri' ? L : h === 'kanan' ? R - tw : (L + R) / 2 - tw / 2;
  let base = v === 'atas' ? T + asc : B;
  // Foto lengkung (Ivory): pojok atas berada di luar lengkungan, jadi watermark diturunkan
  if (tplId === 'ivory' && !full && v === 'atas' && h !== 'tengah') base += (photo.w / 2) * 0.7;
  const box = { x1: x - 2 * s, x2: x + tw + 2 * s, y1: base - asc, y2: base + desc };
  const gap = 32 * s; // jarak aman minimal ke teks/kotak template
  const hit = boxes.some((b) => b.x1 < box.x2 + gap && b.x2 > box.x1 - gap && b.y1 < box.y2 + gap && b.y2 > box.y1 - gap);
  if (hit) {
    ctx.restore();
    return false;
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 12 * s;
  ctx.fillText(label, x, base);
  ctx.restore();
  return true;
}

/** Pola watermark diagonal berulang tipis di seluruh foto (anti-curi). */
function drawPattern(ctx: Ctx, text: string, face: WmFace, photo: Rect, s: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(photo.x, photo.y, photo.w, photo.h);
  ctx.clip();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#FFFFFF';
  setWmFont(ctx, face, 30 * s, s);
  const label = wmLabel(face, text);
  const tw = ctx.measureText(label).width;
  ctx.translate(photo.x + photo.w / 2, photo.y + photo.h / 2);
  ctx.rotate(-Math.PI / 6);
  const span = Math.hypot(photo.w, photo.h) / 2 + tw;
  const stepX = tw + 110 * s;
  const stepY = 150 * s;
  ctx.textBaseline = 'middle';
  for (let y = -span, row = 0; y <= span; y += stepY, row++) {
    for (let x = -span - (row % 2) * (stepX / 2); x <= span; x += stepX) ctx.fillText(label, x, y);
  }
  ctx.restore();
}

/** Gambar satu slide. Mengembalikan area foto dalam koordinat kanvas. */
export function renderSlide(ctx: CanvasRenderingContext2D, src: Src, o: RenderOpts): Rect {
  const s = o.W / 1080;
  const z = safeZone(o.size, s);
  const tpl = TEMPLATES[o.settings.template] ?? TEMPLATES.elegan;
  const ft = FONTS[resolveFont(o.settings)] ?? FONTS.klasik;
  const text = o.settings.watermark.trim();
  const place = o.settings.wmPos;
  const base: Watermark = {
    text,
    pos: 'pojok',
    face: o.settings.wmFont && o.settings.wmFont !== 'auto' ? WM_FONTS[o.settings.wmFont]?.face ?? null : null,
    caps: o.settings.wmCaps ?? true,
    sizeK: WM_SIZE_K[o.settings.wmSize ?? 'sedang'],
  };
  const model = buildModel(o.listing, o.settings.harga);

  const draw = (wm: Watermark) => {
    ctx.save();
    ctx.clearRect(0, 0, o.W, o.H);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const r = tpl.render(
      ctx,
      { W: o.W, H: o.H, s, pad: z.pad, top: z.top, bottom: z.bottom, size: o.size },
      { src, fx: o.fx, fy: o.fy, index: o.index, total: o.total },
      model,
      ft,
      wm,
    );
    if (o.index > 0 && o.room?.trim()) drawRoomLabel(ctx, o.room.trim(), r, o, s, z, ft, wm.pos === 'pojok' && !!wm.text);
    ctx.restore();
    return r;
  };

  // Otomatis / tengah besar: watermark digambar template sendiri
  if (!text || isAuto(place) || place === 'tengah') return draw({ ...base, pos: place === 'tengah' ? 'tengah' : 'pojok' });

  // Posisi pilihan: gambar template tanpa watermark sambil mencatat teks/kotaknya, lalu tempatkan watermark
  const cap = captureBoxes(ctx, o.W, o.H);
  let rect: Rect;
  try {
    rect = draw({ ...base, text: '' });
  } finally {
    cap.stop();
  }
  const face = wmFace(base, ft);
  if (place === 'pola') {
    drawPattern(ctx, text, face, rect, s);
    return rect;
  }
  if (placeWatermark(ctx, place, text, face, rect, o, s, z, tpl.id, cap.boxes)) return rect;
  // Bertabrakan dengan teks template: pakai posisi otomatis template untuk slide ini
  return draw({ ...base, pos: 'pojok' });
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
