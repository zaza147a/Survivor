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
function unmatte({raw,w,h,stride}){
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
 if(black<count*.6)return false;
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
function cleanSmoke({raw,stride},floor=10){
 for(let row=0;row<raw.length;row+=stride)for(let i=row+4;i<row+stride;i+=4){
  const a=raw[i];
  // Feather into the original alpha, leaving the smoke core intact.
  if(a<floor+30)raw[i]=Math.round(a*Math.max(0,a-floor)/30);
 }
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
for(const path of Object.values(effects)){
 for(const layer of json(path).layers)for(const name of layer.tex)textures.add(join(dirname(path),name));
}
let sprites=0;
for(const [id,path] of Object.entries(manifest.sprites)){
 if(!id.startsWith("fx_"))continue;
 textures.add(join(dirname(path),json(path).image));sprites++;
}
let fixed=0;
for(const path of textures){
 const file=join(root,path),img=decode(file);
 // Sprite sheets use authored transparency, never apply a color key to actors.
 if(path.startsWith("sprites/"))continue;
 if(path.replaceAll("\\","/")==="advanced/effects/884479488765d47fcae6ea9b.png")cleanSmoke(img);
 else if(path.replaceAll("\\","/")==="advanced/effects/04a8ba6520b5c46dd04efecf.png")featherCastHalo(img);
 // Cart Cannon explosion shadow has a gray 27–28 alpha pedestal.
 else if(path.replaceAll("\\","/")==="advanced/effects/409d10e311ef516494f557a0.png")cleanSmoke(img,28);
 else if(!unmatte(img))continue;
 fixed++;
 if(!audit){
  save(file,img);
  assert.ok(decode(file).raw.equals(img.raw),path);
 }
}
console.log("Skill FX",{animations:Object.keys(effects).length,sprites,textures:textures.size,fixed});
