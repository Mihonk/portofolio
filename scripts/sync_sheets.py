#!/usr/bin/env python3
"""Sinkronisasi Google Sheets ke data situs dengan validasi ketat dan staging atomik.

Tab wajib (galeri, proyek, siswa, video) menjadi CSV. Tab opsional `profil` menjadi
src/data/profil.generated.ts dan tab opsional `artikel` menjadi berkas Markdown
src/content/blog/sheet-*.md. Tab opsional yang gagal hanya memberi peringatan.

Jika integrasi Sheets tidak dikonfigurasi, data yang sudah ada dipakai apa adanya.
Jika integrasi dikonfigurasi, seluruh tab wajib berhasil diunduh dan divalidasi
sebelum satu pun file diganti.
"""
from __future__ import annotations

import csv
import io
import os
import re
import sys
import tempfile
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import json
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE_CONFIG = ROOT / "src" / "site.config.ts"
DATA_DIR = ROOT / "src" / "data"
BLOG_DIR = ROOT / "src" / "content" / "blog"
PROFIL_FILE = DATA_DIR / "profil.generated.ts"
NAMES = ("galeri", "proyek", "siswa", "video")
OPTIONAL = ("profil", "artikel")
PROFIL_KEYS = (
    "nama", "peran", "bio", "foto", "keahlian", "email", "whatsapp", "instagram",
    "youtube", "github", "cv", "judul_situs", "tagline", "deskripsi",
)
TITLE_COLUMN = {"profil": "kunci"}
MONTHS = {
    "januari": 1, "februari": 2, "maret": 3, "april": 4, "mei": 5, "juni": 6, "juli": 7,
    "agustus": 8, "september": 9, "oktober": 10, "november": 11, "desember": 12,
    "jan": 1, "feb": 2, "mar": 3, "apr": 4, "jun": 6, "jul": 7, "agu": 8, "ags": 8,
    "sep": 9, "okt": 10, "nov": 11, "des": 12,
}
REQUIRED_COLUMNS = {
    "galeri": ("judul", "kategori", "deskripsi", "tahun", "url_gambar", "tampil"),
    "proyek": ("judul", "deskripsi", "teknologi", "url_demo", "url_repo", "url_gambar", "tampil"),
    "siswa": ("judul", "nama_inisial", "kelas", "proyek", "url_gambar", "tampil"),
    "video": ("judul", "deskripsi", "url_youtube", "tampil"),
    "profil": ("kunci", "nilai"),
    "artikel": ("judul", "tanggal", "kategori", "ringkasan", "gambar", "isi", "tampil"),
}


def _sheets_block(text: str) -> str:
    """Ambil hanya blok `export const SHEETS ... = {...}` agar definisi interface tidak ikut terbaca."""
    start = re.search(r"export\s+const\s+SHEETS\b[^=]*=\s*\{", text)
    return text[start.end() - 1:] if start else text


def parse_site_config(text: str) -> dict:
    text = _sheets_block(text)
    cfg = {"sheet_id": "", "tabs": {}, "urls": {}}
    match = re.search(r"sheetId\s*:\s*['\"]([^'\"]*)['\"]", text)
    if match:
        cfg["sheet_id"] = match.group(1).strip()
    for section in ("tabs", "urls"):
        section_match = re.search(rf"{section}\s*:\s*\{{([^}}]*)\}}", text, re.S)
        if section_match:
            for key, value in re.findall(r"(\w+)\s*:\s*['\"]([^'\"]*)['\"]", section_match.group(1)):
                cfg[section][key] = value.strip()
    cfg["sheet_id"] = os.environ.get("SHEETS_ID", "").strip() or cfg["sheet_id"]
    return cfg


def build_url(cfg: dict, name: str) -> str:
    direct = cfg.get("urls", {}).get(name, "")
    if direct:
        parsed = urllib.parse.urlparse(direct)
        if parsed.scheme != "https" or parsed.hostname not in {"docs.google.com", "docs.googleusercontent.com"}:
            raise ValueError(f"URL sumber tab '{name}' harus HTTPS dari domain Google yang diizinkan.")
        return direct
    sheet_id = cfg.get("sheet_id", "")
    if not sheet_id:
        return ""
    tab = cfg.get("tabs", {}).get(name) or name
    return (
        "https://docs.google.com/spreadsheets/d/%s/gviz/tq?tqx=out:csv&headers=1&sheet=%s"
        % (urllib.parse.quote(sheet_id, safe=""), urllib.parse.quote(tab))
    )


def normalize(text: str, name: str) -> list[list[str]]:
    rows = list(csv.reader(io.StringIO(text, newline=""), strict=True))
    if not rows:
        raise ValueError(f"Tab '{name}' kosong dan tidak memiliki header.")
    headers = [value.strip().lower() for value in rows[0]]
    if len(headers) != len(set(headers)):
        raise ValueError(f"Tab '{name}' memiliki nama kolom duplikat.")
    missing = set(REQUIRED_COLUMNS[name]) - set(headers)
    if missing:
        raise ValueError(f"Tab '{name}' kekurangan kolom wajib: {', '.join(sorted(missing))}.")

    keep = [index for index, header in enumerate(headers) if header]
    output = [[headers[index] for index in keep]]
    key_column = TITLE_COLUMN.get(name, "judul")
    title_index = headers.index(key_column)
    for line_number, source_row in enumerate(rows[1:], start=2):
        if not any(value.strip() for value in source_row):
            continue
        if len(source_row) > len(headers):
            raise ValueError(f"Tab '{name}' baris {line_number} memiliki kolom berlebih.")
        padded = [value.strip() for value in source_row] + [""] * (len(headers) - len(source_row))
        if not padded[title_index]:
            raise ValueError(f"Tab '{name}' baris {line_number} kolom '{key_column}' kosong.")
        output.append([padded[index] for index in keep])
    return output


def download_with_retry(url: str, retries: int = 3) -> str:
    last_error: Exception | None = None
    for attempt in range(retries):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "portfolio-sync/2.1"})
            with urllib.request.urlopen(request, timeout=25) as response:
                if response.status != 200:
                    raise RuntimeError(f"HTTP {response.status}")
                return response.read().decode("utf-8-sig")
        except (urllib.error.URLError, TimeoutError, UnicodeDecodeError, RuntimeError) as exc:
            last_error = exc
            if attempt < retries - 1:
                time.sleep(2 ** attempt)
    raise RuntimeError(f"Gagal mengunduh sumber setelah {retries} percobaan: {last_error}")


def stage_csv(target: Path, rows: list[list[str]]) -> Path:
    target.parent.mkdir(parents=True, exist_ok=True)
    fd, temporary = tempfile.mkstemp(dir=str(target.parent), prefix=f".{target.name}.", suffix=".staged")
    try:
        with os.fdopen(fd, "w", newline="", encoding="utf-8") as stream:
            csv.writer(stream, lineterminator="\n").writerows(rows)
        return Path(temporary)
    except Exception:
        try:
            os.unlink(temporary)
        except FileNotFoundError:
            pass
        raise


def parse_date(text: str) -> date:
    value = text.strip()
    if not value:
        return date.today()
    try:
        match = re.fullmatch(r"(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T].*)?", value)
        if match:
            return date(int(match[1]), int(match[2]), int(match[3]))
        match = re.fullmatch(r"(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})", value)
        if match:  # format Indonesia: hari/bulan/tahun
            return date(int(match[3]), int(match[2]), int(match[1]))
        match = re.fullmatch(r"(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})", value)
        if match and match[2].lower() in MONTHS:
            return date(int(match[3]), MONTHS[match[2].lower()], int(match[1]))
    except ValueError:
        pass
    raise ValueError(f"Tanggal '{value}' tidak dikenali. Pakai format 2026-12-20 atau 20/12/2026.")


def slugify(text: str) -> str:
    ascii_text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_text).strip("-")[:60].strip("-")
    return slug or "artikel"


def build_articles(rows: list[list[str]]) -> dict[str, str]:
    """Ubah baris tab `artikel` menjadi {nama_berkas: isi_markdown}. Hanya baris tampil=ya."""
    header = rows[0]
    result: dict[str, str] = {}
    for line in rows[1:]:
        row = dict(zip(header, line))
        if row.get("tampil", "").strip().lower() not in {"ya", "y", "yes", "true", "1"}:
            continue
        title = row["judul"]
        published = parse_date(row.get("tanggal", ""))
        categories = [c.strip() for c in row.get("kategori", "").split(",") if c.strip()]
        lines = [
            "---",
            f"title: {json.dumps(title, ensure_ascii=False)}",
            f"date: {published.isoformat()}",
            f"categories: {json.dumps(categories, ensure_ascii=False)}",
        ]
        if row.get("ringkasan"):
            lines.append(f"description: {json.dumps(row['ringkasan'], ensure_ascii=False)}")
        if row.get("gambar"):
            lines.append(f"image: {json.dumps(row['gambar'], ensure_ascii=False)}")
        lines += ["---", "", row.get("isi", "").replace("\r\n", "\n"), ""]
        base = f"sheet-{published.isoformat()}-{slugify(title)}"
        name, counter = f"{base}.md", 2
        while name in result:
            name, counter = f"{base}-{counter}.md", counter + 1
        result[name] = "\n".join(lines)
    return result


def build_profil_ts(rows: list[list[str]]) -> str:
    header = rows[0]
    data: dict[str, str] = {}
    for line in rows[1:]:
        row = dict(zip(header, line))
        key = row["kunci"].strip().lower()
        if key not in PROFIL_KEYS:
            print(f"::warning::Kunci profil '{key}' tidak dikenal dan diabaikan.")
            continue
        value = row.get("nilai", "").strip()
        if value:
            data[key] = value
    body = json.dumps(data, ensure_ascii=False, indent=2)
    return (
        "// Dibuat otomatis oleh scripts/sync_sheets.py dari tab `profil`. Jangan diedit manual.\n"
        f"export const PROFIL: Record<string, string> = {body};\n"
    )


def write_atomic(target: Path, text: str) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    fd, temporary = tempfile.mkstemp(dir=str(target.parent), prefix=f".{target.name}.", suffix=".staged")
    try:
        with os.fdopen(fd, "w", newline="", encoding="utf-8") as stream:
            stream.write(text)
        os.replace(temporary, target)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def fetch_optional(config: dict, name: str):
    """Unduh tab opsional. Mengembalikan baris tervalidasi, atau None bila gagal (hanya peringatan)."""
    try:
        url = build_url(config, name)
        if not url:
            return None
        rows = normalize(download_with_retry(url), name)
        print(f"[valid] {name}: {len(rows) - 1} baris")
        return rows
    except Exception as exc:  # tab opsional tidak boleh menggagalkan build
        print(f"::warning::Tab opsional '{name}' dilewati: {exc}")
        return None


def main() -> int:
    try:
        config_text = SITE_CONFIG.read_text(encoding="utf-8") if SITE_CONFIG.exists() else ""
        config = parse_site_config(config_text)
        configured = bool(config["sheet_id"] or any(config["urls"].values()))
        if not configured:
            print("[info] Google Sheets belum dikonfigurasi; CSV lokal dipertahankan.")
            return 0

        prepared: dict[str, list[list[str]]] = {}
        for name in NAMES:
            url = build_url(config, name)
            if not url:
                raise RuntimeError(f"Sumber tab '{name}' belum dikonfigurasi. Tidak ada file yang diubah.")
            raw = download_with_retry(url)
            prepared[name] = normalize(raw, name)
            print(f"[valid] {name}: {len(prepared[name]) - 1} baris")

        staged: dict[str, Path] = {}
        try:
            for name, rows in prepared.items():
                staged[name] = stage_csv(DATA_DIR / f"{name}.csv", rows)
            for name, temporary in staged.items():
                os.replace(temporary, DATA_DIR / f"{name}.csv")
                print(f"[ok] {name}: {len(prepared[name]) - 1} baris diperbarui")
        finally:
            for temporary in staged.values():
                if temporary.exists():
                    temporary.unlink()

        profil_rows = fetch_optional(config, "profil")
        if profil_rows is not None:
            write_atomic(PROFIL_FILE, build_profil_ts(profil_rows))
            print("[ok] profil diperbarui")

        artikel_rows = fetch_optional(config, "artikel")
        if artikel_rows is not None:
            articles = build_articles(artikel_rows)
            BLOG_DIR.mkdir(parents=True, exist_ok=True)
            for old in BLOG_DIR.glob("sheet-*.md"):
                old.unlink()
            for filename, content in articles.items():
                write_atomic(BLOG_DIR / filename, content)
            print(f"[ok] artikel: {len(articles)} berkas dibuat")

        print(f"Selesai. {len(prepared)} tab wajib berhasil disinkronkan.")
        return 0
    except Exception as exc:
        print(f"::error::{exc}", file=sys.stderr)
        print("Sinkronisasi dibatalkan. CSV yang ada tidak sengaja ditimpa.", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
