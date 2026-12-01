import '@fontsource/playfair-display/700.css';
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
import '@fontsource/jost/400.css';
import '@fontsource/jost/500.css';
import '@fontsource/jost/600.css';
import '@fontsource/jost/700.css';

export type FontKey = 'signature' | 'couture' | 'klasik' | 'mewah' | 'modern' | 'tegas' | 'editorial' | 'ramah';

export interface FontPair {
  name: string;
  hint: string;
  display: string; // font judul & angka besar
  dWeight: number;
  body: string; // font teks kecil
  condensed?: boolean; // font tinggi-ramping (huruf kapital)
  lh?: number; // jarak antarbaris judul (font dengan huruf tinggi butuh lebih lega)
}

const SERIF = ', Georgia, "Times New Roman", serif';
const SANS = ', "Helvetica Neue", Arial, sans-serif';

export const FONTS: Record<FontKey, FontPair> = {
  signature: { name: 'Signature', hint: 'Baskerville · Jost', display: `"Libre Baskerville"${SERIF}`, dWeight: 400, body: `Jost${SANS}`, lh: 1.26 },
  couture: { name: 'Couture', hint: 'Bodoni · Jost', display: `"Bodoni Moda"${SERIF}`, dWeight: 500, body: `Jost${SANS}`, lh: 1.18 },
  klasik: { name: 'Klasik', hint: 'Playfair · Inter', display: `"Playfair Display"${SERIF}`, dWeight: 700, body: `Inter${SANS}` },
  mewah: { name: 'Mewah', hint: 'Cormorant · Montserrat', display: `"Cormorant Garamond"${SERIF}`, dWeight: 700, body: `Montserrat${SANS}` },
  modern: { name: 'Modern', hint: 'Montserrat', display: `Montserrat${SANS}`, dWeight: 800, body: `Montserrat${SANS}` },
  tegas: { name: 'Tegas', hint: 'Bebas Neue · Inter', display: `"Bebas Neue"${SANS}`, dWeight: 400, body: `Inter${SANS}`, condensed: true },
  editorial: { name: 'Editorial', hint: 'DM Serif · DM Sans', display: `"DM Serif Display"${SERIF}`, dWeight: 400, body: `"DM Sans"${SANS}` },
  ramah: { name: 'Ramah', hint: 'Poppins', display: `Poppins${SANS}`, dWeight: 700, body: `Poppins${SANS}`, lh: 1.2 },
};

export async function loadAllFonts(): Promise<void> {
  const faces = [
    '700 40px "Playfair Display"',
    '500 20px Inter', '600 20px Inter', '700 20px Inter',
    '700 40px "Cormorant Garamond"',
    '500 20px Montserrat', '600 20px Montserrat', '700 20px Montserrat', '800 20px Montserrat',
    '400 40px "Bebas Neue"',
    '400 40px "DM Serif Display"',
    '500 20px "DM Sans"', '600 20px "DM Sans"', '700 20px "DM Sans"',
    '500 20px Poppins', '600 20px Poppins', '700 20px Poppins',
    '400 40px "Libre Baskerville"',
    '400 40px "Bodoni Moda"', '500 40px "Bodoni Moda"',
    '300 20px Jost', '400 20px Jost', '500 20px Jost', '600 20px Jost', '700 20px Jost',
  ];
  await Promise.allSettled(faces.map((f) => document.fonts.load(f)));
}
