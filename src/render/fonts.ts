import '@fontsource/playfair-display/700.css';
import './fonts-ln.css'; // versi angka-kapital Playfair & Cormorant
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/cormorant-garamond/700.css';
import '@fontsource/montserrat/500.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/bebas-neue/400.css';
import '@fontsource/dm-serif-display/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';
import '@fontsource/libre-baskerville/400.css';
import '@fontsource/bodoni-moda/400.css';
import '@fontsource/bodoni-moda/500.css';
import '@fontsource/jost/300.css';
import '@fontsource/great-vibes/400.css';
import '@fontsource/pinyon-script/400.css';
import '@fontsource/italiana/400.css';
import '@fontsource/cinzel/400.css';
import '@fontsource/cinzel/500.css';
import '@fontsource/cinzel/600.css';
import '@fontsource/libre-baskerville/400-italic.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource/jost/400.css';
import '@fontsource/jost/500.css';
import '@fontsource/jost/600.css';
import '@fontsource/jost/700.css';

export type FontKey = 'signature' | 'couture' | 'royal' | 'script' | 'klasik' | 'mewah' | 'modern' | 'tegas' | 'editorial' | 'ramah';

export interface FontPair {
  name: string;
  hint: string;
  display: string; // font judul & angka besar
  dWeight: number;
  body: string; // font teks kecil
  condensed?: boolean; // font tinggi-ramping (huruf kapital)
  script?: boolean; // huruf sambung: jangan dikapitalkan
  lh?: number; // jarak antarbaris judul (font dengan huruf tinggi butuh lebih lega)
}

const SERIF = ', Georgia, "Times New Roman", serif';
const SANS = ', "Helvetica Neue", Arial, sans-serif';

export const FONTS: Record<FontKey, FontPair> = {
  signature: { name: 'Signature', hint: 'Baskerville · Jost', display: `"Libre Baskerville"${SERIF}`, dWeight: 400, body: `Jost${SANS}`, lh: 1.26 },
  couture: { name: 'Couture', hint: 'Bodoni · Jost', display: `"Bodoni Moda"${SERIF}`, dWeight: 500, body: `Jost${SANS}`, lh: 1.18 },
  royal: { name: 'Royal', hint: 'Cinzel · Jost', display: `Cinzel${SERIF}`, dWeight: 500, body: `Jost${SANS}`, lh: 1.15 },
  script: { name: 'Script', hint: 'Great Vibes · Jost', display: `"Great Vibes", cursive`, dWeight: 400, body: `Jost${SANS}`, lh: 1.5, script: true },
  klasik: { name: 'Klasik', hint: 'Playfair · Inter', display: `"Playfair Display LN", "Playfair Display"${SERIF}`, dWeight: 700, body: `Inter${SANS}` },
  mewah: { name: 'Mewah', hint: 'Cormorant · Montserrat', display: `"Cormorant Garamond LN", "Cormorant Garamond"${SERIF}`, dWeight: 700, body: `Montserrat${SANS}` },
  modern: { name: 'Modern', hint: 'Montserrat', display: `Montserrat${SANS}`, dWeight: 800, body: `Montserrat${SANS}` },
  tegas: { name: 'Tegas', hint: 'Bebas Neue · Inter', display: `"Bebas Neue"${SANS}`, dWeight: 400, body: `Inter${SANS}`, condensed: true },
  editorial: { name: 'Editorial', hint: 'DM Serif · DM Sans', display: `"DM Serif Display"${SERIF}`, dWeight: 400, body: `"DM Sans"${SANS}` },
  ramah: { name: 'Ramah', hint: 'Poppins', display: `Poppins${SANS}`, dWeight: 700, body: `Poppins${SANS}`, lh: 1.2 },
};

export async function loadAllFonts(): Promise<void> {
  const faces = [
    '700 40px "Playfair Display"', '700 40px "Playfair Display LN"',
    '500 20px Inter', '600 20px Inter', '700 20px Inter',
    '700 40px "Cormorant Garamond"', '700 40px "Cormorant Garamond LN"',
    '500 20px Montserrat', '600 20px Montserrat', '700 20px Montserrat', '800 20px Montserrat',
    '400 40px "Bebas Neue"',
    '400 40px "DM Serif Display"',
    '500 20px "DM Sans"', '600 20px "DM Sans"', '700 20px "DM Sans"',
    '500 20px Poppins', '600 20px Poppins', '700 20px Poppins',
    '400 40px "Libre Baskerville"',
    '400 40px "Bodoni Moda"', '500 40px "Bodoni Moda"',
    '400 40px "Great Vibes"', '400 40px "Pinyon Script"', '400 40px Italiana',
    '400 40px Cinzel', '500 40px Cinzel', '600 40px Cinzel',
    'italic 400 40px "Libre Baskerville"', '500 40px "Cormorant Garamond"', 'italic 500 40px "Cormorant Garamond"', 'italic 500 40px "Cormorant Garamond LN"',
    '300 20px Jost', '400 20px Jost', '500 20px Jost', '600 20px Jost', '700 20px Jost',
  ];
  await Promise.allSettled(faces.map((f) => document.fonts.load(f)));
}

/** Font untuk angka (harga, spesifikasi): huruf sambung sulit dibaca untuk angka, jadi pakai font teks. */
export const numF = (ft: FontPair) => (ft.script ? ft.body : ft.display);
export const numW = (ft: FontPair) => (ft.script ? 500 : ft.dWeight);

/* ---------- Font watermark ---------- */
export interface WmFace {
  family: string;
  weight: number;
  style: 'normal' | 'italic';
  scale: number; // font sambung terlihat lebih kecil, jadi diperbesar
  track: number; // jarak antarhuruf (px pada lebar 1080)
  script?: boolean; // huruf sambung: tidak dikapitalkan
  caps?: boolean; // gaya kapital kecil berjarak
  sizeK?: number; // pengali ukuran (kecil/sedang/besar)
}

export type WmFontKey = 'jost' | 'montserrat' | 'inter' | 'cinzel' | 'italiana' | 'baskerville' | 'cormorant' | 'greatvibes' | 'pinyon';

export const WM_FONTS: Record<WmFontKey, { name: string; face: WmFace }> = {
  jost: { name: 'Jost', face: { family: `Jost${SANS}`, weight: 500, style: 'normal', scale: 1, track: 1 } },
  montserrat: { name: 'Montserrat', face: { family: `Montserrat${SANS}`, weight: 600, style: 'normal', scale: 0.95, track: 1 } },
  inter: { name: 'Inter', face: { family: `Inter${SANS}`, weight: 600, style: 'normal', scale: 1, track: 1 } },
  cinzel: { name: 'Cinzel', face: { family: `Cinzel${SERIF}`, weight: 600, style: 'normal', scale: 0.95, track: 2 } },
  italiana: { name: 'Italiana', face: { family: `Italiana${SERIF}`, weight: 400, style: 'normal', scale: 1.1, track: 2 } },
  baskerville: { name: 'Baskerville Italic', face: { family: `"Libre Baskerville"${SERIF}`, weight: 400, style: 'italic', scale: 1, track: 0.5 } },
  cormorant: { name: 'Cormorant Italic', face: { family: `"Cormorant Garamond LN", "Cormorant Garamond"${SERIF}`, weight: 500, style: 'italic', scale: 1.2, track: 0.5 } },
  greatvibes: { name: 'Great Vibes', face: { family: `"Great Vibes", cursive`, weight: 400, style: 'normal', scale: 1.45, track: 0, script: true } },
  pinyon: { name: 'Pinyon Script', face: { family: `"Pinyon Script", cursive`, weight: 400, style: 'normal', scale: 1.3, track: 0, script: true } },
};

/** Watermark "ikut template": font teks kecil template, tebal 600. */
export const bodyFace = (ft: FontPair): WmFace => ({ family: ft.body, weight: 600, style: 'normal', scale: 1, track: 1 });
