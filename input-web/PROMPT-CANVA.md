# Prompt untuk Canva Code

Salin semua isi blok di bawah ke Canva Code.

```text
Buatkan aplikasi web "Input Portofolio" dalam SATU berkas HTML (CSS dan JavaScript di dalamnya, tanpa framework, tanpa CDN). Bahasa Indonesia, nyaman dipakai di HP.

FUNGSI
Aplikasi ini mengisi Google Sheets lewat Google Apps Script. Berkas HTML akan ditempel ke Apps Script, jadi kirim dan ambil data HANYA dengan google.script.run (pakai withSuccessHandler dan withFailureHandler). Jangan pakai fetch, localStorage, atau Canva Sheets. Jika google.script.run tidak tersedia (pratinjau), tampilkan data contoh dan tulis jelas bahwa data tidak tersimpan.

MENU DAN KOLOM (nama kolom harus persis)
1. Galeri (galeri): judul, kategori, deskripsi, tahun, url_gambar
2. Proyek (proyek): judul, deskripsi, teknologi, url_demo, url_repo, url_gambar
3. Karya siswa (siswa): judul, nama_inisial, kelas, proyek, url_gambar
4. Video (video): judul, deskripsi, url_youtube
5. Artikel (artikel): judul, tanggal (format YYYY-MM-DD), kategori, ringkasan, gambar, isi (area teks besar, mendukung Markdown)
6. Profil: nama, peran, bio, foto, keahlian, email, whatsapp, instagram, youtube, github, cv, judul_situs, tagline, deskripsi
Menu 1-5 punya centang "Tampilkan di situs" yang dikirim sebagai tampil = "ya" atau "tidak". judul wajib diisi.

FUNGSI SERVER YANG SUDAH ADA (jangan diubah namanya)
- tambahData(tab, objekData) menyimpan satu baris, mengembalikan teks pesan
- daftarData(tab) mengembalikan [{baris, judul, tampil(boolean)}]
- ubahTampil(tab, baris, judul, tampilBaru) menampilkan atau menyembunyikan
- bacaProfil() mengembalikan objek kunci:nilai
- simpanProfil(objekData) menyimpan profil
- unggahGambar(namaFile, base64TanpaAwalan) mengembalikan link gambar
- publikasikan() membangun ulang situs

PERILAKU
- Kolom gambar: bisa unggah foto (perkecil ke maksimal 1600 px, JPEG, dengan canvas) atau tempel link.
- Form Profil diisi dulu dengan bacaProfil(); tombol Simpan nonaktif sampai data termuat.
- Tombol nonaktif selama proses, tampilkan notifikasi berhasil atau pesan error yang jelas.
- Di bawah form ada daftar data terakhir dengan tombol Tampilkan/Sembunyikan.
- Tombol "Publikasikan sekarang" memanggil publikasikan().
- Tampilkan data dari server dengan textContent, bukan innerHTML.

TAMPILAN
Tema ungu-nila senada portofolio (#4f46e5 ke #9333ea), mendukung mode gelap dan terang, sudut membulat, tombol minimal 44 px. Animasi halus saat ganti menu dan saat notifikasi muncul, matikan bila pengguna memilih kurangi gerakan.
```

Setelah jadi, salin kodenya ke berkas `Form` di Apps Script menggantikan isi lama.
Jika Canva tidak mengizinkan menyalin kode, pakai `Form.html` bawaan yang sudah siap.
