"""Pack the eight directional 4_F_VALKYRIE ACT tracks from RAGX export_sprite."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from ragx.commands.sprites_cmd import pack_sheet

source = Path(sys.argv[1]) / "4_f_valkyrie"
dest = Path(__file__).resolve().parents[1] / "client/assets/sprites/npc_job_angel"
data = json.loads(source.with_suffix(".json").read_text())
atlas = Image.open(source.with_suffix(".png")).convert("RGBA")
images, origins, dirs, cache = [], [], [], {}
assert len(data["actions"]) == 8
delay = data["actions"][0]["delay"]
for action in data["actions"]:
    assert action["frames"] and action["delay"] == delay
    track = []
    for frame in action["frames"]:
        key = tuple(map(tuple, frame["layers"]))
        if key not in cache:
            pose = Image.new("RGBA", (512, 512))
            for x, y, index, flip, *extra in key:
                left, top, w, h = data["frames"][index]
                tile = atlas.crop((left, top, left+w, top+h))
                if flip:
                    tile = tile.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                if extra:
                    assert extra[:6] == [255, 255, 255, 255, 1, 1]
                    tile = tile.rotate(-extra[6], expand=True)
                pose.alpha_composite(tile, (256+x-tile.width//2, 256+y-tile.height//2))
            box = pose.getbbox()
            assert box and min(box) > 0 and max(box) < 512
            cache[key] = len(images)
            origins.append([256-box[0], 256-box[1]])
            images.append(np.asarray(pose.crop(box)))
        track.append(cache[key])
    dirs.append(track)

sheet, rects = pack_sheet(images)
Image.fromarray(sheet).save(dest.with_suffix(".png"))
metadata = dict(image=dest.name+".png", frames=[r+o for r,o in zip(rects, origins, strict=True)],
                actions=dict(idle=dict(delay=round(delay*25), dirs=dirs, sounds={})))
dest.with_suffix(".json").write_text(json.dumps(metadata, separators=(",", ":"))+"\n")
