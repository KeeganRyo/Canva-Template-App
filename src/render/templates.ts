import {
  wmFace,
  wmLabel,
  setWmFont,
  centerWatermark,
  cornerWatermark,
  drawPhoto,
  fitFont,
  fitLines,
  roundRect,
  setFont,
  spacing,
  specsRow,
  vGradient,
  withShadow,
  type Ctx,
  type Frame,
  type Rect,
  type Slide,
  type Watermark,
} from './draw';
import { numF, numW, type FontKey, type FontPair, type WmFace } from './fonts';
import type { Model } from './model';
import { hairline, noir, prestige, tail } from './elegant';
import { atelier, cartouche, ivory, serenade } from './elegant2';

export type TemplateId =
  | 'signature'
  | 'prestige'
  | 'hairline'
  | 'noir'
  | 'cartouche'
  | 'ivory'
  | 'atelier'
  | 'serenade'
  | 'elegan' | 'minimal' | 'bold' | 'frame';

export interface Template {
  id: TemplateId;
  name: string;
  hint: string;
  defaultFont: FontKey;
  /** Menggambar satu slide. Mengembalikan area foto (dipakai untuk geser posisi foto). */
  render(ctx: Ctx, f: Frame, p: Slide, m: Model, ft: FontPair, wm: Watermark): Rect;
}

/** Jarak antarbaris judul huruf campuran (kecil-besar). */
const lineH = (ft: FontPair, fs: number) => fs * (ft.condensed ? 1.0 : ft.lh ?? 1.12);
/** Jarak antarbaris judul huruf KAPITAL semua (tanpa ekor huruf kecil, bisa lebih rapat). */
const lineHCaps = (ft: FontPair, fs: number) => (ft.script ? lineH(ft, fs) : fs * (ft.condensed ? 0.98 : 1.1));
const capH = (fs: number) => fs * 0.74;

/* =====================================================================
 * 0. SIGNATURE: teks putih langsung di atas foto (gaya @live_property)
 *    APARTMENT / NAMA / IDR 13,500,000,000
 * ===================================================================== */
const signature: Template = {
  id: 'signature',
  name: 'Signature',
  hint: 'Teks putih, tanpa kotak',
  defaultFont: 'signature',
  render(ctx, f, p, m, ft, wm) {
    const { W, H, s, pad } = f;
    const full = { x: 0, y: 0, w: W, h: H };
    ctx.fillStyle = '#111111';
    ctx.fillRect(0, 0, W, H);
    drawPhoto(ctx, p.src, full, p.fx, p.fy);

    if (p.index > 0) {
      if (wm.pos === 'tengah') centerWatermark(ctx, wm.text, full, s, wmFace(wm, ft));
      else cornerWatermark(ctx, wm.text, W - pad, H - f.bottom, s, wmFace(wm, ft), { size: 28 });
      return full;
    }

    const cw = W - pad * 2;
    const light = ft.condensed ? 400 : 300; // teks tipis seperti contoh
    const shadow = (fn: () => void) => withShadow(ctx, 'rgba(0,0,0,0.28)', 22 * s, fn);

    // Ukur dari bawah ke atas (proporsi diambil dari contoh cover 3:4)
    const bottom = H - Math.max(f.bottom, 104 * s);
    let priceSize = 0;
    let priceText = m.price;
    if (m.per && priceText) priceText = `${priceText} ${m.per}`;
    if (priceText) {
      spacing(ctx, 0);
      priceSize = fitFont(ctx, priceText, light, ft.body, (ft.condensed ? 96 : 80) * s, 34 * s, cw);
    }
    const priceBase = bottom;

    const title = ft.script ? m.title : m.title.toUpperCase(); // tanpa titik otomatis; huruf sambung tidak dikapitalkan
    spacing(ctx, 1 * s);
    // Judul dibatasi ±75% lebar agar proporsinya seperti contoh (nama panjang pindah ke 2 baris)
    // Utamakan 1 baris (dikecilkan sampai batas tertentu); nama yang panjang baru dipecah jadi 2 baris.
    const start = (ft.condensed ? 150 : 112) * s;
    const one = fitFont(ctx, title, ft.dWeight, ft.display, start, start * 0.62, cw * 0.84);
    const fitsOne = ctx.measureText(title).width <= cw * 0.84;
    const { fs, lines } = fitsOne
      ? { fs: one, lines: [title] }
      : fitLines(ctx, title, ft.dWeight, ft.display, start * 0.9, 40 * s, cw, 3);
    const lh = lineHCaps(ft, fs);
    const lastBase = (priceText ? priceBase - priceSize * 0.74 - 34 * s : bottom) - tail(ft, fs);
    const firstBase = lastBase - (lines.length - 1) * lh;
    const titleTop = firstBase - capH(fs);

    const labelSize = 50 * s;
    const labelBase = titleTop - 40 * s;
    const topOfText = m.label ? labelBase - labelSize : titleTop;

    // Gradasi lembut agar teks putih tetap terbaca di foto terang
    const g0 = Math.max(0, topOfText - 220 * s);
    vGradient(ctx, g0, H, W, [
      [0, 'rgba(0,0,0,0)'],
      [0.5, 'rgba(0,0,0,0.18)'],
      [1, 'rgba(0,0,0,0.42)'],
    ]);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#FFFFFF';

    if (m.label) {
      spacing(ctx, 2 * s);
      fitFont(ctx, m.label, light, ft.body, labelSize, 24 * s, cw);
      shadow(() => ctx.fillText(m.label, pad, labelBase));
    }

    spacing(ctx, 1 * s);
    setFont(ctx, ft.dWeight, fs, ft.display);
    shadow(() => lines.forEach((l, i) => ctx.fillText(l, pad, firstBase + i * lh)));

    if (priceText) {
      spacing(ctx, 0);
      setFont(ctx, light, priceSize, ft.body);
      shadow(() => ctx.fillText(priceText, pad, priceBase));
    }
    spacing(ctx, 0);

    if (wm.pos === 'tengah') {
      centerWatermark(ctx, wm.text, { x: 0, y: 0, w: W, h: g0 + 120 * s }, s, wmFace(wm, ft));
    } else {
      // Kiri atas: kanan atas tertutup penanda "1/10" carousel Instagram, bawah dipakai teks
      cornerWatermark(ctx, wm.text, pad, f.top + 20 * s, s, wmFace(wm, ft), { align: 'left', baseline: 'middle', size: 28 });
    }
    return full;
  },
};

/* =====================================================================
 * 1. ELEGAN: foto penuh, gradasi gelap, aksen emas
 * ===================================================================== */
const elegan: Template = {
  id: 'elegan',
  name: 'Elegan',
  hint: 'Gelap + emas',
  defaultFont: 'klasik',
  render(ctx, f, p, m, ft, wm) {
    const GOLD = '#D4AF6A';
    const { W, H, s, pad } = f;
    const full = { x: 0, y: 0, w: W, h: H };
    ctx.fillStyle = '#0B0B0D';
    ctx.fillRect(0, 0, W, H);
    drawPhoto(ctx, p.src, full, p.fx, p.fy);

    if (p.index > 0) {
      if (wm.pos === 'tengah') centerWatermark(ctx, wm.text, full, s, wmFace(wm, ft));
      else cornerWatermark(ctx, wm.text, W - pad, H - f.bottom, s, wmFace(wm, ft));
      return full;
    }

    const cw = W - pad * 2;
    vGradient(ctx, 0, f.top + 200 * s, W, [
      [0, 'rgba(0,0,0,0.45)'],
      [1, 'rgba(0,0,0,0)'],
    ]);

    // Ukur dari bawah ke atas
    const bottom = H - f.bottom;
    const specH = m.specs.length ? 118 * s : 0;
    const specTop = bottom - specH;
    let cur = m.specs.length ? specTop - 40 * s : bottom;

    let priceBase = 0;
    let priceSize = 0;
    if (m.price) {
      priceSize = fitFont(ctx, m.price, numW(ft), numF(ft), (ft.condensed ? 72 : 56) * s, 30 * s, cw * 0.7);
      priceBase = cur - 4 * s;
      cur = priceBase - capH(priceSize) - 34 * s;
    }
    let tagsBase = 0;
    if (m.tags.length) {
      tagsBase = cur;
      cur = tagsBase - 21 * s - 30 * s;
    }
    const title = ft.condensed ? m.title.toUpperCase() : m.title;
    spacing(ctx, ft.condensed ? 1 * s : 0); // ukur dengan jarak huruf yang sama seperti saat digambar
    const { fs, lines } = fitLines(ctx, title, ft.dWeight, ft.display, (ft.condensed ? 108 : 80) * s, 40 * s, cw, 3);
    const lh = lineH(ft, fs);
    const lastBase = cur - fs * 0.18 - tail(ft, fs);
    const firstBase = lastBase - (lines.length - 1) * lh;
    const titleTop = firstBase - capH(fs);
    const locBase = titleTop - 26 * s;
    const overlayTop = Math.max(0, (m.location ? locBase - 30 * s : titleTop) - 260 * s);

    vGradient(ctx, overlayTop, H, W, [
      [0, 'rgba(8,8,10,0)'],
      [0.35, 'rgba(8,8,10,0.55)'],
      [1, 'rgba(8,8,10,0.93)'],
    ]);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    if (m.location) {
      const loc = m.location.toUpperCase();
      spacing(ctx, 4 * s);
      const ls = fitFont(ctx, loc, 600, ft.body, 24 * s, 14 * s, cw - 54 * s);
      ctx.fillStyle = GOLD;
      ctx.fillRect(pad, locBase - ls * 0.4, 36 * s, 3 * s);
      ctx.fillText(loc, pad + 54 * s, locBase);
    }

    spacing(ctx, ft.condensed ? 1 * s : 0);
    setFont(ctx, ft.dWeight, fs, ft.display);
    ctx.fillStyle = '#FFFFFF';
    withShadow(ctx, 'rgba(0,0,0,0.35)', 18 * s, () => lines.forEach((l, i) => ctx.fillText(l, pad, firstBase + i * lh)));

    if (m.tags.length) {
      const t = m.tags.join('  ·  ').toUpperCase();
      spacing(ctx, 3 * s);
      fitFont(ctx, t, 600, ft.body, 21 * s, 13 * s, cw);
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.fillText(t, pad, tagsBase);
    }

    if (m.price) {
      spacing(ctx, 0);
      setFont(ctx, numW(ft), priceSize, numF(ft));
      ctx.fillStyle = GOLD;
      ctx.fillText(m.price, pad, priceBase);
      if (m.per) {
        const pw = ctx.measureText(m.price).width;
        setFont(ctx, 500, 24 * s, ft.body);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillText(m.per, pad + pw + 14 * s, priceBase);
      }
    }

    if (m.specs.length) {
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(pad, specTop, cw, 1.5 * s);
      ctx.fillStyle = GOLD;
      ctx.fillRect(pad, specTop - 1 * s, 84 * s, 3.5 * s);
      specsRow(ctx, m.specs, pad, specTop, cw, specH, {
        s,
        valueFamily: ft.body,
        valueWeight: 600,
        valueSize: 42 * s,
        valueColor: '#FFFFFF',
        labelFamily: ft.body,
        labelSize: 16 * s,
        labelColor: GOLD,
        divider: 'rgba(255,255,255,0.22)',
      });
    }

    // Badge
    if (m.tipe) {
      spacing(ctx, 4 * s);
      setFont(ctx, 700, 22 * s, ft.body);
      const bh = 50 * s;
      const bw = ctx.measureText(m.tipe).width - 4 * s + 48 * s;
      roundRect(ctx, pad, f.top, bw, bh, bh / 2);
      ctx.fillStyle = GOLD;
      ctx.fill();
      ctx.fillStyle = '#0B0B0D';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.tipe, pad + 24 * s, f.top + bh / 2 + 1 * s);
    }
    spacing(ctx, 0);

    if (wm.pos === 'tengah') centerWatermark(ctx, wm.text, { x: 0, y: 0, w: W, h: overlayTop + 120 * s }, s, wmFace(wm, ft));
    else cornerWatermark(ctx, wm.text, W - pad, f.top + 25 * s, s, wmFace(wm, ft), { baseline: 'middle' });
    return full;
  },
};

/* =====================================================================
 * 2. MINIMAL: foto di atas, panel putih bersih di bawah
 * ===================================================================== */
const minimal: Template = {
  id: 'minimal',
  name: 'Minimal',
  hint: 'Putih bersih',
  defaultFont: 'modern',
  render(ctx, f, p, m, ft, wm) {
    const TXT = '#111111';
    const MUTED = '#6E6E6E';
    const LINE = '#E4E4E4';
    const { W, H, s, pad } = f;
    const full = { x: 0, y: 0, w: W, h: H };

    if (p.index > 0) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);
      drawPhoto(ctx, p.src, full, p.fx, p.fy);
      if (wm.pos === 'tengah') centerWatermark(ctx, wm.text, full, s, wmFace(wm, ft));
      else cornerWatermark(ctx, wm.text, W - pad, H - f.bottom, s, wmFace(wm, ft));
      return full;
    }

    const cw = W - pad * 2;
    // --- Ukur isi panel ---
    const badgeH = 46 * s;
    let priceSize = 0;
    let perW = 0;
    if (m.per) {
      setFont(ctx, 500, 22 * s, ft.body);
      perW = ctx.measureText(m.per).width + 10 * s;
    }
    if (m.price) priceSize = fitFont(ctx, m.price, numW(ft), numF(ft), (ft.condensed ? 66 : 50) * s, 26 * s, cw * 0.62 - perW);
    const row1H = Math.max(badgeH, priceSize);

    const title = ft.condensed ? m.title.toUpperCase() : m.title;
    spacing(ctx, ft.condensed ? 1 * s : 0);
    const { fs, lines } = fitLines(ctx, title, ft.dWeight, ft.display, (ft.condensed ? 88 : 60) * s, 34 * s, cw, 3);
    const lh = lineH(ft, fs);
    const titleH = capH(fs) + (lines.length - 1) * lh + fs * 0.2 + tail(ft, fs);

    const sub = [m.location, ...m.tags].filter(Boolean).join('  ·  ');
    const subGap = sub ? 18 * s : 0;
    const subH = sub ? 24 * s : 0;
    const specH = m.specs.length ? 104 * s : 0;
    const specGap = m.specs.length ? 34 * s : 0;
    const padTop = 50 * s;
    const padBottom = Math.max(f.bottom, 44 * s);
    const panelH = padTop + row1H + 34 * s + titleH + subGap + subH + specGap + specH + padBottom;
    const panelTop = H - panelH;
    const photo = { x: 0, y: 0, w: W, h: panelTop };

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    drawPhoto(ctx, p.src, photo, p.fx, p.fy);

    // --- Baris 1: badge + harga ---
    let y = panelTop + padTop;
    const rowMid = y + row1H / 2;
    if (m.tipe) {
      spacing(ctx, 3.5 * s);
      setFont(ctx, 700, 19 * s, ft.body);
      const bw = ctx.measureText(m.tipe).width - 3.5 * s + 44 * s;
      roundRect(ctx, pad, rowMid - badgeH / 2, bw, badgeH, badgeH / 2);
      ctx.fillStyle = TXT;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.tipe, pad + 22 * s, rowMid + 1 * s);
    }
    spacing(ctx, 0);
    ctx.textBaseline = 'alphabetic';
    if (m.price) {
      const base = rowMid + capH(priceSize) / 2;
      ctx.textAlign = 'right';
      if (m.per) {
        setFont(ctx, 500, 22 * s, ft.body);
        ctx.fillStyle = MUTED;
        ctx.fillText(m.per, W - pad, base);
      }
      setFont(ctx, numW(ft), priceSize, numF(ft));
      ctx.fillStyle = TXT;
      ctx.fillText(m.price, W - pad - perW, base);
      ctx.textAlign = 'left';
    }
    y += row1H + 34 * s;

    // --- Judul ---
    setFont(ctx, ft.dWeight, fs, ft.display);
    spacing(ctx, ft.condensed ? 1 * s : 0);
    ctx.fillStyle = TXT;
    const firstBase = y + capH(fs);
    lines.forEach((l, i) => ctx.fillText(l, pad, firstBase + i * lh));
    y += titleH;

    // --- Lokasi + tag ---
    if (sub) {
      spacing(ctx, 0.5 * s);
      fitFont(ctx, sub, 500, ft.body, 22 * s, 14 * s, cw);
      ctx.fillStyle = MUTED;
      ctx.fillText(sub, pad, y + subGap + subH * 0.8);
      y += subGap + subH;
    }
    spacing(ctx, 0);

    // --- Spesifikasi ---
    if (m.specs.length) {
      y += specGap;
      ctx.fillStyle = LINE;
      ctx.fillRect(pad, y, cw, 1.5 * s);
      specsRow(ctx, m.specs, pad, y, cw, specH, {
        s,
        valueFamily: ft.body,
        valueWeight: 700,
        valueSize: 36 * s,
        valueColor: TXT,
        labelFamily: ft.body,
        labelSize: 14 * s,
        labelColor: MUTED,
        divider: LINE,
      });
    }

    if (wm.pos === 'tengah') centerWatermark(ctx, wm.text, photo, s, wmFace(wm, ft));
    else cornerWatermark(ctx, wm.text, W - pad, panelTop - pad, s, wmFace(wm, ft));
    return photo;
  },
};

/* =====================================================================
 * 3. BOLD / PROMO: pita gelap, label harga kuning, chip spesifikasi
 * ===================================================================== */
const bold: Template = {
  id: 'bold',
  name: 'Bold',
  hint: 'Promo / hot deal',
  defaultFont: 'tegas',
  render(ctx, f, p, m, ft, wm) {
    const Y = '#FFC72C';
    const D = '#111111';
    const { W, H, s, pad } = f;
    const full = { x: 0, y: 0, w: W, h: H };
    ctx.fillStyle = D;
    ctx.fillRect(0, 0, W, H);
    drawPhoto(ctx, p.src, full, p.fx, p.fy);

    if (p.index > 0) {
      if (wm.pos === 'tengah') centerWatermark(ctx, wm.text, full, s, wmFace(wm, ft));
      else yellowTab(ctx, wm.text, W - pad, H - f.bottom, s, wmFace(wm, ft), Y, D);
      return full;
    }

    const cw = W - pad * 2;
    // --- Ukur ---
    const title = ft.script ? m.title : m.title.toUpperCase();
    spacing(ctx, ft.condensed ? 1.5 * s : 0);
    const { fs, lines } = fitLines(ctx, title, ft.dWeight, ft.display, (ft.condensed ? 124 : 80) * s, 40 * s, cw, 3);
    const lh = lineHCaps(ft, fs);

    type Chip = { text: string; filled: boolean; w: number };
    const chipH = 50 * s;
    const chipGap = 12 * s;
    spacing(ctx, 1.5 * s);
    setFont(ctx, 700, 21 * s, ft.body);
    const all: Chip[] = [
      ...m.tags.map((t) => ({ text: t.toUpperCase(), filled: true, w: 0 })),
      ...m.specs.map((sp) => ({ text: sp.chip.toUpperCase(), filled: false, w: 0 })),
    ].map((c) => ({ ...c, w: ctx.measureText(c.text).width + 40 * s }));
    const rows: Chip[][] = [];
    let row: Chip[] = [];
    let rw = 0;
    for (const c of all) {
      if (row.length && rw + chipGap + c.w > cw) {
        rows.push(row);
        row = [];
        rw = 0;
      }
      rw += (row.length ? chipGap : 0) + c.w;
      row.push(c);
    }
    if (row.length) rows.push(row);
    const chipRows = rows.slice(0, 2);
    const chipsH = chipRows.length ? chipRows.length * chipH + (chipRows.length - 1) * chipGap : 0;

    const padTop = m.price ? 84 * s : 50 * s;
    const locH = m.location ? 22 * s + 18 * s : 0;
    const titleH = capH(fs) + (lines.length - 1) * lh + tail(ft, fs);
    const padBottom = Math.max(f.bottom, 56 * s);
    const bandH = padTop + locH + titleH + (chipsH ? 34 * s + chipsH : 0) + padBottom;
    const bandTop = H - bandH;

    ctx.fillStyle = D;
    ctx.fillRect(0, bandTop, W, bandH);
    ctx.fillStyle = Y;
    ctx.fillRect(0, bandTop, W, 8 * s);

    let y = bandTop + padTop;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    if (m.location) {
      const loc = m.location.toUpperCase();
      spacing(ctx, 3 * s);
      fitFont(ctx, loc, 700, ft.body, 22 * s, 14 * s, cw);
      ctx.fillStyle = Y;
      ctx.fillText(loc, pad, y + 18 * s);
      y += locH;
    }
    spacing(ctx, ft.condensed ? 1.5 * s : 0);
    setFont(ctx, ft.dWeight, fs, ft.display);
    ctx.fillStyle = '#FFFFFF';
    const firstBase = y + capH(fs);
    lines.forEach((l, i) => ctx.fillText(l, pad, firstBase + i * lh));
    y += titleH + 34 * s;

    spacing(ctx, 1.5 * s);
    setFont(ctx, 700, 21 * s, ft.body);
    chipRows.forEach((r, ri) => {
      let x = pad;
      const cy = y + ri * (chipH + chipGap);
      r.forEach((c) => {
        roundRect(ctx, x, cy, c.w, chipH, 10 * s);
        if (c.filled) {
          ctx.fillStyle = Y;
          ctx.fill();
          ctx.fillStyle = D;
        } else {
          ctx.strokeStyle = 'rgba(255,255,255,0.75)';
          ctx.lineWidth = 2 * s;
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
        }
        ctx.textBaseline = 'middle';
        ctx.fillText(c.text, x + 20 * s, cy + chipH / 2 + 1 * s);
        x += c.w + chipGap;
      });
    });
    ctx.textBaseline = 'alphabetic';

    // --- Label harga menimpa batas pita ---
    if (m.price) {
      spacing(ctx, ft.condensed ? 1 * s : 0);
      const ps = fitFont(ctx, m.price, ft.script ? 500 : ft.condensed ? ft.dWeight : 800, numF(ft), (ft.condensed ? 78 : 56) * s, 30 * s, cw * 0.7);
      const pw = ctx.measureText(m.price).width;
      let perW = 0;
      if (m.per) {
        spacing(ctx, 0);
        setFont(ctx, 600, 24 * s, ft.body);
        perW = ctx.measureText(m.per).width + 12 * s;
      }
      const th = 104 * s;
      const ty = bandTop - th * 0.5;
      ctx.fillStyle = Y;
      ctx.fillRect(pad, ty, pw + perW + 64 * s, th);
      const base = ty + th / 2 + capH(ps) / 2;
      spacing(ctx, ft.condensed ? 1 * s : 0);
      setFont(ctx, ft.script ? 500 : ft.condensed ? ft.dWeight : 800, ps, numF(ft));
      ctx.fillStyle = D;
      ctx.fillText(m.price, pad + 32 * s, base);
      if (m.per) {
        spacing(ctx, 0);
        setFont(ctx, 600, 24 * s, ft.body);
        ctx.fillText(m.per, pad + 32 * s + pw + 12 * s, base);
      }
    }

    // --- Badge ---
    if (m.tipe) {
      spacing(ctx, 4 * s);
      setFont(ctx, 700, 26 * s, ft.body);
      const bh = 58 * s;
      const bw = ctx.measureText(m.tipe).width - 4 * s + 48 * s;
      ctx.fillStyle = Y;
      ctx.fillRect(pad, f.top, bw, bh);
      ctx.fillStyle = D;
      ctx.textBaseline = 'middle';
      ctx.fillText(m.tipe, pad + 24 * s, f.top + bh / 2 + 1 * s);
      ctx.textBaseline = 'alphabetic';
    }
    spacing(ctx, 0);

    if (wm.pos === 'tengah') centerWatermark(ctx, wm.text, { x: 0, y: 0, w: W, h: bandTop }, s, wmFace(wm, ft));
    else cornerWatermark(ctx, wm.text, W - pad, f.top + 29 * s, s, wmFace(wm, ft), { baseline: 'middle' });
    return full;
  },
};

function yellowTab(ctx: Ctx, text: string, right: number, bottom: number, s: number, face: WmFace, bg: string, fg: string) {
  if (!text) return;
  ctx.save();
  setWmFont(ctx, { ...face, weight: Math.max(face.weight, face.scale > 1.2 ? 400 : 700) }, 26 * s, s);
  text = wmLabel(face, text);
  const h = 52 * s;
  const w = ctx.measureText(text).width + 40 * s;
  ctx.fillStyle = bg;
  ctx.fillRect(right - w, bottom - h, w, h);
  ctx.fillStyle = fg;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, right - 20 * s, bottom - h / 2 + 1 * s);
  ctx.restore();
}

/* =====================================================================
 * 4. MAJALAH: foto berbingkai di atas kertas krem, teks ala editorial
 * ===================================================================== */
const frame: Template = {
  id: 'frame',
  name: 'Majalah',
  hint: 'Bingkai editorial',
  defaultFont: 'editorial',
  render(ctx, f, p, m, ft, wm) {
    const CREAM = '#F3EEE6';
    const INK = '#1D1B18';
    const MUTED = '#7A7268';
    const BRONZE = '#9C7A45';
    const { W, H, s } = f;
    const mg = f.pad; // margin sama dengan template lain
    const cw = W - mg * 2;

    ctx.fillStyle = CREAM;
    ctx.fillRect(0, 0, W, H);

    // Masthead
    const mastY = f.top; // garis tengah masthead tepat di batas aman atas
    const photoTop = mastY + 36 * s;
    ctx.textBaseline = 'middle';
    spacing(ctx, 5 * s);
    setFont(ctx, 700, 19 * s, ft.body);
    ctx.fillStyle = BRONZE;
    ctx.textAlign = 'left';
    const left = p.index === 0 ? m.tipe : `${String(p.index + 1).padStart(2, '0')} / ${String(p.total).padStart(2, '0')}`;
    ctx.fillText(left, mg, mastY);
    if (wm.pos === 'pojok') cornerWatermark(ctx, wm.text, W - mg, mastY, s, wmFace(wm, ft), { baseline: 'middle', color: INK, shadow: false, size: 22 });
    spacing(ctx, 0);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    if (p.index > 0) {
      const photo = { x: mg, y: photoTop, w: cw, h: H - photoTop - f.bottom };
      drawPhoto(ctx, p.src, photo, p.fx, p.fy);
      if (wm.pos === 'tengah') centerWatermark(ctx, wm.text, photo, s, wmFace(wm, ft));
      return photo;
    }

    // --- Ukur teks di bawah foto (dari bawah ke atas) ---
    const bottom = H - f.bottom;
    const specH = m.specs.length ? 96 * s : 0;
    const specTop = bottom - specH;
    const textBottom = m.specs.length ? specTop - 34 * s : bottom;

    let priceSize = 0;
    let priceW = 0;
    let perW = 0;
    if (m.price) {
      priceSize = fitFont(ctx, m.price, numW(ft), numF(ft), (ft.condensed ? 70 : 52) * s, 28 * s, cw * 0.42);
      priceW = ctx.measureText(m.price).width;
    }
    if (m.per) {
      setFont(ctx, 500, 20 * s, ft.body);
      perW = ctx.measureText(m.per.replace(/^·\s*/, '')).width;
    }
    const rightW = m.price ? Math.max(priceW, perW) + 36 * s : 0;

    const title = ft.condensed ? m.title.toUpperCase() : m.title;
    spacing(ctx, ft.condensed ? 1 * s : 0);
    const { fs, lines } = fitLines(ctx, title, ft.dWeight, ft.display, (ft.condensed ? 92 : 60) * s, 32 * s, cw - rightW, 3);
    const lh = lineH(ft, fs);
    const tagsText = m.tags.join('  ·  ');
    const tagsBase = textBottom;
    const lastBase = (tagsText ? tagsBase - 44 * s : textBottom - fs * 0.18) - tail(ft, fs);
    const firstBase = lastBase - (lines.length - 1) * lh;
    const titleTop = firstBase - capH(fs);
    const locBase = titleTop - 22 * s;
    const textTop = m.location ? locBase - 18 * s : titleTop;

    const photo = { x: mg, y: photoTop, w: cw, h: Math.max(textTop - 36 * s - photoTop, H * 0.3) };
    drawPhoto(ctx, p.src, photo, p.fx, p.fy);

    if (m.location) {
      const loc = m.location.toUpperCase();
      spacing(ctx, 4 * s);
      fitFont(ctx, loc, 700, ft.body, 18 * s, 12 * s, cw - rightW);
      ctx.fillStyle = BRONZE;
      ctx.fillText(loc, mg, locBase);
    }

    spacing(ctx, ft.condensed ? 1 * s : 0);
    setFont(ctx, ft.dWeight, fs, ft.display);
    ctx.fillStyle = INK;
    lines.forEach((l, i) => ctx.fillText(l, mg, firstBase + i * lh));

    if (tagsText) {
      spacing(ctx, 0.5 * s);
      fitFont(ctx, tagsText, 500, ft.body, 20 * s, 13 * s, cw - rightW);
      ctx.fillStyle = MUTED;
      ctx.fillText(tagsText, mg, tagsBase);
    }

    if (m.price) {
      ctx.textAlign = 'right';
      spacing(ctx, 0);
      setFont(ctx, numW(ft), priceSize, numF(ft));
      ctx.fillStyle = INK;
      ctx.fillText(m.price, W - mg, lastBase);
      if (m.per) {
        setFont(ctx, 500, 20 * s, ft.body);
        ctx.fillStyle = MUTED;
        ctx.fillText(m.per.replace(/^·\s*/, ''), W - mg, tagsText ? tagsBase : lastBase + 34 * s);
      }
      ctx.textAlign = 'left';
    }

    if (m.specs.length) {
      ctx.fillStyle = INK;
      ctx.fillRect(mg, specTop, cw, 2 * s);
      specsRow(ctx, m.specs, mg, specTop, cw, specH, {
        s,
        valueFamily: numF(ft),
        valueWeight: numW(ft),
        valueSize: (ft.condensed ? 50 : 40) * s,
        valueColor: INK,
        labelFamily: ft.body,
        labelSize: 14 * s,
        labelColor: MUTED,
        divider: 'rgba(0,0,0,0.12)',
      });
    }
    spacing(ctx, 0);

    if (wm.pos === 'tengah') centerWatermark(ctx, wm.text, photo, s, wmFace(wm, ft));
    return photo;
  },
};

export const TEMPLATES: Record<TemplateId, Template> = {
  signature,
  prestige: { id: 'prestige', ...prestige },
  hairline: { id: 'hairline', ...hairline },
  noir: { id: 'noir', ...noir },
  cartouche: { id: 'cartouche', ...cartouche },
  ivory: { id: 'ivory', ...ivory },
  atelier: { id: 'atelier', ...atelier },
  serenade: { id: 'serenade', ...serenade },
  elegan,
  minimal,
  bold,
  frame,
};
export const TEMPLATE_LIST: Template[] = (
  ['signature', 'prestige', 'hairline', 'noir', 'cartouche', 'ivory', 'atelier', 'serenade', 'elegan', 'minimal', 'bold', 'frame'] as TemplateId[]
).map(
  (id) => TEMPLATES[id],
);
