import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("corpus", Path(__file__).resolve().parents[1] / "training/corpus.py")
corpus = importlib.util.module_from_spec(spec)
spec.loader.exec_module(corpus)


class CorpusTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.manifest = self.root / "manifest.json"
        self.data = []
        for name, text, split in [("train.txt", "متن آزمایشی یک", "train"), ("validation.txt", "متن آزمایشی دو", "validation")]:
            path = self.root / name
            path.write_text(text, encoding="utf-8")
            self.data.append({"path":name,"split":split,"authorized":True,"rights":"Test fixture only","sha256":hashlib.sha256(path.read_bytes()).hexdigest()})

    def tearDown(self):
        self.temp.cleanup()

    def save(self):
        self.manifest.write_text(json.dumps({"documents":self.data}),encoding="utf-8")

    def test_explicit_corpus_with_separate_validation(self):
        self.save()
        splits, digest = corpus.load_corpus(self.manifest)
        self.assertEqual(len(splits["train"]), 1)
        self.assertEqual(len(splits["validation"]), 1)
        self.assertEqual(len(digest), 64)

    def test_unauthorized_document_is_rejected(self):
        self.data[0]["authorized"] = False
        self.save()
        with self.assertRaises(ValueError):
            corpus.load_corpus(self.manifest)

    def test_checksum_mismatch_is_rejected(self):
        self.data[0]["sha256"] = "0"*64
        self.save()
        with self.assertRaises(ValueError):
            corpus.load_corpus(self.manifest)

    def test_duplicate_between_splits_rejected(self):
        self.data[1]["path"] = self.data[0]["path"]
        self.data[1]["sha256"] = self.data[0]["sha256"]
        self.save()
        with self.assertRaises(ValueError):
            corpus.load_corpus(self.manifest)

    def test_path_escape_rejected(self):
        self.data[0]["path"] = "../outside.txt"
        self.save()
        with self.assertRaises(ValueError):
            corpus.load_corpus(self.manifest)


if __name__ == "__main__":
    unittest.main()
