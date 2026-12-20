import {readFileSync,readdirSync} from "node:fs";
import {join} from "node:path";
import {gunzipSync} from "node:zlib";
import {unpackTerrain} from "./survivor-mesh.mjs";

const root=join(process.argv[2],"assets");
const {packedMeshes}=JSON.parse(readFileSync(join(root,"manifest.json")));
const variants=JSON.parse(process.argv[3]);
let checked=0;
for(const entry of readdirSync(join(root,"terrain"),{withFileTypes:true})){
  if(!entry.isDirectory())continue;
  const name=entry.name,dir=join(root,"terrain",name);
  const {width,height}=JSON.parse(readFileSync(join(dir,"scene.json")));
  const file=packedMeshes[name];
  const bytes=gunzipSync(readFileSync(join(dir,file??"mesh.bin")));
  const restored=file?Buffer.from(unpackTerrain(
    bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),width,height
  )):bytes;
  const original=new URL("../client/assets/terrain/"+(variants[name]??name)+"/mesh.bin",import.meta.url);
  if(!restored.equals(gunzipSync(readFileSync(original))))throw Error("Terrain mismatch: "+name);
  checked++;
}
console.log("TERRAIN_VERIFIED",checked,"maps",Object.keys(packedMeshes).length,"packed");
