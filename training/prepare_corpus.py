"""Prepare explicitly authorized local documents; never fetch text or models."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import unicodedata


def digest(data):
    return hashlib.sha256(data).hexdigest()


def normalize(text):
    # Preserve letters, diacritics, and line boundaries, but normalize whitespace.
    text = unicodedata.normalize("NFC", text).replace("\r\n", "\n").replace("\r", "\n")
    return "\n".join(re.sub(r"[\t ]+", " ", line).strip() for line in text.split("\n")).strip()


def prepare(inventory, output, validation_fraction=0.15, seed=42):
    inventory = Path(inventory).resolve()
    root = inventory.parent
    output = Path(output).resolve()
    if output.exists():
        raise ValueError("Output directory must not already exist")
    if not 0 < validation_fraction < 1:
        raise ValueError("Validation fraction must be between zero and one")
    spec = json.loads(inventory.read_text(encoding="utf-8"))
    if not isinstance(spec, dict) or not isinstance(spec.get("documents"), list):
        raise ValueError("Inventory must contain documents array")
    records, seen = [], set()
    for item in spec["documents"]:
        if not isinstance(item, dict):
            raise ValueError("Invalid inventory record")
        if item.get("authorized") is not True:
            raise ValueError("Explicit training authorization is required")
        for field in ("path", "rights", "source", "sha256", "group"):
            if not isinstance(item.get(field), str) or not item[field].strip():
                raise ValueError(f"Every authorized document requires {field}")
        path = (root / item["path"]).resolve()
        if not path.is_relative_to(root) or not path.is_file():
            raise ValueError("Source must be within inventory directory")
        data = path.read_bytes()
        if digest(data) != item["sha256"]:
            raise ValueError("Source checksum mismatch")
        text = normalize(data.decode("utf-8"))
        if not text:
            raise ValueError("Empty source document")
        payload = text.encode("utf-8")
        fingerprint = digest(payload)
        if fingerprint in seen:
            raise ValueError("Duplicate normalized document; review the inventory")
        seen.add(fingerprint)
        records.append((item, payload, fingerprint))
    # Keep related documents together (e.g. same original work / translations).
    groups = sorted({item["group"] for item, _, _ in records},
                    key=lambda group: digest(f"{seed}:{group}".encode("utf-8")))
    if len(groups) < 2:
        raise ValueError("At least two independent source groups are required")
    val_count = max(1, min(len(groups) - 1, round(len(groups) * validation_fraction)))
    validation_groups = set(groups[:val_count])
    output.mkdir(parents=True, exist_ok=False)
    (output / "documents").mkdir()
    result = []
    for item, payload, fingerprint in records:
        relative = f"documents/{fingerprint}.txt"
        (output / relative).write_bytes(payload)
        result.append({
            "path": relative, "sha256": fingerprint, "authorized": True,
            "rights": item["rights"], "source": item["source"],
            "source_sha256": item["sha256"], "group": item["group"],
            "split": "validation" if item["group"] in validation_groups else "train",
        })
    manifest = {"schema": "azad-corpus-v1", "inventory_sha256": digest(inventory.read_bytes()),
                "split_seed": seed, "documents": result}
    (output / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    return manifest


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--inventory", required=True)
    p.add_argument("--output", required=True)
    p.add_argument("--validation-fraction", type=float, default=0.15)
    p.add_argument("--seed", type=int, default=42)
    a = p.parse_args()
    m = prepare(a.inventory, a.output, a.validation_fraction, a.seed)
    print(json.dumps({s: sum(d["split"] == s for d in m["documents"])
                      for s in ("train", "validation")}))
