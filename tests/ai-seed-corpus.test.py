import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "training"))

import build_seed_corpus as seed


class SeedTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.cache = self.root / "cache"
        self.cache.mkdir()
        self.spec = self.root / "catalog.json"
        self.items = []
        for lang, split, label in [("fa","train","a"),("fa","validation","b"),
                                   ("en","train","c"),("en","validation","d")]:
            text = (("آزمون متن مصنوعی " + label + " ") * 20 if lang == "fa" else
                    "*** START OF THIS PROJECT GUTENBERG EBOOK FIXTURE ***\n" +
                    ("synthetic test " + label + " ") * 20 +
                    "\n*** END OF THIS PROJECT GUTENBERG EBOOK FIXTURE ***\nNOT BOOK")
            raw = text.encode("utf-8")
            blob = seed.blob_hash(raw)
            (self.cache / f"{blob}.raw").write_bytes(raw)
            self.items.append({"repo":"mohammadreza-mohammadi94/Persian-Poem-Dataset",
                               "ref":"a"*40, "path":label+".txt", "rights":"Synthetic fixture",
                               "source":"fixture:"+label, "authorized":True, "group":label,
                               "blob":blob, "bytes":len(raw), "language":lang, "split":split,
                               "kind":"poem" if lang=="fa" else "gutenberg"})

    def tearDown(self):
        self.temp.cleanup()

    def run_build(self):
        self.spec.write_text(json.dumps({"sources":self.items}))
        with patch.object(seed, "CATALOG", self.spec):
            return seed.build(self.cache, self.root / "prepared")

    def test_bilingual_disjoint_and_header_removal(self):
        report = self.run_build()
        self.assertEqual(report["source_count"], 4)
        self.assertEqual(set(report["documents"]), {"train_fa","train_en","validation_fa","validation_en"})
        self.assertFalse(report["validated_for_production"])
        manifest = json.loads((self.root / "prepared/manifest.json").read_text())
        for doc in manifest["documents"]:
            txt = (self.root / "prepared" / doc["path"]).read_text()
            self.assertNotIn("NOT BOOK", txt)
            self.assertNotIn("GUTENBERG", txt)
            self.assertTrue(doc["source_sha256"])

    def test_tampering(self):
        (self.cache / (self.items[0]["blob"] + ".raw")).write_bytes(b"tampered")
        with self.assertRaises(ValueError):
            self.run_build()

    def test_related_group_overlap(self):
        self.items[1]["group"] = self.items[0]["group"]
        with self.assertRaises(ValueError):
            self.run_build()

    def test_unauthorized(self):
        self.items[0]["authorized"] = False
        with self.assertRaises(ValueError):
            self.run_build()

    def test_forbidden_source_path(self):
        self.items[0]["path"] = "../secret.txt"
        with self.assertRaises(ValueError):
            self.run_build()

    def test_missing_book_boundaries(self):
        with self.assertRaises(ValueError):
            seed.prepare_text(b"not a book", self.items[2])

    def test_no_fetch_without_flag(self):
        (self.cache / (self.items[0]["blob"] + ".raw")).unlink()
        with self.assertRaises(FileNotFoundError):
            self.run_build()


if __name__ == "__main__":
    unittest.main()
