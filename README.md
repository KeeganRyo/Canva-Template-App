# Listing Studio

Web app untuk membuat postingan listing **apartemen** dengan desain seragam.
Agen cukup mengisi data unit dan upload foto. App otomatis:

- menjadikan **foto pertama sebagai cover** berisi status (Dijual/Disewakan), nama apartemen, lokasi, tipe unit, furnished, view, harga, dan spesifikasi (luas, KT, KM, lantai);
- menambahkan **watermark `@live_property`** di setiap foto;
- meng-export semua foto (JPG 1080px) dalam satu **.zip**, atau langsung **Bagikan** ke Instagram/WhatsApp dari HP.

Semua proses berjalan di browser: tanpa server, tanpa login, dan foto tidak di-upload ke mana pun.

## Fitur

| Fitur | Keterangan |
| --- | --- |
| 12 template | **Signature** (teks putih langsung di atas foto: APARTMENT / NAMA / IDR …), **Prestige** (simetris, label diapit garis emas), **Hairline** (bingkai garis tipis ala galeri), **Noir** (panel hitam + emas), **Cartouche** (kotak gelap berbingkai emas ganda), **Ivory** (foto lengkung di atas kertas krem), **Atelier** (panel samping + daftar spek), **Serenade** (judul huruf sambung), **Elegan** (gelap + emas), **Minimal** (panel putih), **Bold** (promo, label harga kuning), **Majalah** (foto berbingkai, kertas krem) |
| 10 pasangan font | Signature (Libre Baskerville + Jost), Couture (Bodoni Moda + Jost), Royal (Cinzel + Jost), Script (Great Vibes + Jost), Klasik, Mewah, Modern, Tegas, Editorial, Ramah. Bisa juga “Ikut template” |
| Watermark | Gaya **kapital kecil berjarak** (seperti tulisan lokasi) atau normal; ukuran kecil/sedang/besar; 9 posisi: kiri/tengah/kanan atas, kiri/tengah/kanan bawah, otomatis, tengah besar, pola berulang. Posisi yang menabrak teks template otomatis dipindah ke posisi aman |
| Font watermark | Ikut template, atau pilih: Jost, Montserrat, Inter, Cinzel, Italiana, Baskerville Italic, Cormorant Italic, Great Vibes, Pinyon Script |
| Daftar apartemen | Nama + lokasi tersimpan otomatis saat download/bagikan/salin caption; ketik di kolom Nama → pilih dari dropdown, lokasi langsung terisi |
| Tempel catatan | Tempel catatan mentah (WhatsApp/Notes) → nama, lantai, tipe unit, luas, harga, mata uang, periode, Excl. VAT, info tambahan terisi otomatis; baris internal masuk **Catatan pribadi** |
| Beberapa tipe unit | Mis. 2BR 127 m² & 3BR 169 m²: cover menampilkan "2BR & 3BR · 127–169 m² · From USD 1,850 / month", caption satu baris per tipe |
| Info tambahan & catatan pribadi | Info tambahan tampil sebagai ▪️ di caption; catatan pribadi tidak pernah ikut ke gambar/caption |
| Caption Instagram | Tab **Posting**: caption otomatis format @live_property (FOR SALE / NAMA / Location / ▪️ spek / ▪️ fasilitas / kontak / hashtag), English atau Indonesia, harga opsional, bisa diedit, tombol **Salin** |
| Slide penutup | Slide terakhir otomatis: ajakan, nama agen, nomor WhatsApp, QR code ke chat WA (gaya mengikuti template) |
| Label ruangan | Per foto (selain cover): Living Room, Master Bedroom, dll. atau ketik sendiri |
| Perbaiki foto | Tombol ✨ per foto atau untuk semua foto: mencerahkan, meratakan kontras, menghangatkan warna |
| Pasang di HP & offline | Bisa dipasang ke layar utama (tombol **Pasang app**) dan tetap jalan tanpa internet setelah dibuka sekali |
| Ukuran | 3:4 (feed, 1080×1440), 4:5 (feed, 1080×1350), 1:1 (1080×1080), 9:16 (story, 1080×1920, dengan jarak aman dari UI Instagram) |
| Preview menempel di atas | Di HP, preview selalu terlihat saat mengisi form. Saat mengetik, preview otomatis mengecil |
| Urutan & posisi foto | Pilih foto di strip, geser kiri/kanan, “Jadikan cover”, atau “Atur posisi” lalu geser fotonya |
| Harga otomatis | Mata uang **IDR** atau **USD**. `13500000000` → **IDR 13,500,000,000** / **Rp 13,5 M**; `850k` → **USD 850,000** / **$850K**. Periode sewa: / month, per month, / mo, / year, per year, / yr, / week, / night, / bulan, / tahun. Sebelumnya: plus `/ bulan` atau `/ tahun` untuk sewa |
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

- **Template**: [`src/render/templates.ts`](src/render/templates.ts). Satu objek per template (warna ada di bagian atas tiap fungsi `render`). Template baru cukup ditambahkan ke `TEMPLATES` dan `TEMPLATE_LIST`.
- **Font**: [`src/render/fonts.ts`](src/render/fonts.ts). Tambah pasangan font baru di `FONTS`, lalu import file `@fontsource` dan daftarkan di `loadAllFonts`.
- **Data yang tampil** (format harga, label spesifikasi): [`src/render/model.ts`](src/render/model.ts).

Semua ukuran desain ditulis untuk lebar 1080px, jadi preview dan hasil export selalu sama persis.

## Struktur

```
src/
  App.tsx             UI: preview, strip foto, tab Data/Desain, tombol export
  photos.ts           memuat foto, export JPG/ZIP (+ slide penutup), share
  buildings.ts        daftar apartemen yang pernah dipakai (saran kolom Nama)
  caption.ts          pembuat caption Instagram
  parseNotes.ts       membaca catatan mentah agen → kolom listing
  contact.ts          format nomor & link WhatsApp
  enhance.ts          perbaikan foto otomatis
  pwa.tsx             tombol pasang app + service worker (offline)
  types.ts            tipe data & nilai default
  styles.css          tampilan app
  render/
    index.ts          renderSlide(): memilih template + font, ukuran & area aman
    templates.ts      daftar template + Signature, Elegan, Minimal, Bold, Majalah
    elegant.ts        template elegan: Prestige, Hairline, Noir
    elegant2.ts       template elegan: Cartouche, Ivory, Atelier, Serenade
    fonts.ts          6 pasangan font
    closing.ts        slide penutup (kontak + QR code)
    model.ts          merapikan data listing (harga, spesifikasi, tag)
    draw.ts           helper menggambar (teks, foto, watermark, baris spesifikasi)
```
