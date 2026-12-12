#!/usr/bin/env python3
"""Extract only the original Falcon candidates from the archived RO source.
Run with Python 3 and bsdtar installed. No network access or repository writes.
"""
import argparse
import hashlib
import json
import subprocess
from pathlib import Path

SHA = "bf9458f158b08f769d4e5c58e4047ed3b5b31bc6c8ff96a9b2ec62281b580417"
SIZE = 321648995
PAIRS = {"falcon": "概", "falcon2": "概2"}

def korean(name):
    return name.encode("gbk").decode("cp949")

def select(names, stem, ext):
    raw = f"sprite/捞蒲飘/{stem}.{ext}"
    aliases = {raw, "/".join(korean(part) if not part.isascii() else part for part in raw.split("/"))}
    hits = [name for name in names if name.replace("\\", "/") in aliases]
    if len(hits) != 1:
        raise ValueError(f"Expected exactly one source for {raw}: {hits}")
    return hits[0]

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    digest = hashlib.sha256()
    with args.archive.open("rb") as file:
        for block in iter(lambda: file.read(1024*1024), b""):
            digest.update(block)
    if args.archive.stat().st_size != SIZE or digest.hexdigest() != SHA:
        raise SystemExit("Archive integrity mismatch (or Git LFS pointer, not actual archive)")
    names = subprocess.check_output(["bsdtar", "-tf", str(args.archive)]).decode("utf-8").splitlines()
    result = []
    for key, stem in PAIRS.items():
        for ext, signature in (("spr", b"SP"), ("act", b"AC")):
            name = select(names, stem, ext)
            data = subprocess.check_output(["bsdtar", "-xOf", str(args.archive), name])
            if not data.startswith(signature):
                raise ValueError(f"Invalid {ext} signature: {name}")
            result.append((key, ext, name, data))
    args.output.mkdir(parents=True, exist_ok=False)
    report = []
    for key, ext, name, data in result:
        output = args.output / f"{key}.{ext}"
        output.write_bytes(data)
        report.append({"file": output.name, "source": name, "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()})
    (args.output / "source-report.json").write_text(json.dumps({"archiveSha256": SHA, "files": report, "visualVerified": False}, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")

if __name__ == "__main__":
    main()
