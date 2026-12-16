import fs from 'node:fs';
import path from 'node:path';

export interface GaleriItem {
  judul: string;
  kategori: string;
  deskripsi: string;
  tahun: string;
  url_gambar: string;
  tampil: string;
}

export interface ProyekItem {
  judul: string;
  deskripsi: string;
  teknologi: string;
  url_demo: string;
  url_repo: string;
  url_gambar: string;
  tampil: string;
}

export interface SiswaItem {
  judul: string;
  nama_inisial: string;
  kelas: string;
  proyek: string;
  url_gambar: string;
  tampil: string;
}

export interface VideoItem {
  judul: string;
  deskripsi: string;
  url_youtube: string;
  tampil: string;
}

export type SheetDatasetMap = {
  galeri: GaleriItem;
  proyek: ProyekItem;
  siswa: SiswaItem;
  video: VideoItem;
};

export type SheetName = keyof SheetDatasetMap;

const REQUIRED_COLUMNS: Record<SheetName, readonly string[]> = {
  galeri: ['judul', 'kategori', 'deskripsi', 'tahun', 'url_gambar', 'tampil'],
  proyek: ['judul', 'deskripsi', 'teknologi', 'url_demo', 'url_repo', 'url_gambar', 'tampil'],
  siswa: ['judul', 'nama_inisial', 'kelas', 'proyek', 'url_gambar', 'tampil'],
  video: ['judul', 'deskripsi', 'url_youtube', 'tampil'],
};

export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let closedQuote = false;

  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (inQuotes) {
      if (c === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
          closedQuote = true;
        }
      } else {
        field += c;
      }
      continue;
    }

    if (closedQuote && c !== ',' && c !== '\n' && c !== '\r' && c !== ' ' && c !== '\t') {
      throw new Error('CSV tidak valid: terdapat karakter setelah tanda kutip penutup.');
    }
    if (c === '"') {
      if (field.length !== 0 || closedQuote) throw new Error('CSV tidak valid: tanda kutip tidak berada di awal kolom.');
      inQuotes = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
      closedQuote = false;
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && clean[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      closedQuote = false;
    } else if (!closedQuote) {
      field += c;
    }
  }

  if (inQuotes) throw new Error('CSV tidak valid: tanda kutip tidak ditutup.');
  if (field !== '' || row.length > 0 || closedQuote) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export function loadSheetData<K extends SheetName>(name: K): SheetDatasetMap[K][] {
  const filePath = path.resolve(process.cwd(), 'src', 'data', `${name}.csv`);
  if (!fs.existsSync(filePath)) throw new Error(`Data ${name}.csv tidak ditemukan.`);

  const table = parseCsv(fs.readFileSync(filePath, 'utf-8'));
  if (table.length === 0) throw new Error(`Data ${name}.csv kosong.`);

  const headers = table[0].map((h) => h.trim().toLowerCase());
  const required = REQUIRED_COLUMNS[name];
  const missing = required.filter((column) => !headers.includes(column));
  if (missing.length) {
    throw new Error(`Data ${name}.csv tidak memiliki kolom wajib: ${missing.join(', ')}.`);
  }
  if (new Set(headers).size !== headers.length) {
    throw new Error(`Data ${name}.csv memiliki nama kolom duplikat.`);
  }

  return table
    .slice(1)
    .filter((r) => r.some((cell) => cell.trim() !== ''))
    .map((r, index) => {
      if (r.length > headers.length) {
        throw new Error(`Data ${name}.csv baris ${index + 2} memiliki kolom berlebih.`);
      }
      const record: Record<string, string> = {};
      headers.forEach((h, idx) => {
        if (h) record[h] = (r[idx] ?? '').trim();
      });
      return record as unknown as SheetDatasetMap[K];
    })
    .filter((item) => item.tampil?.trim().toLowerCase() === 'ya');
}
