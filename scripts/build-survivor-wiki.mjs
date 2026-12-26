import {throneDrops} from "./survivor-solo-controls.mjs";
// Read the final solo build with the same isolated host used by the upgrade tests.
import './native-host.mjs';
import {readFileSync,writeFileSync,unlinkSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]), file=resolve(root,"build/main-B5fPZH1M.js");
const src=readFileSync(file,'utf8'), start=src.lastIndexOf('LV().catch('), end=src.indexOf(';export{',start);
assert(start>0&&end>start);
const tmp=file+'.wiki-'+process.pid+'.mjs';
writeFileSync(tmp,src.slice(0,start)+'Promise.resolve()'+src.slice(end)+
  '\nexport const wiki={Rs,tabletBook,tabletChance,petBook,petCost,petRecipes,towerPool,towerDraw,survivorRaidMaterials,survivorMineWeapons,survivorAreas,survivorRaidReductionLabel,survivorMvpNames,survivorMvpRows,survivorMobRules,survivorMobLabels,survivorUpperData,survivorHighData,survivorRegisterHigh,re,survivorGearLabel,survivorGearCode,Xe,Ae,Zt,d,pt,Eo,survivorOriginalEquipment,survivorReadyMaps,survivorMapBand,survivorMapLevel,sourceMapFinalCandidates,survivorRegionCandidates,survivorMonsterMapping,survivorMonsterCatalog,survivorOriginalDropItems,survivorAttributeTable,survivorRenewalDescription,survivorRenewal,rollRenewalDrops,survivorRenewalElements,survivorKickStances};',{flag:'wx'});
let q;
try{q=(await import(pathToFileURL(tmp))).wiki}finally{unlinkSync(tmp)}
q.Eo({lang:'zh-TW'});
import {baseGear,ltGear} from "./survivor-tw-gacha.mjs";
import {cardDropRate,equipmentDropRate} from './survivor-renewal-drops.mjs';
import {upperRoutes,upperNames,advancedNames,secondParents} from './survivor-ro-job-progress.mjs';
import {expeditionExpRate,jobCap,baseCost,jobCost,expPercent} from './survivor-renewal-experience.mjs';
const read=name=>readFileSync(resolve(root,name),'utf8');
const manifest=JSON.parse(read('assets/manifest.json'));
const {tree:{jobs}}=JSON.parse(read('talents.html').match(/id="catalog">(.+?)<\/script>/s)[1]);
const regions={prontera:'普隆德拉原野',payon:'斐揚森林',geffen:'吉芬原野',sewer:'地下水道',byalan:'海底洞窟',payon_cave:'斐揚洞穴',sunken:'沉沒之船',pyramid:'金字塔'};
for(const [id,{name}] of Object.entries(JSON.parse(readFileSync(new URL("./survivor-areas.json",import.meta.url)))))regions[id]=name;
const maps={}, mobs={}, cards={}, gear={}, skills={}, classes={};
const elements=q.survivorRenewalElements;
const slots={weapon:'武器',shield:'盾牌',armor:'護甲',headgear:'頭飾',head_mid:'頭飾中段',head_top:'頭飾上段',head_low:'頭飾下段',garment:'披肩',shoes:'鞋子',accessory:'飾品',acc:'飾品'};
const races={Insect:'昆蟲',Demihuman:'人形',Formless:'無形',Brute:'動物',Demon:'惡魔',Angel:'天使',Undead:'不死',Plant:'植物',Dragon:'龍',Fish:'魚貝'};
const weaponTypes={Shotgun:"霰彈槍",Rifle:"步槍",
  '2hStaff':'雙手杖',Knuckle:'拳套',Huuma:'風魔飛鏢',
  Dagger:'短劍','1hSword':'單手劍','2hSword':'雙手劍',Katar:'拳刃',
  '1hSpear':'單手矛','2hSpear':'雙手矛','1hAxe':'單手斧','2hAxe':'雙手斧',
  Mace:'鈍器',Staff:'法杖',Bow:'弓',Book:'書籍',Musical:'樂器',Whip:'鞭子',
  Revolver:'手槍',Gatling:'格林機槍',Grenade:'榴彈槍'
};
function monster(id){
  if(mobs[id])return;
  const def=q.Xe[id],m=q.survivorMonsterCatalog[q.survivorMonsterMapping[id]];
  const sprite=manifest.sprites[def.sprite??id],atlas=JSON.parse(read('assets/'+sprite));
  const image='assets/'+sprite.slice(0,sprite.lastIndexOf('/')+1)+atlas.image;
  const bytes=readFileSync(resolve(root,image));
  const [width,height]=atlas.imageSize??[bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
  assert(width>0&&height>0&&atlas.frames.every(([x,y,w,h])=>x+w<=width&&y+h<=height),image);
  const row=mobs[id]={name:q.d(def.name),en:m.Name,num:m.Id,lv:m.Level,hp:m.Hp,base:m.BaseExp,job:m.JobExp,mvp:m.MvpExp,capsule:!!m.Modes?.Mvp,boss:m.Class==="Boss",def:m.Defense,mdef:m.MagicDefense,res:m.Res,mres:m.Mres,donor:m.ResistanceSource,linear:m.ResistanceLinear,
    element:m.Element,rank:m.ElementLevel,race:races[m.Race],size:{Small:'小型',Medium:'中型',Large:'大型'}[m.Size],image,frame:atlas.frames[0].slice(0,4),width,height,drops:[]};
  if(m.RaidDamageTaken!=null)row.raidReduction=q.survivorRaidReductionLabel(m);
  row.attackRange=m.Ai===6?0:m.AttackRange;
  row.attackDelay=m.AttackDelay;
  row.actions=[...new Set((q.survivorMobRules[m.Id]??[]).map(r=>q.survivorMobLabels[r.key]+" Lv."+r.level))];
  if(m.Modes?.Mvp){
    const names=q.survivorMvpNames(m.Id);
    row.templateMob=q.survivorMvpRows[m.Id][0]?.templateMob;
    row.actions=[...new Set(q.survivorMvpRows[m.Id].filter(r=>!r.policy.startsWith("disabled")).map(r=>names[r.key]+" Lv."+r.level))];
    if(!row.actions.length)row.actions.push("僅普攻（技能資料待補）");
    if(m.Id===20520)row.actions.push("地震術（編號 750 待核對，未開放）");
  }
  if(m.BlackFlame){
    row.black=true;
    for(const key of throneDrops)row.drops.push({type:"gear",key,rate:100});
  }else if(m.ProvisionalStats){
    row.requiredCri=m.RequiredCri;
    row.provisionalStats=m.ProvisionalStats;
  }
  const available=q.rollRenewalDrops(m,q.survivorOriginalDropItems,{rng:()=>0,mvpReward:true});
  const pool=m.MineWeapons??m.FrontierWeapons??m.DepthWeapons??[];
  for(const key of m.GlacierGear??[])row.drops.push({type:"gear",key,rate:10/m.GlacierGear.length});
  for(const key of pool)row.drops.push({type:"gear",key,rate:(m.FrontierWeapons?10:50)/pool.length});
  if(m.MinePlans)row.plans=m.MinePlans.map(id=>q.survivorRaidMaterials[id]);
  for(const drop of [...m.Drops,...(m.Modes?.Mvp?m.MvpDrops:[])]){
    const item=q.survivorOriginalDropItems[drop.Item];
    if(!item)continue;
    const key=item.Id,card=item.category==='card',type=card?'cards':'gear';
    const entry=(card?q.Zt:q.Ae)[key];
    if(!entry||!(card?available.cards:available.equipment).includes(key))continue;
    const info=(card?manifest.cards:manifest.items)[key];
    if(card&&row.drops.some(d=>d.type===type&&d.key===key))continue;
    const collection=card?cards:gear;
    collection[key]??={name:info.name,slot:info.headLabel??slots[entry.compound??entry.slot],image:'assets/'+(info.image??info.art??info.icon),desc:info.description??[],sockets:entry.cardSlots};
    if(!card)collection[key].gearLevel=q.survivorGearLabel(q.survivorGearCode(entry));
    if(!card&&entry.slot==='weapon'){
      const subtype=q.survivorOriginalEquipment[key]?.SubType;
      assert(weaponTypes[subtype], 'Missing Wiki weapon type for '+key+' / '+subtype);
      collection[key].weaponType=weaponTypes[subtype];
    }
    const pool=drop.EquipmentPool??[key];
    const rate=card?cardDropRate(m,drop):equipmentDropRate(drop.Rate);
    for(const id of pool)row.drops.push({type,key:id,rate:rate/pool.length});
  }
}
for(const {record:{Id:id}} of JSON.parse(readFileSync(new URL("./survivor-sealed-active.json",import.meta.url)))){
  const info=manifest.cards[id];
  cards[id]={name:info.name,slot:slots[q.Zt[id].compound],image:"assets/"+info.image,desc:info.description,sealed:true};
}
const frontier=JSON.parse(readFileSync(new URL("./survivor-frontier.json",import.meta.url)));
for(const w of [...frontier,...JSON.parse(readFileSync(new URL("./survivor-depth-gear.json",import.meta.url)))]){
  const info=manifest.items[w.id],entry=q.Ae[w.id];
  gear[w.id]={name:w.name,slot:slots[entry.slot],sockets:w.sockets,gearLevel:q.survivorGearLabel(q.survivorGearCode(entry)),desc:info.description,image:"assets/"+info.art,weaponType:weaponTypes[w.subtype],gradable:!["morocc","garnet","asprika"].includes(w.series),fragments:w.fragments,from:w.from,capsule:!w.from&&(w.slot==="頭上"||["gap","ring","morocc","garnet","asprika","radiance","sky","curse","strategy"].includes(w.series)),frontierFrom:w.fromId};
}
for(const [id,w] of Object.entries(q.survivorMineWeapons)){
  const info=manifest.items[id],entry=q.Ae[id];
  gear[id]={name:w.name,slot:slots.weapon,sockets:entry.cardSlots,gearLevel:q.survivorGearLabel(q.survivorGearCode(entry)),desc:info.description,image:"assets/"+info.art,weaponType:weaponTypes[q.survivorOriginalEquipment[id].SubType],gradable:w.gradable};
}
// Capsule prizes have a separate source and must never create a monster drop.
for(const {id,name,sockets,from,gradable} of [...baseGear,...ltGear]){
  const info=manifest.items[id],entry=q.Ae[id];
  assert.ok(info&&entry&&info.description?.length,"Missing capsule record "+id);
  assert.equal(entry.cardSlots,sockets);
  gear[id]={name,slot:slots[entry.slot],sockets,gearLevel:q.survivorGearLabel(q.survivorGearCode(entry)),
    desc:info.description,image:"assets/"+info.art,capsule:true,from,gradable};
}
for(const region of new Set(q.survivorRegionCandidates.map(m=>m.region))){
  assert(regions[region],region);
  for(const m of q.survivorReadyMaps(region)){
    const finals=q.sourceMapFinalCandidates(m);
    const key=region+'-'+m.id;
    const atlas="assets/"+(manifest.mapPreviews?.[m.id]??"atlas/"+m.id+".png");
    assert(existsSync(resolve(root,atlas)),atlas);
    maps[key]={atlas,band:q.survivorMapBand(q.survivorMapLevel(m)),mainLevel:q.survivorMapLevel(m),region:regions[region],code:m.id,name:m.name,range:m.range,normal:m.monsters.map(r=>r.id),finals};
    const area=q.survivorAreas[m.id];
    if(area?.hard){
      maps[key].hardBand="高難地圖 · "+(area.reduction??90)+"% 減傷";
      if(m.mvps.length&&(area.mvpExtraReduction||!area.reduction))maps[key].bossRate=area.reduction===99?"99.9%":"99%";
    }
    if(area?.bioCard){
      const pool=[area.bioCard,301061,301062];
      maps[key].bioCards=pool;
      for(const id of pool){
        const info=manifest.cards[id];
        cards[id]={name:info.name,slot:slots[q.Zt[id].compound],image:"assets/"+info.image,desc:[...info.description,(id<301061?area.name:"所有次元進階地圖")+" · 每隻魔物獨立 0.2%。"],bio:true};
      }
    }
    for(const row of [...m.monsters,...finals]){
      monster(row.id);
      if(!area?.bioCard&&q.survivorAreas[m.id]?.hard)mobs[row.id].raidReduction=q.survivorAreas[m.id].mvpExtraReduction&&q.Xe[row.id].boss==="mvp"
        ?"高難地圖減傷 99%，MVP 額外減傷 90%，合計減傷 99.9%":q.survivorAreas[m.id].reduction===99?"高難地圖內減傷 99%":q.Xe[row.id].boss==="mvp"
        ?"高難地圖減傷 90%，MVP 額外減傷 90%，合計減傷 99%":"高難地圖內減傷 90%";
    }
  }
}
for(const route of JSON.parse(readFileSync(new URL("./survivor-raids.json",import.meta.url))).routes)for(const id of route.bosses)monster(id);
q.re.icons=new Map(Object.entries(manifest.icons));
q.survivorRegisterHigh();
const upperRows=Object.values(q.survivorUpperData).filter(r=>!r.triggerOnly);
for(const [route,[third,fourth]] of Object.entries(upperRoutes)){
 const parent=secondParents[route],star=route==="star_gladiator",second=star?route:"high_"+route;
 if(route==="summoner"||route==="soul_linker"){
   if(route==="summoner")jobs[route].skills.push(...upperRows.filter(s=>s.owner===route));
   else jobs[third]={name:upperNames[third],parent:route,gate:"Base 99／Job 50",curve:third,inherits:[parent,route],skills:upperRows.filter(s=>s.owner===third)};
   jobs[fourth]={name:upperNames[fourth],parent:third,gate:route==="summoner"?"Base 200／Job 60":"Base 200／Job 70",curve:fourth,inherits:parent?[parent,route,third]:[route],skills:upperRows.filter(s=>s.owner===fourth)};
   continue;
 }
 if(!parent){
   const base=route==="ninja_f"?"ninja":route;
   const belongs=id=>upperRows.filter(s=>s.owner===id||s.owners?.includes(id));
   if(base===route)jobs[base].skills.push(...belongs(base));
   jobs[third]={name:upperNames[third],parent:base,gate:["gunslinger","druid"].includes(base)?"Base 99／Job 70":base==="ninja"?"Base 99／Job 70 · "+(route==="ninja"?"男":"女"):"Base 99／Job 99",curve:third,
     inherits:[base],skills:[...(jobs[base].advancedSkills??[]),...belongs(third)]};
   jobs[fourth]={name:upperNames[fourth],parent:third,gate:"Base 200／Job 70",curve:fourth,inherits:[base,third],skills:belongs(fourth)};
   continue;
 }
 if(!star)jobs[second]={name:advancedNames[route],inherits:[parent,route],parent:route,
   gate:"Base 99／Job 50 轉生，再練進階一轉 Job 50",curve:"highSecond",
   skills:[...(route==="monk"?q.survivorHighData.prerequisites:route==="wizard"?q.survivorHighData.wizardPrereqs:[]),...(q.survivorHighData.jobs[route]??[]),...upperRows.filter(r=>r.owner===route||r.owners?.includes(route)||route==="dancer"&&r.owner==="gypsy")]};
 jobs[third]={name:upperNames[third],parent:second,gate:star?"Base 99／Job 50":"Base 99／Job 70",curve:"star_emperor",
   inherits:[parent,route,...(star?[]:[second])],
   skills:star?q.survivorHighData.jobs.star_emperor:upperRows.filter(r=>r.owner===third||r.owners?.includes(third)||r.key==="ALL_FULL_THROTTLE")};
 jobs[fourth]={name:upperNames[fourth],parent:third,gate:"Base 200／Job 70",curve:"sky_emperor",
   inherits:[...jobs[third].inherits,third],skills:upperRows.filter(r=>r.owner===fourth||r.owners?.includes(fourth))};
}
for(const [id,job] of Object.entries(jobs)){
  classes[id]={name:job.name,parent:job.parent??secondParents[id],gate:job.gate,curve:job.curve,skills:job.skills.map(s=>s.id),costs:Array.from({length:jobCap(job.curve??id)-1},(_,n)=>jobCost(n+1,job.curve??id))};
  for(const row of job.skills){
    const skill=q.survivorRenewal[row.id];
    const record=skills[row.id]??={name:skill.name,key:row.key,automatic:row.automatic,image:row.icon??(manifest.icons[row.key.toLowerCase()]?"assets/"+manifest.icons[row.key.toLowerCase()]:undefined),jobs:[],max:row.max,requires:{},
      descriptions:Array.from({length:row.max},(_,n)=>q.survivorRenewalDescription(row.id,n+1))};
    const tree=[...job.skills,...job.inherits.flatMap(parent=>jobs[parent].skills)];
    record.requires[id]=Object.entries(["high_bard","minstrel","troubadour"].includes(id)&&row.bardRequires||row.requires).map(([key,level])=>{
      const dependency=tree.find(r=>r.key===key);
      assert(dependency,key);
      return [dependency.id,level];
    });
    record.jobs.push(id);
  }
}
for(const [kick,[stance,rate]] of Object.entries(q.survivorKickStances)){
  const note="局外學習「"+skills[stance].name+"」和「"+skills[kick].name+"」，保持準備技能啟用。局內升級選到「"+skills[kick].name+"」技能卡後，普攻造成傷害時有 "+Math.round(rate*100)+"% 基礎機率觸發連攜。";
  skills[kick].note=skills[stance].note=note;
}
const updates=JSON.parse(readFileSync(new URL('./survivor-updates.json',import.meta.url),'utf8'));
if(!process.env.SURVIVOR_SUPABASE_URL)delete updates['cloud-save'];
let last='9999-12-31';
assert(Object.keys(updates).length);
for(const [key,entry] of Object.entries(updates)){
  assert(/^[a-z][a-z0-9-]*$/.test(key)&&entry.name&&/^\d{4}-\d{2}-\d{2}$/.test(entry.date)&&entry.date<=last,key);
  assert(Object.keys(entry.sections).length && Object.values(entry.sections).every(lines=>
    Array.isArray(lines)&&lines.length&&lines.every(line=>typeof line==='string'&&line.trim())),key);
  last=entry.date;
}
const latest=Object.values(updates)[0];
const news=JSON.parse(src.split('const g3=')[1].split(',hV=g3,pV=g3')[0]);
assert.equal(news,["## "+latest.date+" — "+latest.name,...Object.entries(latest.sections).flatMap(
  ([title,lines])=>["### "+title,...lines.map(line=>"- "+line)])].join("\n"),"Latest game news must match Wiki");
assert(readFileSync(resolve(root,"index.html"),"utf8").includes('href="./wiki.html#updates"'));
const {routes,materials}=JSON.parse(readFileSync(new URL("./survivor-raids.json",import.meta.url)));
const enchantBook=JSON.parse(readFileSync(new URL("./survivor-enchants.json",import.meta.url)));
for(const id of Object.keys(enchantBook.targets)){
  assert(gear[id],"Missing enchant target "+id);
  const entries=enchantSlots({itemId:id}).map((paths,index)=>{
    const options=paths.filter(([,first])=>enchantBook.items[first].effects.length);
    const groups=new Map();
    for(const [material,...ids] of options){
      const names=groups.get(material)??[];
      names.push(enchantBook.items[ids[0]].name+(ids.length>1?" → "+enchantBook.items[ids.at(-1)].name:""));
      groups.set(material,names);
    }
    return "附魔 "+(index+1)+" · "+Array.from(groups,([material,names])=>materials[material]+" × 1（"+names.join("、")+"）").join(" / ");
  });
  const hint=enchantFamilyHint({itemId:id});
  if(hint)entries.unshift(hint);
  gear[id].desc=[...gear[id].desc,...entries];
}
import enchantDB from "./survivor-enchants.json" with {type:"json"};
for(const [itemId,record] of Object.entries(gear)){
 for(const slot of smithAffixSlots({itemId}))
  (record.affixSlots??=[]).push({material:materials[slot[0].material],options:slot.map(x=>x.name)});
}
import {smithAffixSlots,enchantChance,enchantText,enchantSlots,enchantFamilyHint} from "./survivor-enchant.mjs";
// Classify by the actual drop source, never by words in the card description.
for(const [id,info] of Object.entries(manifest.cards))if(info.vtShop)
  cards[id]={name:info.name,slot:slots[q.Zt[id].compound],image:"assets/"+info.image,desc:info.description,vtShop:true};
for(const [id,item] of Object.entries(gear)){
  const loc=q.survivorOriginalEquipment[id]?.Locations;
  if(loc?.Left_Accessory||loc?.Right_Accessory||loc?.Both_Accessory){
    const label=loc.Left_Accessory?"飾品(左) · 限左欄":loc.Right_Accessory?"飾品(右) · 限右欄":"通用飾品 · 左右皆可穿戴，僅可插通用卡片";
    item.slot=label.split(" · ")[0];
    if(!item.desc.some(line=>line.startsWith(label.split(" · ")[0])))item.desc=[label,...item.desc];
  }
}
for(const card of Object.values(cards))card.sources=card.vtShop||card.bio?["一般"]:card.sealed?['封印王卡']:[];
for(const m of Object.values(mobs))for(const drop of m.drops){
  if(drop.type!=='cards')continue;
  const sources=cards[drop.key].sources;
  const mob=q.survivorMonsterCatalog[m.num];
  const extra=mob&&Object.hasOwn(mob,"RaidCard")&&mob.RaidCard!==drop.key;
  const rank=extra?(drop.key===27262?"BOSS":"一般"):m.capsule?"MVP":m.boss?"BOSS":"一般";
  if(!sources.includes(rank))sources.push(rank);
}
const fourthJobs=new Set(Object.values(upperRoutes).map(([,fourth])=>fourth));
for(const [id,c] of Object.entries(classes)){
  c.stage=fourthJobs.has(id)?'四轉':({highSecond:'進階二轉',star_emperor:'三轉',soul_reaper:'三轉'})[c.curve]??(c.parent?'二轉':'一轉');
}
import shadowBook from "./survivor-shadow.json" with {type:"json"};
import {shadowPool,shadowIconId,shadowOptions} from "./survivor-shadow.mjs";
const shadow={};
const shadowSlots={armor:"鎧甲",shoes:"戰靴",weapon:"手套",shield:"神盾",acc1:"耳環",acc2:"墜子"};
const shadowBalls={clear:"清澈",dawn:"純淨",master:"大師"};
for(const [key,o] of Object.entries(shadowBook)){
  const id=Number(key);
  assert(!gear[id]&&!!shadowSlots[o.slot],o.name);
  const job=o.job==="shinkiro"?"流浪忍者、疾風忍者":o.job==="troubadour"?"天籟頌者、樂之舞靈":upperNames[o.job]??classes[o.job]?.name;
  const origin=o.ball?"MVP 轉蛋機 → 材料與兌換 · "+shadowBalls[o.ball]+"號碼球 × 1":
    "影子專屬地圖 · 每隻魔物有 0.1% 機率掉落一件，"+shadowPool.length+" 件等機率，本件約 "+(0.1/shadowPool.length).toFixed(6)+"%。";
  const options=[0,1,2].map(i=>shadowOptions({id,r:10},i).map(x=>[x.label,x.cost])).filter(slot=>slot.length);
  shadow[id]={name:o.name,sources:[o.ball?"號碼球兌換":"地圖掉落"],slot:shadowSlots[o.slot],gearLevel:"Lv."+o.level,
    image:"assets/shadow/"+shadowIconId(id)+".png",desc:[o.description],shadow:true,
    job:job??(o.ball==="master"?"已開放影子套裝的四轉職業":"全職業"),origin,options,
    shadowMap:o.ball?null:Object.keys(maps).find(k=>maps[k].code==="shadow_only")};
}
const enchants={},recipes={},stones={};
for(const [id,baseRecipe] of Object.entries(enchantDB.targets)){
  const hint=enchantFamilyHint({itemId:id});
  const recipe=hint?"performerDual":baseRecipe;
  const item=gear[id];
  assert(item,'Missing Wiki equipment '+id);
  enchants[id]={name:item.name,image:item.image,slot:item.slot,recipe,hint};
  recipes[recipe]??=enchantSlots({itemId:id}).map(slot=>slot.map(([material,...levels])=>{
    assert(materials[material]);
    return [material,...levels.map((key,i)=>{
      const entry=enchantDB.items[key];
      if(!stones[key]){
        const groups=new Map();
        if(!entry.detail)for(const [path,value,grade=0,condition,step] of entry.effects){
          const conditionText=condition==="brooch"?"搭配"+enchantDB.items[step].name:condition==="refine"?"精煉每 +"+step:condition==="min"?"精煉 +"+step+" 以上":
            condition==="grade"?"每一階":condition&&!["stone","trio"].includes(condition)?condition+" 每 "+step+" 點":"";
          const label=enchantText({effects:[[path,value,0,conditionText?null:condition,step]]});
          if(!label)continue;
          const id=grade+"|"+conditionText;
          if(!groups.has(id))groups.set(id,[grade,conditionText,[]]);
          const labels=groups.get(id)[2];
          if(!labels.includes(label))labels.push(label);
        }
        stones[key]={name:entry.name,text:enchantText(entry),active:!!entry.effects.length,
          rows:[...groups.values()].sort((a,b)=>a[0]-b[0]),note:entry.note};
      }
      const chance=enchantChance(i+1,levels.length);
      return [key,chance,Math.ceil(100/chance)];
    })];
  }));
}
const pool=q.towerPool();
const tower=Array.from({length:701},(_,cleared)=>q.towerDraw({pool,cleared}));
assert(tower.every(id=>mobs[id]));
const pets={};
for(const [id,p] of Object.entries(q.petBook)){
  const sprite=manifest.sprites[p.sprite],atlas=JSON.parse(read('assets/'+sprite));
  const image='assets/'+sprite.slice(0,sprite.lastIndexOf('/')+1)+atlas.image;
  const bytes=readFileSync(resolve(root,image));
  const [width,height]=atlas.imageSize??[bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
  const frame=atlas.frames[atlas.actions.idle.dirs[0][0]].slice(0,4);
  const [x,y,w,h]=frame;
  assert(w>0&&h>0&&x>=0&&y>=0&&x+w<=width&&y+h<=height,image);
  const cost=q.petCost(id),kind=p.mvp?'MVP':p.parent?'進化型':'一階蛋';
  const path=[id];
  for(let k=p.parent;k;k=q.petBook[k].parent){
    assert(Object.hasOwn(q.petBook,k)&&!path.includes(k),id);
    path.unshift(k);
  }
  const effects=p.stages.map(s=>s.text);
  assert.equal(effects.length,4,id);
  pets[id]={name:p.name,kind,limited:!!p.limited,cost,path,effects,
    next:q.petRecipes.filter(k=>q.petBook[k].parent===id),image,width,height,frame};
}
const runItems={};
for(const [key,item] of Object.entries(q.Rs)){
 const slot={potion:"藥水",elixir:"靈藥",blessing:"祝福",dish:"料理",deity:"神器"}[item.slot]??"其他";
 const icon=manifest.items[item.icon]?.icon;
 const desc=item.range.map(v=>q.d(item.text(v)));
 const note=key==="p_cd"||key==="b_cd"?"寶箱攻速合計上限 50%，共通延遲最多減少 100%。":key==="g_avarice"||key==="b_plenty"?"Zeny 加成無上限。":"";
 runItems[key]={name:q.d(item.name),slot,image:icon?"assets/"+icon:null,desc,note};
}
const tablets={};
for(const set of q.tabletBook.sets){
 const costs=rows=>rows.map(([name,count])=>{
  const item=q.tabletBook.items[name];
  return {name,count,card:item.card,source:item.card?"卡冊":Object.values(item.sources).join("、")+" · 5%"};
 });
 const fragments=set.keys.map(name=>({name,rows:costs(q.tabletBook.frag[name])}));
 const activation=costs(set.cost);
 const chance=Array.from({length:15},(_,level)=>q.tabletChance(set,{level}));
 tablets[set.id]={name:set.name,slot:set.chapter,fragments,activation,chance,
  desc:[set.desc,...set.keys,...[...activation,...fragments.flatMap(x=>x.rows)].map(x=>x.name+" "+x.source)]};
}
const data={runItems,tablets,pets,shadow,enchants,recipes,stones,tower,routes,materials,expeditionExpRate,updates,maps,mobs,cards,gear,classes,skills,table:q.survivorAttributeTable,elements,
  base:Array.from({length:274},(_,i)=>baseCost(i+1,"dragon_knight")),
  curves:Object.fromEntries(["highFirst","highSecond","star_emperor","sky_emperor"].map(id=>[id,
    Array.from({length:jobCap(id)-1},(_,i)=>jobCost(i+1,id))])),
  levelExpRates:Array.from({length:571},(_,i)=>expPercent(286,1+i))};
for(const [type,rows] of Object.entries(data))console.log(type,Object.keys(rows).length);
for(const [key,r] of Object.entries({...mobs,...cards,...gear,...shadow,...skills})){
  assert(r.name,key);
  if(r.image)assert(existsSync(resolve(root,r.image)),r.image);
}
for(const map of Object.values(maps)){
  assert(map.normal.length && map.finals.length,map.name);
}
for(const skill of Object.values(skills)){
  assert(skill.descriptions.every(line=>line&&!/undefined|NaN/.test(line)),skill.name);
}
for(const row of [...Object.values(cards),...Object.values(gear),...Object.values(shadow)])assert(row.slot,row.name);
const template=readFileSync(new URL('./survivor-wiki.html',import.meta.url),'utf8');
assert(template.includes('__DATA__'));
writeFileSync(resolve(root,'wiki.html'),template.replace('__DATA__',()=>JSON.stringify(data).replaceAll('<','\\u003c')));
process.exit(0);
