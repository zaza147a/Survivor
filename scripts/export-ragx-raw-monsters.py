"""Read verified raw RAR entries and delegate SPR/ACT conversion to upstream RAGX.
No legacy converter, Coffee renderer modification, or publication.
Requires pinned ragx installation and bsdtar.
"""
import argparse
import hashlib
import json
import subprocess
from pathlib import Path
from ragx.sprite_build import export_sprite

SHA256 = "bf9458f158b08f769d4e5c58e4047ed3b5b31bc6c8ff96a9b2ec62281b580417"
SIZE = 321648995
RAGX_REV = "74607e6158df5f6a388cdb14a1a4e03fdb5228b3"
TARGETS = {"1190": "orc_lord", "1511": "amon_ra"}
DIRECTORY = "sprite/阁胶磐/"

class RawPairReader:
    def __init__(self, archive, names):
        self.archive = archive
        self.names = names
        self.cache = {}
    def namelist(self):
        return list(self.names)
    def read(self, name):
        if name not in self.names:
            raise FileNotFoundError(name)
        if name not in self.cache:
            self.cache[name] = subprocess.check_output(
                ["bsdtar", "-xOf", str(self.archive), self.names[name]])
        return self.cache[name]
    def close(self):
        self.cache.clear()

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive", type=Path)
    p.add_argument("output", type=Path)
    args = p.parse_args()
    if args.archive.stat().st_size != SIZE:
        raise ValueError("Original sprite.rar size mismatch")
    digest = hashlib.sha256()
    with args.archive.open("rb") as f:
        for block in iter(lambda: f.read(1024*1024), b""):
            digest.update(block)
    if digest.hexdigest() != SHA256:
        raise ValueError("Original sprite.rar SHA256 mismatch")
    listed = subprocess.check_output(["bsdtar", "-tf", str(args.archive)]).decode("utf-8").splitlines()
    report = {"ragx_revision": RAGX_REV, "archive_sha256": SHA256, "converted": [], "failed": []}
    args.output.mkdir(parents=True, exist_ok=True)
    for mob, stem in TARGETS.items():
        try:
            virtual = "data\\sprite\\monster\\" + stem
            names = {virtual+"."+ext: DIRECTORY+stem+"."+ext for ext in ("act","spr")}
            for path in names.values():
                if listed.count(path) != 1:
                    raise ValueError("Missing or ambiguous raw archive entry: "+path)
            reader = RawPairReader(args.archive, names)
            out = args.output / mob
            status = export_sprite(reader, virtual+".act", virtual+".spr", out)
            meta_path = out / "monster" / (stem+".json")
            meta = json.loads(meta_path.read_text(encoding="utf-8"))
            if status not in ("ok","cached") or not meta["frames"] or not meta["actions"]:
                raise ValueError("Empty or failed RAGX output: "+status)
            if not (out / meta["sheet"]).is_file():
                raise ValueError("Missing RAGX PNG")
            report["converted"].append({"mob":mob,"source":names,"status":status,
                "frames":len(meta["frames"]),"actions":len(meta["actions"]),
                "metadata":str(meta_path.relative_to(args.output)),
                "coffee_compatible":False})
            reader.close()
        except Exception as e:
            report["failed"].append({"mob":mob,"error":str(e)})
    (args.output/"conversion-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False,indent=2))
    return int(bool(report["failed"]))

if __name__=="__main__":
    raise SystemExit(main())
