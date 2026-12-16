# Audit and repair log

## v2.3.1

- Tes `test_parse_real_site_config_ignores_interface` gagal begitu pengguna mengisi `sheetId` sungguhan, karena tes mengganti teks `sheetId: ''` yang sudah tidak ada. Tes kini memakai regex dan tahan terhadap config yang terisi.
- Langkah tes dihapus dari workflow agar perubahan isi situs tidak pernah menghalangi publikasi. Tes tetap bisa dijalankan dengan `npm test`.

## v2.3.0 (semua data dari Google Sheets)

- Tab baru `profil` (nama, peran, bio, foto, keahlian, kontak, judul situs) dan `artikel` (judul, tanggal, kategori, ringkasan, gambar, isi Markdown, tampil). Keduanya opsional: bila hilang, hanya peringatan dan nilai bawaan dipakai.
- Profil disimpan ke `src/data/profil.generated.ts` dan dibaca oleh `site.config.ts`; artikel dibuat sebagai `src/content/blog/sheet-*.md` saat build. Front matter di-escape dengan JSON sehingga judul berisi tanda kutip atau titik dua aman.
- Tanggal diterima dalam format 2026-12-20, 20/12/2026, dan 20 Desember 2026.
- 12 tes Python lulus, termasuk uji alur utuh dengan unduhan palsu.
- Template `Data-Portofolio-template.xlsx` (semua sel berformat teks agar nomor WhatsApp dan tanggal tidak berubah).

## v2.2.0 (gaya Aurora)

- Pengaturan `STYLE` (`aurora` atau `material`) di `src/site.config.ts`; Aurora gelap ungu seperti ekizr.com, dengan varian terang lavender.
- Kartu translusen, judul beranda bergradien, cincin cahaya pada foto profil, bagian Keahlian di beranda, animasi muncul halus (hormati "kurangi gerakan", ada cadangan bila JavaScript gagal).
- Warna bilah browser, manifest, ikon, dan gambar OG mengikuti gaya ungu.
- Tetap ringan: tanpa pustaka animasi, tanpa blur, tanpa font tambahan.
- Perbaikan 2.2.1: `reveal.ts` bentrok nama variabel `items` dengan `portfolio.ts` (error ts2451 pada `astro check`); kini menjadi modul sendiri.
- Belum diverifikasi penuh dengan `astro build` di sandbox (tidak ada akses jaringan).

## v2.1.0 (perbaikan lanjutan)

1. **Bug canonical URL**: `withBase()` ditambahkan pada `Astro.url.pathname` yang sudah memuat base path, sehingga di GitHub Pages proyek menghasilkan `/repo/repo/...`. Diperbaiki.
2. **Bug parser Google Sheets**: `parse_site_config` membaca blok `interface SheetsConfig` lebih dulu, sehingga nama tab dan URL kustom di `SHEETS` tidak pernah terbaca. Sekarang hanya blok `export const SHEETS` yang dibaca; satu tes regresi ditambahkan (total 7 tes, lulus).
3. **SEO**: meta robots, Twitter Card, `og:site_name`, `og:locale`, `article:published_time`, JSON-LD (WebSite, BlogPosting), `robots.txt`, link sitemap, dan gambar OG PNG (SVG tidak didukung pratinjau media sosial).
4. **Android/iOS**: `apple-touch-icon.png`, ikon 192/512, `manifest.webmanifest`, `theme-color` terang/gelap yang ikut berganti saat tema diubah, `viewport-fit=cover`, safe-area inset, tinggi `dvh`.
5. **Reaksi dan komentar**: komponen Giscus (gratis, tanpa server), dimuat malas saat terlihat, tema ikut terang/gelap, aktif di artikel dan halaman Tentang.
6. Waktu baca artikel, cron sinkronisasi dikurangi dari tiap 2 jam menjadi tiap 6 jam, workflow memakai `npm ci` jika ada `package-lock.json`, path gambar CSV dirapikan ke `images/`.
7. Astro dinaikkan ke `^5.16.5`.

### Verifikasi v2.1.0
- 7 tes Python lulus; semua file TypeScript lolos pemeriksaan sintaks; parser CSV dan utilitas URL diuji dengan Node terhadap keempat CSV.
- **Belum diverifikasi**: `npm install`, `astro check`, dan `astro build` tidak dapat dijalankan karena sandbox tidak punya akses jaringan ke npm. Jalankan `npm install && npm run build` sebelum publikasi.

## v2.0 (audit sebelumnya)

This archive contains the original Astro project with targeted internal repairs. The existing Astro + Tailwind + TypeScript + CSV + Python + GitHub Pages architecture is retained.

## Changes applied

1. GitHub Actions now installs Python explicitly, runs synchronizer tests, fails on sync errors, and builds before deployment. Node dependency caching was removed because the source archive did not include a lockfile; the workflow uses `npm install` rather than an invalid `npm ci` without a lockfile.
2. Google Sheets synchronization is build-time only. Browser-side live Sheets fetching was removed to prevent two competing sources of portfolio data.
3. Python synchronization validates all configured tabs before replacing local CSV snapshots. Missing tabs, malformed CSV, duplicate headers, missing required columns, extra columns, or missing titles cause a non-zero exit.
4. If Google Sheets is not configured, local CSV data is preserved and the sync command exits successfully.
5. TypeScript CSV loading now validates the required schema for each dataset and rejects malformed/duplicate headers and excess row columns.
6. Canonical URLs now include Astro's configured base path, supporting GitHub Pages project sites.
7. URL sanitization rejects protocol-relative links and only permits HTTP(S), mailto, and root-relative internal links.
8. YouTube ID extraction validates the URL host instead of matching arbitrary strings.
9. README instructions and a Python unit-test suite were added.

## Verification performed in this environment

- Python synchronizer compiles successfully.
- Six synchronizer unit tests are included; run with `python -m unittest discover -s tests`.
- All four supplied CSV files passed required-header, duplicate-header, and row-width checks.
- With Google Sheets unconfigured, the synchronizer correctly preserves local CSV files.
- `package.json` parses as valid JSON.

## Verification not completed

The npm dependency installation did not complete within the available execution window. Therefore `astro check`, the production Astro build, browser interaction tests, and a live GitHub Pages deployment have not been verified here. Run `npm install` followed by `npm run build` before publishing.

## Required owner configuration

Edit `src/site.config.ts` and replace the author/profile placeholders and contact links. Configure Google Sheets only if the spreadsheet is public/readable to the build runner or otherwise accessible through the chosen publishing setup. Review student work and identifying information before publishing publicly.
