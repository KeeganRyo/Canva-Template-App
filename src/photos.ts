import JSZip from 'jszip';
import { analyze, applyEnhance } from './enhance';
import { placeholderPhoto, renderClosing, renderSlide, SIZES } from './render';
import type { Listing, Photo, PhotoVersion, Settings } from './types';

const FULL_MAX = 2560;
const PREVIEW_MAX = 1400;

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function scaled(src: CanvasImageSource, w: number, h: number, max: number) {
  const k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

export async function loadPhoto(file: File, enhance = false): Promise<Photo> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  try {
    await img.decode();
  } catch {
    throw new Error(`"${file.name}" tidak bisa dibuka. Gunakan JPG, PNG, atau WEBP.`);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
  const full = scaled(img, img.naturalWidth, img.naturalHeight, FULL_MAX);
  const preview = scaled(full, full.width, full.height, PREVIEW_MAX);
  const photo: Photo = {
    id: uid(),
    name: file.name,
    orig: { full, preview },
    enh: null,
    enhanced: false,
    full,
    preview,
    fx: 0.5,
    fy: 0.5,
    room: '',
  };
  return enhance ? setEnhanced(photo, true) : photo;
}

function enhancedVersion(orig: PhotoVersion): PhotoVersion {
  const params = analyze(orig.preview);
  return { full: applyEnhance(orig.full, params), preview: applyEnhance(orig.preview, params) };
}

/** Nyalakan / matikan perbaikan foto (versi diperbaiki dibuat sekali lalu disimpan). */
export function setEnhanced(photo: Photo, on: boolean): Photo {
  if (!on) return { ...photo, enhanced: false, full: photo.orig.full, preview: photo.orig.preview };
  const enh = photo.enh ?? enhancedVersion(photo.orig);
  return { ...photo, enh, enhanced: true, full: enh.full, preview: enh.preview };
}

export function slug(listing: Listing) {
  const base = listing.nama
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
  return base || 'listing';
}

function toBlob(c: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('Gagal membuat gambar'))), 'image/jpeg', 0.92),
  );
}

export function renderToBlob(photo: Photo, index: number, total: number, listing: Listing, settings: Settings): Promise<Blob> {
  const { w, h } = SIZES[settings.size];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  renderSlide(c.getContext('2d')!, photo.full, {
    W: w,
    H: h,
    size: settings.size,
    index,
    total,
    listing,
    settings,
    fx: photo.fx,
    fy: photo.fy,
    room: photo.room,
  });
  return toBlob(c);
}

export function closingToBlob(cover: Photo | undefined, listing: Listing, settings: Settings): Promise<Blob> {
  const { w, h } = SIZES[settings.size];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  renderClosing(c.getContext('2d')!, cover?.preview ?? placeholderPhoto(), { W: w, H: h, size: settings.size, listing, settings });
  return toBlob(c);
}

export function fileName(listing: Listing, index: number) {
  return `${slug(listing)}-${String(index + 1).padStart(2, '0')}.jpg`;
}

/** Jumlah slide total (foto + slide penutup bila aktif). */
export const slideCount = (photos: Photo[], settings: Settings) => photos.length + (settings.closing && photos.length ? 1 : 0);

export async function renderAll(photos: Photo[], listing: Listing, settings: Settings): Promise<File[]> {
  const files: File[] = [];
  const total = slideCount(photos, settings);
  for (let i = 0; i < photos.length; i++) {
    const blob = await renderToBlob(photos[i], i, total, listing, settings);
    files.push(new File([blob], fileName(listing, i), { type: 'image/jpeg' }));
  }
  if (settings.closing && photos.length) {
    const blob = await closingToBlob(photos[0], listing, settings);
    files.push(new File([blob], fileName(listing, photos.length), { type: 'image/jpeg' }));
  }
  return files;
}

export async function zipFiles(files: File[]): Promise<Blob> {
  const zip = new JSZip();
  files.forEach((f) => zip.file(f.name, f));
  return zip.generateAsync({ type: 'blob' });
}

export function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function canShareFiles() {
  try {
    const probe = new File([new Blob()], 'a.jpg', { type: 'image/jpeg' });
    return !!navigator.canShare?.({ files: [probe] });
  } catch {
    return false;
  }
}
