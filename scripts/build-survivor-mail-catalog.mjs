// node scripts/build-survivor-mail-catalog.mjs dist
import {readFileSync,writeFileSync,readdirSync} from "node:fs";
import {join} from "node:path";
import {capsuleMaterials,capsuleBalls} from "./survivor-capsule.mjs";
const root=process.argv[2];
const read=file=>readFileSync(join(root,file),"utf8");
const {gear,cards}=JSON.parse(read("wiki.html").split('id="data">')[1].split("</script>")[0]);
const {items}=JSON.parse(read("assets/manifest.json"));
const src=read(join(readdirSync(root).find(f=>/^build-[a-f0-9]+$/.test(f)),"main-B5fPZH1M.js"));
const raid=JSON.parse(src.split("survivorRaidMaterials=")[1].split(";")[0]);
const shadow=JSON.parse(readFileSync(new URL("./survivor-shadow.json",import.meta.url)));
const catalog=[];
function add(kind,id,name,slot=0){
 if(!name||!Number.isInteger(slot))throw Error(kind+id);
 catalog.push([kind,String(id),name,slot]);
}
for(const [id,row] of Object.entries(gear))add("gear",id,row.name,row.sockets??0);
for(const [id,row] of Object.entries(cards))add("cards",id,row.name);
for(const id of [984,985,1010,1011,7619,7620])add("materials",id,items[id].name);
for(const [id,name] of Object.entries(raid))add(shadow[id]?"shadow":"raidMaterials",id,name);
for(const [id,name] of Object.entries(capsuleMaterials))add("bag",id,name);
for(const [id,[name]] of Object.entries(capsuleBalls))add("bag",id,name+"號碼球");
if(catalog.length<1000||!raid[1001253])throw Error("Incomplete mail catalog");
const quote=x=>"'"+String(x).replaceAll("'","''")+"'";
writeFileSync(join(root,"..","survivor-mail-catalog.sql"),
 "begin;\ntruncate survivor_private.mail_catalog;\ninsert into survivor_private.mail_catalog values\n"+
 catalog.map(row=>"("+row.map(quote).join(",")+")").join(",\n")+";\ncommit;\n");
