/**
 * Perbaikan foto otomatis untuk foto interior:
 * - meratakan kontras (titik hitam/putih dari histogram),
 * - mencerahkan foto yang gelap (gamma),
 * - sedikit menghangatkan warna dan menambah saturasi.
 * Semua dihitung sekali dari versi kecil foto, lalu diterapkan ke versi besar.
 */

export interface EnhanceParams {
  lutR: Uint8ClampedArray;
  lutG: Uint8ClampedArray;
  lutB: Uint8ClampedArray;
  sat: number;
}

function percentile(hist: Uint32Array, total: number, p: number) {
  const target = total * p;
  let acc = 0;
  for (let i = 0; i < 256; i++) {
    acc += hist[i];
    if (acc >= target) return i;
  }
  return 255;
}

export function analyze(src: HTMLCanvasElement): EnhanceParams {
  // Sampel kecil cukup untuk statistik
  const k = Math.min(1, 400 / Math.max(src.width, src.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(src.width * k));
  c.height = Math.max(1, Math.round(src.height * k));
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(src, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  const hist = new Uint32Array(256);
  let sum = 0;
  const n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) {
    const l = Math.round(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
    hist[l]++;
    sum += l;
  }
  // Titik hitam/putih: jangan terlalu agresif supaya tetap natural
  const lo = Math.min(percentile(hist, n, 0.005), 40);
  const hi = Math.max(percentile(hist, n, 0.995), 200);
  const range = Math.max(1, hi - lo);
  const mean = (sum / n - lo) / range;
  // Foto gelap dicerahkan, foto terang dibiarkan
  const gamma = mean < 0.5 ? Math.max(0.72, Math.log(0.52) / Math.log(Math.max(mean, 0.05))) : 1;

  const make = (gain: number) => {
    const lut = new Uint8ClampedArray(256);
    for (let i = 0; i < 256; i++) {
      const v = Math.min(1, Math.max(0, (i - lo) / range));
      lut[i] = Math.round(Math.pow(v, gamma) * 255 * gain);
    }
    return lut;
  };
  return { lutR: make(1.035), lutG: make(1.0), lutB: make(0.96), sat: 1.1 };
}

export function applyEnhance(src: HTMLCanvasElement, p: EnhanceParams): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(src, 0, 0);
  const img = x.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  const { lutR, lutG, lutB, sat } = p;
  for (let i = 0; i < d.length; i += 4) {
    const r = lutR[d[i]];
    const g = lutG[d[i + 1]];
    const b = lutB[d[i + 2]];
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    d[i] = l + (r - l) * sat;
    d[i + 1] = l + (g - l) * sat;
    d[i + 2] = l + (b - l) * sat;
  }
  x.putImageData(img, 0, 0);
  return c;
}
