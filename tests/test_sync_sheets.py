import pathlib
import re
import unittest

from datetime import date
from unittest import mock

from scripts import sync_sheets
from scripts.sync_sheets import build_articles, build_profil_ts, build_url, normalize, parse_date, parse_site_config, slugify


class SyncSheetsTests(unittest.TestCase):
    def test_normalize_keeps_quoted_commas(self):
        source = (
            "judul,kategori,deskripsi,tahun,url_gambar,tampil\n"
            '"Judul, dengan koma",Poster,"Deskripsi",2026,images/a.svg,ya\n'
        )
        rows = normalize(source, "galeri")
        self.assertEqual(rows[1][0], "Judul, dengan koma")

    def test_normalize_rejects_missing_required_columns(self):
        with self.assertRaises(ValueError):
            normalize("judul,tampil\na,ya\n", "galeri")

    def test_normalize_rejects_extra_columns(self):
        source = "judul,kategori,deskripsi,tahun,url_gambar,tampil\na,b,c,d,e,ya,extra\n"
        with self.assertRaises(ValueError):
            normalize(source, "galeri")

    def test_parse_config_reads_sheet_id_and_tabs(self):
        config = parse_site_config("""export const SHEETS = { sheetId: 'abc123', tabs: { galeri: 'Karya' }, urls: { video: '' } };""")
        self.assertEqual(config["sheet_id"], "abc123")
        self.assertEqual(config["tabs"]["galeri"], "Karya")

    def test_parse_real_site_config_ignores_interface(self):
        text = pathlib.Path(__file__).resolve().parent.parent.joinpath("src", "site.config.ts").read_text(encoding="utf-8")
        # Tahan terhadap config yang sudah diisi pengguna: set sheetId dan nama tab lewat regex.
        text = re.sub(r"(export\s+const\s+SHEETS[^{]*\{\s*sheetId\s*:\s*)['\"][^'\"]*['\"]", r"\1'XYZ'", text, count=1)
        text = re.sub(r"(tabs\s*:\s*\{\s*galeri\s*:\s*)['\"][^'\"]*['\"]", r"\1'KaryaCustom'", text, count=1)
        config = parse_site_config(text)
        self.assertEqual(config["sheet_id"], "XYZ")
        self.assertEqual(config["tabs"]["galeri"], "KaryaCustom")

    def test_build_url_encodes_tab_name(self):
        url = build_url({"sheet_id": "abc123", "tabs": {"galeri": "Karya Siswa"}, "urls": {}}, "galeri")
        self.assertIn("sheet=Karya%20Siswa", url)

    def test_rejects_untrusted_direct_source(self):
        config = {"sheet_id": "", "tabs": {}, "urls": {"galeri": "http://example.org/data.csv"}}
        with self.assertRaises(ValueError):
            build_url(config, "galeri")


class ArtikelProfilTests(unittest.TestCase):
    def test_parse_date_formats(self):
        self.assertEqual(parse_date("2026-12-20"), date(2026, 12, 20))
        self.assertEqual(parse_date("20/12/2026"), date(2026, 12, 20))
        self.assertEqual(parse_date("5 Desember 2026"), date(2026, 12, 5))
        with self.assertRaises(ValueError):
            parse_date("kemarin")
        with self.assertRaises(ValueError):
            parse_date("31/02/2026")

    def test_slugify(self):
        self.assertEqual(slugify("Belajar Édit: Foto & Video!"), "belajar-edit-foto-video")
        self.assertEqual(slugify("???"), "artikel")

    def test_build_articles_filters_and_escapes(self):
        source = (
            "judul,tanggal,kategori,ringkasan,gambar,isi,tampil\n"
            '"Judul: ""dengan"" kutip",2026-12-20,"Tutorial, Blog",Ringkas,,"Baris 1\n\n## Sub\nBaris 2",ya\n'
            "Disembunyikan,2026-12-21,,,,isi,tidak\n"
            "Judul: ada titik dua,2026-12-20,,,,isi,ya\n"
        )
        articles = build_articles(normalize(source, "artikel"))
        self.assertEqual(len(articles), 2)
        first = next(iter(articles.values()))
        self.assertIn('title: "Judul: \\"dengan\\" kutip"', first)
        self.assertIn('categories: ["Tutorial", "Blog"]', first)
        self.assertIn("## Sub", first)
        self.assertNotIn("image:", first)
        self.assertTrue(all(n.startswith("sheet-2026-12-20-") for n in articles))

    def test_build_profil_ignores_unknown_and_empty(self):
        source = "kunci,nilai\nnama,Budi\nbio,\nxyz,abc\nwhatsapp,6281234\n"
        out = build_profil_ts(normalize(source, "profil"))
        self.assertIn('"nama": "Budi"', out)
        self.assertIn('"whatsapp": "6281234"', out)
        self.assertNotIn("xyz", out)
        self.assertNotIn('"bio"', out)


class EndToEndTests(unittest.TestCase):
    def test_main_generates_all_outputs_and_survives_missing_optional_tab(self):
        import tempfile, pathlib as pl
        csvs = {
            "galeri": "judul,kategori,deskripsi,tahun,url_gambar,tampil\nA,Logo,d,2025,images/a.svg,ya\n",
            "proyek": "judul,deskripsi,teknologi,url_demo,url_repo,url_gambar,tampil\nP,d,HTML,,,images/a.svg,ya\n",
            "siswa": "judul,nama_inisial,kelas,proyek,url_gambar,tampil\nS,A.R.,X,p,images/a.svg,ya\n",
            "video": "judul,deskripsi,url_youtube,tampil\nV,d,https://youtu.be/jNQXAC9IVRw,ya\n",
            "profil": "kunci,nilai\nnama,Budi\n",
            "artikel": "judul,tanggal,kategori,ringkasan,gambar,isi,tampil\nHalo,2026-12-20,Catatan,r,,Isi,ya\n",
        }

        def run(missing_artikel):
            with tempfile.TemporaryDirectory() as tmp:
                root = pl.Path(tmp)
                (root / "src" / "data").mkdir(parents=True)
                (root / "src" / "content" / "blog").mkdir(parents=True)
                (root / "src" / "content" / "blog" / "sheet-lama.md").write_text("lama")
                (root / "src" / "content" / "blog" / "manual.md").write_text("manual")
                cfg = root / "src" / "site.config.ts"
                cfg.write_text("export const SHEETS = { sheetId: 'ID1', tabs: {}, urls: {} };")

                def fake_download(url, retries=3):
                    name = url.split("sheet=")[-1]
                    if name == "artikel" and missing_artikel:
                        raise RuntimeError("tab tidak ada")
                    return csvs[name]

                with mock.patch.object(sync_sheets, "ROOT", root), \
                     mock.patch.object(sync_sheets, "SITE_CONFIG", cfg), \
                     mock.patch.object(sync_sheets, "DATA_DIR", root / "src" / "data"), \
                     mock.patch.object(sync_sheets, "BLOG_DIR", root / "src" / "content" / "blog"), \
                     mock.patch.object(sync_sheets, "PROFIL_FILE", root / "src" / "data" / "profil.generated.ts"), \
                     mock.patch.object(sync_sheets, "download_with_retry", fake_download):
                    code = sync_sheets.main()
                blog = sorted(p.name for p in (root / "src" / "content" / "blog").iterdir())
                return code, blog, (root / "src" / "data" / "profil.generated.ts").read_text(), (root / "src" / "data" / "galeri.csv").exists()

        code, blog, profil, galeri = run(False)
        self.assertEqual(code, 0)
        self.assertIn("manual.md", blog)
        self.assertNotIn("sheet-lama.md", blog)
        self.assertEqual([b for b in blog if b.startswith("sheet-")], ["sheet-2026-12-20-halo.md"])
        self.assertIn('"nama": "Budi"', profil)
        self.assertTrue(galeri)

        code, blog, _, _ = run(True)
        self.assertEqual(code, 0)  # tab opsional hilang -> hanya peringatan
        self.assertIn("sheet-lama.md", blog)  # artikel lama tidak disentuh


if __name__ == "__main__":
    unittest.main()
