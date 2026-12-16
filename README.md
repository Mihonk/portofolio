# Portofolio Astro

Website portofolio statis menggunakan Astro 5, Tailwind CSS v4, TypeScript, Markdown, CSV, dan GitHub Pages.

## Persyaratan

- Node.js 22.x
- npm 10 atau lebih baru
- Python 3.10 atau lebih baru (hanya untuk sinkronisasi Google Sheets)

## Menjalankan secara lokal

```bash
npm ci
npm run dev
```

Pemeriksaan tipe dan build produksi:

```bash
npm run build
npm run preview
```

## Konfigurasi situs

Edit `src/site.config.ts` untuk mengatur:

- Judul, tagline, dan deskripsi situs.
- Profil pemilik dan tautan kontak.
- Navigasi.
- ID spreadsheet dan nama tab Google Sheets.

Ganti seluruh placeholder profil sebelum publikasi. Jangan memasukkan kata sandi, token privat, atau kredensial ke file konfigurasi publik.

## Data portofolio

Data statis berada di `src/data/`:

- `galeri.csv`
- `proyek.csv`
- `siswa.csv`
- `video.csv`

Header wajib divalidasi saat build. Nilai kolom `tampil` harus `ya` agar baris ditampilkan. CSV lokal adalah sumber data yang dipakai Astro saat build.

## Google Sheets

Google Sheets bersifat opsional. Isi `SHEETS.sheetId` di `src/site.config.ts`, atau atur GitHub Actions secret bernama `SHEETS_ID`. Spreadsheet harus dapat dibaca oleh proses sinkronisasi.

Skrip `scripts/sync_sheets.py` mengambil dan memvalidasi keempat tab terlebih dahulu. Jika salah satu tab gagal, proses mengembalikan status gagal dan tidak memulai penggantian CSV. Jika Sheets tidak dikonfigurasi, CSV lokal dipertahankan.

Sinkronisasi dilakukan saat build, bukan dari browser pengunjung. Dengan demikian halaman yang dipublikasikan menggunakan satu snapshot data yang konsisten.

Untuk menjalankan sinkronisasi manual:

```bash
npm run sync
```

## GitHub Pages

Workflow `.github/workflows/pages.yml` menjalankan `npm ci`, sinkronisasi data, pemeriksaan tipe, build, lalu deployment. Pastikan repository memakai branch `main` dan GitHub Pages menggunakan **GitHub Actions** sebagai build and deployment source.

`SITE_URL` dan `BASE_PATH` disediakan oleh workflow GitHub Pages. Untuk pengujian lokal, nilai default `https://example.com` dan `/` digunakan. Jangan gunakan nilai default tersebut sebagai identitas domain produksi; workflow Pages akan mengisi URL deployment secara otomatis.

## Semua data dari Google Sheets (tanpa mengedit GitHub)

Seluruh isi situs bisa diatur dari satu Google Sheets: tab `profil` (nama, bio, foto, kontak, judul situs), `artikel` (tulis artikel langsung di sel), `galeri`, `proyek`, `siswa`, dan `video`. Template siap pakai: `Data-Portofolio-template.xlsx` (buka di Google Drive, lalu **Buka dengan Google Spreadsheet**).

1. Bagikan sheet: **Bagikan → Siapa saja yang memiliki link → Pelihat**.
2. Salin ID sheet dari alamatnya: `docs.google.com/spreadsheets/d/`**ID_INI**`/edit`.
3. Sekali saja, di `src/site.config.ts` isi `sheetId: 'ID_INI'`.
4. Situs memperbarui diri tiap 6 jam. Untuk langsung: **Actions → Build and deploy Astro site → Run workflow**.

Aturan: tab `galeri`, `proyek`, `siswa`, `video` wajib ada. Tab `profil` dan `artikel` opsional; bila tidak ada, isi bawaan dipakai. Artikel dari sheet dibuat sebagai berkas `sheet-*.md` saat build; artikel manual di `src/content/blog` tetap aman.

## Gaya tampilan

Di `src/site.config.ts` ada satu pengaturan `STYLE`:

- `'aurora'`: gelap ungu (latar `#030014`) dengan kartu translusen, judul bergradien, dan animasi muncul halus saat digulir. Tersedia juga mode terang lavender lewat tombol tema. Ini bawaan.
- `'material'`: hijau Material yang sederhana.

Ganti satu kata itu, simpan, dan situs terbangun ulang. Semua animasi mati otomatis bagi pengunjung yang mengaktifkan "kurangi gerakan" di ponselnya.

## Reaksi dan komentar (Giscus, gratis)

Fitur ini memakai [Giscus](https://giscus.app): komentar dan reaksi emoji disimpan di GitHub Discussions repository Anda, tanpa server dan tanpa biaya. Pengunjung perlu akun GitHub (gratis) untuk berkomentar atau bereaksi.

1. Pastikan repository berstatus publik, lalu aktifkan **Settings → General → Features → Discussions**.
2. Buat kategori diskusi bernama `Komentar` (tipe *Announcements* agar hanya Anda yang bisa membuat topik baru).
3. Pasang aplikasi Giscus di repository: https://github.com/apps/giscus
4. Buka https://giscus.app, isi nama repository dan kategori, lalu salin nilai `data-repo-id` dan `data-category-id`.
5. Isi blok `COMMENTS` di `src/site.config.ts` (`repo`, `repoId`, `categoryId`).

Jika `COMMENTS` dibiarkan kosong, bagian komentar tidak tampil di situs publik. Komentar muncul di setiap artikel dan di halaman Tentang (buku tamu).

## SEO

- Canonical, Open Graph, Twitter Card, JSON-LD, sitemap (`sitemap-index.xml`), RSS, `robots.txt`, dan manifest sudah dibuat otomatis.
- Idealnya beri nama repository `username.github.io` agar situs berada di akar domain. Pada situs proyek (`username.github.io/nama-repo/`), `robots.txt` tidak dibaca mesin pencari karena tidak berada di akar domain; daftarkan situs dan kirim sitemap lewat Google Search Console.
- Ganti `images/og-default.png` dengan gambar 1200×630 milik Anda untuk pratinjau media sosial.

## Catatan versi

Proyek memakai Astro 5.x. Setelah `npm run build` berhasil di mesin Anda, peningkatan ke versi mayor Astro berikutnya sebaiknya dilakukan terpisah mengikuti panduan upgrade resmi. Jalankan `npm install` sekali secara lokal lalu commit `package-lock.json` agar build di GitHub konsisten.

## Pengujian

```bash
npm run build
python -m unittest discover -s tests
python -m py_compile scripts/sync_sheets.py
python scripts/sync_sheets.py
```

Build harus berhasil sebelum deployment. Jika Google Sheets tidak dikonfigurasi, perintah sync akan mempertahankan CSV lokal dan keluar dengan status sukses.

## Struktur utama

- `src/components/` — komponen antarmuka Astro.
- `src/content/blog/` — artikel Markdown.
- `src/data/` — snapshot data CSV.
- `src/layouts/` — layout halaman.
- `src/pages/` — halaman dan endpoint RSS.
- `src/scripts/` — interaksi browser (filter, lightbox, video lazy embed).
- `src/utils/` — parser CSV dan utilitas URL.
- `scripts/` — sinkronisasi data build-time.
- `.github/workflows/` — CI/CD GitHub Pages.

## Input data lewat formulir web

Folder `input-web/` berisi `Code.gs` dan `Form.html` (formulir siap pakai) serta `PROMPT-CANVA.md`.

1. Buka spreadsheet, pilih **Ekstensi → Apps Script**.
2. Tempel `Code.gs`. Buat berkas HTML bernama `Form`, tempel `Form.html`.
3. **Deploy → Deployment baru → Aplikasi web**: jalankan sebagai **Saya**, akses **Hanya saya**.
4. Buka URL yang diberikan, lalu tambahkan ke layar utama HP.
5. Opsional, untuk tombol Publikasikan: isi properti skrip `GITHUB_REPO` dan `GITHUB_TOKEN` (lihat komentar di `Code.gs`).

Jangan menyimpan data rahasia di spreadsheet ini karena dibagikan sebagai "siapa saja yang memiliki link".
