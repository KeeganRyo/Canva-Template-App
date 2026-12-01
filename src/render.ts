import type { Listing, Settings, SizeKey } from './types';

/**
 * Template postingan listing.
 * Semua ukuran ditulis untuk lebar 1080px lalu dikali `s` (skala),
 * jadi preview kecil dan hasil export selalu identik.
 */

export const SIZES: Record<SizeKey, { w: number; h: number; hint: string }> = {
  '4:5': { w: 1080, h: 1350, hint: 'Feed / carousel' },
  '1:1': { w: 1080, h: 1080, hint: 'Kotak' },
  '9:16': { w: 1080, h: 1920, hint: 'Story / Reels' },
};

// ---- Desain: ubah di sini untuk mengganti warna & font template ----
export const GOLD = '#D4AF6A';
const INK = '#0B0B0D';
const SERIF = '"Playfair Display", Georgia, "Times New Roman", serif';
const SANS = 'Inter, "Helvetica Neue", Arial, sans-serif';

type Src = HTMLImageElement | HTMLCanvasElement;
type Ctx = CanvasRenderingContext2D;

export interface SlideOpts {
  W: number;
  H: number;
  size: SizeKey;
  isCover: boolean;
  listing: Listing;
  settings: Settings;
  fx: number;
  fy: number;
}

export async function loadFonts(): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load(`700 40px "Playfair Display"`),
      document.fonts.load(`400 20px Inter`),
      document.fonts.load(`600 20px Inter`),
      document.fonts.load(`700 20px Inter`),
    ]);
  } catch {
    /* font cadangan tetap dipakai */
  }
}

export function srcSize(src: Src) {
  return src instanceof HTMLImageElement
    ? { w: src.naturalWidth, h: src.naturalHeight }
    : { w: src.width, h: src.height };
}

/** Posisi gambar ala object-fit: cover, digeser sesuai titik fokus. */
export function coverRect(sw: number, sh: number, W: number, H: number, fx: number, fy: number) {
  const k = Math.max(W / sw, H / sh);
  const w = sw * k;
  const h = sh * k;
  return { x: (W - w) * fx, y: (H - h) * fy, w, h };
}

/** Area aman: story 9:16 punya UI Instagram di atas & bawah. */
function safeZone(size: SizeKey, s: number) {
  const pad = 64 * s;
  return size === '9:16'
    ? { pad, top: 220 * s, bottom: 320 * s }
    : { pad, top: pad, bottom: pad };
}

function spacing(ctx: Ctx, px: number) {
  if ('letterSpacing' in ctx) (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${px}px`;
}

function wrap(ctx: Ctx, text: string, maxW: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (!line || ctx.measureText(test).width <= maxW) line = test;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Angka polos (mis. "120") otomatis diberi satuan m². */
function area(v: string) {
  const t = v.trim();
  return /^[\d.,]+$/.test(t) ? `${t} m²` : t;
}

function fitFont(ctx: Ctx, text: string, weight: number, family: string, start: number, min: number, maxW: number) {
  let fs = start;
  ctx.font = `${weight} ${fs}px ${family}`;
  while (fs > min && ctx.measureText(text).width > maxW) {
    fs -= 1;
    ctx.font = `${weight} ${fs}px ${family}`;
  }
  return fs;
}

export function renderSlide(ctx: Ctx, src: Src, o: SlideOpts) {
  const { W, H } = o;
  const s = W / 1080;
  ctx.save();
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, H);

  const { w: sw, h: sh } = srcSize(src);
  const r = coverRect(sw, sh, W, H, o.fx, o.fy);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, r.x, r.y, r.w, r.h);

  const z = safeZone(o.size, s);
  if (o.isCover) drawCover(ctx, o, s, z);
  drawWatermark(ctx, o, s, z);
  ctx.restore();
}

function drawCover(ctx: Ctx, o: SlideOpts, s: number, z: ReturnType<typeof safeZone>) {
  const { W, H, listing: L } = o;
  const contentW = W - z.pad * 2;

  // Gradasi atas agar badge & watermark tetap terbaca
  let g = ctx.createLinearGradient(0, 0, 0, z.top + 200 * s);
  g.addColorStop(0, 'rgba(0,0,0,0.45)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, z.top + 200 * s);

  // ---- Ukur dulu dari bawah ke atas ----
  const specs = [
    L.lt.trim() && { value: area(L.lt), label: 'Luas Tanah' },
    L.lb.trim() && { value: area(L.lb), label: 'Luas Bangunan' },
    L.kt.trim() && { value: L.kt.trim(), label: 'Kamar Tidur' },
    L.km.trim() && { value: L.km.trim(), label: 'Kamar Mandi' },
  ].filter(Boolean) as { value: string; label: string }[];

  const bottom = H - z.bottom;
  const specH = specs.length ? 122 * s : 0;
  const specTop = bottom - specH;

  const title = L.judul.trim() || 'Judul Listing';
  let fs = 84 * s;
  let lines: string[] = [];
  for (;;) {
    ctx.font = `700 ${fs}px ${SERIF}`;
    lines = wrap(ctx, title, contentW);
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if ((lines.length <= 3 && widest <= contentW) || fs <= 44 * s) break;
    fs -= 2 * s;
  }
  const lh = fs * 1.12;
  const titleBottom = specs.length ? specTop - 46 * s : bottom;
  const lastBase = titleBottom - fs * 0.24;
  const firstBase = lastBase - (lines.length - 1) * lh;
  const titleTop = firstBase - fs * 0.78;

  const loc = L.lokasi.trim().toUpperCase();
  const locBase = titleTop - 26 * s;
  const overlayTop = Math.max(0, (loc ? locBase - 30 * s : titleTop) - 260 * s);

  // Gradasi bawah
  g = ctx.createLinearGradient(0, overlayTop, 0, H);
  g.addColorStop(0, 'rgba(8,8,10,0)');
  g.addColorStop(0.35, 'rgba(8,8,10,0.55)');
  g.addColorStop(1, 'rgba(8,8,10,0.93)');
  ctx.fillStyle = g;
  ctx.fillRect(0, overlayTop, W, H - overlayTop);

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  // Badge DIJUAL / DISEWAKAN
  if (L.tipe.trim()) {
    const label = L.tipe.trim().toUpperCase();
    ctx.font = `700 ${22 * s}px ${SANS}`;
    spacing(ctx, 4 * s);
    const tw = ctx.measureText(label).width - 4 * s;
    const bh = 50 * s;
    const bw = tw + 48 * s;
    roundRect(ctx, z.pad, z.top, bw, bh, bh / 2);
    ctx.fillStyle = GOLD;
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.textBaseline = 'middle';
    ctx.fillText(label, z.pad + 24 * s, z.top + bh / 2 + 1 * s);
    ctx.textBaseline = 'alphabetic';
  }

  // Lokasi
  if (loc) {
    spacing(ctx, 4 * s);
    const ls = fitFont(ctx, loc, 600, SANS, 26 * s, 16 * s, contentW - 54 * s);
    ctx.fillStyle = GOLD;
    ctx.fillRect(z.pad, locBase - ls * 0.4, 36 * s, 3 * s);
    ctx.fillText(loc, z.pad + 54 * s, locBase);
  }

  // Judul
  spacing(ctx, 0);
  ctx.font = `700 ${fs}px ${SERIF}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 18 * s;
  lines.forEach((l, i) => ctx.fillText(l, z.pad, firstBase + i * lh));
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;

  // Spesifikasi
  if (specs.length) {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(z.pad, specTop, contentW, 1.5 * s);
    ctx.fillStyle = GOLD;
    ctx.fillRect(z.pad, specTop - 1 * s, 84 * s, 3.5 * s);

    const colW = contentW / specs.length;
    specs.forEach((sp, i) => {
      const inset = i ? 28 * s : 0;
      const x = z.pad + i * colW + inset;
      const maxW = colW - inset - 16 * s;
      if (i) {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(z.pad + i * colW, specTop + 30 * s, 1.5 * s, specH - 36 * s);
      }
      spacing(ctx, 0);
      ctx.fillStyle = '#FFFFFF';
      fitFont(ctx, sp.value, 600, SANS, 42 * s, 24 * s, maxW);
      ctx.fillText(sp.value, x, specTop + 74 * s);

      spacing(ctx, 2.5 * s);
      ctx.fillStyle = GOLD;
      fitFont(ctx, sp.label.toUpperCase(), 600, SANS, 17 * s, 11 * s, maxW);
      ctx.fillText(sp.label.toUpperCase(), x, specTop + 110 * s);
    });
  }
  spacing(ctx, 0);
}

function drawWatermark(ctx: Ctx, o: SlideOpts, s: number, z: ReturnType<typeof safeZone>) {
  const text = o.settings.watermark.trim();
  if (!text) return;
  const { W, H } = o;
  ctx.save();
  if (o.settings.wmPos === 'tengah') {
    ctx.font = `600 ${56 * s}px ${SANS}`;
    spacing(ctx, 2 * s);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 10 * s;
    ctx.fillText(text, W / 2, o.isCover ? H * 0.4 : H / 2);
  } else {
    ctx.font = `600 ${30 * s}px ${SANS}`;
    spacing(ctx, 1 * s);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 12 * s;
    if (o.isCover) {
      // Di cover, bagian bawah dipakai teks, jadi watermark sejajar badge di kanan atas
      ctx.textBaseline = 'middle';
      ctx.fillText(text, W - z.pad, z.top + 25 * s);
    } else {
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(text, W - z.pad, H - z.bottom);
    }
  }
  ctx.restore();
}
