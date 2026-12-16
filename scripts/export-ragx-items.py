"""Convert verified item/collection BMPs from the original texture volumes."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("raw", type=Path, help="Extracted parent of texture/")
    parser.add_argument("ragx", type=Path, help="Pinned RAGX Git checkout")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    index = json.loads(Path(__file__).with_name("survivor-ragx-items.json").read_text())
    revision = subprocess.check_output(["git", "-C", args.ragx, "rev-parse", "HEAD"], text=True).strip()
    if revision != index["ragx"]:
        parser.error("RAGX revision mismatch")
    subprocess.run(["git", "-C", args.ragx, "diff", "--exit-code", "HEAD", "--", "ragx"], check=True)
    sys.path.insert(0, str(args.ragx.resolve()))
    from ragx.textures import convert_texture

    if args.output.exists():
        parser.error("Choose a new output directory")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    report = {}
    with TemporaryDirectory(dir=args.output.parent) as temp:
        for item_id, row in index["items"].items():
            # This archive stores Korean resource bytes decoded as GBK.
            stem = bytes.fromhex(row["resourceHex"]).decode("gbk")
            for kind, suffix in [("item", ""), ("collection", "_art")]:
                path = Path("texture") / "蜡历牢磐其捞胶" / kind / (stem + ".bmp")
                raw = (args.raw / path).read_bytes()
                if hashlib.sha256(raw).hexdigest() != row[kind]:
                    raise ValueError(f"Source mismatch for {item_id} {kind}")
                texture = convert_texture(raw, path.name)
                size = (texture.width, texture.height)
                if kind == "item" and (size != (24, 24) or not texture.has_alpha):
                    raise ValueError(f"Invalid icon for {item_id}")
                if kind == "collection" and size not in {(75, 100), (72, 100)}:
                    raise ValueError(f"Invalid illustration for {item_id}")
                name = item_id + suffix + ".png"
                (Path(temp) / name).write_bytes(texture.png)
                report[name] = dict(source=path.as_posix(), sourceSha256=row[kind], size=size,
                                    sha256=hashlib.sha256(texture.png).hexdigest())
        (Path(temp) / "report.json").write_text(json.dumps(
            dict(ragx=revision, files=report), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        Path(temp).rename(args.output)
    print(f"Converted {len(report)} textures")


if __name__ == "__main__":
    main()
