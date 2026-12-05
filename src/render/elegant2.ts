import {
  centerWatermark,
  cornerWatermark,
  coverRect,
  drawPhoto,
  fitLines,
  setFont,
  setWmFont,
  spacing,
  srcSize,
  vGradient,
  withShadow,
  wmFace,
  wmLabel,
  wmTrack,
  type Ctx,
  type Rect,
  type Src,
} from './draw';
import {
  capH,
  centered,
  CHAMPAGNE,
  fitTracked,
  GOLD,
  lineH,
  lineHCaps,
  slideWatermark,
  specLine,
  tail,
  type TemplateDef,
} from './elegant';
import type { FontPair } from './fonts';

/**
 * Template elegan seri kedua: Cartouche, Ivory, Atelier, Serenade.
 */

const titleCase = (ft: FontPair, t: string, caps: boolean) => (caps && !ft.script ? t.toUpperCase() : t);

/** Ornamen garis — ◆ — garis, berpusat di (cx, y). */
function ornament(ctx: Ctx, cx: number, y: number, s: number, color: string, len = 44) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(cx - (len + 16) * s, y - 0.75 * s, len * s, 1.5 * s);
  ctx.fillRect(cx + 16 * s, y - 0.75 * s, len * s, 1.5 * s);
  ctx.translate(cx, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-4.5 * s, -4.5 * s, 9 * s, 9 * s);
  ctx.restore();
}

/** Foto dengan potongan atas melengkung (arch). */
function drawArchPhoto(ctx: Ctx, src: Src, r: Rect, fx: number, fy: number) {
  const rad = r.w / 2;
  const { w: sw, h: sh } = srcSize(src);
  const c = coverRect(sw, sh, r.w, r.h, fx, fy);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(r.x, r.y + r.h);
  ctx.lineTo(r.x, r.y + rad);
  ctx.arc(r.x + rad, r.y + rad, rad, Math.PI, 0);
  ctx.lineTo(r.x + r.w, r.y + r.h);
  ctx.closePath();
  ctx.clip();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, r.x + c.x, r.y + c.y, c.w, c.h);
  ctx.restore();
}

function archOutline(ctx: Ctx, r: Rect, gap: number, color: string, width: number) {
  const x = r.x - gap;
  const w = r.w + gap * 2;
  const rad = w / 2;
  const y = r.y - gap;
  const b = r.y + r.h + gap;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, b);
  ctx.lineTo(x, y + rad);
  ctx.arc(x + rad, y + rad, rad, Math.PI, 0);
  ctx.lineTo(x + w, b);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

/* =====================================================================
 * CARTOUCHE: kotak gelap transparan berbingkai emas ganda
 * ===================================================================== */
export const cartouche: TemplateDef = {
  name: 'Cartouche',
  hint: 'Kotak berbingkai emas',
  defaultFont: 'royal',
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

    const cx = W / 2;
    const boxW = W - pad * 2;
    const innerW = boxW - 104 * s;
    ctx.textBaseline = 'alphabetic';

    // ---- Ukur ----
    const label = m.label;
    const labelSize = label ? fitTracked(ctx, label, 500, ft.body, 19 * s, 12 * s, innerW, 7 * s) : 0;
    const title = titleCase(ft, m.title, true);
    const track = ft.script ? 0 : 3 * s;
    spacing(ctx, track);
    const { fs, lines } = fitLines(ctx, title, ft.dWeight, ft.display, (ft.script ? 96 : ft.condensed ? 92 : 66) * s, 34 * s, innerW - track, 3);
    const lh = ft.script ? lineH(ft, fs) : lineHCaps(ft, fs);
    let priceText = m.price;
    if (priceText && m.per) priceText += ` ${m.per}`;
    const priceSize = priceText ? fitTracked(ctx, priceText, 300, ft.body, 34 * s, 20 * s, innerW, 1 * s) : 0;
    const specs = specLine(m).toUpperCase();
    const specsSize = specs ? fitTracked(ctx, specs, 500, ft.body, 16 * s, 10 * s, innerW, 3 * s) : 0;
    const loc = m.location.toUpperCase();
    const locSize = loc ? fitTracked(ctx, loc, 400, ft.body, 17 * s, 10 * s, innerW, 4 * s) : 0;

    const padV = 54 * s;
    let h = padV;
    if (label) h += labelSize * 0.74 + 26 * s;
    h += capH(fs) + (lines.length - 1) * lh + fs * 0.12 + tail(ft, fs);
    if (loc) h += 22 * s + locSize * 0.74;
    h += 34 * s; // ornamen
    if (priceText) h += 30 * s + capH(priceSize);
    if (specs) h += 22 * s + specsSize * 0.74;
    h += padV;
    const boxY = H - f.bottom - h;

    vGradient(ctx, Math.max(0, boxY - 200 * s), H, W, [
      [0, 'rgba(0,0,0,0)'],
      [1, 'rgba(0,0,0,0.35)'],
    ]);
    ctx.fillStyle = 'rgba(12,11,9,0.62)';
    ctx.fillRect(pad, boxY, boxW, h);
    ctx.save();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.5 * s;
    ctx.strokeRect(pad, boxY, boxW, h);
    ctx.strokeStyle = 'rgba(201,169,106,0.5)';
    ctx.lineWidth = 1 * s;
    ctx.strokeRect(pad + 10 * s, boxY + 10 * s, boxW - 20 * s, h - 20 * s);
    ctx.restore();

    // ---- Gambar ----
    let y = boxY + padV;
    if (label) {
      y += labelSize * 0.74;
      setFont(ctx, 500, labelSize, ft.body);
      ctx.fillStyle = CHAMPAGNE;
      centered(ctx, label, cx, y, 7 * s);
      y += 26 * s;
    }
    setFont(ctx, ft.dWeight, fs, ft.display);
    ctx.fillStyle = '#FFFFFF';
    const firstBase = y + capH(fs);
    lines.forEach((l, i) => centered(ctx, l, cx, firstBase + i * lh, track));
    y = firstBase + (lines.length - 1) * lh + fs * 0.12 + tail(ft, fs);
    if (loc) {
      y += 22 * s + locSize * 0.74;
      setFont(ctx, 400, locSize, ft.body);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      centered(ctx, loc, cx, y, 4 * s);
    }
    y += 34 * s;
    ornament(ctx, cx, y - 14 * s, s, GOLD, 40);
    if (priceText) {
      y += 30 * s + capH(priceSize) - 14 * s;
      setFont(ctx, 300, priceSize, ft.body);
      ctx.fillStyle = '#FFFFFF';
      centered(ctx, priceText, cx, y, 1 * s);
    }
    if (specs) {
      y += 22 * s + specsSize * 0.74;
      setFont(ctx, 500, specsSize, ft.body);
      ctx.fillStyle = 'rgba(230,211,163,0.85)';
      centered(ctx, specs, cx, y, 3 * s);
    }
    spacing(ctx, 0);

    if (wm.pos === 'tengah') centerWatermark(ctx, wm.text, { x: 0, y: 0, w: W, h: boxY }, s, wmFace(wm, ft));
    else cornerWatermark(ctx, wm.text, pad, f.top + 12 * s, s, wmFace(wm, ft), { align: 'left', baseline: 'middle', size: 24 });
    return full;
  },
};

/* =====================================================================
 * IVORY: foto lengkung (arch) di atas kertas krem, teks rata tengah
 * ===================================================================== */
const IVORY = '#F4EFE6';
const INK = '#2A2520';
const TAUPE = '#8A7F72';
const BRASS = '#A88449';

function ivoryWatermarkBelow(ctx: Ctx, text: string, cx: number, y: number, s: number, ft: FontPair, wm: Parameters<TemplateDef['render']>[5]) {
  if (!text) return;
  ctx.save();
  const face = wmFace(wm, ft);
  setWmFont(ctx, face, 24 * s, s);
  ctx.fillStyle = INK;
  centered(ctx, wmLabel(face, text), cx, y, wmTrack(face) * s);
  ctx.restore();
}

export const ivory: TemplateDef = {
  name: 'Ivory',
  hint: 'Foto lengkung, krem',
  defaultFont: 'editorial',
  render(ctx, f, p, m, ft, wm) {
    const { W, H, s, pad } = f;
    const cx = W / 2;
    const cw = W - pad * 2;
    ctx.fillStyle = IVORY;
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'alphabetic';
    const gap = 12 * s; // jarak garis lengkung ke foto
    const photoX = pad + gap;
    const photoW = cw - gap * 2;
    const photoTop = f.top + gap;

    if (p.index > 0) {
      const wmBase = H - f.bottom;
      const bottom = wm.pos === 'pojok' && wm.text ? wmBase - 56 * s : H - f.bottom;
      const photo = { x: photoX, y: photoTop, w: photoW, h: bottom - gap - photoTop };
      drawArchPhoto(ctx, p.src, photo, p.fx, p.fy);
      archOutline(ctx, photo, gap, BRASS, 1.5 * s);
      if (wm.pos === 'tengah') centerWatermark(ctx, wm.text, photo, s, wmFace(wm, ft));
      else ivoryWatermarkBelow(ctx, wm.text, cx, wmBase, s, ft, wm);
      return photo;
    }

    // ---- Ukur teks (dari bawah ke atas) ----
    let cur = H - f.bottom;
    const specs = specLine(m).toUpperCase();
    let specsBase = 0;
    let specsSize = 0;
    if (specs) {
      specsSize = fitTracked(ctx, specs, 500, ft.body, 17 * s, 10 * s, cw, 3 * s);
      specsBase = cur;
      cur -= specsSize * 0.74 + 24 * s;
    }
    let priceText = m.price;
    if (priceText && m.per) priceText += ` ${m.per}`;
    let priceBase = 0;
    let priceSize = 0;
    if (priceText) {
      priceSize = fitTracked(ctx, priceText, ft.dWeight, ft.display, (ft.script ? 54 : 40) * s, 22 * s, cw, 0.5 * s);
      priceBase = cur;
      cur -= capH(priceSize) + 26 * s;
    }
    const ruleY = cur;
    cur -= 26 * s;
    const sub = [m.location, ...m.tags].filter(Boolean).join('  ·  ');
    let subBase = 0;
    let subSize = 0;
    if (sub) {
      subSize = fitTracked(ctx, sub, 400, ft.body, 20 * s, 11 * s, cw, 0.5 * s);
      subBase = cur;
      cur -= subSize * 0.74 + 24 * s;
    }
    const title = titleCase(ft, m.title, !!ft.condensed);
    spacing(ctx, ft.condensed ? 1 * s : 0);
    const { fs, lines } = fitLines(ctx, title, ft.dWeight, ft.display, (ft.script ? 96 : ft.condensed ? 96 : 68) * s, 34 * s, cw, 2);
    const lh = lineH(ft, fs);
    const lastBase = cur - fs * 0.16 - tail(ft, fs);
    const firstBase = lastBase - (lines.length - 1) * lh;
    const titleTop = firstBase - capH(fs);
    const label = m.label;
    const labelSize = 18 * s;
    const labelBase = titleTop - 28 * s;
    const textTop = label ? labelBase - labelSize : titleTop;

    const photo = { x: photoX, y: photoTop, w: photoW, h: Math.max(textTop - 44 * s - gap - photoTop, H * 0.25) };
    drawArchPhoto(ctx, p.src, photo, p.fx, p.fy);
    archOutline(ctx, photo, gap, BRASS, 1.5 * s);

    if (label) {
      setFont(ctx, 600, labelSize, ft.body);
      ctx.fillStyle = BRASS;
      centered(ctx, label, cx, labelBase, 8 * s);
    }
    setFont(ctx, ft.dWeight, fs, ft.display);
    ctx.fillStyle = INK;
    lines.forEach((l, i) => centered(ctx, l, cx, firstBase + i * lh, ft.condensed ? 1 * s : 0));
    if (sub) {
      setFont(ctx, 400, subSize, ft.body);
      ctx.fillStyle = TAUPE;
      centered(ctx, sub, cx, subBase, 0.5 * s);
    }
    ornament(ctx, cx, ruleY, s, BRASS, 56);
    if (priceText) {
      setFont(ctx, ft.dWeight, priceSize, ft.display);
      ctx.fillStyle = INK;
      centered(ctx, priceText, cx, priceBase, 0.5 * s);
    }
    if (specs) {
      setFont(ctx, 500, specsSize, ft.body);
      ctx.fillStyle = TAUPE;
      centered(ctx, specs, cx, specsBase, 3 * s);
    }
    spacing(ctx, 0);

    if (wm.pos === 'tengah') centerWatermark(ctx, wm.text, photo, s, wmFace(wm, ft));
    else
      cornerWatermark(ctx, wm.text, photo.x + photo.w - 32 * s, photo.y + photo.h - 32 * s, s, wmFace(wm, ft), { size: 24 });
    return photo;
  },
};

/* =====================================================================
 * ATELIER: panel hitam vertikal di kiri, foto di kanan
 * ===================================================================== */
export const atelier: TemplateDef = {
  name: 'Atelier',
  hint: 'Panel samping, daftar spek',
  defaultFont: 'signature',
  render(ctx, f, p, m, ft, wm) {
    const { W, H, s, pad } = f;
    const full = { x: 0, y: 0, w: W, h: H };
    const PANEL = '#0F0E0C';
    ctx.fillStyle = PANEL;
    ctx.fillRect(0, 0, W, H);
    if (p.index > 0) {
      drawPhoto(ctx, p.src, full, p.fx, p.fy);
      slideWatermark(ctx, f, ft, wm);
      return full;
    }

    const panelW = Math.round(W * 0.4);
    const photo = { x: panelW, y: 0, w: W - panelW, h: H };
    drawPhoto(ctx, p.src, photo, p.fx, p.fy);
    // Garis emas tipis di batas panel
    ctx.fillStyle = GOLD;
    ctx.fillRect(panelW - 1.5 * s, 0, 1.5 * s, H);

    const x = pad;
    const maxW = panelW - pad - 40 * s;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // Atas: label + garis
    const label = m.label;
    if (label) {
      const ls = fitTracked(ctx, label, 600, ft.body, 18 * s, 10 * s, maxW, 6 * s);
      setFont(ctx, 600, ls, ft.body);
      spacing(ctx, 6 * s);
      ctx.fillStyle = GOLD;
      ctx.fillText(label, x, f.top + ls * 0.74);
      ctx.fillRect(x, f.top + ls * 0.74 + 22 * s, 40 * s, 1.5 * s);
    }

    // Bawah ke atas: harga, daftar spek, garis, lokasi, judul
    let cur = H - f.bottom;
    let priceText = m.price;
    if (priceText && m.per) priceText += ` ${m.per}`;
    if (priceText) {
      const ps = fitTracked(ctx, priceText, ft.dWeight, ft.display, (ft.script ? 50 : ft.condensed ? 50 : 38) * s, 16 * s, maxW, 0.5 * s);
      setFont(ctx, ft.dWeight, ps, ft.display);
      ctx.fillStyle = CHAMPAGNE;
      ctx.fillText(priceText, x, cur);
      cur -= capH(ps) + 40 * s;
    }
    const specs = [...m.specs].reverse();
    for (const sp of specs) {
      // nilai di bawah, label di atasnya
      const vs = fitTracked(ctx, sp.value, 400, ft.body, 30 * s, 16 * s, maxW, 0.5 * s);
      setFont(ctx, 400, vs, ft.body);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(sp.value, x, cur);
      cur -= capH(vs) + 12 * s;
      const lab = sp.label.toUpperCase();
      const lsz = fitTracked(ctx, lab, 600, ft.body, 14 * s, 9 * s, maxW, 3 * s);
      setFont(ctx, 600, lsz, ft.body);
      ctx.fillStyle = 'rgba(230,211,163,0.75)';
      ctx.fillText(lab, x, cur);
      cur -= lsz * 0.74 + 26 * s;
    }
    if (m.specs.length || priceText) {
      cur -= 6 * s;
      ctx.fillStyle = 'rgba(201,169,106,0.6)';
      ctx.fillRect(x, cur, maxW, 1 * s);
      cur -= 34 * s;
    }
    const sub = [m.location, ...m.tags].filter(Boolean).join(' · ');
    if (sub) {
      spacing(ctx, 0);
      const subLines = fitLines(ctx, sub, 400, ft.body, 18 * s, 11 * s, maxW, 2);
      setFont(ctx, 400, subLines.fs, ft.body);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      const slh = subLines.fs * 1.35;
      const first = cur - (subLines.lines.length - 1) * slh;
      subLines.lines.forEach((l, i) => ctx.fillText(l, x, first + i * slh));
      cur = first - subLines.fs * 0.74 - 26 * s;
    }
    const title = titleCase(ft, m.title, !!ft.condensed);
    spacing(ctx, ft.condensed ? 1 * s : 0);
    const { fs, lines } = fitLines(ctx, title, ft.dWeight, ft.display, (ft.script ? 80 : ft.condensed ? 84 : 60) * s, 28 * s, maxW, 4);
    const lh = lineH(ft, fs);
    const lastBase = cur - fs * 0.12 - tail(ft, fs);
    const firstBase = lastBase - (lines.length - 1) * lh;
    setFont(ctx, ft.dWeight, fs, ft.display);
    ctx.fillStyle = '#F7F3EA';
    lines.forEach((l, i) => ctx.fillText(l, x, firstBase + i * lh));
    spacing(ctx, 0);

    if (wm.pos === 'tengah') centerWatermark(ctx, wm.text, photo, s, wmFace(wm, ft));
    else cornerWatermark(ctx, wm.text, W - pad, H - f.bottom, s, wmFace(wm, ft), { size: 26 });
    return photo;
  },
};

/* =====================================================================
 * SERENADE: judul huruf sambung diapit garis tipis, gaya undangan
 * ===================================================================== */
export const serenade: TemplateDef = {
  name: 'Serenade',
  hint: 'Judul huruf sambung',
  defaultFont: 'script',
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

    const cx = W / 2;
    const cw = W - pad * 2;
    ctx.textBaseline = 'alphabetic';

    // ---- Ukur dari bawah ke atas ----
    let cur = H - f.bottom;
    const specs = specLine(m).toUpperCase();
    let specsBase = 0;
    let specsSize = 0;
    if (specs) {
      specsSize = fitTracked(ctx, specs, 500, ft.body, 17 * s, 10 * s, cw, 3 * s);
      specsBase = cur;
      cur -= specsSize * 0.74 + 24 * s;
    }
    let priceText = m.price;
    if (priceText && m.per) priceText += ` ${m.per}`;
    let priceBase = 0;
    let priceSize = 0;
    if (priceText) {
      priceSize = fitTracked(ctx, priceText, 300, ft.body, 38 * s, 20 * s, cw, 2 * s);
      priceBase = cur;
      cur -= capH(priceSize) + 36 * s;
    }
    // garis bawah + lokasi
    const loc = m.location.toUpperCase();
    const lowRuleY = cur;
    cur -= 30 * s;
    let locBase = 0;
    let locSize = 0;
    if (loc) {
      locSize = fitTracked(ctx, loc, 400, ft.body, 19 * s, 10 * s, cw, 6 * s);
      locBase = cur;
      cur -= locSize * 0.74 + 18 * s;
    }
    const title = titleCase(ft, m.title, !!ft.condensed);
    spacing(ctx, ft.condensed ? 1 * s : 0);
    const { fs, lines } = fitLines(ctx, title, ft.dWeight, ft.display, (ft.script ? 128 : ft.condensed ? 110 : 84) * s, 40 * s, cw * 0.92, 2);
    const lh = lineH(ft, fs);
    const lastBase = cur - fs * 0.18 - tail(ft, fs);
    const firstBase = lastBase - (lines.length - 1) * lh;
    const titleTop = firstBase - capH(fs);
    const label = m.label;
    const labelSize = 19 * s;
    const labelBase = titleTop - (ft.script ? 20 : 30) * s;
    const topRuleY = labelBase - labelSize * 0.37;
    const textTop = label ? labelBase - labelSize : titleTop;

    vGradient(ctx, Math.max(0, textTop - 260 * s), H, W, [
      [0, 'rgba(0,0,0,0)'],
      [0.45, 'rgba(0,0,0,0.3)'],
      [1, 'rgba(0,0,0,0.62)'],
    ]);
    const shadow = (fn: () => void) => withShadow(ctx, 'rgba(0,0,0,0.3)', 18 * s, fn);

    // label diapit garis panjang
    if (label) {
      setFont(ctx, 500, labelSize, ft.body);
      ctx.fillStyle = CHAMPAGNE;
      const lw = centered(ctx, label, cx, labelBase, 8 * s);
      const len = Math.max(0, (cw - lw) / 2 - 28 * s);
      ctx.fillStyle = 'rgba(230,211,163,0.7)';
      ctx.fillRect(pad, topRuleY, len, 1 * s);
      ctx.fillRect(W - pad - len, topRuleY, len, 1 * s);
    }
    setFont(ctx, ft.dWeight, fs, ft.display);
    ctx.fillStyle = '#FFFFFF';
    shadow(() => lines.forEach((l, i) => centered(ctx, l, cx, firstBase + i * lh, ft.condensed ? 1 * s : 0)));
    if (loc) {
      setFont(ctx, 400, locSize, ft.body);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      centered(ctx, loc, cx, locBase, 6 * s);
    }
    ctx.fillStyle = 'rgba(230,211,163,0.7)';
    ctx.fillRect(cx - 90 * s, lowRuleY, 180 * s, 1 * s);
    if (priceText) {
      setFont(ctx, 300, priceSize, ft.body);
      ctx.fillStyle = '#FFFFFF';
      shadow(() => centered(ctx, priceText, cx, priceBase, 2 * s));
    }
    if (specs) {
      setFont(ctx, 500, specsSize, ft.body);
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      centered(ctx, specs, cx, specsBase, 3 * s);
    }
    spacing(ctx, 0);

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
