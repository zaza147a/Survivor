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

from PIL import Image, features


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


def pack_map_textures(root, catalog, pool):
    # Follow explicit references only. The plaza has a separate startup bundle.
    saved = 0
    for key, relative in sorted(catalog["maps"].items()):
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
        if not replacements:
            continue
        for obj, field in refs:
            obj[field] = replacements.get(path.parent / obj[field], obj[field])
        if models:
            scene["models"] = version_metadata(models, model)
        catalog["maps"][key] = relative.rsplit("/", 1)[0] + "/" + version_metadata(path, scene)
        for src in replacements:
            src.unlink()
    return saved


def pack(output):
    root = output / "assets"
    if output == Path(__file__).resolve().parents[1] / "client" or not (output / "talents.html").is_file():
        raise ValueError("Expected a prepared output directory")
    if not features.check("webp"):
        raise RuntimeError("Pillow needs WebP support")
    # Recompress only the prepared site's gzip terrain meshes.
    import gzip
    meshes = sorted((root / "terrain").glob("*/mesh.bin"), key=lambda p: (-p.stat().st_size, p.as_posix()))
    for mesh in meshes:
        raw = mesh.read_bytes()
        if not raw.startswith(b"\x1f\x8b"):
            continue
        decoded = gzip.decompress(raw)
        packed = gzip.compress(decoded, compresslevel=9, mtime=0)
        if len(packed) < len(raw):
            if gzip.decompress(packed) != decoded:
                raise ValueError(f"Terrain mismatch: {mesh}")
            mesh.write_bytes(packed)
    manifest = root / "manifest.json"
    catalog = json.loads(manifest.read_text())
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
    print("LOSSLESS_RGBA", len(converted), "files verified, bytes saved", totals, flush=True)


if __name__ == "__main__":
    pack(Path(sys.argv[1]).resolve())
