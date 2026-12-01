# Listing Studio

Web app untuk membuat postingan listing properti dengan desain yang seragam.
Agen cukup mengisi data listing dan upload foto. App otomatis:

- menjadikan **foto pertama sebagai cover** berisi badge *Dijual/Disewakan*, lokasi, judul, dan spesifikasi (LT, LB, KT, KM);
- menambahkan **watermark `@live_property`** di setiap foto;
- meng-export semua foto (JPG 1080px) dalam satu file **.zip**, atau langsung **Bagikan** ke Instagram/WhatsApp dari HP.

Semua proses berjalan di browser: tidak ada server, tidak perlu login, dan foto tidak di-upload ke mana pun.

## Fitur

| Fitur | Keterangan |
| --- | --- |
| Ukuran | 4:5 (feed/carousel, 1080×1350), 1:1 (1080×1080), 9:16 (story/reels, 1080×1920, teks diberi jarak aman dari UI Instagram) |
| Urutan foto | Geser kiri/kanan atau langsung pilih “Jadikan cover” |
| Atur posisi | Tekan “Atur posisi”, lalu geser foto untuk memilih bagian yang tampil |
| Watermark | Teks bisa diganti, posisi di pojok atau di tengah |
| Tersimpan otomatis | Data form & pengaturan diingat di browser |

## Menjalankan di komputer

Butuh Node.js 20 atau versi yang lebih baru.

```bash
npm install
npm run dev
```

Buka http://localhost:5173.

## Deploy (GitHub Pages)

Workflow `.github/workflows/deploy.yml` otomatis build & deploy setiap ada push ke `main`.
Aktifkan sekali saja: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
App akan tersedia di `https://<username>.github.io/canva-template-app/`.

## Mengubah desain template

Semua desain ada di [`src/render.ts`](src/render.ts):

- warna: `GOLD`, `INK`
- font: `SERIF` (judul) dan `SANS` (teks lain). Font dimuat di `src/main.tsx` lewat `@fontsource`
- layout cover: fungsi `drawCover`
- watermark: fungsi `drawWatermark`

Semua ukuran ditulis untuk lebar 1080px, jadi preview dan hasil export selalu sama persis.

## Struktur

```
src/
  App.tsx      UI: form, daftar foto, tombol export
  render.ts    template: menggambar cover, teks & watermark ke canvas
  photos.ts    memuat foto, export JPG/ZIP, share
  types.ts     tipe data & nilai default
  styles.css   tampilan app
```
