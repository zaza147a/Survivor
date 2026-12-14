"""Compare existing RAGX-layout sprites to Coffee atlases; validation only.
Usage: python scripts/check-ragx-coffee-pixels.py early.json coffee.json
Requires Pillow. Each JSON's corresponding PNG must be beside it.
Multilayer frames use an experimental independent nearest-neighbor reference.
Comparison is restricted to the Coffee frame rectangle; no full bounds certification.
"""
import argparse
import json
from pathlib import Path
from PIL import Image

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ragx", type=Path)
    parser.add_argument("coffee", type=Path)
    parser.add_argument("--ragx-png", type=Path)
    parser.add_argument("--coffee-png", type=Path)
    args = parser.parse_args()
    early = json.loads(args.ragx.read_text(encoding="utf-8"))
    coffee = json.loads(args.coffee.read_text(encoding="utf-8"))
    a = Image.open(args.ragx_png or args.ragx.with_suffix(".png")).convert("RGBA")
    b = Image.open(args.coffee_png or args.coffee.parent / coffee["image"]).convert("RGBA")
    def crop(img, rect):
        x,y,w,h = rect[:4]
        if min(x,y)<0 or min(w,h)<=0 or x+w>img.width or y+h>img.height:
            raise ValueError("Invalid atlas rectangle")
        return img.crop((x,y,x+w,y+h))
    def equal_visible(x,y):
        if x.size != y.size:
            return False
        return all(p[3]==q[3] and (p[3]==0 or p[:3]==q[:3])
                   for p,q in zip(x.getdata(),y.getdata()))
    def composite(layers, dst):
        import math
        w,h,ox,oy=dst[2:6]
        scale=dst[6] if len(dst)>6 else 1
        if scale<=0:
            raise ValueError("Invalid Coffee frame scale")
        canvas=Image.new("RGBA",(w,h))
        for layer in layers:
            x,y,k,mirror=layer[:4]
            if len(layer)==11:
                rgba,sx,sy,angle=layer[4:8],*layer[8:11]
            elif len(layer)==4:
                rgba,sx,sy,angle=(255,255,255,255),1,1,0
            else:
                raise ValueError("Unsupported layer layout")
            if not sx or not sy:
                continue
            img=crop(a,early["frames"][k])
            if mirror==1:
                img=img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            if list(rgba)!=[255,255,255,255]:
                img=Image.merge("RGBA",tuple(channel.point([round(i*factor/255) for i in range(256)]) for channel,factor in zip(img.split(),rgba)))
            theta=math.radians(angle)
            c,s=math.cos(theta),math.sin(theta)
            cx,cy=ox+x,oy+y
            matrix=(c*scale/sx,s*scale/sx,(img.width+1)//2-scale*(c*cx+s*cy)/sx,-s*scale/sy,c*scale/sy,(img.height+1)//2-scale*(-s*cx+c*cy)/sy)
            transformed=img.transform((w,h),Image.Transform.AFFINE,matrix,resample=Image.Resampling.NEAREST)
            canvas.alpha_composite(transformed)
        return canvas
    result = {"actions":0,"timing":0,"single":0,"pixels":0,"origins":0,
              "multilayer_or_transformed":0,"composite_pixels":0,"composite_differences":[],"failures":[]}
    for action_index, name in enumerate(("idle","walk","attack","hurt","die")):
        for direction in range(8):
            label=f"{name}/{direction}"
            old=early["actions"][action_index*8+direction]
            new=coffee["actions"][name]
            seq=new["dirs"][direction]
            if old["delay"]*25==new["delay"]:
                result["timing"]+=1
            else:
                result["failures"].append(label+": timing")
            if len(old["frames"])!=len(seq):
                result["failures"].append(label+": length")
                continue
            result["actions"]+=1
            for i,(pose,idx) in enumerate(zip(old["frames"],seq)):
                layers=pose["layers"]
                if len(layers)!=1 or len(layers[0])!=4:
                    result["multilayer_or_transformed"]+=1
                    dst=coffee["frames"][idx]
                    expected=crop(b,dst)
                    if len(dst)>7 and dst[7]==1:
                        expected=expected.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                    actual=composite(layers,dst)
                    if equal_visible(actual,expected):
                        result["composite_pixels"]+=1
                    else:
                        changed=sum(p[3]!=q[3] or (p[3]!=0 and p[:3]!=q[:3]) for p,q in zip(actual.getdata(),expected.getdata()))
                        result["composite_differences"].append({"frame":f"{label}/{i}","different_pixels":changed,"total_pixels":expected.width*expected.height})
                    continue
                result["single"]+=1
                x,y,k,mirror=layers[0]
                src=early["frames"][k]
                dst=coffee["frames"][idx]
                old_img=crop(a,src)
                new_img=crop(b,dst)
                if mirror==1:
                    old_img=old_img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                if len(dst)>7 and dst[7]==1:
                    new_img=new_img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                if equal_visible(old_img,new_img):
                    result["pixels"]+=1
                else:
                    result["failures"].append(f"{label}/{i}: pixels")
                if dst[4:6]==[(src[2]+1)//2-x,(src[3]+1)//2-y]:
                    result["origins"]+=1
                else:
                    result["failures"].append(f"{label}/{i}: origin")
    print(json.dumps(result,ensure_ascii=False,indent=2))
    # Composite diagnostic uses Coffee bounds; exact match alone does not certify full bounds.
    return 1 if result["failures"] else 2 if result["multilayer_or_transformed"] else 0

if __name__=="__main__":
    raise SystemExit(main())
