"""Export the two complete town scenes from the project's data.grf into an empty directory."""
import argparse
import json
from pathlib import Path
from runpy import run_path
from tempfile import TemporaryDirectory

from ragx.formats import gnd
from ragx.grf import GrfArchive


class Member:
    def __init__(self, archive, key):
        self.archive = archive
        self.key = key
        self.name = key.replace("\\", "/").split("/")[-1]

    def read_bytes(self):
        return self.archive.read(self.key)


def export(archive, name, output):
    files = {k.replace("\\", "/").casefold(): Member(archive, k) for k in archive.namelist()}

    def members(prefix):
        return {k[len(prefix):]: v for k, v in files.items() if k.startswith(prefix)}

    textures = members("data/texture/")
    preview = textures[f"유저인터페이스/map/{name}.bmp"]
    adapter = run_path(str(Path(__file__).with_name("adapt-ragx-coffee-terrain.py")))
    with TemporaryDirectory() as temp:
        raw = Path(temp)
        for ext in ("gnd", "gat", "rsw"):
            key = name + "." + ext
            (raw / key).write_bytes(files["data/" + key].read_bytes())
        terrain = gnd.parse((raw / (name + ".gnd")).read_bytes())
        from ragx.formats import rsw
        world = rsw.parse((raw / (name + ".rsw")).read_bytes())
        sources = members("data/model/")
        # This edition lacks one stall pennant. Keep all four placements and
        # use an existing village pennant, recording the actual mesh name.
        flag = "일본/일본_야타이깃발.rsm"
        substitute = name == "amatsu" and flag not in sources
        if substitute:
            sources[flag] = sources["페이욘/깃발.rsm"]
        adapter["adapt"](name, raw, textures, preview, output, sources, first_frame=True)

    scene = json.loads((output / "map.json").read_bytes())
    if name == "payon":
        scene.update(name="custom_payon", center=[30, 308])
    else:
        # Offset of the original 36x36 gate district within the full scene.
        scene.update(center=[-210, 10])
    models = json.loads((output / "models.json").read_bytes())
    if substitute:
        flag_id, = [i for i, item in enumerate(models["models"])
                    if item["file"].replace("\\", "/") == flag]
        models["models"][flag_id]["file"] = "페이욘\\깃발.rsm"
        print("Market pennants replaced:", sum(o["m"] == flag_id for o in models["instances"]))
    plane, = terrain.water_planes or [world.water]
    if plane.water_type != 0:
        raise ValueError("Town requires the shared type 0 water textures")
    models["water"] = dict(level=plane.level, type=plane.water_type, waveHeight=plane.wave_height,
                           waveSpeed=plane.wave_speed, wavePitch=plane.wave_pitch,
                           animSpeed=plane.texture_cycling_interval, frames=32)
    for name, data in (("map", scene), ("models", models)):
        (output / (name + ".json")).write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n", encoding="utf8")
    print(len(models["instances"]), "placements,", len(models["models"]), "models,", len(models["textures"]), "textures")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive")
    parser.add_argument("map", choices=("amatsu", "payon"))
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    with GrfArchive(args.archive) as grf:
        export(grf, args.map, args.output)
