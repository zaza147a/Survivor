"""Reproduce the map gear PNGs from the player's data.grf using RAGX."""
import argparse
import hashlib
import json
from pathlib import Path
from ragx.grf import GrfArchive
from ragx.textures import convert_texture


def digest(data):
    return hashlib.sha256(data).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("grf", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    report = Path(__file__).resolve().parents[1] / "assets/ragx-map-items/report.json"
    catalog = json.loads(report.read_text(encoding="utf-8"))
    verified = {}
    with GrfArchive(args.grf) as archive:
        for item, pair in catalog.items():
            for field, suffix in (("item", ""), ("collection", "_art")):
                row = pair[field]
                source = row["source"]
                raw = archive.read(source)
                if digest(raw) != row["sourceSha256"]:
                    raise ValueError(f"Source mismatch for {item} {field}")
                image = convert_texture(raw, source)
                if [image.width, image.height] != row["size"] or digest(image.png) != row["sha256"]:
                    raise ValueError(f"Conversion mismatch for {item} {field}")
                verified[f"{item}{suffix}.png"] = image.png
    args.output.mkdir(parents=True, exist_ok=False)
    for name, data in verified.items():
        (args.output / name).write_bytes(data)
    (args.output / "report.json").write_bytes(report.read_bytes())
    print(f"Verified {len(verified)} images for {len(catalog)} items")


if __name__ == "__main__":
    main()
