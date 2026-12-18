import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "training"))
from corpus import load_corpus
from prepare_corpus import prepare


class PreparationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.inventory = self.root / "inventory.json"
        self.output = self.root / "out"
        self.docs = []
        for i, group in enumerate(["first", "first", "second"]):
            raw = f"synthetic fixture {i}\n".encode()
            name = f"doc{i}.txt"
            (self.root / name).write_bytes(raw)
            self.docs.append({"path": name, "group": group, "rights": "Synthetic test fixture",
                              "source": f"fixture:{i}", "authorized": True,
                              "sha256": hashlib.sha256(raw).hexdigest()})

    def tearDown(self):
        self.temp.cleanup()

    def save(self):
        self.inventory.write_text(json.dumps({"documents": self.docs}), encoding="utf-8")

    def test_group_disjoint_and_loadable(self):
        self.save()
        m = prepare(self.inventory, self.output)
        split_groups = {s: {d["group"] for d in m["documents"] if d["split"] == s}
                        for s in ("train", "validation")}
        self.assertFalse(split_groups["train"] & split_groups["validation"])
        self.assertEqual(len(load_corpus(self.output / "manifest.json")[0]), 2)
        self.assertTrue(all(d["source"] and d["rights"] and d["source_sha256"] for d in m["documents"]))

    def test_unauthorized(self):
        self.docs[0]["authorized"] = False
        self.save()
        with self.assertRaises(ValueError):
            prepare(self.inventory, self.output)
        self.assertFalse(self.output.exists())

    def test_checksum(self):
        self.docs[0]["sha256"] = "0"*64
        self.save()
        with self.assertRaises(ValueError):
            prepare(self.inventory, self.output)

    def test_duplicate_normalized(self):
        raw = b"  synthetic   fixture 0  \r\n"
        (self.root / "doc1.txt").write_bytes(raw)
        self.docs[1]["sha256"] = hashlib.sha256(raw).hexdigest()
        self.save()
        with self.assertRaises(ValueError):
            prepare(self.inventory, self.output)

    def test_missing_provenance(self):
        self.docs[0].pop("source")
        self.save()
        with self.assertRaises(ValueError):
            prepare(self.inventory, self.output)

    def test_single_group(self):
        for d in self.docs:
            d["group"] = "same"
        self.save()
        with self.assertRaises(ValueError):
            prepare(self.inventory, self.output)

    def test_source_path_escape(self):
        self.docs[0]["path"] = "../outside.txt"
        self.save()
        with self.assertRaises(ValueError):
            prepare(self.inventory, self.output)

    def test_no_overwrite(self):
        self.save()
        prepare(self.inventory, self.output)
        with self.assertRaises(ValueError):
            prepare(self.inventory, self.output)


if __name__ == "__main__":
    unittest.main()
