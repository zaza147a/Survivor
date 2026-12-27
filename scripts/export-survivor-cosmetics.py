"""Export the plain footprint STR tracks and damage glyphs in data-grf-v1.

Run manually with the restored release archive. No archive is needed to build
the web client. Only plain STR records are used, with all textures required.
"""
import argparse
from io import BytesIO
import json
import math
from pathlib import Path
import struct
import zlib

from PIL import Image, ImageChops


class Archive:
    def __init__(self, file):
        self.file = file
        file.seek(30)
        offset, count, version = struct.unpack("<QII", file.read(16))
        if version != 0x300:
            raise ValueError("Expected data-grf-v1 (GRF 3)")
        file.seek(offset + 46)
        _, length, size = struct.unpack("<III", file.read(12))
        table = zlib.decompress(file.read(length))
        assert len(table) == size
        self.entries = {}
        pos = 0
        for _ in range(count):
            end = table.index(0, pos)
            name = table[pos:end].decode("cp949", "replace").replace("\\", "/").lower()
            length, _, size, flags, start = struct.unpack_from("<IIIBQ", table, end + 1)
            pos = end + 22
            if flags == 1 or (flags == 0 and size == length and name.endswith(".png")):
                self.entries[name] = (start + 46, length, size, flags)

    def read(self, name):
        offset, length, size, flags = self.entries[name]
        self.file.seek(offset)
        result = self.file.read(length)
        if flags == 1:
            result = zlib.decompress(result)
        assert len(result) == size
        return result


def write_meta(path, data):
    path.write_text(json.dumps(data, allow_nan=False, separators=(",", ":")), "utf8")


def bare_feet(grf, dest):
    # These two plain PNGs already have the left/right offset baked in.
    sheet = Image.new("RGBA", (256, 128))
    frames = []
    for i in range(2):
        img = Image.open(BytesIO(grf.read(f"data/texture/effect/footprint{i}.png")))
        assert img.size == (128, 128) and img.mode == "RGBA"
        sheet.paste(img, (128*i, 0))
        frames.append([128*i, 0, 128, 128, 64, 64])
    sheet.save(dest / "feet.png")
    write_meta(dest / "feet.json", dict(image="feet.png", frames=frames,
               actions={"a0": dict(delay=100, dirs=[[0, 1]], sounds={})}))


def sprite_frames(grf, source):
    data = grf.read("data/sprite/이팩트/" + source + ".spr")
    assert data[:4] == b"SP\x01\x02"
    count, rgba = struct.unpack_from("<HH", data, 4)
    assert not rgba
    palette = [(r, g, b, 255 if i else 0) for i, (r, g, b, _) in
               enumerate(struct.iter_unpack("4B", data[-1024:]))]
    pos = 8
    for _ in range(count):
        w, h, length = struct.unpack_from("<HHH", data, pos)
        pos += 6
        indices = iter(data[pos:pos+length])
        pos += length
        buf = bytearray()
        for idx in indices:
            if idx:
                buf.append(idx)
            else:
                buf.extend(bytes(next(indices)))
        assert len(buf) == w*h
        img = Image.new("RGBA", (w, h))
        img.putdata([palette[i] for i in buf])
        yield img


def message_tracks(grf, source):
    """Read ACT 2.5 frames, including the separate Lucky bubble and lettering."""
    data = grf.read("data/sprite/이팩트/" + source + "_msg.act")
    assert data[:4] == b"AC\x05\x02"
    count, = struct.unpack_from("<H", data, 4)
    pos = 16
    tracks = {}
    for action in range(count):
        n, = struct.unpack_from("<I", data, pos)
        pos += 4
        frames = []
        for _ in range(n):
            layers, = struct.unpack_from("<I", data, pos+32)
            pos += 36
            frame = []
            for _ in range(layers):
                x, y, index, flip, r, g, b, alpha, sx, sy, angle, kind, _, _ = struct.unpack_from(
                    "<4i4B2f4i", data, pos)
                pos += 44
                assert (r,g,b) == (255,255,255) and not (flip or angle or kind)
                assert 0 <= index < 6
                frame.append([index, x, y, alpha, round(sx,4), round(sy,4)])
            frames.append(frame)
            anchors, = struct.unpack_from("<I", data, pos+4)
            pos += 8 + 16*anchors
        if action in (0, 1, 3):
            delay, = struct.unpack_from("<f", data, len(data)-4*(count-action))
            tracks[{0:"miss", 1:"guard", 3:"lucky"}[action]] = dict(ms=round(delay*25), frames=frames)
    assert pos+4+4*count == len(data) and struct.unpack_from("<I", data, pos)[0] == 0
    return tracks


def numbers(grf, dest, source, name):
    # The last two frames are the thousands and millions suffixes.
    images = list(sprite_frames(grf, source))
    assert len(images) == 12
    actions = {"a0": dict(delay=100, dirs=[list(range(12))], sounds={})}
    if name in ("digits", "han"):
        images.extend(sprite_frames(grf, source+"_msg"))
        assert len(images) == 18
        actions["messages"] = dict(delay=100, dirs=[list(range(12,18))], sounds={})
    if name == "digits":
        # Blue and red sets differ only in the burst behind a critical hit.
        blue = list(sprite_frames(grf, source+"_bmsg"))
        assert all(blue[i].tobytes() == images[12+i].tobytes() for i in (0,1,2,4,5))
        actions["blue"] = dict(delay=100, dirs=[[len(images)]], sounds={})
        images.append(blue[3])
    sheet = Image.new("RGBA", (sum(img.width+1 for img in images), max(img.height for img in images)))
    x, frames = 0, []
    for img in images:
        w, h = img.size
        frames.append([x, 0, w, h, (w+1)//2, (h+1)//2])
        sheet.paste(img, (x,0))
        x += w+1
    sheet.save(dest / (name+".png"))
    write_meta(dest / (name+".json"), dict(image=name+".png", frames=frames, actions=actions))


def texture(data):
    img = Image.open(BytesIO(data))
    if img.mode == "RGBA":
        return img
    # Additive BMP layers have a black matte. Keep their light contribution
    # after the browser premultiplies each channel with the new alpha.
    r, g, b = img.convert("RGB").split()
    alpha = ImageChops.lighter(r, ImageChops.lighter(g, b))
    def straight(ch):
        return Image.frombytes("L", img.size, bytes(round(c*255/a) if a else 0
                              for c, a in zip(ch.tobytes(), alpha.tobytes())))
    return Image.merge("RGBA", (straight(r), straight(g), straight(b), alpha))


def track(grf, path, dest):
    data = grf.read(path)
    assert data[:4] == b"STRM"
    fps, last, count = struct.unpack_from("<III", data, 8)
    pos = 36
    images, layers = {}, []
    for _ in range(count):
        n, = struct.unpack_from("<I", data, pos)
        pos += 4
        tex = []
        for _ in range(n):
            t = data[pos:pos+128].split(b"\0")[0].decode("cp949").lower()
            pos += 128
            if t not in images:
                images[t] = texture(grf.read(path.rsplit("/", 1)[0]+"/"+t))
            tex.append(list(images).index(t))
        n, = struct.unpack_from("<I", data, pos)
        pos += 4
        keys = []
        for _ in range(n):
            k = struct.unpack_from("<ii19fif5f3i", data, pos)
            pos += 124
            # Client STR origin is (320,320), these tracks use (320,240).
            # Type 1 records are deltas, including the rotation in 1/1024 turns.
            key = [*k[:3], k[3]+(0 if k[1] else 80), *k[12:23], k[23]*360/1024,
                   *k[24:28], 2 if k[29] == 7 else 1]
            keys.append([round(v, 5) if math.isfinite(v) else 0 for v in key])
        if tex and keys:
            layers.append(dict(tex=tex, keys=keys))
    assert pos == len(data)
    rects = []
    x = y = row = width = 0
    for img in images.values():
        if x+img.width+2 > 1024:
            y += row
            x = row = 0
        rects.append([x+1, y+1, *img.size])
        x += img.width+2
        width = max(width, x)
        row = max(row, img.height+2)
    sheet = Image.new("RGBA", (width, y+row))
    for img, rect in zip(images.values(), rects):
        sheet.paste(img, tuple(rect[:2]))
    name = Path(path).stem.removeprefix("footprint_")
    sheet.save(dest / (name+".webp"), lossless=True)
    write_meta(dest / (name+".json"), dict(fps=fps, max_key=last, textures=rects, layers=layers))
    return name


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("archive", type=Path)
    parser.add_argument("dest", type=Path)
    args = parser.parse_args()
    args.dest.mkdir(parents=True, exist_ok=True)
    with args.archive.open("rb") as f:
        grf = Archive(f)
        bare_feet(grf, args.dest)
        for src, name in [("숫자", "classic"), ("newnumber", "digits"), ("han", "han")]:
            numbers(grf, args.dest, src, name)
        tracks = message_tracks(grf, "newnumber")
        assert tracks == message_tracks(grf, "han")
        write_meta(args.dest/"message-tracks.json", tracks)
        for path in sorted(grf.entries):
            if path.startswith("data/texture/effect/footprint") and path.endswith(".str"):
                print(track(grf, path, args.dest))


if __name__ == "__main__":
    main()
