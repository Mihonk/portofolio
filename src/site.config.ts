import { PROFIL } from './data/profil.generated';

export interface NavItem {
  title: string;
  url: string;
  also?: string;
}

export interface AuthorConfig {
  name: string;
  role: string;
  bio: string;
  avatar: string;
  skills: string[];
  email: string;
  whatsapp: string; // nomor berawalan kode negara tanpa +, contoh: 6281234567890
  instagram: string; // username tanpa @
  youtube: string; // alamat lengkap kanal
  github: string; // username GitHub
  cvUrl: string; // alamat unduhan CV (opsional)
}

export interface SheetsConfig {
  sheetId: string;
  tabs: {
    galeri: string;
    proyek: string;
    siswa: string;
    video: string;
  };
  urls: {
    galeri: string;
    proyek: string;
    siswa: string;
    video: string;
  };
}

// Gaya tampilan: 'aurora' (gelap ungu seperti ekizr.com, ada mode terang lavender)
// atau 'material' (hijau Material yang sederhana). Ganti satu kata ini lalu simpan.
const pick = (key: string, fallback: string): string => (PROFIL[key] ?? '').trim() || fallback;
const pickList = (key: string, fallback: string[]): string[] => {
  const list = (PROFIL[key] ?? '').split(',').map((item) => item.trim()).filter(Boolean);
  return list.length > 0 ? list : fallback;
};

export const STYLE: 'aurora' | 'material' = 'aurora';

export const SITE = {
  title: pick('judul_situs', 'Portofolio'),
  tagline: pick('tagline', 'Karya desain, proyek web, dan karya peserta didik.'),
  description: pick('deskripsi', 'Portofolio berisi galeri karya, proyek situs, karya peserta didik, dan video.'),
  lang: 'id',
};

// Nilai di bawah adalah cadangan. Jika tab `profil` di Google Sheets diisi, nilai dari sheet yang dipakai.
export const AUTHOR: AuthorConfig = {
  name: pick('nama', 'Nama Anda'),
  role: pick('peran', 'Guru dan kreator digital'),
  bio: pick('bio', 'Tulis perkenalan singkat tentang diri Anda di sini: apa yang Anda ajarkan, kerjakan, dan sukai.'),
  avatar: pick('foto', 'images/avatar.svg'),
  skills: pickList('keahlian', ['Desain grafis', 'Pengembangan web', 'Produksi video', 'Mengajar']),
  email: pick('email', ''),
  whatsapp: pick('whatsapp', ''),
  instagram: pick('instagram', ''),
  youtube: pick('youtube', ''),
  github: pick('github', ''),
  cvUrl: pick('cv', ''),
};

// Reaksi dan komentar memakai Giscus (gratis, berbasis GitHub Discussions, tanpa server).
// Cara mengisi: lihat README bagian "Reaksi dan komentar". Jika kosong, bagian ini tidak tampil.
export const COMMENTS = {
  repo: '', // contoh: 'usernameanda/portofolio-astro'
  repoId: '',
  category: 'Komentar',
  categoryId: '',
  reactions: true,
  lang: 'id',
};

export const NAV_ITEMS: NavItem[] = [
  { title: 'Beranda', url: '/' },
  { title: 'Galeri', url: '/galeri/' },
  { title: 'Proyek', url: '/proyek/' },
  { title: 'Karya siswa', url: '/karya-siswa/' },
  { title: 'Video', url: '/video/' },
  { title: 'Blog', url: '/blog/', also: '/artikel/' },
  { title: 'Tentang', url: '/tentang/' },
];

// Integrasi Google Sheets berjalan saat proses build melalui scripts/sync_sheets.py.
// Isi sheetId dan nama tabs, atau isi urls dengan endpoint CSV Google Sheets HTTPS.
// Spreadsheet harus dapat dibaca oleh runner GitHub Actions. CSV lokal tetap menjadi
// snapshot build dan dipakai jika integrasi Sheets tidak dikonfigurasi.
export const SHEETS: SheetsConfig = {
  sheetId: '15gNuMpCY1s3zGjCCIekQ6tNPSA3YGRmmy-HdIyGWan0',
  tabs: {
    galeri: 'galeri',
    proyek: 'proyek',
    siswa: 'siswa',
    video: 'video',
  },
  urls: {
    galeri: '',
    proyek: '',
    siswa: '',
    video: '',
  },
};
