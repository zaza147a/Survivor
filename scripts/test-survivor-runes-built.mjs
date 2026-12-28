import assert from 'node:assert/strict';import {gunzipSync} from 'node:zlib';
import './native-host.mjs';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const root=process.argv[2];
if(!root)throw Error("Pass a built solo site directory");
const path=root+'/build/';
const target=path+'rune-probe-'+process.pid+'.mjs';
let source=fs.readFileSync(path+'main-B5fPZH1M.js','utf8');
const b=source.lastIndexOf('LV().catch('),end=source.indexOf(';export{',b);
if(b<0||end<0)throw Error('missing entry')
source=source.slice(0,b)+'Promise.resolve()'+source.slice(end)+'\n'+fs.readFileSync('scripts/test-fixtures/actors.js','utf8')+'\nexport const qrune={pt,Oc,yg,Is,Mn,be,survivorEquipPreviewWeapons,survivorRegisterSourceSkills,survivorPreviewCharacter,survivorHighTree,survivorRenewal,survivorRenewalAllowed,we,runeCatalog,runePair,runeRow,upperNames,upperRoutes,secondParents,gauntletRaid,runeRoute,survivorSourceRegion,survivorRaidFor,survivorReadyMaps,Xe,runeHit,upperStrike,gauntletMode,survivorAdaptExpedition,We,re,runeReward,svCoreReadJob,survivorKnownRanks,runeEquip,runeAvoid,runeMitigate,runeDefenseTick,survivorSpreadKind};';
for (const [original, substitute] of [
  ['this.world3d=new UE(this.map,document.getElementById("stage"))', 'this.world3d=new NativeWorld(this.map)'],
  ['this.ambient=new _T(this.map),this.mapEffects=new yN(this.map)', 'this.ambient=new NativeWorld(this.map),this.mapEffects=new NativeWorld(this.map)'],
  ['this.player=new fc(t,s)', 'this.player=new NativeAvatar(t,s)'],
]) {
  assert.ok(source.includes(original), original);
  source = source.replace(original, substitute);
}
source+='\n'+fs.readFileSync('scripts/native-simulation-api.js','utf8').replaceAll('coffeeUseJob','svCoreUseJob');
fs.writeFileSync(target,source,{flag:'wx'});
process.on('exit',()=>fs.unlinkSync(target));
const {qrune:q}=await import(pathToFileURL(target));
q.survivorRegisterSourceSkills()
console.log('registry',Object.keys(q.survivorRenewal).length)
const empty=q.Mn.EMPTY,dirs=Array.from({length:8},()=>Array(128).fill(empty));
q.re.sheet=()=>({loaded:true,textures:[empty],frames:[],action:()=>({delay:100,dirs,sounds:{}})});
q.re.sheetInfo=q.re.sheet;q.re.loadSheets=async()=>{};q.re.manifest=JSON.parse(fs.readFileSync(root+'/assets/manifest.json'));
q.Is.prototype.setStageMood=()=>{};
const app={renderer:new Proxy({},{get:()=>()=>{}}),stage:new q.be,canvas:document.createElement('canvas'),ticker:{add(){},remove(){}},screen:{width:1280,height:720}},events=new Proxy({},{get:()=>()=>{}});
function run(zone,speed,dual=false){
 const r=q.runeRoute(zone),stage=r.sourceId,name='terrain/'+stage,base='client/assets/'+name+'/';
 const scene=JSON.parse(fs.readFileSync(base+'scene.json')),w=scene.width*2,h=scene.height*2;
 const map={...scene,name,ambient:null,warps:[],lights:[],fires:[],walk:{w,h,mask:new Uint8Array(gunzipSync(fs.readFileSync(base+'mesh.bin')).subarray(-w*h))}};
 q.re.maps.set(name,map);q.re.maps.set(q.pt[stage].map,map);
 const skills=dual?['ro_wh_fragment_bolt','ro_wh_galestorm']:['ro_wh_fragment_bolt'],c=q.survivorPreviewCharacter('hunter',skills);
 Object.assign(c,{advanced:true,rebirths:1,rebirthJob:'hunter',upperJob:'windhawk',level:285,newPayonEnabled:true,roSkills:Object.fromEntries(skills.map(k=>[k,5]))});
 q.survivorEquipPreviewWeapons(c,skills);
 let load=q.yg(c);load.survivorAttackRanks={...c.roSkills};load.learned=skills;
 assert.equal(q.survivorKnownRanks(c,()=>true)[skills[0]],5);
 let game=new q.Is(app,q.Oc(c),{},{...load,survivorExpeditionVersion:1,survivorExpedition:{sourceId:stage,raid:true,customRaid:true,runeZone:zone,finalId:r.bosses.at(-1)}},events,stage);
 const choice={holes:{one:3,two:3,defense:3},threshold:0,one:{core:31,pair:'短返盛'},two:dual?{core:30,pair:'爆廣聚'}:null,defense:{core:'盾',pair:'固靈息'}};
 q.runeEquip(game,{...c,level:284},choice);assert.equal(game.runes,undefined);
 q.runeEquip(game,c,choice);assert.equal(game.runes?.id,31);
 game.god=true;game.expNext=1e12;
 const log=[],deal=game.damageEnemy.bind(game);
 game.damageEnemy=(e,n,h)=>{const d=deal(e,n,h);if(d>0&&e===boss)log.push([game.time,h.src,h.part,d]);return d};
 const boss=game.spawnBoss(r.bosses[dual?2:0],game.player.x+1,game.player.y);
 for(let j=0;j<200;j++)for(let tick=0;tick<speed;tick++){boss.x=game.player.x+1;boss.y=game.player.y;boss.hp=boss.maxHp;game.tick(1/30)}
 const hits=log.filter(v=>v[2]==='符文'&&v[1]===skills[0]).length;
 if(dual){
  assert.equal(game.runes.second.id,30);
  console.log('dual casts',game.runes.count,game.runes.second.count);
  assert.ok(game.runes.count>0&&game.runes.second.count>0);
  assert.equal(game.runeDefense.core,'盾');
 }else{
 assert.ok(hits>=2*speed-1);
 assert.equal(hits,game.runes.count);
 }
 assert.equal(boss.def.name,r.titles[dual?2:0]);
 console.log(zone,speed,'casts',game.runes.count,'nova',hits);
 assert.equal(q.survivorSpreadKind(game,{src:skills[0],part:"技能"}),undefined);
 assert.equal(q.survivorSpreadKind(game,{src:"atk_bow"}),"ranged");
 assert.ok(q.runeAvoid(game,"roll",()=>0));
 assert.ok(game.runeDefense.shield>0);
 q.runeEquip(game,c,{defense:{core:"壁",pair:"緩"}});
 game.hp=1;game.runeDefense.debt.set(0,2);
 game.stats.revives=0;game.revivesUsed=99;
 q.runeDefenseTick(game);assert.equal(game.player.dead,true);
 delete game.script.survivorExpedition.customRaid;
 q.runeEquip(game,c,choice);assert.equal(game.runes,undefined);
 game.destroy();
}
for(const zone of ['runeField','runeVault'])for(const speed of [1,3])run(zone,speed);
run('runeVault',3,true);
process.exit(0);
