// Appended to the isolated Chromium test bundle, never to the deployment.
window.upperProbe=(route,third,fourth,boss,lowerRanks=false,setRoll=()=>{})=>{
 // Exercise a successful roll for chance controls, center random ground effects on the target.
 const rolls={CG_TAROTCARD:.12,KO_MUCHANAGE:.1,KO_MAKIBISHI:.5,SU_CN_METEOR:.5,KO_ZENKAI:.05,SO_ARRULLO:.05,
  TR_ROKI_CAPRICCIO:.06,TR_NIPELHEIM_REQUIEM:.06,WM_LULLABY_DEEPSLEEP:.05,WM_VOICEOFSIREN:.05,
  KO_GENWAKU:.05,NC_ANALYZE:.05,PF_MINDBREAKER:.05,SP_SOULCURSE:.05};
 const base=route==="ninja_f"?"ninja":route;
 const emperor=base==="star_gladiator",parent=secondParents[base],job=emperor?third:base;
 const advanced=!!parent&&!emperor&&base!=="soul_linker";
 function make(tier){
   const c=survivorPreviewCharacter(base);
   if(route==="ninja_f")c.look.gender="f";
   const progress=parent?{[parent]:{level:50,skills:{}}}:{};
   progress[base]={level:base==="super_novice"?99:base==="summoner"?60:["ninja","gunslinger","druid"].includes(base)?70:50,skills:{}};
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
   setRoll(rolls[key]);
   const c=make(tier),tree=survivorHighTree(c);
   let learned=learnJobSkill(tree,c,key,max,true);
   if(learned&&survivorUpperData[key]?.mado&&tier===4)learned=learnJobSkill(tree,learned,"NC_MADOLICENCE",1,true)??learned;
   if(learned&&key==="SO_ELEMENTAL_SHIELD")learned=learnJobSkill(tree,learned,"SO_SUMMON_AGNI",1,true);
   if(learned&&key==="SH_TEMPORARY_COMMUNION")learned=learnJobSkill(tree,learned,"SH_COMMUNE_WITH_KI_SUL",1,true);
   if(learned&&key==="WS_CARTTERMINATION")learned=learnJobSkill(tree,learned,"WS_CARTBOOST",1,true);
   if(learned&&key==="MT_OVERDRIVE_PROTOCAL")learned=learnJobSkill(tree,learned,"MT_SUMMON_ABR_INFINITY",1,true);
   if(!learned)throw Error("prerequisites");
   // Expanded Super Novice inherits existing lower-tier registry skills.
   // Verify allocation in the non-rebirth book, not upper combat dispatch.
   if(!survivorUpperData[key]){
     if(route!=="super_novice"||learned.jobProgress[base].skills[id]!==max||!we[id])throw Error("inherited "+id);
     result.push([key,"inherited"]);continue;
   }
   const row=survivorUpperData[key];
   if(row.druid){
     const form=[6538,6541,6544].includes(row.druid)?({6538:"ice",6541:"wind",6544:"earth"})[row.druid]:row.form;
     if(drForms[form]?.[1]){
       const formId=drForms[form][1];
       if(!learned.roSkills?.[formId])learned=learnJobSkill(tree,learned,survivorRenewal[formId].key,1,true);
       if(!learned?.roSkills?.[formId])throw Error("missing form "+form);
       learned.druidForm=form;
     }
   }
   if(key==="KO_MUCHANAGE")learned.stats={...learned.stats,dex:120,luk:120};
   const allowed=survivorUpperData[key].weaponTypes??(key==="DK_CHARGINGPIERCE"?survivorSkillEquipment[key].types:null);
   if(allowed){
     const baseWeapon=Object.values(Ae).find(t=>t.slot==="weapon"&&allowed.includes(survivorOriginalEquipment[t.id]?.SubType)&&survivorJobCanEquip(learned,t));
     if(!baseWeapon)throw Error("no valid weapon "+allowed);
     const inst=Lh(baseWeapon.id,baseWeapon.cardSlots);
     learned.inventory.push(inst);learned.equipped.weapon=inst.uid;
   }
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
   const preferences=survivorUi?.preferences,previous=preferences?.supportPriorities,ancilla=preferences?.ancillaEnabled;
   let load;
   try{
     if(key==="AB_ANCILLA"&&!learned.id)learned.id="ancilla-probe";
     const prefKey=survivorSupportPreferenceKey(learned);
     if(preferences)preferences.supportPriorities={...previous,[prefKey]:[id]};
     if(key==="AB_ANCILLA"&&preferences){
       preferences.ancillaEnabled={};
       if(yg(learned).survivorSupportRanks?.[id])throw Error("Ancilla must be opt-in");
       preferences.ancillaEnabled={[prefKey]:true};
     }
     load=yg(learned);
   }finally{
     if(preferences)preferences.supportPriorities=previous;
     if(key==="AB_ANCILLA"&&preferences)preferences.ancillaEnabled=ancilla;
   }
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
   if(key==="SP_SWHOO"||key.endsWith("_INSIGNIA")||kind==="attack"&&(route==="priest"||route==="sage"||route==="wizard"&&lowerRanks))load.survivorCastRules={[id]:{priority:1}};
   if(["SR_TIGERCANNON","SR_RAMPAGEBLASTER"].includes(key))load.survivorSupportRanks.fury=5;
   if(store?.[id]!==max)throw Error("loadout "+store?.[id]);
   // Flash Combo triggers learned attacks even when those skills are not on the bar.
   if(key==="SR_FLASHCOMBO")load.survivorAttackRanks={[id]:max};
   if(key==="SS_FOUR_CHARM")load.survivorSupportRanks={ro_ko_kahu_enten:1,[id]:max};
   if(key==="SO_SPELLFIST")load.survivorAttackRanks={firebolt:1,coldbolt:1,lightning:1};
   // Keep competing heals, barriers and coin generation from consuming the condition first.
   if(["SU_TUNABELLY","SH_KI_SUL_WATER_SPRAYING","AB_CHEAL","AB_PRAEFATIO","AB_HIGHNESSHEAL","CD_REPARATIO","CD_DILECTIO_HEAL","RL_RICHS_COIN"].includes(key))
     load.survivorSupportRanks={[id]:max};
   const app={renderer:new Proxy({},{get:()=>()=>{}}),stage:new be,canvas:document.createElement("canvas"),ticker:{add(){},remove(){}},screen:{width:1280,height:720}};
   g=new Is(app,Oc(learned),{},load,new Proxy({},{get:()=>()=>{}}),"prontera");
   g.charExp=new Iw(learned);g.spawnHold=true;g.god=true;g.expNext=1e12;
   g.walk.walkable=g.walk.lineClear=()=>true;
   if(skill.mado&&!survivorSelectAttackElement(g,"mado","on"))throw Error("mado unavailable");
   if(key==="EM_ELEMENTAL_BUSTER"&&!survivorSelectAttackElement(g,"spirit","high_fire"))throw Error("spirit unavailable");
   const startX=g.player.x;
   const e=boss?g.spawnBoss(boss,g.player.x+26,g.player.y):g.spawnEnemy(key==="AB_SILENTIUM"?"elder_willow":"lunatic",g.mobHp,false,{x:g.player.x+26,y:g.player.y});
   // Long rotations can run into a chest. Do not pause a cast for a reward dialog.
   g.rollChest=()=>[];
   e.hp=e.maxHp=1e9;
   if(key==="RK_RUNEMASTERY"||key==="GC_RESEARCHNEWPOISON"){
     if(key==="RK_RUNEMASTERY"?!g.survivorRunes?.has(12731):load.survivorConsumables.research!==max)throw Error("item rank");
     result.push([key,"selection"]);continue;
   }
   if("upperAP" in g.snapshot().charExp||"cost" in skill||"gain" in skill)throw Error("obsolete combat resource");
   if(["SH_TEMPORARY_COMMUNION","DK_CHARGINGPIERCE","LG_FORCEOFVANGUARD","LG_PRESTIGE","LG_PIETY","AG_CLIMAX","DK_VIGOR","IG_GUARDIAN_SHIELD","WH_CALAMITYGALE","SHC_SHADOW_EXCEED","SHC_DANCING_KNIFE","ABC_ABYSS_SLAYER","SKE_ENCHANTING_SKY","BO_RESEARCHREPORT"].includes(key)&&!g.survivorPermanentSkills.has(id))throw Error("missing entry buff");
   if(key==="WL_RECOGNIZEDSPELL"&&(!g.survivorPermanentSkills.has(id)||!capsuleMaxMatk(g)||!g.stats.ext.upper?.recognizedSpell))throw Error("recognized spell not applied");
   if(key==="AB_ANCILLA"&&!g.survivorPermanentSkills.has(id))throw Error("Ancilla not applied on entry");
   if(g.survivorPermanentSkills.has(id)){
     if(key==="SO_SPELLFIST"||key==="NW_GRENADE_FRAGMENT"){
       const mode=key==="SO_SPELLFIST"?"fist":"fragment";
       for(const option of survivorElementOptions(g,mode))if(!survivorSelectAttackElement(g,mode,option))throw Error("element "+option);
     }
     if(!upperActive(g,key)||g.survivorRenewalBuffs.get(id).until!==Infinity||g.survivorCanAttack(g.weapons.find(w=>w.id===id)))throw Error("persistent");
     if(key==="SHC_DANCING_KNIFE"){
       g.rebuildGrid();
       for(let i=0;i<12;i++)g.tick(1/30);
       if(e.hp===e.maxHp)throw Error("missing dagger pulse");
     }
     result.push([key,"permanent"]);continue;
   }
   if(kind==="upperPassive"){
     if(row.druid){
       if(g.stats.ext.upper?.druid?.[row.druid]!==max)throw Error("form passive "+key);
     }else if(key==="GN_REMODELING_CART"){
       // This passive changes Cart Tornado's formula, not a flat character stat.
       const bonus=50*max+Math.floor((8000+500*max)/(150-Math.min(g.stats.str,120)));
       if(upperProfile(g,survivorUpperData.GN_CART_TORNADO,1).ratio!==(200+bonus)/100)throw Error("cart weight");
     }else{
       const [field,n]=Object.entries(upperBuff[key])[0];
       if(!(g.stats.ext.upper?.[field]>=n*max))throw Error("passive "+field);
     }
     result.push([key,"passive"]);continue;
   }
   if(!g.weapons.some(w=>w.id===id))g.addWeapon(id,false);
   const w=g.weapons.find(w=>w.id===id);
   if(!w||survivorBaseSkillRank(g,w)!==max)throw Error("rank");
   if(key==="SA_CASTCANCEL"){
     if(w.aim(g))throw Error("cast cancel automatic");
     result.push([key,"manual"]);continue;
   }
   if(key.endsWith("_SIDESLIDE")){
     if(w.aim(g))throw Error("slide automatic");
     g.fourSlide={key,until:30};g.fourDirection={x:1,y:0};
   }
   if(key==="SO_ELEMENTAL_SHIELD"&&!survivorSelectAttackElement(g,"spirit","fire"))throw Error("shield spirit");
   if(key.endsWith("_INSIGNIA")){
    const el=key.split("_")[1].toLowerCase();
    if(!survivorSelectAttackElement(g,"crest",el+1)||!survivorSelectAttackElement(g,"enemyCrest",el+max))throw Error("crest choice");
   }
   if(key==="RL_QD_SHOT")g.quickDraw={e,until:g.time+1.5};
   if(key==="RL_FLICKER")e.upperEffects={RL_B_TRAP:{r:2,until:12}};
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
   const linked=key==="SR_FLASHCOMBO"?new Set(["ro_sr_dragoncombo","ro_sr_fallenempire","ro_sr_tigercannon"]):null;
   const seen=new Set();
   const observed=()=>({
     SR_FLASHCOMBO:linked&&seen.size===linked.size&&hit>0,
     SOA_SOUL_GATHERING:key==="SOA_SOUL_GATHERING"&&upperSpiritEnergy(g).count===5+(g.stats.ext.upper.soulCapacity??0),
     SOA_TOTEM_OF_TUTELARY:g.spiritTotem?.r===max&&g.spiritTotem.next>totemFirstTick&&g.hp>totemStartHp,
     SU_TUNAPARTY:g.tunaShield?.hp>0,
     SU_CN_POWDERING:g.doramFields?.SU_CN_POWDERING?.until>g.time,
     SU_NYANGGRASS:g.doramFields?.SU_NYANGGRASS?.until>g.time,
     PF_MEMORIZE:g.fourMemory>0,PF_FOGWALL:g.PF_FOGWALL?.until>g.time,SO_WARMER:g.SO_WARMER?.until>g.time,
     SO_ELEMENTAL_SHIELD:g.fourWall?.hits>0&&g.survivorElementalSpirit==="none",
     NC_F_SIDESLIDE:g.player.x>startX,NC_B_SIDESLIDE:g.player.x<startX,
     RL_FLICKER:!e.upperEffects?.RL_B_TRAP,RL_FALLEN_ANGEL:g.fallenUntil>g.time,
     ...key.endsWith("_INSIGNIA")?{[key]:fourEnemyCrest(g,e)===g.survivorEnemyCrest&&!w.aim(g)}:{},
     RL_RICHS_COIN:g.survivorCoins===10,NW_TACTICAL_REPOSITIONING:g.player.x>startX&&g.stats.ext.upper?.aimCount===10,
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
   g.damageEnemy=(enemy,value,meta)=>{
     const selected=linked?linked.has(meta?.src):meta?.src===id;
     if(selected){attempts++;seen.add(meta.src)}
     const dealt=original(enemy,value,meta);
     if(selected&&dealt>0){hit++;damage+=dealt}
     return dealt;
   };
   let healed=false;
   const healing=["KR_NATURE_PROTECTION","SU_TUNABELLY","SH_KI_SUL_WATER_SPRAYING","NC_REPAIR","SR_GENTLETOUCH_CURE","AB_CHEAL","AB_HIGHNESSHEAL","CD_REPARATIO","CD_DILECTIO_HEAL"].includes(key);
   if(key==="LG_KINGS_GRACE"){
     g.hp=g.stats.maxHp;
     if(w.aim(g))throw Error("unnecessary invulnerability at full HP");
   }
   if(healing||key==="SOA_TOTEM_OF_TUTELARY"||key==="LG_KINGS_GRACE")g.hp=1;
   if(key==="KR_NATURE_PROTECTION"&&g.player.sprite&&!g.player.sprite.sheets?.body)g.player.sprite.sheets={body:{actions:{tree:true}}};
   // Keep prerequisite attacks from spending the souls needed by the skill under test.
   if(key==="SP_SWHOO")upperSpiritEnergy(g).count=5;
   let totemFirstTick=Infinity,totemStartHp=0;
   if(key==="AB_CLEARANCE")e.survivorMvpAgiUntil=80;
   if(key==="AB_SILENTIUM")g.auditStatusRoll=()=>0;
   const fire=w.fire;
   w.fire=function(...args){
     const hpBefore=g.hp,ok=fire.apply(this,args);
     if(ok&&healing)healed=g.hp>hpBefore;
     if(ok&&key==="SOA_TOTEM_OF_TUTELARY"){totemFirstTick=g.spiritTotem.next;totemStartHp=g.hp}
     if(ok){
       casts++;
     }
     return ok;
   };
   if(key==="NC_SELFDESTRUCTION"){
     if(w.aim(g))throw Error("automatic self destruction");
     g.manualDestructUntil=g.time+3;
   }
   let done=false;
   for(let i=0;i<(route==="wizard"&&!lowerRanks?(key==="WL_TETRAVORTEX"||key==="AG_WRAITH_DASH"?9000:3600):900)&&!done;i++){
     e.x=g.player.x+(key==="NW_TACTICAL_REPOSITIONING"||key==="RL_FALLEN_ANGEL"?145:key==="KO_MAKIBISHI"?0:26);e.y=g.player.y;g.tick(1/30);
     const immune=boss&&survivorOriginalHitElement(g,e,{src:id,element:skill.element?.toLowerCase(),survivorAttackKind:skill.magic?"magic":"weapon"})===0&&skill.element&&skill.element!=="Weapon";
     if(immune&&skill.magic&&hit)throw Error("element immunity");
     done=casts>0&&(observed()??(kind==="attack"?hit>0||immune&&attempts>0:healing?healed:
       key==="NC_SELFDESTRUCTION"?g.survivorMado==="off"&&hit>0:key==="AB_PRAEFATIO"?survivorKyrieActive(g)&&g.survivorKyrie.hits===6+max:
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
   if(!done)throw Error("no effect "+casts+" "+hit+" "+g.time+" "+g.state+" "+[w.timer,!!w.aim(g),g.survivorCanAttack(w),g.survivorEnemyCrest,g.weapons.filter(t=>t.casting).map(t=>t.id)]);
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
       e.x=g.player.x+(key==="NW_TACTICAL_REPOSITIONING"||key==="RL_FALLEN_ANGEL"?145:key==="KO_MAKIBISHI"?0:26);e.y=g.player.y;g.tick(1/30);
     }
     if(!spent)throw Error("no automatic finisher "+casts);
   }
   result.push([key,kind,casts,hit,damage,max]);
  }catch(err){result.push([key,"FAIL",max,String(err),err.stack?.split("\n")[1]])}
  finally{setRoll(undefined);g?.destroy()}
 }
 return result;
};
