"""Build the small, attributed Persian/English research corpus from pinned text sources.

Default is offline: supply verified raw files named <git-blob-sha>.raw in --cache.
--fetch allows downloading only the exact pinned public text files listed in the catalog.
No AI services, datasets of AI-generated responses, weights, images or private data.
"""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import re
import urllib.parse
import urllib.request

from prepare_corpus import normalize
from corpus import load_corpus

CATALOG = Path(__file__).with_name("seed-sources.json")
MAX_ENGLISH_BYTES = 16_000
MAX_RAW_BYTES = 1_000_000


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def blob_hash(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        raise ValueError("Source redirected; refuse unpinned endpoint")


def check_source(item):
    for field in ("repo", "ref", "blob", "path", "rights", "source", "group"):
        if not isinstance(item.get(field), str) or not item[field].strip():
            raise ValueError(f"Missing source field {field}")
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", item["repo"]):
        raise ValueError("Invalid source repository")
    if item["repo"] not in {
        "mohammadreza-mohammadi94/Persian-Poem-Dataset",
        "GITenberg/Alice-s-Adventures-in-Wonderland_11",
        "GITenberg/The-Adventures-of-Sherlock-Holmes_1661",
        "GITenberg/Pride-and-Prejudice_1342",
    }:
        raise ValueError("Source repository not authorized")
    if any(not re.fullmatch(r"[a-f0-9]{40}", item[key]) for key in ("ref", "blob")):
        raise ValueError("Source needs a pinned Git commit and blob")
    path = item["path"]
    if path.startswith("/") or any(s in ("", ".", "..") for s in path.split("/")) or not path.endswith(".txt"):
        raise ValueError("Only relative text source paths are permitted")
    if item.get("authorized") is not True or item.get("split") not in ("train", "validation"):
        raise ValueError("Source must be explicitly authorized and assigned to a split")
    if (item.get("language"), item.get("kind")) not in (("fa", "poem"), ("en", "gutenberg")):
        raise ValueError("Unknown language or source format")
    if not isinstance(item.get("bytes"), int) or not 1 <= item["bytes"] <= MAX_RAW_BYTES:
        raise ValueError("Invalid bounded source size")


def source_url(item):
    return "https://raw.githubusercontent.com/" + item["repo"] + "/" + item["ref"] + "/" + urllib.parse.quote(item["path"], safe="/")


def raw_document(item, cache, fetch):
    path = cache / (item["blob"] + ".raw")
    if path.is_file():
        with path.open("rb") as f:
            data = f.read(item["bytes"] + 1)
    elif fetch:
        opener = urllib.request.build_opener(NoRedirect())
        req = urllib.request.Request(source_url(item), headers={"User-Agent": "Azad-Corpus-Research/1.0"})
        with opener.open(req, timeout=30) as f:
            data = f.read(item["bytes"] + 1)
    else:
        raise FileNotFoundError(f"Verified raw source missing: {item['blob']}")
    if len(data) != item["bytes"] or blob_hash(data) != item["blob"]:
        raise ValueError("Pinned source size or Git blob checksum mismatch")
    if not path.exists():
        path.write_bytes(data)
    return data


def prepare_text(data, item, english_limit=MAX_ENGLISH_BYTES):
    text = data.decode("utf-8-sig")
    if item["kind"] == "gutenberg":
        start = re.search(r"^\*\*\* START OF (?:THIS|THE) PROJECT GUTENBERG EBOOK.*?\*\*\*\s*$", text, re.M | re.I)
        end = re.search(r"^\*\*\* END OF (?:THIS|THE) PROJECT GUTENBERG EBOOK.*?\*\*\*\s*$", text, re.M | re.I)
        if not start or not end or start.end() >= end.start():
            raise ValueError("Missing or invalid book content boundaries")
        text = text[start.end():end.start()]
    text = normalize(text)
    if item["kind"] == "gutenberg" and len(text.encode()) > english_limit:
        text = text.encode()[:english_limit].decode("utf-8", errors="ignore")
        text = text.rsplit(maxsplit=1)[0].strip()
    if not text or len(text.encode()) < 128:
        raise ValueError("Prepared text is empty or too short")
    if item["language"] == "fa" and sum("\u0600" <= c <= "\u06ff" for c in text) < len(text)//2:
        raise ValueError("Persian source failed script check")
    return text.encode()


def build(cache, output, fetch=False, catalog_path=None, workers=1):
    cache, output = Path(cache), Path(output)
    if output.exists():
        raise ValueError("Output directory must not already exist")
    cache.mkdir(parents=True, exist_ok=True)
    catalog_path = Path(catalog_path) if catalog_path is not None else CATALOG
    catalog_bytes = catalog_path.read_bytes()
    catalog = json.loads(catalog_bytes)
    english_limit = catalog.get("english_excerpt_bytes", MAX_ENGLISH_BYTES)
    if not isinstance(english_limit, int) or not 128 <= english_limit <= 256_000 or not 1 <= workers <= 8:
        raise ValueError("Invalid bounded corpus preparation settings")
    items = catalog["sources"]
    for item in items:
        check_source(item)
    if len({item["blob"] for item in items}) != len(items):
        raise ValueError("Repeated pinned source blob")
    def fetch_item(item):
        raw = raw_document(item, cache, fetch)
        return raw, prepare_text(raw, item, english_limit)
    with ThreadPoolExecutor(max_workers=workers) as pool:
        prepared = list(pool.map(fetch_item, items))
    groups, seen, records = {}, set(), []
    counts = Counter()
    token_counts = Counter()
    for item, (raw, data) in zip(items, prepared):
        group = (item["language"], item["group"])
        if group in groups and groups[group] != item["split"]:
            raise ValueError("Source author group appears in both splits")
        groups[group] = item["split"]
        fingerprint = sha256(data)
        if fingerprint in seen:
            raise ValueError("Duplicate prepared document")
        seen.add(fingerprint)
        path = f"documents/{fingerprint}.txt"
        record = {"path": path, "sha256": fingerprint, "source_sha256": sha256(raw),
                  "source_git_blob": item["blob"], "source_revision": item["ref"],
                  "source": item["source"], "source_file": source_url(item),
                  "rights": item["rights"], "authorized": True, "split": item["split"],
                  "language": item["language"], "group": item["group"],
                  "changes": "UTF-8/NFC and whitespace normalization; English header/footer removed and excerpt capped"}
        records.append((record, data))
        key = item["split"] + "_" + item["language"]
        counts[key] += 1
        token_counts[key] += len(data) + 2
    if set(counts) != {"train_fa", "train_en", "validation_fa", "validation_en"}:
        raise ValueError("Both languages must occur in both splits")
    output.mkdir(parents=True, exist_ok=False)
    (output / "documents").mkdir()
    for record, data in records:
        (output / record["path"]).write_bytes(data)
    manifest = {"schema": "azad-corpus-v1", "catalog_sha256": sha256(catalog_bytes),
                "purpose": "Small bilingual development experiment, not production quality",
                "documents": [r for r, _ in records]}
    path = output / "manifest.json"
    path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    _, digest = load_corpus(path)
    return {"schema": "azad-seed-report-v1", "manifest_sha256": digest,
            "catalog_sha256": manifest["catalog_sha256"], "documents": dict(sorted(counts.items())),
            "byte_tokens_including_bos_eos": dict(sorted(token_counts.items())),
            "source_groups": {"train": sum(v == "train" for v in groups.values()),
                              "validation": sum(v == "validation" for v in groups.values())},
            "source_count": len(records), "validated_for_production": False}


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--cache", required=True, type=Path)
    p.add_argument("--output", required=True, type=Path)
    p.add_argument("--fetch", action="store_true", help="Download exact catalog texts, not AI or model weights")
    p.add_argument("--report", type=Path)
    p.add_argument("--catalog", type=Path, help="Reviewed pinned source catalog (defaults to seed)")
    p.add_argument("--workers", type=int, default=1)
    a = p.parse_args()
    report = build(a.cache, a.output, a.fetch, a.catalog, a.workers)
    msg = json.dumps(report, indent=2, ensure_ascii=False) + "\n"
    if a.report:
        with a.report.open("x", encoding="utf-8") as f:
            f.write(msg)
    print(msg, end="")
