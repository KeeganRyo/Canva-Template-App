import {
  wmLabel,
  wmTrack,
  wmFace,
  setWmFont,
  centerWatermark,
  cornerWatermark,
  drawPhoto,
  fitFont,
  fitLines,
  setFont,
  spacing,
  vGradient,
  withShadow,
  type Ctx,
  type Frame,
  type Rect,
  type Slide,
  type Watermark,
} from './draw';
import { numF, numW, type FontKey, type FontPair } from './fonts';
import type { Model } from './model';

/**
 * Template-template elegan tambahan: Prestige, Hairline, Noir.
 * Prinsip: banyak ruang kosong, huruf kapital berjarak lebar, garis tipis, aksen emas pucat.
 */

export interface TemplateDef {
  name: string;
  hint: string;
  defaultFont: FontKey;
  render(ctx: Ctx, f: Frame, p: Slide, m: Model, ft: FontPair, wm: Watermark): Rect;
}

export const CHAMPAGNE = '#E6D3A3';
export const GOLD = '#C9A96A';
export const capH = (fs: number) => fs * 0.74;
export const lineH = (ft: FontPair, fs: number) => fs * (ft.condensed ? 1.0 : ft.lh ?? 1.12);
export const lineHCaps = (ft: FontPair, fs: number) => (ft.script ? lineH(ft, fs) : fs * (ft.condensed ? 0.98 : 1.12));
/** Ruang ekstra di bawah judul untuk ekor huruf sambung (font script). */
export const tail = (ft: FontPair, fs: number) => (ft.script ? fs * 0.4 : 0);


/** Teks rata tengah yang benar-benar di tengah walau memakai letter-spacing. */
export function centered(ctx: Ctx, text: string, cx: number, y: number, track: number) {
  spacing(ctx, track);
  ctx.textAlign = 'left';
  const w = ctx.measureText(text).width - track;
  ctx.fillText(text, cx - w / 2, y);
  return w;
}

export function trackedWidth(ctx: Ctx, text: string, track: number) {
  spacing(ctx, track);
  return ctx.measureText(text).width - track;
}

/** Kecilkan font sampai teks (dengan letter-spacing) muat. */
export function fitTracked(ctx: Ctx, text: string, weight: number, family: string, start: number, min: number, maxW: number, track: number) {
  spacing(ctx, track);
  return fitFont(ctx, text, weight, family, start, min, maxW + track);
}

export const specLine = (m: Model) => m.specs.map((sp) => sp.chip).join('   ·   ');

export function slideWatermark(ctx: Ctx, f: Frame, ft: FontPair, wm: Watermark) {
  const full = { x: 0, y: 0, w: f.W, h: f.H };
  if (wm.pos === 'tengah') centerWatermark(ctx, wm.text, full, f.s, wmFace(wm, ft));
  else cornerWatermark(ctx, wm.text, f.W - f.pad, f.H - f.bottom, f.s, wmFace(wm, ft), { size: 26 });
}

/* =====================================================================
 * PRESTIGE: komposisi simetris di tengah, label diapit garis emas
 * ===================================================================== */
export const prestige: TemplateDef = {
  name: 'Prestige',
  hint: 'Simetris, garis emas',
  defaultFont: 'mewah',
  render(ctx, f, p, m, ft, wm) {
    const { W, H, s, pad } = f;
    const full = { x: 0, y: 0, w: W, h: H };
    ctx.fillStyle = '#111111';
    ctx.fillRect(0, 0, W, H);
    drawPhoto(ctx, p.src, full, p.fx, p.fy);
    if (p.index > 0) {
      slideWatermark(ctx, f, ft, wm);
      return full;
    }

    const cw = W - pad * 2;
    const cx = W / 2;
    ctx.textBaseline = 'alphabetic';

    // ---- Ukur dari bawah ke atas ----
    let cur = H - f.bottom;
    const specs = specLine(m);
    let specsBase = 0;
    let specsSize = 0;
    if (specs) {
      specsSize = fitTracked(ctx, specs.toUpperCase(), 500, ft.body, 20 * s, 12 * s, cw, 3 * s);
      specsBase = cur;
      cur -= specsSize * 0.74 + 30 * s;
    }
    let priceText = m.price;
    if (priceText && m.per) priceText += ` ${m.per}`;
    let priceBase = 0;
    let priceSize = 0;
    if (priceText) {
      priceSize = fitTracked(ctx, priceText, 300, ft.body, 42 * s, 24 * s, cw, 1 * s);
      priceBase = cur;
      cur -= capH(priceSize) + 34 * s;
    }
    const ruleY = cur; // garis emas pemisah
    cur -= 34 * s;

    let locBase = 0;
    let locSize = 0;
    const loc = m.location.toUpperCase();
    if (loc) {
      locSize = fitTracked(ctx, loc, 400, ft.body, 21 * s, 12 * s, cw, 5 * s);
      locBase = cur;
      cur -= locSize * 0.74 + 30 * s;
    }

    const title = ft.script ? m.title : m.title.toUpperCase();
    const track = (ft.condensed ? 3 : 5) * s;
    spacing(ctx, track);
    const { fs, lines } = fitLines(ctx, title, ft.dWeight, ft.display, (ft.condensed ? 116 : 84) * s, 38 * s, cw - track, 3);
    const lh = lineHCaps(ft, fs);
    const lastBase = cur - fs * 0.04 - tail(ft, fs);
    const firstBase = lastBase - (lines.length - 1) * lh;
    const titleTop = firstBase - capH(fs);

    const label = m.label;
    const labelSize = 20 * s;
    const labelBase = titleTop - 34 * s;
    const textTop = label ? labelBase - labelSize : titleTop;

    vGradient(ctx, Math.max(0, textTop - 260 * s), H, W, [
      [0, 'rgba(0,0,0,0)'],
      [0.45, 'rgba(0,0,0,0.32)'],
      [1, 'rgba(0,0,0,0.66)'],
    ]);

    const shadow = (fn: () => void) => withShadow(ctx, 'rgba(0,0,0,0.3)', 16 * s, fn);

    // Label diapit garis
    if (label) {
      setFont(ctx, 500, labelSize, ft.body);
      ctx.fillStyle = CHAMPAGNE;
      const lw = centered(ctx, label, cx, labelBase, 8 * s);
      const ly = labelBase - labelSize * 0.37;
      const gap = 22 * s;
      const len = Math.min(70 * s, (cw - lw) / 2 - gap);
      if (len > 10 * s) {
        ctx.fillRect(cx - lw / 2 - gap - len, ly, len, 1.5 * s);
        ctx.fillRect(cx + lw / 2 + gap, ly, len, 1.5 * s);
      }
    }

    // Judul
    setFont(ctx, ft.dWeight, fs, ft.display);
    ctx.fillStyle = '#FFFFFF';
    shadow(() => lines.forEach((l, i) => centered(ctx, l, cx, firstBase + i * lh, track)));

    if (loc) {
      setFont(ctx, 400, locSize, ft.body);
      ctx.fillStyle = 'rgba(255,255,255,0.86)';
      centered(ctx, loc, cx, locBase, 5 * s);
    }

    // Garis emas tengah
    ctx.fillStyle = GOLD;
    ctx.fillRect(cx - 44 * s, ruleY, 88 * s, 1.5 * s);
    ctx.save();
    ctx.translate(cx, ruleY + 0.75 * s);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4 * s, -4 * s, 8 * s, 8 * s); // belah ketupat kecil di tengah garis
    ctx.restore();

    if (priceText) {
      setFont(ctx, 300, priceSize, ft.body);
      ctx.fillStyle = '#FFFFFF';
      shadow(() => centered(ctx, priceText, cx, priceBase, 1 * s));
    }
    if (specs) {
      setFont(ctx, 500, specsSize, ft.body);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      centered(ctx, specs.toUpperCase(), cx, specsBase, 3 * s);
    }
    spacing(ctx, 0);

    // Watermark di tengah atas (kanan atas tertutup penanda carousel Instagram)
    if (wm.pos === 'tengah') centerWatermark(ctx, wm.text, { x: 0, y: 0, w: W, h: Math.max(textTop - 80 * s, H * 0.4) }, s, wmFace(wm, ft));
    else if (wm.text) {
      ctx.save();
      const face = wmFace(wm, ft);
      setWmFont(ctx, face, 24 * s, s);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 12 * s;
      ctx.textBaseline = 'middle';
      centered(ctx, wmLabel(face, wm.text), cx, f.top + 12 * s, wmTrack(face) * s);
      ctx.restore();
    }
    return full;
  },
};

/* =====================================================================
 * HAIRLINE: bingkai garis tipis seperti cetakan galeri
 * ===================================================================== */
function hairlineFrame(ctx: Ctx, f: Frame) {
  const inset = f.pad / 2;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.5 * f.s;
  ctx.strokeRect(inset, inset, f.W - inset * 2, f.H - inset * 2);
  ctx.restore();
}

export const hairline: TemplateDef = {
  name: 'Hairline',
  hint: 'Bingkai garis tipis',
  defaultFont: 'couture',
  render(ctx, f, p, m, ft, wm) {
    const { W, H, s, pad } = f;
    const full = { x: 0, y: 0, w: W, h: H };
    ctx.fillStyle = '#111111';
    ctx.fillRect(0, 0, W, H);
    drawPhoto(ctx, p.src, full, p.fx, p.fy);

    if (p.index > 0) {
      vGradient(ctx, H * 0.75, H, W, [
        [0, 'rgba(0,0,0,0)'],
        [1, 'rgba(0,0,0,0.25)'],
      ]);
      hairlineFrame(ctx, f);
      slideWatermark(ctx, f, ft, wm);
      return full;
    }

    const cw = W - pad * 2;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    // ---- Ukur dari bawah ke atas ----
    const bottom = H - f.bottom;
    let priceText = m.price;
    if (priceText && m.per) priceText += ` ${m.per}`;
    const specs = specLine(m);
    // Baris bawah: harga (kiri) + spesifikasi (kanan) bila muat, kalau tidak bertumpuk
    let priceSize = 0;
    let specsSize = 0;
    let rowsH = 0;
    let stacked = false;
    if (priceText) priceSize = fitTracked(ctx, priceText, 400, ft.body, 38 * s, 22 * s, cw, 1 * s);
    if (specs) specsSize = fitTracked(ctx, specs.toUpperCase(), 500, ft.body, 19 * s, 12 * s, cw, 3 * s);
    if (priceText && specs) {
      setFont(ctx, 400, priceSize, ft.body);
      const pw = trackedWidth(ctx, priceText, 1 * s);
      setFont(ctx, 500, specsSize, ft.body);
      const sw = trackedWidth(ctx, specs.toUpperCase(), 3 * s);
      stacked = pw + sw + 48 * s > cw;
      rowsH = stacked ? capH(priceSize) + 24 * s + specsSize * 0.74 : capH(priceSize);
    } else if (priceText) rowsH = capH(priceSize);
    else if (specs) rowsH = specsSize * 0.74;

    const ruleY = bottom - rowsH - 34 * s;
    const title = ft.condensed ? m.title.toUpperCase() : m.title;
    spacing(ctx, ft.condensed ? 1 * s : 0);
    const { fs, lines } = fitLines(ctx, title, ft.dWeight, ft.display, (ft.condensed ? 120 : 92) * s, 40 * s, cw, 3);
    const lh = lineH(ft, fs);
    const lastBase = (rowsH ? ruleY : bottom) - (rowsH ? 40 * s : 0) - fs * 0.2 - tail(ft, fs);
    const firstBase = lastBase - (lines.length - 1) * lh;
    const titleTop = firstBase - capH(fs);
    const label = [m.label, m.location].filter(Boolean).join('  ·  ').toUpperCase();
    const labelBase = titleTop - 30 * s;
    const textTop = label ? labelBase - 22 * s : titleTop;

    vGradient(ctx, Math.max(0, textTop - 240 * s), H, W, [
      [0, 'rgba(0,0,0,0)'],
      [0.5, 'rgba(0,0,0,0.3)'],
      [1, 'rgba(0,0,0,0.62)'],
    ]);
    hairlineFrame(ctx, f);

    const shadow = (fn: () => void) => withShadow(ctx, 'rgba(0,0,0,0.3)', 16 * s, fn);
    if (label) {
      ctx.fillStyle = CHAMPAGNE;
      fitTracked(ctx, label, 500, ft.body, 21 * s, 12 * s, cw, 6 * s);
      ctx.fillText(label, pad, labelBase);
    }
    spacing(ctx, ft.condensed ? 1 * s : 0);
    setFont(ctx, ft.dWeight, fs, ft.display);
    ctx.fillStyle = '#FFFFFF';
    shadow(() => lines.forEach((l, i) => ctx.fillText(l, pad, firstBase + i * lh)));

    if (rowsH) {
      ctx.fillStyle = GOLD;
      ctx.fillRect(pad, ruleY, 72 * s, 1.5 * s);
      if (priceText) {
        setFont(ctx, 400, priceSize, ft.body);
        spacing(ctx, 1 * s);
        ctx.fillStyle = '#FFFFFF';
        const base = stacked || !specs ? ruleY + 34 * s + capH(priceSize) : bottom;
        shadow(() => ctx.fillText(priceText, pad, base));
      }
      if (specs) {
        setFont(ctx, 500, specsSize, ft.body);
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        const t = specs.toUpperCase();
        if (priceText && !stacked) {
          const sw = trackedWidth(ctx, t, 3 * s);
          ctx.fillText(t, W - pad - sw, bottom);
        } else {
          spacing(ctx, 3 * s);
          ctx.fillText(t, pad, bottom);
        }
      }
    }
    spacing(ctx, 0);

    if (wm.pos === 'tengah') centerWatermark(ctx, wm.text, { x: 0, y: 0, w: W, h: Math.max(textTop - 80 * s, H * 0.4) }, s, wmFace(wm, ft));
    else cornerWatermark(ctx, wm.text, pad, f.top + 12 * s, s, wmFace(wm, ft), { align: 'left', baseline: 'middle', size: 24 });
    return full;
  },
};

/* =====================================================================
 * NOIR: panel hitam pekat, aksen emas, teks rata tengah
 * ===================================================================== */
export const noir: TemplateDef = {
  name: 'Noir',
  hint: 'Panel hitam + emas',
  defaultFont: 'klasik',
  render(ctx, f, p, m, ft, wm) {
    const PANEL = '#0E0D0B';
    const { W, H, s, pad } = f;
    const full = { x: 0, y: 0, w: W, h: H };
    ctx.fillStyle = PANEL;
    ctx.fillRect(0, 0, W, H);

    if (p.index > 0) {
      drawPhoto(ctx, p.src, full, p.fx, p.fy);
      slideWatermark(ctx, f, ft, wm);
      return full;
    }

    const cw = W - pad * 2;
    const cx = W / 2;
    ctx.textBaseline = 'alphabetic';

    // ---- Ukur isi panel (atas ke bawah) ----
    const label = m.label;
    const labelSize = 19 * s;
    const title = ft.condensed ? m.title.toUpperCase() : m.title;
    spacing(ctx, ft.condensed ? 1 * s : 0);
    const { fs, lines } = fitLines(ctx, title, ft.dWeight, ft.display, (ft.condensed ? 100 : 72) * s, 36 * s, cw, 3);
    const lh = lineH(ft, fs);
    const sub = [m.location, ...m.tags].filter(Boolean).join('  ·  ');
    let subSize = 0;
    if (sub) subSize = fitTracked(ctx, sub, 400, ft.body, 21 * s, 12 * s, cw, 0.5 * s);
    let priceText = m.price;
    if (priceText && m.per) priceText += ` ${m.per}`;
    let priceSize = 0;
    if (priceText) priceSize = fitTracked(ctx, priceText, numW(ft), numF(ft), (ft.condensed ? 60 : 44) * s, 24 * s, cw, 0.5 * s);
    const specs = specLine(m).toUpperCase();
    let specsSize = 0;
    if (specs) specsSize = fitTracked(ctx, specs, 500, ft.body, 18 * s, 11 * s, cw, 3 * s);

    const padTop = 56 * s;
    const padBottom = Math.max(f.bottom, 56 * s);
    let h = padTop;
    h += 14 * s; // ornamen
    if (label) h += 30 * s + labelSize;
    h += 30 * s + capH(fs) + (lines.length - 1) * lh + fs * 0.2 + tail(ft, fs);
    if (sub) h += 20 * s + subSize;
    if (priceText) h += 34 * s + capH(priceSize);
    if (specs) h += 26 * s + specsSize;
    h += padBottom;
    const panelTop = H - h;
    const photo = { x: 0, y: 0, w: W, h: panelTop };
    drawPhoto(ctx, p.src, photo, p.fx, p.fy);
    ctx.fillStyle = PANEL;
    ctx.fillRect(0, panelTop, W, h);
    // Garis emas tipis di batas foto
    ctx.fillStyle = GOLD;
    ctx.fillRect(0, panelTop, W, 2 * s);

    // ---- Gambar ----
    let y = panelTop + padTop;
    // Ornamen: garis — ◆ — garis
    ctx.fillStyle = GOLD;
    ctx.fillRect(cx - 60 * s, y + 6 * s, 44 * s, 1.5 * s);
    ctx.fillRect(cx + 16 * s, y + 6 * s, 44 * s, 1.5 * s);
    ctx.save();
    ctx.translate(cx, y + 6.75 * s);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4.5 * s, -4.5 * s, 9 * s, 9 * s);
    ctx.restore();
    y += 14 * s;

    if (label) {
      y += 30 * s + labelSize;
      setFont(ctx, 600, labelSize, ft.body);
      ctx.fillStyle = GOLD;
      centered(ctx, label, cx, y - labelSize * 0.26, 8 * s);
    }
    y += 30 * s;
    spacing(ctx, ft.condensed ? 1 * s : 0);
    setFont(ctx, ft.dWeight, fs, ft.display);
    ctx.fillStyle = '#F7F3EA';
    const firstBase = y + capH(fs);
    lines.forEach((l, i) => centered(ctx, l, cx, firstBase + i * lh, ft.condensed ? 1 * s : 0));
    y += capH(fs) + (lines.length - 1) * lh + fs * 0.2 + tail(ft, fs);

    if (sub) {
      y += 20 * s + subSize;
      setFont(ctx, 400, subSize, ft.body);
      ctx.fillStyle = 'rgba(247,243,234,0.66)';
      centered(ctx, sub, cx, y - subSize * 0.24, 0.5 * s);
    }
    if (priceText) {
      y += 34 * s + capH(priceSize);
      setFont(ctx, numW(ft), priceSize, numF(ft));
      ctx.fillStyle = CHAMPAGNE;
      centered(ctx, priceText, cx, y, 0.5 * s);
    }
    if (specs) {
      y += 26 * s + specsSize;
      setFont(ctx, 500, specsSize, ft.body);
      ctx.fillStyle = 'rgba(247,243,234,0.74)';
      centered(ctx, specs, cx, y - specsSize * 0.26, 3 * s);
    }
    spacing(ctx, 0);

    if (wm.pos === 'tengah') centerWatermark(ctx, wm.text, photo, s, wmFace(wm, ft));
    else cornerWatermark(ctx, wm.text, W - pad, panelTop - pad, s, wmFace(wm, ft), { size: 26 });
    return photo;
  },
};
