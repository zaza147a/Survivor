"""Losslessly encode deferred actor sheets, map previews and card art in a prepared site only.

Requires Pillow with WebP support. Startup images, effects, plaza textures and all
source assets stay in their original formats.
"""
import hashlib
import json
import os
from concurrent.futures import ProcessPoolExecutor
from io import BytesIO
from pathlib import Path
import sys

from PIL import Image, ImageChops, features


def pack_portraits(root, catalog):
    """One menu-only atlas. Match the first idle frame used by Tt in the client."""
    ids = {}
    cells = []
    for key, meta in sorted(catalog["sprites"].items()):
        if key.startswith(("fx_", "npc_", "chest_", "ui_")):
            continue
        file = root / meta
        record = json.loads(file.read_bytes())
        idle = record["actions"].get("idle")
        if not idle or not idle["dirs"] or not idle["dirs"][0]:
            continue
        x, y, w, h = record["frames"][idle["dirs"][0][0]][:4]
        if not w or not h:
            continue
        with Image.open(file.parent / record["image"]) as sheet:
            tile = sheet.crop((x, y, x + w, y + h)).convert("RGBA")
        tile.thumbnail((60, 60), Image.Resampling.NEAREST)
        ids[key] = len(cells)
        cells.append(tile)
    if not cells:
        return
    cols = 32
    rows = (len(cells) + cols - 1) // cols
    atlas = Image.new("RGBA", (cols * 64, rows * 64))
    for index, tile in enumerate(cells):
        atlas.paste(tile, (index % cols * 64 + (64 - tile.width) // 2,
                           index // cols * 64 + (64 - tile.height) // 2))
    out = BytesIO()
    atlas.save(out, "WEBP", lossless=True, method=3)
    data = out.getvalue()
    name = "map-faces-" + hashlib.sha256(data).hexdigest()[:16] + ".webp"
    (root / name).write_bytes(data)
    catalog["mapFaces"] = {"file": name, "cols": cols, "rows": rows, "ids": ids}


def encode(path):
    with Image.open(path) as image:
        if image.format != "PNG" or image.is_animated or image.mode not in ("RGB", "RGBA", "P"):
            return
        if max(image.size) > 16383 or set(image.info) - {"transparency", "dpi"}:
            return  # preserve colour profiles, gamma and other metadata
        rgba = image.convert("RGBA")
    buffer = BytesIO()
    rgba.save(buffer, "WEBP", lossless=True, exact=True, quality=85, method=2)
    data = buffer.getvalue()
    saved = path.stat().st_size - len(data)
    if saved <= 0:
        return
    if data[12:16] != b"VP8L":
        raise ValueError(f"Not lossless: {path}")
    with Image.open(buffer) as decoded:
        if decoded.size != rgba.size or decoded.convert("RGBA").tobytes() != rgba.tobytes():
            raise ValueError(f"Pixel mismatch: {path}")
    name = path.with_name(path.stem + "-" + hashlib.sha256(data).hexdigest()[:16] + ".webp")
    name.write_bytes(data)
    return path, name, rgba.size, saved


def version_metadata(path, record):
    data = json.dumps(record, ensure_ascii=False, separators=(",", ":")).encode()
    name = path.with_name(f"{path.stem}-{hashlib.sha256(data).hexdigest()[:16]}.json")
    name.write_bytes(data)
    path.unlink()
    return name.name


def pack_wav(path):
    import gzip
    raw = path.read_bytes()
    packed = gzip.compress(raw, compresslevel=9, mtime=0)
    if len(packed) >= len(raw):
        return path, 0
    if gzip.decompress(packed) != raw:
        raise ValueError(f"Audio mismatch: {path}")
    target = path.with_suffix(".wav.pack")
    target.write_bytes(packed)
    path.unlink()
    return target, len(raw) - len(packed)


def pack_druid_effect(path):
    """Prepare the packed STR light layers for Pixi's transparent combat canvas."""
    meta = json.loads(path.read_bytes())
    modes = [set() for _ in meta["textures"]]
    for layer in meta["layers"]:
        # Only base keys choose the blend mode. A frame may be shared by layers.
        blends = {key[20] for key in layer["keys"] if key[1] == 0}
        for index in layer["tex"]:
            modes[index].update(blends)
    sheet = path.with_suffix(".webp")
    with Image.open(sheet) as source:
        atlas = source.convert("RGBA")
    fixed = 0
    for index, ((x, y, w, h), blends) in enumerate(zip(meta["textures"], modes)):
        # Typhoon Wing's black wind shadow carries 1–5/255 alpha all the way
        # to its border. Fade just that pedestal, preserving the dark strokes.
        if path.stem == "typhoon_wing_7x7_bottom" and index == 1 and blends == {0}:
            tile = atlas.crop((x, y, x + w, y + h))
            alpha = tile.getchannel("A")
            if alpha.getextrema()[0] > 0:
                tile.putalpha(alpha.point(lambda a: round(a * max(0, min(1, (a - 5) / 12)))))
                atlas.paste(tile, (x, y))
                fixed += 1
            continue
        if blends != {2}:
            continue
        tile = atlas.crop((x, y, x + w, y + h))
        if tile.getextrema()[3] != (255, 255):
            continue
        red, green, blue, _ = tile.split()
        peak = ImageChops.lighter(ImageChops.lighter(red, green), blue)
        # Match prepare-skill-fx's black border test inside the atlas gutter.
        borders = [(0, 0, w, 1), (0, h-1, w, h), (0, 1, 1, h-1), (w-1, 1, w, h-1)]
        dark = sum(sum(peak.crop(box).histogram()[:25]) for box in borders)
        if dark < .6 * (2*w + 2*h - 4):
            continue
        # The RGB already represents emitted light. Recover straight RGBA so
        # GPU premultiplication preserves that light without occluding the map.
        atlas.paste(Image.merge("RGBa", (red, green, blue, peak)).convert("RGBA"), (x, y))
        fixed += 1
    if fixed:
        atlas.save(sheet, "WEBP", lossless=True, exact=True, method=2)
    return fixed


def pack_effects(root, catalog, pool):
    # Only deferred skill layers. The PNG colour-key pass must run first.
    effects = catalog["advancedEffects"]
    records = {root / path: json.loads((root / path).read_bytes()) for path in set(effects.values())}
    paths = {file.parent / tex for file, record in records.items()
             for layer in record["layers"] for tex in layer["tex"] if tex.endswith(".png")}
    replacements = {}
    saved = 0
    for result in pool.map(encode, sorted(paths), chunksize=12):
        if result:
            src, dst, _, delta = result
            replacements[src] = dst.name
            saved += delta
    versions = {}
    for file, record in records.items():
        for layer in record["layers"]:
            layer["tex"] = [replacements.get(file.parent / tex, tex) for tex in layer["tex"]]
        versions[file] = version_metadata(file, record)
    for key, path in effects.items():
        effects[key] = Path(path).with_name(versions[root / path]).as_posix()
    index = root / "advanced/catalog.json"
    advanced = json.loads(index.read_bytes())
    advanced["str"] = effects
    index.write_text(json.dumps(advanced, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for src in replacements:
        src.unlink()
    return saved


def pack_map_textures(root, catalog, pool):
    # Follow explicit references only. The plaza has a separate startup bundle.
    saved = 0
    shared = {}
    # Public maps must never depend on textures in the owner-only village.
    for key, relative in sorted(catalog["maps"].items(),key=lambda row:(row[0]=="custom_payon",row[0])):
        path = root / relative
        if key == "prontera_plaza" or path.parent.parent != root / "maps":
            continue
        scene = json.loads(path.read_bytes())
        models = path.parent / scene["models"] if scene.get("models") else None
        model = json.loads(models.read_bytes()) if models else {}
        refs = [(scene, field) for field in ("atlas", "shadow", "light", "minimap") if scene.get(field)]
        textures = model.get("textures", [])
        refs.extend((textures, i) for i in range(len(textures)))
        files = {path.parent / obj[field] for obj, field in refs if obj[field].endswith(".png")}
        replacements = {}
        for result in pool.map(encode, sorted(files)):
            if result:
                src, dst, _, delta = result
                replacements[src] = dst.relative_to(path.parent).as_posix()
                saved += delta
        ambient = path.parent / scene["ambient"] if scene.get("ambient") else None
        sounds = json.loads(ambient.read_bytes()) if ambient else {}
        audio = sounds.get("files", [])
        for ref in set(audio):
            if ref.endswith(".wav"):
                src = path.parent / ref
                dst, delta = pack_wav(src)
                replacements[src] = dst.relative_to(path.parent).as_posix()
                saved += delta
        refs.extend((audio, i) for i in range(len(audio)))
        # Remap only files resolved relative to the map by both warmMap and fetchMap.
        aliases = {}
        for obj, field in refs:
            ref = replacements.get(path.parent / obj[field], obj[field])
            file = path.parent / ref
            if file not in aliases:
                data = file.read_bytes()
                first = shared.setdefault((file.suffix, hashlib.sha256(data).digest()), file)
                if first != file and first.read_bytes() == data:
                    saved += len(data)
                    file.unlink()
                    ref = Path(os.path.relpath(first, path.parent)).as_posix()
                aliases[file] = ref
            obj[field] = aliases[file]
        if ambient:
            scene["ambient"] = version_metadata(ambient, sounds)
        if models:
            scene["models"] = version_metadata(models, model)
        catalog["maps"][key] = relative.rsplit("/", 1)[0] + "/" + version_metadata(path, scene)
        for src in replacements:
            if src.suffix == ".png":
                src.unlink()
    return saved


def grid_planes(data, width):
    # Split four Float32 corners into bit planes. Adjacent tiles often share
    # corners. XOR against their first corner preserves all float bit patterns.
    size = len(data) // 4
    out = bytearray()
    for corner, shift in enumerate((0, 1, width, width + 1)):
        plane = bytearray(size)
        for byte in range(4):
            plane[byte::4] = data[4 * corner + byte::16]
        word = int.from_bytes(plane, "little")
        if corner == 0:
            first = word
        else:
            word ^= first >> (32 * shift)
        out.extend(word.to_bytes(size, "little"))
    return out


def pack_mesh(mesh):
    import gzip
    import struct
    raw = mesh.read_bytes()
    scene = json.loads(mesh.with_name("scene.json").read_bytes())
    width = scene["width"]
    count = width * scene["height"]
    data = gzip.decompress(raw)
    if len(data) < 116 * count or len(data) % 4:
        raise ValueError(f"Invalid terrain layout: {mesh}")
    # A cell has eight UV coordinates. Use a small index if UVs repeat.
    tiles = {}
    indices = [tiles.setdefault(tile, len(tiles)) for (tile,) in struct.iter_unpack("32s", data[:32 * count])]
    if len(tiles) <= 65535 and len(tiles) * 32 + count * 2 < count * 32:
        codes = struct.pack(f"<{count}H", *indices)
        cells = struct.pack("<I", len(tiles)) + b"".join(tiles) + codes + bytes(len(codes) % 4)
    else:
        cells = bytes(4) + data[:32 * count]
    payload = b"".join((cells, grid_planes(data[32*count:48*count], width),
                        grid_planes(data[48*count:112*count], 2*width), data[112*count:]))
    candidate = gzip.compress(payload, compresslevel=6, mtime=0)
    if len(candidate) < len(raw):
        name = "mesh-" + hashlib.sha256(candidate).hexdigest()[:16] + ".bin"
        mesh.with_name(name).write_bytes(candidate)
        mesh.unlink()
        return mesh.parent.name, name, len(raw) - len(candidate)
    original = gzip.compress(data, compresslevel=9, mtime=0)
    if len(original) < len(raw):
        mesh.write_bytes(original)
    return None


def share_identical_assets(root):
    """Share bytes inside this immutable output only, preserving every asset URL."""
    groups = {}
    for directory, _, files in os.walk(root):
        for name in files:
            if Path(name).suffix not in {".webp", ".png", ".jpg", ".bin", ".pack"}:
                continue
            path = Path(directory) / name
            size = path.stat().st_size
            if size >= 4096:
                groups.setdefault(size, []).append(path)
    saved = linked = 0
    for size, files in groups.items():
        if len(files) < 2:
            continue
        seen = {}
        for path in sorted(files):
            data = path.read_bytes()
            canonical = seen.setdefault(hashlib.sha256(data).digest(), path)
            if canonical == path or canonical.read_bytes() != data or canonical.samefile(path):
                continue
            # Keep the original if the filesystem does not support hard links.
            temp = path.with_name(path.name + ".dedup")
            try:
                os.link(canonical, temp)
            except OSError:
                continue
            try:
                os.replace(temp, path)
            finally:
                temp.unlink(missing_ok=True)
            linked += 1
            saved += size
    print("SHARED_ASSETS", linked, saved, flush=True)


def pack(output):
    root = output / "assets"
    if output == Path(__file__).resolve().parents[1] / "client" or not (output / "talents.html").is_file():
        raise ValueError("Expected a prepared output directory")
    if not features.check("webp"):
        raise RuntimeError("Pillow needs WebP support")
    meshes = sorted((root / "terrain").glob("*/mesh.bin"))
    manifest = root / "manifest.json"
    catalog = json.loads(manifest.read_text())
    pack_portraits(root, catalog)
    sheets, cards, keep = {}, {}, set()
    for key, meta in catalog["sprites"].items():
        file = root / meta
        record = json.loads(file.read_text())
        path = file.parent / record["image"]
        if key.startswith(("fx_", "npc_", "chest_", "ui_")):
            keep.add(path)
        sheets.setdefault(path, {})[file] = record
    for record in catalog["cards"].values():
        if record.get("image"):
            cards.setdefault(root / record["image"], []).append(record)
    paths = [p for p in (sheets.keys() | cards.keys()) - keep
             if p.parent in (root / "sprites", root / "cards") and p.suffix == ".png" and p.stat().st_size >= 16384]
    # Map thumbnails have three consumers (menu, minimap, Wiki).
    # Keep a PNG fallback for any image that does not benefit.
    catalog["mapPreviews"] = {}
    paths.extend((root / "atlas").glob("*.png"))
    paths.sort(key=lambda p: (-p.stat().st_size, p.name))
    totals = {"sprites": 0, "cards": 0, "atlas": 0}
    converted = []
    with ProcessPoolExecutor(max_workers=min(4, os.cpu_count() or 1)) as pool:
        catalog["packedMeshes"] = {}
        totals["terrain"] = 0
        for result in pool.map(pack_mesh, meshes):
            if result:
                key, name, delta = result
                catalog["packedMeshes"][key] = name
                totals["terrain"] += delta
        totals["effects"] = pack_effects(root, catalog, pool)
        druid = [root / "druid/effects" / (key + ".json") for key in catalog["druidEffects"]]
        fixed = list(pool.map(pack_druid_effect, druid))
        print("DRUID_FX_ALPHA", sum(fixed), "textures in", sum(map(bool, fixed)), "atlases", flush=True)
        totals["sounds"] = 0
        sounds = catalog["sounds"]
        for path in sorted(set(sounds.values())):
            if path.endswith(".wav"):
                dst, delta = pack_wav(root / path)
                totals["sounds"] += delta
                for key in sounds:
                    if sounds[key] == path:
                        sounds[key] = dst.relative_to(root).as_posix()
        totals["maps"] = pack_map_textures(root, catalog, pool)
        totals["sharedSprites"] = 0
        shared = {}
        for result in pool.map(encode, paths):
            if not result:
                continue
            src, dst, size, saved = result
            totals[src.parent.name] += saved
            if src in sheets:
                # Keep each actor's own animation metadata and share identical bytes only.
                data = dst.read_bytes()
                first = shared.setdefault(hashlib.sha256(data).digest(), dst)
                if first != dst and first.parent == dst.parent and first.read_bytes() == data:
                    totals["sharedSprites"] += len(data)
                    dst.unlink()
                    dst = first
            for file, record in sheets.get(src, {}).items():
                record.update(image=dst.name, imageSize=size)
                file.write_text(json.dumps(record, ensure_ascii=False, separators=(",", ":")))
            for card in cards.get(src, []):
                card["image"] = dst.relative_to(root).as_posix()
            if src.parent == root / "atlas":
                catalog["mapPreviews"][src.stem] = dst.relative_to(root).as_posix()
            converted.append(src)
    manifest.write_text(json.dumps(catalog, ensure_ascii=False, separators=(",", ":")))
    for src in converted:
        src.unlink()
    share_identical_assets(root)
    print("LOSSLESS_RGBA", len(converted), "files verified, bytes saved", totals, flush=True)


if __name__ == "__main__":
    pack(Path(sys.argv[1]).resolve())
