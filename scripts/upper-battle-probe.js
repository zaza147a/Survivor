// Appended to the isolated Chromium test bundle, never to the deployment.
window.upperProbe=(route,third,fourth,boss,lowerRanks=false)=>{
 const base=route==="ninja_f"?"ninja":route;
 const emperor=base==="star_gladiator",parent=secondParents[base],job=emperor?third:base;
 const advanced=!!parent&&!emperor;
 function make(tier){
   const c=survivorPreviewCharacter(base);
   if(route==="ninja_f")c.look.gender="f";
   const progress=parent?{[parent]:{level:50,skills:{}}}:{};
   progress[base]={level:base==="super_novice"?99:base==="ninja"?70:50,skills:{}};
   return {...c,emperor,advanced,level:tier===4?285:200,
     rebirthJob:advanced?base:undefined,rebirths:advanced?1:0,upperJob:tier===4?fourth:emperor?undefined:third,
     jobLevel:tier===4?65:70,priorJobLevel:progress[base].level,[advanced?"highProgress":"jobProgress"]:progress};
 }
 const rows=survivorHighTree(make(4)).jobs[job].skills.filter(r=>r.tier);
 const result=[];
 for(const {key,id,max:limit,tier} of rows)
 for(let max=lowerRanks?1:limit;max<=(lowerRanks?limit-1:limit);max++){
  if(lowerRanks&&survivorRenewal[id].kind!=="attack")continue;
  if(boss&&survivorRenewal[id].kind!=="attack")continue;
  let g;
  try{
   const c=make(tier),tree=survivorHighTree(c);
   const learned=learnJobSkill(tree,c,key,max,true);
   if(!learned)throw Error("prerequisites");
   // Expanded Super Novice inherits existing lower-tier registry skills.
   // Verify allocation in the non-rebirth book, not upper combat dispatch.
   if(!survivorUpperData[key]){
     if(route!=="super_novice"||learned.jobProgress[base].skills[id]!==max||!we[id])throw Error("inherited "+id);
     result.push([key,"inherited"]);continue;
   }
   if(key==="KO_MUCHANAGE")learned.stats={...learned.stats,dex:120,luk:120};
   if(!survivorEquipPreviewWeapons(learned,[id]))throw Error("equipment");
   if(key==="SC_REPRODUCE"){
     learned.reproduceSkill="ro_rk_sonicwave";
     const saved=switchJob(switchJob(learned,parent,true),route,true);
     if(saved.reproduceSkill!==learned.reproduceSkill||survivorReproduceRank(saved,saved.reproduceSkill)!==10||
        survivorReproduceRank(saved,"ro_dk_servantweapon"))throw Error("reproduce eligibility/save");
     if(!survivorLearnedRanks(saved,null,false,survivorAttackCard)[saved.reproduceSkill])throw Error("missing copy");
     delete learned.reproduceSkill;
   }
   if(key==="RK_RUNEMASTERY")learned.runeIds=[12731];
   if(["GC_POISONINGWEAPON","GC_VENOMPRESSURE","GC_POISONSMOKE"].includes(key)){learned.newPoisonId=12717;if(!survivorEquipPreviewWeapons(learned,["ro_gc_poisoningweapon"]))throw Error("poison weapon")}
   const preferences=survivorUi?.preferences,previous=preferences?.supportPriorities;
   let load;
   try{
     if(preferences)preferences.supportPriorities={...previous,[survivorSupportPreferenceKey(learned)]:[id]};
     load=yg(learned);
   }finally{if(preferences)preferences.supportPriorities=previous}
   const skill=survivorRenewal[id],kind=skill.kind;
   if(kind==="highUtility"){
     if(survivorRenewalAllowed(id)||load.survivorSupportRanks?.[id]||load.survivorAttackRanks?.[id]||load.survivorPassiveRanks?.[id]||we[id].create||we[id].passive)throw Error("prerequisite in combat");
     result.push([key,"prerequisite"]);continue;
   }
   if(!!survivorSkillCanCrit(id)!==!!skill.critical)throw Error("critical");
   const store=kind==="attack"?load.survivorAttackRanks:kind==="upperPassive"?load.survivorPassiveRanks:load.survivorSupportRanks;
   if(key==="GC_CREATENEWPOISON"){if(store?.[id])throw Error("craft auto casts");result.push([key,"selection"]);continue}
   // Long wizard prerequisite casts share the attack channel. Validate the
   // full rotation at max rank, including Tetra and its four prerequisite branches.
   if(kind==="attack"&&(route==="priest"||route==="wizard"&&lowerRanks))load.survivorCastRules={[id]:{priority:1}};
   if(store?.[id]!==max)throw Error("loadout "+store?.[id]);
   const app={renderer:new Proxy({},{get:()=>()=>{}}),stage:new be,canvas:document.createElement("canvas"),ticker:{add(){},remove(){}},screen:{width:1280,height:720}};
   g=new Is(app,Oc(learned),{},load,new Proxy({},{get:()=>()=>{}}),"prontera");
   g.charExp=new Iw(learned);g.spawnHold=true;g.god=true;g.expNext=1e12;
   g.walk.walkable=g.walk.lineClear=()=>true;
   const e=boss?g.spawnBoss(boss,g.player.x+26,g.player.y):g.spawnEnemy(key==="AB_SILENTIUM"?"elder_willow":"lunatic",g.mobHp,false,{x:g.player.x+26,y:g.player.y});
   e.hp=e.maxHp=1e9;
   if(key==="RK_RUNEMASTERY"||key==="GC_RESEARCHNEWPOISON"){
     if(key==="RK_RUNEMASTERY"?!g.survivorRunes?.has(12731):load.survivorConsumables.research!==max)throw Error("item rank");
     result.push([key,"selection"]);continue;
   }
   if("upperAP" in g.snapshot().charExp||"cost" in skill||"gain" in skill)throw Error("obsolete combat resource");
   if(["AG_CLIMAX","DK_VIGOR","IG_GUARDIAN_SHIELD","WH_CALAMITYGALE","SHC_SHADOW_EXCEED","ABC_ABYSS_SLAYER","SKE_ENCHANTING_SKY","BO_RESEARCHREPORT"].includes(key)&&!g.survivorPermanentSkills.has(id))throw Error("missing entry buff");
   if(key==="WL_RECOGNIZEDSPELL"&&(!g.survivorPermanentSkills.has(id)||!capsuleMaxMatk(g)||!g.stats.ext.upper?.recognizedSpell))throw Error("recognized spell not applied");
   if(g.survivorPermanentSkills.has(id)){
     if(!upperActive(g,key)||g.survivorRenewalBuffs.get(id).until!==Infinity||g.survivorCanAttack(g.weapons.find(w=>w.id===id)))throw Error("persistent");
     result.push([key,"permanent"]);continue;
   }
   if(kind==="upperPassive"){
     const [field,n]=Object.entries(upperBuff[key])[0];
     if(!(g.stats.ext.upper?.[field]>=n*max))throw Error("passive "+field);
     result.push([key,"passive"]);continue;
   }
   if(!g.weapons.some(w=>w.id===id))g.addWeapon(id,false);
   const w=g.weapons.find(w=>w.id===id);
   if(!w||survivorBaseSkillRank(g,w)!==max)throw Error("rank");
   if(key==="GC_POISONSMOKE"){
     const jobs=[];g.schedule=(delay,fn)=>jobs.push([delay,fn]);g.rebuildGrid();
     if(!w.fire(g,{kind:"enemy",e})||!jobs.some(([t])=>t===8+max*2))throw Error("poison cloud");
     result.push([key,"cloud"]);continue;
   }
   if(key==="GN_CRAZYWEED"||key==="GN_HELLS_PLANT")g.loadout.survivorConsumables={};
   // Cover all possible weed impacts with stationary targets.
   if(key==="GN_CRAZYWEED")for(const dx of [-32,32])for(const dy of [-32,32]){
     const mob=g.spawnEnemy(key==="AB_SILENTIUM"?"elder_willow":"lunatic",g.mobHp,false,{x:g.player.x+26+dx,y:g.player.y+dy});
     mob.hp=mob.maxHp=1e9;mob.speed=0;
   }
   if(key==="SS_AKUMUKESU")e.nightmareUntil=60;
   const observed=()=>({
     KO_YAMIKUMO:g.hiddenUntil>g.time,
     KO_ZANZOU:g.lure?.hp>0,
     SS_SHINKIROU:g.mirages?.some(m=>m.until>g.time),
     SS_SHINKIROU_GUNSHU:g.mirages?.length===3,
     SS_AKUMUKESU:e.nightmareUntil===0,
     CG_TAROTCARD:e.tarotMagic>g.time,
     KO_HAPPOKUNAI:hit>0,KO_MUCHANAGE:hit>0,KO_MAKIBISHI:hit>0,
     KO_ZENKAI:e.upperBurnUntil>g.time||e.freezeUntil>g.time||e.upperFreezingUntil>g.time||
       e.survivorSleepUntil>g.time||e.survivorSilenceUntil>g.time||e.survivorPoisonEnd>g.time||!!e.survivorStone
   })[key];
   const original=g.damageEnemy.bind(g);
   let hit=0,casts=0,damage=0,attempts=0;
   g.damageEnemy=(enemy,value,meta)=>{if(meta?.src===id)attempts++;const hp=enemy.hp;original(enemy,value,meta);if(meta?.src===id&&enemy.hp<hp){hit++;damage+=hp-enemy.hp}};
   let healed=false;
   const healing=["SR_GENTLETOUCH_CURE","AB_CHEAL","AB_HIGHNESSHEAL","CD_REPARATIO","CD_DILECTIO_HEAL"].includes(key);
   if(healing)g.hp=1;
   if(key==="AB_CLEARANCE")e.survivorMvpAgiUntil=80;
   if(key==="AB_SILENTIUM")g.auditStatusRoll=()=>0;
   const fire=w.fire;
   w.fire=function(...args){
     const hpBefore=g.hp,ok=fire.apply(this,args);
     if(ok&&healing)healed=g.hp>hpBefore;
     if(ok){
       casts++;
     }
     return ok;
   };
   let done=false;
   for(let i=0;i<(route==="wizard"&&!lowerRanks?(key==="WL_TETRAVORTEX"||key==="AG_WRAITH_DASH"?9000:3600):900)&&!done;i++){
     e.x=g.player.x+(key==="KO_MAKIBISHI"?0:26);e.y=g.player.y;g.tick(1/30);
     const immune=boss&&survivorOriginalHitElement(g,e,{src:id,element:skill.element?.toLowerCase(),survivorAttackKind:skill.magic?"magic":"weapon"})===0&&skill.element&&skill.element!=="Weapon";
     if(immune&&skill.magic&&hit)throw Error("element immunity");
     done=casts>0&&(observed()??(kind==="attack"?hit>0||immune&&attempts>0:healing?healed:
       key==="AB_PRAEFATIO"?survivorKyrieActive(g)&&g.survivorKyrie.hits===6+max:
       key==="AB_CLEARANCE"?e.survivorMvpAgiUntil===0:
       key==="AB_VITUPERATUM"?e.survivorLexUntil>g.time:
       key==="AB_SILENTIUM"?survivorEnemySilenced(g,e):skill.control?!!e.upperEffects?.[key]:upperActive(g,key)));
   }
   if(key==="GC_DARKCROW"&&done){
     for(let i=0;i<12&&!e.upperCrow;i++)g.tick(1/30);
     if(e.upperCrow?.rank!==max||Math.abs(e.upperCrow.until-g.time-20)>.04)throw Error("wound "+JSON.stringify(e.upperCrow)+" hits "+hit);
   }
   if(key==="WL_MARSHOFABYSS"&&done){
     const effect=e.upperEffects[key],end=effect.until;
     const base={...e,upperEffects:{}},speed=survivorMonsterMoveSpeed(base,g.time);
     if(effect.r!==max||Math.abs(survivorMonsterMoveSpeed(e,g.time)*(1+max/10)-speed)>.001||survivorMonsterMoveSpeed(e,end)!==speed)throw Error("marsh speed");
     if(upperDebuff(g,{def:{boss:true}},key,max,30))throw Error("marsh affected boss");
   }
   if(!done)throw Error("no effect "+casts+" "+hit+" "+g.time+" "+g.state);
   if(!boss&&!lowerRanks&&key==="WH_CRESCIVE_BOLT"){
     const finisher=upperId("WH_HAWKBOOMERANG");
     const paired=learnJobSkill(tree,learned,"WH_HAWKBOOMERANG",1,true);
     if(!paired)throw Error("pair prerequisites");
     const rank=yg(paired).survivorAttackRanks[finisher];
     if(!rank)throw Error("missing finisher");
     g.loadout.survivorAttackRanks[finisher]=rank;
     g.addWeapon(finisher,false);
     const spend=g.weapons.find(v=>v.id===finisher),cast=spend.fire;
     let spent=false;
     spend.fire=function(...args){
       const ok=cast.apply(this,args);
       if(ok){
         spent=true;
       }
       return ok;
     };
     for(let i=0;i<2700&&!spent;i++){
       e.x=g.player.x+(key==="KO_MAKIBISHI"?0:26);e.y=g.player.y;g.tick(1/30);
     }
     if(!spent)throw Error("no automatic finisher "+casts);
   }
   result.push([key,kind,casts,hit,damage,max]);
  }catch(err){result.push([key,"FAIL",max,String(err),err.stack?.split("\n")[1]])}
  finally{g?.destroy()}
 }
 return result;
};
