"""Load only explicitly authorized text documents from a local manifest."""
import hashlib
import json
from pathlib import Path


def load_corpus(manifest_path):
    p = Path(manifest_path).resolve()
    root = p.parent
    manifest = json.loads(p.read_text(encoding="utf-8"))
    if not isinstance(manifest, dict) or not isinstance(manifest.get("documents"), list):
        raise ValueError("Manifest must contain a documents array")
    split = {"train": [], "validation": []}
    fingerprints = set()
    for item in manifest["documents"]:
        group = item.get("split")
        if group not in split or item.get("authorized") is not True:
            raise ValueError("Each document must have explicit training authorization and a valid split")
        if not isinstance(item.get("rights"), str) or not item["rights"].strip():
            raise ValueError("Each document needs rights/licensing provenance")
        path = (root / item["path"]).resolve()
        if not path.is_relative_to(root) or not path.is_file():
            raise ValueError("Document must be within the corpus directory")
        data = path.read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        if not data or digest != item.get("sha256"):
            raise ValueError("Empty file or checksum mismatch")
        if digest in fingerprints:
            raise ValueError("Duplicate document across corpus splits")
        fingerprints.add(digest)
        text = data.decode("utf-8")
        if not text.strip():
            raise ValueError("Empty text")
        split[group].append(text)
    if not all(split.values()):
        raise ValueError("Separate explicitly authorized training and validation documents are required")
    return split, hashlib.sha256(p.read_bytes()).hexdigest()
