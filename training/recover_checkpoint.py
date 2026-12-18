"""Decrypt a research checkpoint using the owner's matching private recovery key.

No model code or pickle is executed. The archive is verified before extraction.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tarfile
import tempfile

FILES = {"azad-text.pt", "azad-text.manifest.json"}
MAX_CHECKPOINT_BYTES = 64 * 1024 * 1024
MAX_MANIFEST_BYTES = 128 * 1024


def unpack_verified(archive, output):
    output = Path(output)
    if output.exists():
        raise ValueError("Recovery output must be a new directory")
    with tarfile.open(archive, "r:gz") as t:
        members = t.getmembers()
        if len(members) != 2 or {m.name for m in members} != FILES:
            raise ValueError("Archive contains unexpected paths")
        data = {}
        for m in members:
            limit = MAX_MANIFEST_BYTES if m.name.endswith(".json") else MAX_CHECKPOINT_BYTES
            if not m.isfile() or not 1 <= m.size <= limit:
                raise ValueError("Archive contains an invalid entry")
            stream = t.extractfile(m)
            content = stream.read(limit + 1)
            if len(content) != m.size:
                raise ValueError("Truncated or oversized entry")
            data[m.name] = content
    manifest = json.loads(data["azad-text.manifest.json"])
    actual = hashlib.sha256(data["azad-text.pt"]).hexdigest()
    if (manifest.get("checkpoint_sha256") != actual
            or manifest.get("architecture") != "azad-decoder-v1"
            or manifest.get("initialization") != "random"
            or manifest.get("validated_for_production") is not False):
        raise ValueError("Checkpoint checksum or experimental-only provenance invalid")
    output.mkdir(mode=0o700, parents=True, exist_ok=False)
    for name, content in data.items():
        path = output / name
        path.write_bytes(content)
        path.chmod(0o600)
    return manifest


def recover(ciphertext, certificate, key, output):
    with tempfile.TemporaryDirectory(prefix="azad-recover-") as tmp:
        archive = Path(tmp) / "checkpoint.tar.gz"
        subprocess.run(["openssl", "cms", "-decrypt", "-binary", "-inform", "DER",
                        "-in", str(ciphertext), "-recip", str(certificate),
                        "-inkey", str(key), "-out", str(archive)], check=True)
        return unpack_verified(archive, output)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--ciphertext", type=Path, required=True)
    p.add_argument("--certificate", type=Path, required=True)
    p.add_argument("--key", type=Path, required=True)
    p.add_argument("--output", type=Path, required=True)
    a = p.parse_args()
    print(json.dumps(recover(a.ciphertext, a.certificate, a.key, a.output), indent=2))
