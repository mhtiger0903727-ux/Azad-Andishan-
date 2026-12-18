import hashlib
import io
import json
from pathlib import Path
import sys
import tarfile
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "training"))
import build_seed_corpus as seed
from recover_checkpoint import unpack_verified


class ExpandedTests(unittest.TestCase):
    def test_expanded_catalog(self):
        catalog = json.loads(seed.CATALOG.with_name("expanded-sources.json").read_text())
        items = catalog["sources"]
        self.assertEqual(len(items), 180)
        self.assertEqual(len({x["blob"] for x in items}), 180)
        self.assertEqual(catalog["english_excerpt_bytes"], 128000)
        groups = {}
        for item in items:
            seed.check_source(item)
            g = (item["language"], item["group"])
            if g in groups:
                self.assertEqual(groups[g], item["split"])
            groups[g] = item["split"]
        self.assertEqual(len(groups), 10)

    def test_original_seed_catalog_retains_original_size(self):
        # The checked-in seed catalog must retain the original limit.
        catalog = json.loads(seed.CATALOG.read_text())
        self.assertNotIn("english_excerpt_bytes", catalog)
        self.assertEqual(len(catalog["sources"]), 27)

    def archive(self, root, *, digest=None, other_name=None, production=False):
        data = b"synthetic-checkpoint-byte-fixture"
        m = {"architecture":"azad-decoder-v1","initialization":"random","validated_for_production":production,
             "checkpoint_sha256":digest or hashlib.sha256(data).hexdigest()}
        archive = root / "checkpoint.tar.gz"
        with tarfile.open(archive,"w:gz") as tf:
            for name, body in [(other_name or "azad-text.pt",data),("azad-text.manifest.json",json.dumps(m).encode())]:
                member=tarfile.TarInfo(name)
                member.size=len(body)
                tf.addfile(member,io.BytesIO(body))
        return archive

    def test_recovery_verifies_checksum_and_provenance(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            out=root/"output"
            m=unpack_verified(self.archive(root),out)
            self.assertFalse(m["validated_for_production"])
            self.assertTrue((out/"azad-text.pt").is_file())
            with self.assertRaises(ValueError):
                unpack_verified(root/"checkpoint.tar.gz",out)

    def test_tampered_checkpoint_and_path_traversal_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            for args in ({"digest":"0"*64},{"other_name":"../evil"},{"production":True}):
                with self.assertRaises(ValueError):
                    unpack_verified(self.archive(root,**args),root/"output")
            self.assertFalse((root/"output").exists())


if __name__ == "__main__":
    unittest.main()
