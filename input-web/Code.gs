/**
 * Penghubung formulir input dengan Google Sheets portofolio.
 * Tempel di: spreadsheet > Ekstensi > Apps Script (berkas Code.gs).
 * Buat juga berkas HTML bernama "Form" berisi Form.html.
 *
 * Deploy > Deployment baru > Aplikasi web
 *   Jalankan sebagai : Saya
 *   Yang memiliki akses : Hanya saya   <- JANGAN "Siapa saja"
 *
 * Tombol Publikasikan (opsional): Setelan proyek > Properti skrip
 *   GITHUB_REPO  = usernameanda/nama-repo
 *   GITHUB_TOKEN = fine-grained token, hanya repo ini, izin Actions: Read and write
 */
const TABS = {
  artikel: ['judul', 'tanggal', 'kategori', 'ringkasan', 'gambar', 'isi', 'tampil'],
  galeri: ['judul', 'kategori', 'deskripsi', 'tahun', 'url_gambar', 'tampil'],
  proyek: ['judul', 'deskripsi', 'teknologi', 'url_demo', 'url_repo', 'url_gambar', 'tampil'],
  siswa: ['judul', 'nama_inisial', 'kelas', 'proyek', 'url_gambar', 'tampil'],
  video: ['judul', 'deskripsi', 'url_youtube', 'tampil'],
};
const FOLDER = 'Gambar Portofolio';

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Form')
    .setTitle('Input Portofolio')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function sheet_(name) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sheet) throw new Error('Tab "' + name + '" tidak ditemukan di spreadsheet.');
  return sheet;
}

function header_(sheet) {
  return sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0]
    .map(function (h) { return h.trim().toLowerCase(); });
}

/** Teks yang diawali "=" tidak boleh dijalankan sebagai rumus. */
function aman_(value) {
  const text = String(value == null ? '' : value).trim();
  return text.charAt(0) === '=' ? "'" + text : text;
}

function tulis_(sheet, row, col, values) {
  sheet.getRange(row, col, 1, values.length).setNumberFormat('@').setValues([values.map(aman_)]);
}

function denganKunci_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function tambahData(tab, data) {
  if (!TABS[tab]) throw new Error('Jenis data tidak dikenal.');
  if (!String(data.judul || '').trim()) throw new Error('Judul wajib diisi.');
  return denganKunci_(function () {
    const sheet = sheet_(tab);
    const header = header_(sheet);
    const kurang = TABS[tab].filter(function (k) { return header.indexOf(k) < 0; });
    if (kurang.length) throw new Error('Kolom hilang di tab ' + tab + ': ' + kurang.join(', '));
    const row = header.map(function (k) { return data[k] || ''; });
    tulis_(sheet, sheet.getLastRow() + 1, 1, row);
    return 'Tersimpan di tab ' + tab + '.';
  });
}

function daftarData(tab) {
  if (!TABS[tab]) throw new Error('Jenis data tidak dikenal.');
  const sheet = sheet_(tab);
  const header = header_(sheet);
  const values = sheet.getDataRange().getDisplayValues();
  const hasil = [];
  for (let i = values.length - 1; i >= 1 && hasil.length < 30; i--) {
    const judul = values[i][header.indexOf('judul')];
    if (judul) hasil.push({ baris: i + 1, judul: judul, tampil: values[i][header.indexOf('tampil')].toLowerCase() === 'ya' });
  }
  return hasil;
}

function ubahTampil(tab, baris, judul, tampil) {
  if (!TABS[tab]) throw new Error('Jenis data tidak dikenal.');
  return denganKunci_(function () {
    const sheet = sheet_(tab);
    const header = header_(sheet);
    const sekarang = sheet.getRange(baris, header.indexOf('judul') + 1).getDisplayValue();
    if (baris < 2 || sekarang !== judul) throw new Error('Data sudah berubah. Muat ulang daftar.');
    tulis_(sheet, baris, header.indexOf('tampil') + 1, [tampil ? 'ya' : 'tidak']);
    return tampil ? 'Ditampilkan.' : 'Disembunyikan.';
  });
}

function bacaProfil() {
  const hasil = {};
  sheet_('profil').getDataRange().getDisplayValues().slice(1).forEach(function (r) {
    if (r[0]) hasil[r[0].trim().toLowerCase()] = r[1];
  });
  return hasil;
}

function simpanProfil(data) {
  return denganKunci_(function () {
    const sheet = sheet_('profil');
    const keys = sheet.getDataRange().getDisplayValues().map(function (r) { return r[0].trim().toLowerCase(); });
    Object.keys(data).forEach(function (key) {
      let i = keys.indexOf(key);
      if (i < 0) {
        if (!data[key]) return;
        i = sheet.getLastRow();
        tulis_(sheet, i + 1, 1, [key]);
        keys[i] = key;
      }
      tulis_(sheet, i + 1, 2, [data[key]]);
    });
    return 'Profil tersimpan.';
  });
}

function unggahGambar(nama, base64) {
  const folders = DriveApp.getFoldersByName(FOLDER);
  const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(FOLDER);
  const blob = Utilities.newBlob(Utilities.base64Decode(base64), 'image/jpeg', nama);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://drive.google.com/file/d/' + file.getId() + '/view';
}

function publikasikan() {
  const props = PropertiesService.getScriptProperties();
  const repo = props.getProperty('GITHUB_REPO');
  const token = props.getProperty('GITHUB_TOKEN');
  if (!repo || !token) throw new Error('GITHUB_REPO dan GITHUB_TOKEN belum diisi di Properti skrip. Situs tetap diperbarui otomatis tiap 6 jam.');
  const res = UrlFetchApp.fetch('https://api.github.com/repos/' + repo + '/actions/workflows/pages.yml/dispatches', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' },
    payload: JSON.stringify({ ref: 'main' }),
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() >= 300) throw new Error('GitHub menolak (' + res.getResponseCode() + '). Periksa nama repo dan izin token.');
  return 'Situs sedang dibangun ulang. Tunggu beberapa menit.';
}
