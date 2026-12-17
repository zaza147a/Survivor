"""Convert GRF GND/GAT into compact battle terrain. Requires RAGX, Pillow, numpy and scipy."""
import gzip
import io
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage
from ragx.formats import gat, gnd
from ragx.grf import GrfArchive
from ragx.textures import convert_texture

root = Path(__file__).resolve().parents[1]
assets = root / 'client/assets'


def convert(code, grf, files):
    dest = assets / 'terrain' / code
    if (dest / 'scene.json').exists():
        return
    dest.mkdir(parents=True, exist_ok=True)

    def read(key):
        return grf.read(files[key.lower().replace('\\', '/')])

    terrain = gnd.parse(read('data/'+code+'.gnd'))
    grid = gat.parse(read('data/'+code+'.gat'))
    w, h = terrain.width, terrain.height
    assert (grid.width, grid.height) == (2*w, 2*h)
    # GRF uses a bottom-up grid. Flip both row order and corner order.
    tiles = np.array(grid.tiles, '<f4').reshape(2*h, 2*w, 5)[::-1]
    altitude = tiles[:, :, [2, 3, 0, 1]]
    mask = np.isin(tiles[:, :, 4], [0, 3])
    labels, _ = ndimage.label(mask)
    sizes = np.bincount(labels.ravel())
    main = sizes[1:].argmax()+1
    mask = labels == main
    clearance = ndimage.distance_transform_edt(mask)
    y, x = np.indices(mask.shape)
    score = np.minimum(clearance, 12)-np.hypot(y-h, x-w)/20
    sy, sx = np.unravel_index(score.argmax(), mask.shape)
    assert mask[sy, sx] and mask.sum() > 350
    side = math.ceil(math.sqrt(len(terrain.textures)))
    edge = 128
    atlas = Image.new('RGB', (side*edge, side*edge))
    for i, name in enumerate(terrain.textures):
        path = 'data/texture/'+name
        # Some beach maps reference the absent first frame of the water animation.
        if path.lower().endswith('해변물바닥01.bmp'):
            path = 'data/texture/필드바닥/해변물바닥02.bmp'
        tex = convert_texture(read(path), path)
        tile = Image.open(io.BytesIO(tex.png)).convert('RGB').resize((edge,edge),Image.Resampling.LANCZOS)
        atlas.paste(tile, (i%side*edge, i//side*edge))
    atlas.save(dest/'atlas.webp', quality=89)
    uv = []
    for s in terrain.surfaces:
        a = np.array([s.u, s.v]).T
        offset = np.array([s.texture_index%side, s.texture_index//side])
        uv.append((np.clip(a, .5/edge, 1-.5/edge)+offset)/side)
    uv.append(np.full((4,2),np.nan))
    uv = np.array(uv, '<f4')
    cubes = terrain.cubes
    tops = np.array([c.top_surface for c in cubes]).reshape(h,w)[::-1]
    cells = uv[tops][:,:,[2,3,0,1]]
    heights = np.array([(c.h_nw,c.h_ne,c.h_sw,c.h_se) for c in cubes],'<f4').reshape(h,w,4)[::-1]
    walls = []
    for i,c in enumerate(cubes):
        x, y = i%w, h-i//w-1
        if c.north_surface >= 0 and y:
            n = cubes[i+w]
            walls.extend([x,y,c.h_nw,x+1,y,c.h_ne,x,y,n.h_sw,x+1,y,n.h_se,*uv[c.north_surface].ravel()])
        if c.east_surface >= 0 and x<w-1:
            n = cubes[i+1]
            walls.extend([x+1,y+1,c.h_se,x+1,y,c.h_ne,x+1,y+1,n.h_sw,x+1,y,n.h_nw,*uv[c.east_surface].ravel()])
    lights = np.frombuffer(terrain.lightmap_data,dtype=np.uint8).reshape(-1,256)
    indices = np.array([s.light_map_index for s in terrain.surfaces]+[0])[tops]
    indices = np.clip(indices,0,len(lights)-1)
    for name,raw,channels in [('shadow',lights[:,:64],1),('light',lights[:,64:],3)]:
        pixels = raw.reshape(-1,8,8,channels)[indices][:,:,6:0:-1,1:7]
        pixels = pixels.transpose(0,2,1,3,4).reshape(h*6,w*6,channels)
        pixels[tops.repeat(6,0).repeat(6,1)<0] = 0
        Image.fromarray(pixels.squeeze()).save(dest/(name+'.webp'),quality=88)
    payload = b''.join(arr.tobytes() for arr in (cells,heights,altitude,np.asarray(walls,'<f4'),mask.astype('u1')))
    (dest/'mesh.bin').write_bytes(gzip.compress(payload,compresslevel=5,mtime=0))
    preview = assets/'atlas'/(code+'.png')
    if not preview.exists():
        path='data/texture/유저인터페이스/map/'+code+'.bmp'
        if path in files:
            preview.write_bytes(convert_texture(read(path),path).png)
        else:
            # Use this map's own relief and walk mask when the GRF has no minimap.
            z = altitude.mean(axis=2)
            shade = np.clip(170 - (z - z[mask].mean())*.6 + 2*np.gradient(z)[0], 80, 230)
            pixels = np.where(mask[:,:,None], shade[:,:,None]*[1,.91,.68], [32,47,71])
            pixels[mask & ~ndimage.binary_erosion(mask)] = [248,238,201]
            Image.fromarray(pixels.astype('uint8')).save(preview)
    info = dict(width=w,height=h,start=[int(sx),int(sy)],tiles=int(mask.sum()),zoom=terrain.zoom)
    (dest/'scene.json').write_text(json.dumps(info)+'\n')
    print(code,info,flush=True)


if __name__=='__main__':
    release=json.loads((root/'scripts/survivor-region-release.json').read_text())
    failed=[]
    with GrfArchive(sys.argv[1]) as grf:
        files={k.replace('\\','/').lower():k for k in grf.namelist()}
        for code in sys.argv[2:] or sum(release['regions'].values(),[]):
            try:
                convert(code,grf,files)
            except Exception as err:
                failed.append(code)
                print('ERROR',code,repr(err),flush=True)
    if failed:
        raise SystemExit(failed)
