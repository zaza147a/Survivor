// Build-only. The exported effect sheets are non-interlaced RGBA8 PNGs.
// Keep the source files intact and avoid canvas readbacks on phones.
import {readFileSync,writeFileSync} from "node:fs";
import {join,dirname} from "node:path";
import {deflateSync,inflateSync} from "node:zlib";
import assert from "node:assert/strict";

function decode(file){
 const png=readFileSync(file),w=png.readUInt32BE(16),h=png.readUInt32BE(20),parts=[];
 assert.equal(png.subarray(24,29).toString("hex"),"0806000000",file);
 for(let i=8;i<png.length;){
  const len=png.readUInt32BE(i);
  if(png.toString("ascii",i+4,i+8)==="IDAT")parts.push(png.subarray(i+8,i+8+len));
  i+=len+12;
 }
 const stride=w*4+1,raw=inflateSync(Buffer.concat(parts),{maxOutputLength:h*stride});
 assert.equal(raw.length,h*stride,file);
 for(let row=0;row<raw.length;row+=stride){
  const filter=raw[row];
  if(!filter)continue;
  assert.ok(filter<=4,file);
  raw[row]=0;
  for(let i=row+1;i<row+stride;i++){
   const a=i>row+4?raw[i-4]:0,b=row?raw[i-stride]:0;
   if(filter===1)raw[i]+=a;
   else if(filter===2)raw[i]+=b;
   else if(filter===3)raw[i]+=(a+b)>>1;
   else {
    const c=row&&i>row+4?raw[i-stride-4]:0;
    const da=Math.abs(b-c),db=Math.abs(a-c),dc=Math.abs(a+b-2*c);
    raw[i]+=da<=db&&da<=dc?a:db<=dc?b:c;
   }
  }
 }
 return {w,h,stride,raw,png};
}
function save(file,{raw,png}){
 const data=deflateSync(raw,{level:3}),chunk=Buffer.alloc(12+data.length);
 chunk.writeUInt32BE(data.length);chunk.write("IDAT",4);data.copy(chunk,8);
 let crc=-1;
 for(const byte of chunk.subarray(4,-4)){
  crc^=byte;
  for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
 }
 chunk.writeUInt32BE((~crc)>>>0,chunk.length-4);
 writeFileSync(file,Buffer.concat([png.subarray(0,33),chunk,png.subarray(-12)]));
}
function unmatte({raw,w,h,stride},additive){
 // Require opaque black padding around the effect. Preserve alpha cutouts,
 // shadows and dark outlines on sprites with an existing transparent border.
 let black=0,count=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(y&&y<h-1&&x&&x<w-1)continue;
  const i=y*stride+1+4*x;
  if(raw[i+3]<250)return false;
  count++;
  if(Math.max(raw[i],raw[i+1],raw[i+2])<=24)black++;
 }
 if(black<count*.6){
  // Beams and sigils can extend to the edges. Only recover those when
  // every use is additive and the entire source is opaque.
  if(!additive)return false;
  for(let row=0;row<raw.length;row+=stride)for(let i=row+4;i<row+stride;i+=4){
   if(raw[i]!==255)return false;
  }
 }
 // Recover straight RGB. Premultiplication must reproduce the original
 // additive light intensity, even on faint edges and rotated frames.
 for(let row=0;row<raw.length;row+=stride)for(let i=row+1;i<row+stride;i+=4){
  const peak=Math.max(raw[i],raw[i+1],raw[i+2]);
  raw[i+3]=Math.round(raw[i+3]*peak/255);
  if(peak)for(let j=i;j<i+3;j++)raw[j]=Math.round(raw[j]*255/peak);
 }
 return true;
}
// Crimson Rock stacks four smoke quads. Their near-transparent padding
// reaches 10/255 alpha and shows a rectangular seam against light ground.
function cleanSmoke({raw,stride},floor=10,fade=30){
 for(let row=0;row<raw.length;row+=stride)for(let i=row+4;i<row+stride;i+=4){
  const a=raw[i];
  // Feather into the original alpha, leaving the smoke core intact.
  if(a<floor+fade)raw[i]=Math.round(a*Math.max(0,a-floor)/fade);
 }
}
// Read the perimeter of one frame, not the whole sprite atlas. At each
// pixel also inspect its inward neighbour (diagonally at corners).
function cleanBorder(img,[x,y,w,h],allowWash){
 if(Math.min(w,h)<8)return false;
 const {raw,stride}=img,edges=[],levels=[];
 let isolated=0;
 function sample(u,v,du,dv){
  const i=(y+v)*stride+4*(x+u)+4,a=raw[i];
  edges.push(i);
  if(a>0&&a<=64&&raw[i+du*4+dv*stride]<=1)isolated++;
  if(a>=2&&a<=28&&Math.max(raw[i-3],raw[i-2],raw[i-1])<=160)levels.push(a);
 }
 for(let u=0;u<w;u++){
  const du=u===0?1:u===w-1?-1:0;
  sample(u,0,du,1);sample(u,h-1,du,-1);
 }
 for(let v=1;v<h-1;v++){
  sample(0,v,1,0);sample(w-1,v,-1,0);
 }
 // Most rims have a transparent gutter. Dust and rubble can instead
 // have a faint gray wash over the entire quad, including its corners.
 if(isolated<.55*edges.length){
  if(!allowWash||levels.length<.7*edges.length)return false;
  levels.sort((a,b)=>a-b);
  const floor=levels[Math.floor(levels.length/2)];
  cleanSmoke(img,floor,floor);
 }
 // Enlarged debris has an extra dark row outside the visible outline.
 // Clear faint edges only. Preserve solid art extending to the boundary.
 for(const i of edges)if(raw[i]<=64)raw[i]=0;
 return true;
}
function cleanSprite(img,{id,frames}){
 if(id==="fx_particle1")return cleanBorder(img,frames[0],false);
 if(!["fx_magicbullet","fx_rapidshower","fx_spread","fx_tracking","fx_tripleaction"].includes(id))return false;
 // Keep every timing slot, including empty poses in the middle of Spread.
 let changed=false;
 for(const [x,y,w,h] of frames){
  if(w!==2||h!==2)continue;
  const i=y*img.stride+4*x+1,indices=[i,i+4,i+img.stride,i+img.stride+4];
  if(!indices.every(j=>img.raw.readUInt32BE(j)===0x000000ff))continue;
  for(const j of indices)img.raw[j+3]=0;
  changed=true;
 }
 return changed;
}
// The 64px Abyss Strike cast halo is enlarged in-game. Its outermost
// texels are darker than the next row, forming a square around the vortex.
function featherCastHalo({w,h,stride,raw}){
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const distance=Math.min(x,y,w-1-x,h-1-y);
  if(distance>=5)continue;
  const i=y*stride+4*x+4;
  raw[i]=Math.round(raw[i]*distance/5);
 }
}
const root=process.argv[2],audit=process.argv.includes("--audit");
const json=path=>JSON.parse(readFileSync(join(root,path)));
const manifest=json("manifest.json"),textures=new Set(Object.values(manifest.fxTextures));
if(!audit)assert.ok(manifest.advancedEffects,"Run on a prepared client only");
const effects={...manifest.str,...(manifest.advancedEffects??json("advanced/catalog.json").str)};
const additive=new Map(),sheets=new Map();
for(const path of Object.values(effects)){
 for(const layer of json(path).layers){
  const keys=layer.keys.filter(k=>k.t===0),onlyAdd=keys.length>0&&keys.every(k=>k.add===true);
  for(const name of layer.tex){
   const tex=join(dirname(path),name);
   textures.add(tex);
   additive.set(tex,onlyAdd&&additive.get(tex)!==false);
  }
 }
}
for(const [id,path] of Object.entries(manifest.sprites)){
 if(!id.startsWith("fx_"))continue;
 const {image,frames}=json(path),tex=join(dirname(path),image);
 textures.add(tex);sheets.set(tex,{id,frames});
}
let fixed=0;
for(const path of textures){
 const file=join(root,path),img=decode(file);
 // Sprite sheets use authored transparency, never apply a color key to actors.
 if(sheets.has(path)){
  if(!cleanSprite(img,sheets.get(path)))continue;
 }
 else if(path.replaceAll("\\","/")==="advanced/effects/884479488765d47fcae6ea9b.png")cleanSmoke(img);
 else if(path.replaceAll("\\","/")==="advanced/effects/04a8ba6520b5c46dd04efecf.png")featherCastHalo(img);
 // Cart Cannon explosion shadow has a gray 27–28 alpha pedestal.
 else if(path.replaceAll("\\","/")==="advanced/effects/409d10e311ef516494f557a0.png")cleanSmoke(img,28);
 else {
  const keyed=unmatte(img,additive.get(path));
  const border=additive.has(path)&&cleanBorder(img,[0,0,img.w,img.h],!keyed);
  if(!keyed&&!border)continue;
 }
 fixed++;
 if(audit&&process.argv.includes("--list"))console.log(path);
 if(!audit){
  save(file,img);
  assert.ok(decode(file).raw.equals(img.raw),path);
 }
}
console.log("Skill FX",{animations:Object.keys(effects).length,sprites:sheets.size,textures:textures.size,fixed});
