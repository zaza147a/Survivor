"""Adapt already-exported RAGX monster atlases to Coffee's native sprite schema.
No SPR/ACT parsing or modification of either upstream RAGX or Coffee renderer.
Uses the accepted Poring conventions; complex poses are flattened for Coffee.
Outputs staging assets only; gameplay registration requires separate review.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image
from ragx.commands.sprites_cmd import pack_sheet

ACTIONS = ("idle", "walk", "attack", "hurt", "die")
MAX_POSE = 2046

def transform(layer, sheet, rects):
    x,y,index,mirror = layer[:4]
    if not isinstance(index,int) or not 0 <= index < len(rects):
        raise ValueError("Invalid RAGX layer index")
    rx,ry,w,h = rects[index]
    if w<=0 or h<=0:
        return None
    if min(rx,ry)<0 or rx+w>sheet.width or ry+h>sheet.height:
        raise ValueError("Invalid RAGX rectangle")
    img = sheet.crop((rx,ry,rx+w,ry+h))
    if mirror:
        img=img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    if len(layer)==4:
        rgba,sx,sy,angle=[255]*4,1,1,0
    elif len(layer)==11:
        rgba,sx,sy,angle=layer[4:8],*layer[8:11]
    else:
        raise ValueError("Invalid RAGX layer layout")
    if not all(math.isfinite(v) for v in (x,y,sx,sy,angle)):
        raise ValueError("Nonfinite transform")
    if sx==0 or sy==0:
        return None
    if rgba!=[255]*4:
        img=Image.merge("RGBA",tuple(ch.point([round(i*f/255) for i in range(256)]) for ch,f in zip(img.split(),rgba)))
    return (x,y,img,sx,sy,angle)

def flatten(layers,sheet,rects):
    parts=[p for layer in layers if (p:=transform(layer,sheet,rects)) is not None]
    if not parts:
        return Image.new("RGBA",(1,1)),0,0
    if len(parts)==1 and parts[0][3:]==(1,1,0):
        x,y,img,*_=parts[0]
        return img,math.ceil(img.width/2)-x,math.ceil(img.height/2)-y
    # Bounds of transformed layer edges in world coordinates, conservatively rounded.
    bounds=[]
    for x,y,img,sx,sy,angle in parts:
        theta=math.radians(angle)
        c,s=math.cos(theta),math.sin(theta)
        px,py=img.width/2,img.height/2
        for u in (-px,img.width-px):
            for v in (-py,img.height-py):
                bounds.append((x+c*sx*u-s*sy*v,y+s*sx*u+c*sy*v))
    left=math.floor(min(x for x,y in bounds))
    top=math.floor(min(y for x,y in bounds))
    right=math.ceil(max(x for x,y in bounds))
    bottom=math.ceil(max(y for x,y in bounds))
    w,h=max(1,right-left),max(1,bottom-top)
    if w>MAX_POSE or h>MAX_POSE:
        raise ValueError(f"Pose too large for atlas: {w}x{h}")
    canvas=Image.new("RGBA",(w,h))
    for x,y,img,sx,sy,angle in parts:
        theta=math.radians(angle)
        c,s=math.cos(theta),math.sin(theta)
        cx,cy=x-left,y-top
        matrix=(c/sx,s/sx,img.width/2-(c*cx+s*cy)/sx,-s/sy,c/sy,img.height/2-(-s*cx+c*cy)/sy)
        canvas.alpha_composite(img.transform((w,h),Image.Transform.AFFINE,matrix,resample=Image.Resampling.NEAREST))
    bbox=canvas.getbbox()
    if not bbox:
        return Image.new("RGBA",(1,1)),0,0
    return canvas.crop(bbox),-left-bbox[0],-top-bbox[1]

def adapt(meta_path, output, stem):
    meta=json.loads(meta_path.read_text(encoding="utf-8"))
    # Native RAGX exporter writes sheet path relative to per-monster output root.
    sheet_path=meta_path.parent.parent/meta["sheet"]
    sheet=Image.open(sheet_path).convert("RGBA")
    if len(meta["actions"])<40:
        raise ValueError("Missing five eight-direction action groups")
    images,origins,keys,actions=[],[],{},{}
    event_report=[]
    counts={}
    for ai,name in enumerate(ACTIONS):
        dirs=[]
        delays=[]
        for direction in range(8):
            act=meta["actions"][ai*8+direction]
            delays.append(act["delay"]*25)
            if not act["frames"]:
                raise ValueError(f"Empty action {name}/{direction}")
            seq=[]
            for fi,pose in enumerate(act["frames"]):
                img,ox,oy=flatten(pose["layers"],sheet,meta["frames"])
                if not isinstance(ox,int) or not isinstance(oy,int):
                    raise ValueError("Noninteger origin")
                key=(img.size,ox,oy,hashlib.sha256(img.tobytes()).digest())
                if key not in keys:
                    keys[key]=len(images)
                    images.append(np.asarray(img))
                    origins.append([ox,oy])
                seq.append(keys[key])
                if "event" in pose:
                    event_report.append([name,direction,fi,pose["event"]])
            dirs.append(seq)
        if len(set(delays))!=1 or delays[0]<=0:
            raise ValueError(f"Inconsistent direction timing: {name} {delays}")
        # Coffee sound keys must refer to registered audio assets. Retain source
        # event references separately; do not register speculative sound IDs.
        actions[name]={"delay":delays[0],"dirs":dirs,"sounds":{}}
        counts[name]=[len(d) for d in dirs]
    pixels,rects=pack_sheet(images)
    if pixels.shape[1]>2048 or pixels.shape[0]>4096:
        raise ValueError("Atlas exceeds staging dimension cap")
    frames=[rect+origin for rect,origin in zip(rects,origins)]
    output.mkdir(parents=True,exist_ok=True)
    Image.fromarray(pixels).save(output/(stem+".png"))
    (output/(stem+".json")).write_text(json.dumps({"image":stem+".png","frames":frames,"actions":actions},ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    return {"id":stem,"source_frames":len(meta["frames"]),"coffee_frames":len(frames),"width":pixels.shape[1],"height":pixels.shape[0],"action_counts":counts,"source_events":meta.get("events",[]),"event_refs":event_report,"visual_verified":False}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("ragx_root",type=Path)
    p.add_argument("output",type=Path)
    args=p.parse_args()
    report={"converted":[],"failed":[]}
    for mob,stem in (("1190","orc_lord"),("1511","amon_ra")):
        try:
            report["converted"].append(adapt(args.ragx_root/mob/"monster"/(stem+".json"),args.output,stem))
        except Exception as exc:
            report["failed"].append({"id":stem,"error":str(exc)})
    args.output.mkdir(parents=True,exist_ok=True)
    (args.output/"coffee-adaptation-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False))
    return int(bool(report["failed"]))

if __name__=="__main__":
    raise SystemExit(main())
