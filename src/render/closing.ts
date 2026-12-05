import qrcode from 'qrcode-generator';
import { waDisplay, waLink } from '../contact';
import type { Listing, Settings, SizeKey } from '../types';
import { coverRect, fitLines, roundRect, setFont, setWmFont, spacing, srcSize, wmFace, wmLabel, wmTrack, WM_SIZE_K, type Ctx, type Src } from './draw';
import { capH, centered, fitTracked, lineH } from './elegant';
import { FONTS, WM_FONTS, type FontPair } from './fonts';
import { TEMPLATES } from './templates';

/** Template berlatar terang: slide penutup ikut terang. */
const LIGHT = new Set(['ivory', 'minimal', 'frame']);

export interface ClosingOpts {
  W: number;
  H: number;
  size: SizeKey;
  listing: Listing;
  settings: Settings;
}

function safeZone(size: SizeKey, s: number) {
  const pad = 64 * s;
  return size === '9:16' ? { pad, top: 220 * s, bottom: 320 * s } : { pad, top: pad, bottom: pad };
}

/**
 * Blur kotak (box blur) 1 arah dengan running sum: cepat dan tanpa pola kotak.
 * Diulang 3x horizontal + vertikal = mendekati blur gaussian.
 */
function boxBlurPass(src: Uint8ClampedArray, dst: Uint8ClampedArray, w: number, h: number, r: number, horizontal: boolean) {
  const len = horizontal ? w : h;
  const lines = horizontal ? h : w;
  const step = horizontal ? 4 : w * 4;
  const div = r * 2 + 1;
  for (let line = 0; line < lines; line++) {
    const start = horizontal ? line * w * 4 : line * 4;
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += src[start + Math.min(len - 1, Math.max(0, i)) * step + c];
      for (let i = 0; i < len; i++) {
        dst[start + i * step + c] = sum / div;
        const add = Math.min(len - 1, i + r + 1);
        const sub = Math.max(0, i - r);
        sum += src[start + add * step + c] - src[start + sub * step + c];
      }
    }
    for (let i = 0; i < len; i++) dst[start + i * step + 3] = 255;
  }
}

/** Foto cover yang diburamkan halus sebagai latar slide penutup. */
function blurredBackground(ctx: Ctx, src: Src, W: number, H: number) {
  // Blur dihitung di versi 1/4 ukuran (cepat), lalu diperbesar: karena sudah buram, hasilnya tetap mulus
  const w = Math.max(48, Math.round(W / 4));
  const h = Math.max(48, Math.round((w * H) / W));
  const small = document.createElement('canvas');
  small.width = w;
  small.height = h;
  const sx = small.getContext('2d', { willReadFrequently: true })!;
  sx.imageSmoothingEnabled = true;
  sx.imageSmoothingQuality = 'high';
  const { w: sw, h: sh } = srcSize(src);
  const r = coverRect(sw, sh, w, h, 0.5, 0.5);
  sx.drawImage(src, r.x, r.y, r.w, r.h);
  const img = sx.getImageData(0, 0, w, h);
  const a = img.data;
  const tmp = new Uint8ClampedArray(a.length);
  const radius = Math.max(2, Math.round(w * 0.03));
  for (let k = 0; k < 3; k++) {
    boxBlurPass(a, tmp, w, h, radius, true);
    boxBlurPass(tmp, a, w, h, radius, false);
  }
  sx.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, W, H);
  ctx.restore();
}

function drawQr(ctx: Ctx, text: string, x: number, y: number, size: number, dark: string) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const cell = size / n;
  ctx.fillStyle = dark;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) ctx.fillRect(x + c * cell, y + r * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }
}

function ornament(ctx: Ctx, cx: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(cx - 60 * s, y - 0.75 * s, 44 * s, 1.5 * s);
  ctx.fillRect(cx + 16 * s, y - 0.75 * s, 44 * s, 1.5 * s);
  ctx.translate(cx, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-4.5 * s, -4.5 * s, 9 * s, 9 * s);
  ctx.restore();
}

/** Slide penutup: ajakan menghubungi agen + nomor WhatsApp + QR code. */
export function renderClosing(ctx: Ctx, coverSrc: Src, o: ClosingOpts) {
  const { W, H, settings, listing } = o;
  const s = W / 1080;
  const z = safeZone(o.size, s);
  const tpl = TEMPLATES[settings.template] ?? TEMPLATES.signature;
  const ft: FontPair = FONTS[settings.font === 'auto' ? tpl.defaultFont : settings.font] ?? FONTS.signature;
  const light = LIGHT.has(tpl.id);
  const C = light
    ? { bg: 'rgba(244,239,230,0.9)', text: '#2A2520', muted: '#8A7F72', accent: '#A88449', qrBg: '#FFFFFF', qr: '#2A2520' }
    : { bg: 'rgba(12,11,9,0.74)', text: '#FFFFFF', muted: 'rgba(255,255,255,0.7)', accent: '#E6D3A3', qrBg: '#FFFFFF', qr: '#111111' };

  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = light ? '#F4EFE6' : '#0E0D0B';
  ctx.fillRect(0, 0, W, H);
  blurredBackground(ctx, coverSrc, W, H);
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';

  const cw = W - z.pad * 2;
  const cx = W / 2;
  const headline = (settings.closingText.trim() || 'For Viewing & Inquiry').toUpperCase();
  const agent = settings.agentName.trim();
  const wa = waDisplay(settings.waNumber);
  const link = waLink(settings.waNumber, listing.nama.trim() ? `Halo, saya tertarik dengan ${listing.nama.trim()}` : '');
  const name = agent || listing.nama.trim();

  // ---- Ukur ----
  const headSize = fitTracked(ctx, headline, 500, ft.body, 24 * s, 14 * s, cw, 8 * s);
  const title = ft.condensed ? name.toUpperCase() : name;
  spacing(ctx, ft.condensed ? 1 * s : 0);
  const t = name ? fitLines(ctx, title, ft.dWeight, ft.display, (ft.script ? 104 : ft.condensed ? 96 : 72) * s, 36 * s, cw, 2) : null;
  const tlh = t ? lineH(ft, t.fs) : 0;
  const tTail = t && ft.script ? t.fs * 0.4 : 0;
  const waSize = wa ? fitTracked(ctx, wa, 300, ft.body, 50 * s, 24 * s, cw, 1 * s) : 0;
  const qrPad = 22 * s;
  const qrBlock = (size: number) => (size ? 52 * s + size + qrPad * 2 + 34 * s + 16 * s : 0);
  let qrSize = link ? Math.min(300 * s, (H - z.top - z.bottom) * 0.3) : 0;

  let h = 0;
  h += 20 * s; // ornamen
  h += 40 * s + headSize * 0.74;
  if (t) h += 44 * s + capH(t.fs) + (t.lines.length - 1) * tlh + tTail;
  if (wa) h += 40 * s + 16 * s + 22 * s + capH(waSize); // label WHATSAPP + nomor
  const areaTop = z.top + 40 * s;
  const areaBottom = H - z.bottom - 80 * s; // sisakan ruang untuk watermark
  const avail = areaBottom - areaTop;
  // QR mengecil bila ruang kurang (mis. ukuran 1:1); bila tetap tidak muat, QR disembunyikan
  if (qrSize && h + qrBlock(qrSize) > avail) {
    const shrunk = qrSize - (h + qrBlock(qrSize) - avail);
    qrSize = shrunk >= 150 * s ? shrunk : 0;
  }
  h += qrBlock(qrSize);
  let y = areaTop + Math.max(0, (avail - h) / 2);

  // ---- Gambar ----
  ornament(ctx, cx, y + 10 * s, s, C.accent);
  y += 20 * s + 40 * s + headSize * 0.74;
  setFont(ctx, 500, headSize, ft.body);
  ctx.fillStyle = C.accent;
  centered(ctx, headline, cx, y, 8 * s);

  if (t) {
    y += 44 * s;
    setFont(ctx, ft.dWeight, t.fs, ft.display);
    ctx.fillStyle = C.text;
    const first = y + capH(t.fs);
    t.lines.forEach((l, i) => centered(ctx, l, cx, first + i * tlh, ft.condensed ? 1 * s : 0));
    y = first + (t.lines.length - 1) * tlh + tTail;
  }
  if (wa) {
    y += 40 * s + 16 * s;
    setFont(ctx, 600, 16 * s, ft.body);
    ctx.fillStyle = C.muted;
    centered(ctx, 'WHATSAPP', cx, y, 6 * s);
    y += 22 * s + capH(waSize);
    setFont(ctx, 300, waSize, ft.body);
    ctx.fillStyle = C.text;
    centered(ctx, wa, cx, y, 1 * s);
  }
  if (qrSize) {
    y += 52 * s;
    const box = qrSize + qrPad * 2;
    roundRect(ctx, cx - box / 2, y, box, box, 18 * s);
    ctx.fillStyle = C.qrBg;
    ctx.fill();
    drawQr(ctx, link, cx - qrSize / 2, y + qrPad, qrSize, C.qr);
    y += box + 34 * s + 16 * s;
    setFont(ctx, 500, 16 * s, ft.body);
    ctx.fillStyle = C.muted;
    centered(ctx, 'SCAN UNTUK CHAT', cx, y, 5 * s);
  }

  // Watermark / handle di bawah tengah
  const wmText = settings.watermark.trim();
  if (wmText) {
    const face = wmFace(
      {
        text: wmText,
        pos: 'pojok',
        face: settings.wmFont !== 'auto' ? WM_FONTS[settings.wmFont]?.face ?? null : null,
        caps: settings.wmCaps ?? true,
        sizeK: WM_SIZE_K[settings.wmSize ?? 'sedang'],
      },
      ft,
    );
    setWmFont(ctx, face, 26 * s, s);
    ctx.fillStyle = C.text;
    centered(ctx, wmLabel(face, wmText), cx, H - z.bottom, wmTrack(face) * s);
  }
  spacing(ctx, 0);
  ctx.restore();
}
