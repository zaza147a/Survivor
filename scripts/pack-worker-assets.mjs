// Keep the original WebP bytes and URLs. Only the Worker upload uses the packs.
import {readFileSync,readdirSync,writeFileSync,mkdirSync} from "node:fs";
import {join} from "node:path";
const root=process.argv[2]||"dist",dir=join(root,"assets/advanced/effects");
const packs=new Map();
for(const file of readdirSync(dir)){
  if(!file.endsWith(".webp"))continue;
  if(!/^[a-f0-9]{24}-[a-f0-9]{16}\.webp$/.test(file))throw Error(file);
  const key=file.slice(0,2);
  if(!packs.has(key))packs.set(key,{});
  packs.get(key)[file]=readFileSync(join(dir,file)).toString("base64");
}
if(!packs.size)throw Error("No skill images");
mkdirSync(join(root,"_fx"),{recursive:true});
for(const [id,pack] of packs){
  const body=JSON.stringify(pack);
  if(body.length>4000000)throw Error("Pack too large: "+id);
  writeFileSync(join(root,"_fx",id+".json"),body);
}
writeFileSync(join(root,".assetsignore"),"/assets/advanced/effects/*.webp\n");
console.log("Worker effect packs",packs.size);

// Only content-addressed assets can be immutable. All other files keep
// Cloudflare's default ETag revalidation, including wiki pages and sw.js.
writeFileSync(join(root,"_headers"),`/*
  Cross-Origin-Resource-Policy: same-origin
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY

/build-*
  Cache-Control: public, max-age=31536000, immutable

/assets/start-*.pack
  Cache-Control: public, max-age=31536000, immutable
`);
