import type { SizeKey, WmPos } from '../types';
import type { FontPair, WmFace } from './fonts';
import type { Spec } from './model';

export type Ctx = CanvasRenderingContext2D;
export type Src = HTMLImageElement | HTMLCanvasElement;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Ukuran kanvas + area aman. Semua angka desain ditulis untuk lebar 1080 lalu dikali `s`. */
export interface Frame {
  W: number;
  H: number;
  s: number;
  pad: number;
  top: number;
  bottom: number;
  size: SizeKey;
}

export interface Slide {
  src: Src;
  fx: number;
  fy: number;
  index: number;
  total: number;
}

export interface Watermark {
  text: string;
  pos: WmPos;
  face: WmFace | null; // null = ikut font template
  caps?: boolean; // gaya kapital kecil berjarak
  sizeK?: number; // pengali ukuran
}

/** Font + gaya watermark yang dipakai: pilihan pengguna, atau font teks kecil template. */
export function wmFace(wm: Watermark, ft: FontPair): WmFace {
  const base: WmFace = wm.face ?? { family: ft.body, weight: 600, style: 'normal', scale: 1, track: 1 };
  return { ...base, caps: !!wm.caps && !base.script, sizeK: wm.sizeK ?? 1 };
}

/** Pengali ukuran watermark. */
export const WM_SIZE_K = { kecil: 0.8, sedang: 1, besar: 1.25 } as const;

/** Jarak antarhuruf watermark (kapital berjarak lebih lebar, seperti tulisan lokasi). */
export const wmTrack = (face: WmFace) => (face.caps ? 5 : face.track);
/** Teks watermark sesuai gaya (kapital bila gaya kapital). */
export const wmLabel = (face: WmFace, text: string) => (face.caps ? text.toUpperCase() : text);

/** Pasang font watermark. `size` = ukuran dasar template; dikecilkan untuk gaya kapital. Mengembalikan ukuran akhir. */
export function setWmFont(ctx: Ctx, face: WmFace, size: number, s: number) {
  const px = size * face.scale * (face.caps ? 0.72 : 1) * (face.sizeK ?? 1);
  const weight = face.caps ? Math.min(face.weight, 500) : face.weight;
  ctx.font = `${face.style} ${weight} ${px}px ${face.family}`;
  spacing(ctx, wmTrack(face) * s);
  return px;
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

export function drawPhoto(ctx: Ctx, src: Src, r: Rect, fx: number, fy: number) {
  const { w: sw, h: sh } = srcSize(src);
  const c = coverRect(sw, sh, r.w, r.h, fx, fy);
  ctx.save();
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, r.x + c.x, r.y + c.y, c.w, c.h);
  ctx.restore();
}

export function setFont(ctx: Ctx, weight: number, size: number, family: string) {
  ctx.font = `${weight} ${size}px ${family}`;
}

export function spacing(ctx: Ctx, px: number) {
  if ('letterSpacing' in ctx) (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${px}px`;
}

/** Kecilkan font sampai teks muat di lebar maxW. Mengembalikan ukuran akhir. */
export function fitFont(ctx: Ctx, text: string, weight: number, family: string, start: number, min: number, maxW: number) {
  let fs = start;
  setFont(ctx, weight, fs, family);
  while (fs > min && ctx.measureText(text).width > maxW) {
    fs -= 1;
    setFont(ctx, weight, fs, family);
  }
  return fs;
}

export function wrap(ctx: Ctx, text: string, maxW: number): string[] {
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

/** Bungkus teks ke beberapa baris, kecilkan font sampai muat maksimal `maxLines` baris. */
export function fitLines(
  ctx: Ctx,
  text: string,
  weight: number,
  family: string,
  start: number,
  min: number,
  maxW: number,
  maxLines: number,
) {
  let fs = start;
  let lines: string[] = [];
  for (;;) {
    setFont(ctx, weight, fs, family);
    lines = wrap(ctx, text, maxW);
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if ((lines.length <= maxLines && widest <= maxW) || fs <= min) break;
    fs -= 2;
  }
  return { fs, lines };
}

export function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function vGradient(ctx: Ctx, y0: number, y1: number, W: number, stops: [number, string][]) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, W, y1 - y0);
}

export function withShadow(ctx: Ctx, color: string, blur: number, fn: () => void) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  fn();
  ctx.restore();
}

/** Watermark kecil di pojok (warna putih + bayangan agar terbaca di foto apa pun). */
export function cornerWatermark(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  s: number,
  face: WmFace,
  opts: { align?: CanvasTextAlign; baseline?: CanvasTextBaseline; color?: string; shadow?: boolean; size?: number } = {},
) {
  if (!text) return;
  ctx.save();
  setWmFont(ctx, face, (opts.size ?? 30) * s, s);
  text = wmLabel(face, text);
  ctx.textAlign = opts.align ?? 'right';
  ctx.textBaseline = opts.baseline ?? 'alphabetic';
  ctx.fillStyle = opts.color ?? 'rgba(255,255,255,0.92)';
  if (opts.shadow !== false) {
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 12 * s;
  }
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Watermark besar transparan di tengah area foto. */
export function centerWatermark(ctx: Ctx, text: string, r: Rect, s: number, face: WmFace) {
  if (!text) return;
  ctx.save();
  text = wmLabel(face, text);
  let size = 56 * s;
  setWmFont(ctx, face, size, s);
  while (size > 20 * s && ctx.measureText(text).width > r.w * 0.8) {
    size -= 1;
    setWmFont(ctx, face, size, s);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 10 * s;
  ctx.fillText(text, r.x + r.w / 2, r.y + r.h / 2);
  ctx.restore();
}

export interface SpecStyle {
  s: number;
  valueFamily: string;
  valueWeight: number;
  valueSize: number;
  valueColor: string;
  labelFamily: string;
  labelSize: number;
  labelColor: string;
  divider?: string;
}

/** Baris spesifikasi: angka besar + label kecil, dibagi rata per kolom. */
export function specsRow(ctx: Ctx, specs: Spec[], x: number, top: number, w: number, h: number, st: SpecStyle) {
  if (!specs.length) return;
  const { s } = st;
  const colW = w / specs.length;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  specs.forEach((sp, i) => {
    const inset = i ? 26 * s : 0;
    const cx = x + i * colW + inset;
    const maxW = colW - inset - 14 * s;
    if (i && st.divider) {
      ctx.fillStyle = st.divider;
      ctx.fillRect(x + i * colW, top + h * 0.24, 1.5 * s, h * 0.66);
    }
    spacing(ctx, 0);
    ctx.fillStyle = st.valueColor;
    fitFont(ctx, sp.value, st.valueWeight, st.valueFamily, st.valueSize, st.valueSize * 0.55, maxW);
    ctx.fillText(sp.value, cx, top + h * 0.62);

    const label = sp.label.toUpperCase();
    spacing(ctx, 2.5 * s);
    ctx.fillStyle = st.labelColor;
    fitFont(ctx, label, 600, st.labelFamily, st.labelSize, st.labelSize * 0.65, maxW);
    ctx.fillText(label, cx, top + h * 0.9);
  });
  ctx.restore();
}
