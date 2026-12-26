import {test} from "node:test";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";

for(const [id,name,width,height,placements,meshCount,textureCount,connected] of [
  ["amatsu","天津",158,158,2020,82,126,35796],
  ["custom_payon","新斐楊",150,180,1058,145,269,38847]
]){
  const asset=path=>readFileSync(new URL("../assets/"+id+"/"+path,import.meta.url));
  const map=JSON.parse(asset("map.json")),models=JSON.parse(asset(map.models));
  const {w,h,file}=map.collision,walk=asset(file);
  test(name+"全城地形及每個場景物件都有完整素材",()=>{
    assert.deepEqual([map.name,map.width,map.height,w,h],[id,width,height,width*2,height*2]);
    assert.equal(walk.length,w*h);
    assert.equal(asset(map.cells).length,width*height*32);
    assert.equal(asset(map.heights).length,width*height*16);
    assert.equal(asset(map.altitude.file).length,w*h*16);
    assert.ok(asset(map.walls).length>0);
    assert.equal(asset(map.walls).length%80,0);
    for(const path of [map.atlas,map.shadow,map.light,map.minimap,...models.textures]){
      assert.ok(asset(path).length>0,path);
    }
    assert.equal(models.water.type,0);
    assert.equal(models.water.frames,32);
    for(let i=0;i<models.water.frames;i++){
      assert.ok(readFileSync(new URL("../client/assets/maps/prontera_plaza/water/w"+i+".jpg",import.meta.url)).length);
    }
    assert.deepEqual([models.instances.length,models.models.length,models.textures.length],[placements,meshCount,textureCount]);
    const bytes=asset("models.bin").length;
    for(const item of models.instances)assert.ok(models.models[item.m]);
    for(const item of models.models){
      assert.ok(item.meshes.length,item.file);
      for(const m of item.meshes){
        assert.ok(models.textures[m.tex],item.file);
        assert.ok(m.offset>=0&&m.count>0&&(m.offset+m.count*5)*4<=bytes,item.file);
      }
    }
  });
  test(name+"從出生點可走出原本的城門範圍，NPC 與遠處街道相連",()=>{
    const [x,z]=map.center;
    const cell=(dx,dy)=>Math.floor(h/2-z/5+dy/32)*w+Math.floor(w/2+x/5+dx/32);
    const start=cell(0,147);
    assert.equal(walk[start],1);
    const reachable=new Set([start]);
    for(const i of reachable){
      for(const j of [i-w,i+w,i%w?i-1:i,(i+1)%w?i+1:i])if(walk[j])reachable.add(j);
    }
    assert.equal(reachable.size,connected);
    const spots=id==="amatsu"?[[-372,279],[-111,87],[0,147-3200]]:[[-178,48],[178,48],[0,147+3520]];
    for(const [dx,dy] of [...spots,[0,147+2240]])assert.ok(reachable.has(cell(dx,dy)),dx+"/"+dy);
  });
  if(id==="amatsu")test("天津 36×36 舊城門區保留原碰撞及高度",()=>{
    assert.deepEqual(map.center,[-210,10]);
    for(const [field,scale,expected] of [
      ["walk",2,"bc123b2ed4ddff22c5207e2113b5cefc3dbd6b767aa3c6754ee66f0857dbb18e"],
      ["heights",1,"379d41565c5cbe33164ba770efd756311c849ef7474571e69c87408b60fca625"],
      ["altitude",2,"a3bbd264bf052a7bba33486ab7a74612473107b4c7b5c866441961257e9a45ec"]
    ]){
      const data=asset(field+".bin"),stride=data.length/(height*scale),hash=createHash("sha256");
      for(let y=60*scale;y<96*scale;y++){
        hash.update(data.subarray(y*stride+40*stride/width,y*stride+76*stride/width));
      }
      assert.equal(hash.digest("hex"),expected,field);
    }
  });
}
