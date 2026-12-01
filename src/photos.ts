import JSZip from 'jszip';
import { renderSlide, SIZES } from './render';
import type { Listing, Photo, Settings } from './types';

const PREVIEW_MAX = 1400;

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export async function loadPhoto(file: File): Promise<Photo> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  try {
    await img.decode();
  } catch {
    URL.revokeObjectURL(url);
    throw new Error(`"${file.name}" tidak bisa dibuka. Gunakan JPG, PNG, atau WEBP.`);
  }
  const k = Math.min(1, PREVIEW_MAX / Math.max(img.naturalWidth, img.naturalHeight));
  const preview = document.createElement('canvas');
  preview.width = Math.round(img.naturalWidth * k);
  preview.height = Math.round(img.naturalHeight * k);
  const ctx = preview.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, preview.width, preview.height);
  return { id: uid(), name: file.name, full: img, preview, url, fx: 0.5, fy: 0.5 };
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

export function renderToBlob(
  photo: Photo,
  index: number,
  total: number,
  listing: Listing,
  settings: Settings,
): Promise<Blob> {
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
  });
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('Gagal membuat gambar'))), 'image/jpeg', 0.92),
  );
}

export function fileName(listing: Listing, index: number) {
  return `${slug(listing)}-${String(index + 1).padStart(2, '0')}.jpg`;
}

export async function renderAll(photos: Photo[], listing: Listing, settings: Settings): Promise<File[]> {
  const files: File[] = [];
  for (let i = 0; i < photos.length; i++) {
    const blob = await renderToBlob(photos[i], i, photos.length, listing, settings);
    files.push(new File([blob], fileName(listing, i), { type: 'image/jpeg' }));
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
