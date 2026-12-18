import io,json,math,hashlib
from pathlib import Path
from PIL import Image

from ragx.grf import GrfArchive
from ragx.formats import act,spr
from ragx.textures import convert_texture

actions="idle walk sit pickup ready attack hurt freeze dead freeze2 attack2 attack3 cast".split()
def png(image):
    out=io.BytesIO()
    image.save(out,format='PNG',optimize=True)
    return out.getvalue()

def head(ar,path,name):
    poses=act.parse(ar.read(path+".act")).actions
    src=spr.parse(ar.read(path+".spr"))
    assert len(poses)==104
    tiles=[];frames=[];lookup={};animations={}
    if src.indexed_frames:
        pal=Image.frombytes('RGBA',(256,1),bytes(src.palette))
        pal.putalpha(255);pal.putpixel((0,0),(0,0,0,0))
    else:
        # The native renderer uses an indexed red channel. Quantize a single
        # shared palette for RGBA sprites and retain per-pixel coverage.
        samples=[]
        for j in range(len(src.rgba_frames)):
            w,h,data=src.frame_rgba(1,j)
            samples.extend(c[:3] for c in Image.frombytes('RGBA',(w,h),data).getdata() if c[3])
        sheet=Image.new('RGB',(256,math.ceil(len(samples)/256)))
        sheet.putdata(samples)
        table=sheet.quantize(255)
        pal=Image.new('RGBA',(256,1))
        colors=table.getpalette()
        for j in range(255):pal.putpixel((j+1,0),tuple(colors[j*3:j*3+3])+(255,))
    def render(f):
        assert len(f.layers)<=1
        anchor=f.attach_points[0] if f.attach_points else None
        layer=f.layers[0] if f.layers else None
        if not layer or layer.sprite_index<0 or not layer.color[3] or not layer.scale_x or not layer.scale_y:
            tile=Image.new('RGBA',(1,1));x=y=0
        else:
            l=layer
            if l.sprite_type==0:
                row=src.indexed_frames[l.sprite_index]
                pix=Image.frombytes('L',(row.width,row.height),bytes(row.pixels))
                alpha=pix.point([0]+[l.color[3]]*255)
            else:
                w,h,data=src.frame_rgba(1,l.sprite_index)
                raw=Image.frombytes("RGBA",(w,h),data)
                pix=raw.convert("RGB").quantize(palette=table,dither=Image.Dither.NONE)
                pix=Image.frombytes('L',pix.size,bytes(min(255,n+1) for n in pix.tobytes()))
                alpha=raw.getchannel('A')
            zero=Image.new("L",pix.size)
            tile=Image.merge("RGBA",(pix,zero,zero,alpha))
            if l.mirror:tile=tile.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            if (l.scale_x,l.scale_y)!=(1,1):
                tile=tile.resize((max(1,round(tile.width*l.scale_x)),max(1,round(tile.height*l.scale_y))),Image.Resampling.NEAREST)
            if l.angle:tile=tile.rotate(-l.angle,expand=True)
            x,y=l.x,l.y
        w,h=tile.size
        key=(w,h,x,y,tile.tobytes())
        if key not in lookup:
            lookup[key]=len(tiles);tiles.append(tile)
            frames.append([0,0,w,h,w//2-x,h//2-y])
        return [lookup[key],anchor.x if anchor else 0,anchor.y if anchor else 0]
    cache={}
    def frame(f):
        key=(str(f.layers),str(f.attach_points))
        if key not in cache:cache[key]=render(f)
        return cache[key]
    for j,action in enumerate(actions):
        directions=poses[8*j:8*j+8]
        animations[action]=dict(delay=round(directions[0].delay*25),dirs=[[frame(f) for f in d.frames] for d in directions])
    x=y=height=width=0
    placed={}
    for i in sorted(range(len(tiles)),key=lambda i:-tiles[i].height):
        tile=tiles[i]
        tag=(tile.size,tile.tobytes())
        if tag in placed:
            frames[i][:2]=placed[tag]
            continue
        if x+tile.width>2048:x=0;y+=height+1;height=0
        placed[tag]=[x,y]
        frames[i][:2]=[x,y];height=max(height,tile.height);x+=tile.width+1;width=max(width,x-1)
    atlas=Image.new("RGBA",(width,y+height))
    for tile,entry in zip(tiles,frames):atlas.paste(tile,tuple(entry[:2]))
    assert atlas.getbbox()
    desc=dict(image=name+'.png',palette=name+'.pal.png',palettes=1,frames=frames,actions=animations)
    return {name+'.png':png(atlas),name+'.pal.png':png(pal),name+'.json':json.dumps(desc,separators=(',',':')).encode()}

def convert(ar,resources):
    out={};report={}
    for k,key in resources.items():
        row=report[k]={"resource":key}
        for kind,suffix in [('item',''),('collection','_art')]:
            p='data/texture/유저인터페이스/'+kind+'/'+key+'.bmp'
            if p not in ar:continue
            data=ar.read(p)
            im=convert_texture(data,p)
            out[k+suffix+'.png']=im.png
            row[kind]=hashlib.sha256(data).hexdigest()
        for sex,s in [('m','남'),('f','여')]:
            p='data/sprite/악세사리/'+s+'/'+s+'_'+key
            if p+'.act' not in ar or p+'.spr' not in ar:continue
            stem='acc_'+k+'_'+sex
            out.update(head(ar,p,stem))
            row[sex]='capsule/'+stem+'.json'
        if k+'.png' not in out:
            out[k+'.png']=png(interim(k))
        if k+'_art.png' not in out:
            with Image.open(io.BytesIO(out[k+'.png'])) as icon:
                out[k+'_art.png']=png(icon.resize((72,72),Image.Resampling.NEAREST))
    return out,report
# Draw distinct interim inventory emblems for missing TW resources.
def interim(key):
    from PIL import ImageDraw
    schemes={
        "cape":"480269:ba384b 480270:385495 480175:845acb 480276:45995c 480306:ae73ce 480242:45a9c7 480480:ba7952 480149:d24e23 480452:214488 480154:941f2e 480153:e99232 480088:eccf85",
        "boot":"470291:be89cd 470290:657f94 470120:91c2c6 470098:2aac82 470187:bb5333 470127:af2941 22222:e8bb60 470095:51377e",
        "armor":"450355:8c4ab5 450356:3685bc 450537:899ca7",
        "shield":"460132:c3cbd9 460077:634187 460114:4e9468 460030:94b6c3",
        "ring":"490097:ecb65d 32243:9c67c3 490804:6cd0c7 490669:425ac2",
        "gem":"490704:7c66df 491101:ed6846 1001256:55ccd2",
        "ear":"410213:af1633 410216:613baf",
        "star":"19393:4b9ada 420199:da5051 420323:d56bab"}
    kind,index,tone=next((kind,i,p.split(':')[1]) for kind,rows in schemes.items()
                        for i,p in enumerate(rows.split()) if p.startswith(key+':'))
    im=Image.new('RGBA',(24,24));draw=ImageDraw.Draw(im)
    c=tuple(bytes.fromhex(tone))
    dark=tuple(n//2 for n in c);light=tuple((n+285)//2 for n in c)
    ink='#231d37';trim=['#ffdb87','#bcf2ff','#ffe9ce'][index%3]
    def poly(points,fill):draw.polygon(points,fill,outline=ink)
    def line(points,fill):draw.line(points,fill)
    def jewel(x,y,r=3):
        poly([x,y-r,x+r,y,x,y+r,x-r,y],trim)
        draw.point((x,y),dark);draw.point((x-1,y-1),'white')
    if kind=='cape':
        poly([7,2,15,2,18,5,18,10,22,18,18,21,11,20,6,22,1,18,5,11,5,5],dark)
        poly([8,4,15,4,17,12,19,18,12,17,7,20,4,17,8,10],c)
        line([8,8,6,15,5,17],light);line([11,10,9,16],light)
        line([14,9,15,14,17,17],dark);line([5,18,8,19,12,16,18,17],trim)
        poly([5,4,9,1,12,4,16,1,19,5,12,9],c);jewel(12,6)
    if kind=='boot':
        for x,y in [(5,-3),(0,1)]:
            def off(ps):return [v+(x if i%2==0 else y) for i,v in enumerate(ps)]
            poly(off([8,5,17,5,14,13,14,19,10,19,9,18,5,20,1,19,1,16,7,13]),c)
            poly(off([7,4,18,4,17,8,8,7]),trim)
            line(off([9,8,8,13,3,16]),light);line(off([2,18,6,18,11,16,13,17]),dark);jewel(11+x,11+y,2)
    if kind in ('armor','shield'):
        poly([4,4,11,1,20,4,21,11,17,18,12,22,6,18,2,10],dark)
        poly([6,6,11,3,18,6,17,14,12,19,6,14],c)
        line([4,6,6,15,12,20,18,15,20,6],trim);line([7,6,11,4,15,6],light)
        if kind=='armor':
            for x in [0,13]:poly([x+1,10,x+3,4,x+7,3,x+9,7,x+6,12],light)
            line([9,16,15,16],trim)
        jewel(12,10,4)
    if kind=='ring':
        draw.ellipse((3,5,19,21),trim,ink);draw.ellipse((6,8,16,18),(0,0,0,0),ink)
        poly([8,5,13,1,19,2,22,7,15,13],c);jewel(15,6)
    if kind=='gem':
        poly([2,9,6,4,14,1,21,7,17,16,10,22,4,17],dark)
        poly([2,9,6,4,14,1,16,9,10,22],c)
        line([3,9,8,8,14,2,10,12,17,8,20,8],light);jewel(10,11)
    if kind=='ear':
        for x,j in [(0,1),(23,-1)]:
            poly([x+j,2,x+9*j,8,x+10*j,17,x+6*j,20,x+3*j,15],c)
            line([x+3*j,6,x+7*j,10,x+8*j,15],light);jewel(x+7*j,16)
    if kind=='star':
        poly([12,1,15,8,22,9,17,14,19,22,12,18,4,22,7,14,1,9,9,8],c)
        jewel(12,12,5)
    return im

def supplement(dest, source):
    """Merge decoded scanner assets without rebuilding or replacing unrelated art."""
    import zipfile
    catalog = dest / "catalog.json"
    report = json.loads(catalog.read_text(encoding="utf-8"))
    targets = {}
    for k, row in report.items():
        if not k.isdecimal():
            raise ValueError("Invalid catalog id")
        key = row["resource"].lower()
        for field, suffix in (("item", ""), ("collection", "_art")):
            if field not in row:
                targets[k+suffix+".bmp"] = f"data/texture/유저인터페이스/{field}/{key}.bmp"
        if k in {"420199", "410213", "410216"}:
            for sex, prefix in (("m","남"), ("f","여")):
                if sex not in row:
                    for ext in (".act",".spr"):
                        targets[k+"_"+sex+ext] = f"data/sprite/악세사리/{prefix}/{prefix}_{key}{ext}"
    aliases = {path:name for name,path in targets.items()}
    raw = {}
    total = 0
    with zipfile.ZipFile(source) as bundle:
        for entry in bundle.infolist():
            path = entry.filename.replace(chr(92), "/").lower()
            name = aliases.get(path, path)
            if name not in targets:
                continue
            total += entry.file_size
            if name in raw or entry.file_size > 8*1024**2 or total > 64*1024**2:
                raise ValueError("Duplicate or oversized asset: "+name)
            data = bundle.read(entry)
            magic = {".act":b"AC", ".spr":b"SP", ".bmp":b"BM"}[name[-4:]]
            if not data.startswith(magic):
                raise ValueError("Expected decoded file: "+name)
            raw[name] = data
    if not raw:
        raise ValueError("No new decoded BMP or SPR/ACT files. Packed blocks cannot be imported.")
    out = {}
    for k, row in report.items():
        for field, suffix in (("item",""), ("collection","_art")):
            name = k+suffix+".bmp"
            if name not in raw:
                continue
            data = raw[name]
            with Image.open(io.BytesIO(data)) as im:
                if im.format != "BMP" or max(im.size) > 2048:
                    raise ValueError(name)
            content = convert_texture(data, targets[name]).png
            with Image.open(io.BytesIO(content)) as im:
                if not im.convert("RGBA").getbbox():
                    raise ValueError("Empty image: "+name)
            out[k+suffix+".png"] = content
            row[field] = hashlib.sha256(data).hexdigest()
        for sex in ("m","f"):
            stem = k+"_"+sex
            pair = [stem+ext for ext in (".act",".spr")]
            if not any(name in raw for name in pair):
                continue
            if not all(name in raw for name in pair):
                raise ValueError("Incomplete SPR/ACT pair: "+stem)
            atlas = "acc_"+stem
            out.update(head(BundleReader(raw),stem,atlas))
            row[sex] = "capsule/"+atlas+".json"
    # All parsing and validation precedes any writes.
    for name, content in out.items():
        (dest/name).write_bytes(content)
    catalog.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n", encoding="utf-8")
    print(f"Imported {len(raw)} files, {len(targets)-len(raw)} pending")


class BundleReader:
    def __init__(self, entries):
        self.read = entries.__getitem__


if __name__=="__main__":
    import sys
    if sys.argv[1:2] == ["--supplement"]:
        if len(sys.argv) != 4:
            sys.exit("Usage: --supplement decoded.zip output-directory")
        supplement(Path(sys.argv[3]), sys.argv[2])
        sys.exit()
    dest=Path(sys.argv[2])
    dest.mkdir(exist_ok=True,parents=True)
    with GrfArchive(sys.argv[1]) as archive:
        files,report=convert(archive,json.loads(Path(__file__).with_name("survivor-capsule-keys.json").read_text()))
    for name,content in files.items():(dest/name).write_bytes(content)
    (dest/'catalog.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
