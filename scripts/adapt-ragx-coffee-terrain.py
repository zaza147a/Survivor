"""Adapt parsed Ragnarok terrain to Coffee without changing its renderer."""

import argparse
import io
import json
from pathlib import Path

import numpy as np
from PIL import Image
from ragx.formats import gat, gnd, rsm, rsw
from ragx.mathutil import quat_to_matrix
from ragx.model_builder import build_template
from ragx.textures import convert_texture


def canonical_path(path):
    normalized = path.replace("\\", "/")
    try:
        return normalized.encode("gbk").decode("cp949").casefold()
    except UnicodeError:
        return normalized.casefold()


def source_files(directory):
    return {canonical_path(p.relative_to(directory).as_posix()): p
            for p in directory.rglob("*") if p.is_file()}


def load_atlas(terrain, files):
    textures = []
    for name in terrain.textures:
        source = files.get(name.replace("\\", "/").casefold())
        if source is None:
            raise FileNotFoundError(name)
        converted = convert_texture(source.read_bytes(), name)
        with Image.open(io.BytesIO(converted.png)) as image:
            textures.append(image.convert("RGBA"))

    # One row keeps each texture's pixel dimensions and allocates a border
    # so filtering on an atlas slot never samples the adjacent texture.
    width = sum(image.width + 2 for image in textures)
    height = max(image.height for image in textures) + 2
    atlas = Image.new("RGBA", (width, height))
    regions = []
    offset = 0
    for image in textures:
        padded = np.pad(np.asarray(image), ((1, 1), (1, 1), (0, 0)), mode="edge")
        atlas.paste(Image.fromarray(padded), (offset, 0))
        regions.append((offset + 1, image.width, image.height))
        offset += image.width + 2
    return atlas, regions


def surface_uv(surface, atlas, regions):
    x, width, height = regions[surface.texture_index]
    return [((x + .5 + u * (width - 1)) / atlas.width,
              (1.5 + v * (height - 1)) / atlas.height)
            for u, v in zip(surface.u, surface.v)]


def export_models(scene, sources, textures, output, *, first_frame=False):
    model_names = list(dict.fromkeys(instance.model_name for instance in scene.models))
    model_ids = {name: index for index, name in enumerate(model_names)}
    texture_paths, texture_ids, models, geometry = [], {}, [], []
    offset = 0
    (output / "models").mkdir()
    for name in model_names:
        source = sources[name.replace("\\", "/").casefold()]
        template = build_template(rsm.parse(source.read_bytes()), name)
        if not template.is_static and not first_frame:
            raise ValueError(f"Coffee static model export cannot represent animations: {name}")
        transforms = []
        meshes = []
        for node in template.nodes:
            # Town meshes are static. Opt in to baking animated props in their initial pose.
            pose = {c.path: c.values[0] for c in node.channels} if first_frame else {}
            matrix = np.asarray(quat_to_matrix(pose.get("rotation", node.rotation))).reshape(4, 4)
            matrix[:3, :3] *= pose.get("scale", node.scale)
            matrix[:3, 3] = pose.get("translation", node.translation)
            if node.parent >= 0:
                matrix = transforms[node.parent] @ matrix
            transforms.append(matrix)
            for primitive in node.primitives:
                texture = primitive.texture.replace("\\", "/").casefold()
                if texture not in texture_ids:
                    bitmap = textures[texture]
                    converted = convert_texture(bitmap.read_bytes(), bitmap.name)
                    texture_ids[texture] = len(texture_paths)
                    target = f"models/t{len(texture_paths)}.png"
                    (output / target).write_bytes(converted.png)
                    texture_paths.append(target)
                indices = primitive.indices
                # Coffee applies the inverse Y/Z conversion at each instance.
                vertices = primitive.positions[indices] @ matrix[:3, :3].T + matrix[:3, 3]
                vertices *= [1, -1, -1]
                batch = np.column_stack((vertices, primitive.uvs[indices])).astype("<f4")
                meshes.append(dict(tex=texture_ids[texture], offset=offset, count=len(batch)))
                geometry.append(batch)
                offset += batch.size
        models.append(dict(file=name, meshes=meshes))
    np.concatenate(geometry).tofile(output / "models.bin")
    instances = [dict(m=model_ids[m.model_name], pos=m.position, rot=m.rotation, scale=m.scale)
                 for m in scene.models]
    light = scene.light
    metadata = dict(textures=texture_paths, models=models, instances=instances,
                    light=dict(longitude=light.longitude, latitude=light.latitude,
                               diffuse=light.diffuse, ambient=light.ambient))
    (output / "models.json").write_text(json.dumps(metadata, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def adapt(map_id, raw, textures, minimap, output, models=None, *, first_frame=False):
    terrain = gnd.parse((raw / (map_id + ".gnd")).read_bytes())
    collision = gat.parse((raw / (map_id + ".gat")).read_bytes())
    width, height = terrain.width, terrain.height
    if (collision.width, collision.height) != (2 * width, 2 * height):
        raise ValueError("GAT and GND dimensions disagree")
    texture_sources = textures if isinstance(textures, dict) else source_files(textures)
    atlas, regions = load_atlas(terrain, texture_sources)
    cells = np.full((height, width, 4, 2), np.nan, dtype="<f4")
    heights = np.empty((height, width, 4), dtype="<f4")
    walls = []
    corner_order = [2, 3, 0, 1]
    light_width, light_height = terrain.lightmap_size
    if min(light_width, light_height) < 3:
        raise ValueError("GND lightmaps lack the one-pixel border")
    slice_pixels = light_width * light_height
    tile_width, tile_height = light_width - 2, light_height - 2
    shadow = np.full((height * tile_height, width * tile_width), 255, dtype=np.uint8)
    light = np.zeros((*shadow.shape, 3), dtype=np.uint8)
    for index, cube in enumerate(terrain.cubes):
        raw_y, x = divmod(index, width)
        y = height - 1 - raw_y
        heights[y, x] = [cube.h_nw, cube.h_ne, cube.h_sw, cube.h_se]
        if cube.top_surface >= 0:
            surface = terrain.surfaces[cube.top_surface]
            cells[y, x] = np.asarray(surface_uv(surface, atlas, regions))[corner_order]
            light_index = surface.light_map_index
            if 0 <= light_index < terrain.lightmap_count:
                tile = np.frombuffer(terrain.lightmap_data, dtype=np.uint8,
                                     count=slice_pixels * 4, offset=light_index * slice_pixels * 4)
                ys, xs = slice(y * tile_height, (y + 1) * tile_height), slice(x * tile_width, (x + 1) * tile_width)
                shadow[ys, xs] = tile[:slice_pixels].reshape(light_height, light_width)[-2:0:-1, 1:-1]
                light[ys, xs] = tile[slice_pixels:].reshape(light_height, light_width, 3)[-2:0:-1, 1:-1]
        if cube.north_surface >= 0 and raw_y + 1 < height:
            north = terrain.cubes[index + width]
            coords = [(x, y, cube.h_nw), (x + 1, y, cube.h_ne),
                      (x, y, north.h_sw), (x + 1, y, north.h_se)]
            uv = surface_uv(terrain.surfaces[cube.north_surface], atlas, regions)
            walls.append([value for point in coords for value in point] + [value for pair in uv for value in pair])
        if cube.east_surface >= 0 and x + 1 < width:
            east = terrain.cubes[index + 1]
            coords = [(x + 1, y, cube.h_ne), (x + 1, y + 1, cube.h_se),
                      (x + 1, y, east.h_nw), (x + 1, y + 1, east.h_sw)]
            uv = surface_uv(terrain.surfaces[cube.east_surface], atlas, regions)
            walls.append([value for point in coords for value in point] + [value for pair in uv for value in pair])

    gat_shape = (collision.height, collision.width)
    altitude = np.asarray([tile[:4] for tile in collision.tiles], dtype="<f4").reshape((*gat_shape, 4))
    tile_type = np.asarray([tile[4] for tile in collision.tiles]).reshape(gat_shape)
    # Exclude absent terrain even if the corresponding GAT tile is passable.
    solid_floor = np.isfinite(cells[:, :, 0, 0]).repeat(2, axis=0).repeat(2, axis=1)
    walk = (np.isin(tile_type[::-1], [0, 2, 3, 4, 6]) & solid_floor).astype(np.uint8)
    output.mkdir(parents=True, exist_ok=False)
    for name, values in (("cells", cells), ("heights", heights), ("walls", np.asarray(walls, dtype="<f4")),
                         ("walk", walk), ("altitude", altitude[::-1][:, :, corner_order])):
        values.tofile(output / (name + ".bin"))
    atlas.save(output / "atlas.png")
    Image.fromarray(shadow).convert("RGBA").save(output / "shadow.png")
    Image.fromarray(light).convert("RGBA").save(output / "light.png")
    (output / "minimap.png").write_bytes(convert_texture(minimap.read_bytes(), minimap.name).png)
    metadata = dict(name=map_id, width=width, height=height, zoom=terrain.zoom,
                    lightmapCell=tile_width, atlas="atlas.png", shadow="shadow.png", light="light.png",
                    cells="cells.bin", heights="heights.bin", walls="walls.bin", minimap="minimap.png",
                    textures=terrain.textures,
                    collision=dict(file="walk.bin", w=collision.width, h=collision.height),
                    altitude=dict(file="altitude.bin", w=collision.width, h=collision.height))
    if models is not None:
        scene = rsw.parse((raw / (map_id + ".rsw")).read_bytes())
        sources = models if isinstance(models, dict) else source_files(models)
        export_models(scene, sources, texture_sources, output, first_frame=first_frame)
        metadata["models"] = "models.json"
    (output / "map.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{map_id}: {width}×{height} terrain, {walk.sum()} walkable cells, {len(walls)} wall faces")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("map_id")
    parser.add_argument("raw", type=Path)
    parser.add_argument("textures", type=Path)
    parser.add_argument("minimap", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--models", type=Path, help="Extracted RSW model directory")
    args = parser.parse_args()
    adapt(args.map_id, args.raw, args.textures, args.minimap, args.output, args.models)


if __name__ == "__main__":
    main()
