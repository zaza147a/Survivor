// Appended to the isolated Chromium test bundle, never to the deployment.
window.upperProbe=(route,third,fourth,boss,lowerRanks=false)=>{
 const emperor=route==="star_gladiator",parent=secondParents[route],job=emperor?third:route;
 function make(tier){
   const progress={[parent]:{level:50,skills:{}},[route]:{level:50,skills:{}}};
   return {...survivorPreviewCharacter(route),job:route,emperor,advanced:!emperor,level:tier===4?275:200,
     rebirthJob:emperor?undefined:route,rebirths:emperor?0:1,upperJob:tier===4?fourth:emperor?undefined:third,
     jobLevel:tier===4?60:70,priorJobLevel:70,[emperor?"jobProgress":"highProgress"]:progress};
 }
 const rows=survivorHighTree(make(4)).jobs[job].skills.filter(r=>r.tier);
 const result=[];
 for(const {key,id,max:limit,tier} of rows)
 for(let max=lowerRanks?1:limit;max<=(lowerRanks?limit-1:limit);max++)
 for(const cap of (!lowerRanks&&survivorRenewal[id].gain?[false,true]:[false])){
  if(lowerRanks&&survivorRenewal[id].kind!=="attack")continue;
  if(boss&&(cap||survivorRenewal[id].kind!=="attack"))continue;
  let g;
  try{
   const c=make(tier),tree=survivorHighTree(c);
   const learned=learnJobSkill(tree,c,key,max,true);
   if(!learned)throw Error("prerequisites");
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
   const load=yg(learned),skill=survivorRenewal[id],kind=skill.kind;
   if(kind==="highUtility"){
     if(survivorRenewalAllowed(id)||load.survivorSupportRanks?.[id]||load.survivorAttackRanks?.[id]||load.survivorPassiveRanks?.[id]||we[id].create||we[id].passive)throw Error("prerequisite in combat");
     if(!cap)result.push([key,"prerequisite"]);continue;
   }
   if(!!survivorSkillCanCrit(id)!==!!skill.critical)throw Error("critical");
   const store=kind==="attack"?load.survivorAttackRanks:kind==="upperPassive"?load.survivorPassiveRanks:load.survivorSupportRanks;
   if(key==="GC_CREATENEWPOISON"){if(store?.[id])throw Error("craft auto casts");result.push([key,"selection"]);continue}
   if(store?.[id]!==max)throw Error("loadout "+store?.[id]);
   const app={renderer:new Proxy({},{get:()=>()=>{}}),stage:new be,canvas:document.createElement("canvas"),ticker:{add(){},remove(){}},screen:{width:1280,height:720}};
   g=new Is(app,Oc(learned),{},load,new Proxy({},{get:()=>()=>{}}),"prontera");
   g.charExp=new Iw(learned);g.spawnHold=true;g.god=true;g.expNext=1e12;
   g.walk.walkable=g.walk.lineClear=()=>true;
   const e=boss?g.spawnBoss(boss,g.player.x+26,g.player.y):g.spawnEnemy("lunatic",g.mobHp,false,{x:g.player.x+26,y:g.player.y});
   e.hp=e.maxHp=1e9;
   if(key==="RK_RUNEMASTERY"||key==="GC_RESEARCHNEWPOISON"){
     if(key==="RK_RUNEMASTERY"?!g.survivorRunes?.has(12731):load.survivorConsumables.research!==max)throw Error("item rank");
     result.push([key,"selection"]);continue;
   }
   if(g.survivorPermanentSkills.has(id)){
     if(!upperActive(g,key)||g.survivorRenewalBuffs.get(id).until!==Infinity||g.survivorCanAttack(g.weapons.find(w=>w.id===id)))throw Error("persistent");
     if(!cap)result.push([key,"permanent"]);continue;
   }
   if(kind==="upperPassive"){
     if(key==="GN_REMODELING_CART"){
       if(g.stats.ext.renewalLoadout.baseStr!==learned.stats.str)throw Error("cart base STR");
       const tornado=upperProfile(g,survivorRenewal.ro_gn_cart_tornado,10);
       if(tornado.ratio!==(2250+Math.floor(10500/(150-Math.min(120,learned.stats.str))))/100)throw Error("full cart");
       const cannon=survivorRenewal.ro_gn_cartcannon;
       const damage=250+20*max+Math.floor(2*g.stats.int/(6-max));
       if(upperProfile(g,cannon,1).ratio!==Math.floor(damage*200/100)/100)throw Error("cart passive");
       result.push([key,"passive"]);continue;
     }
     const [field,n]=Object.entries(upperBuff[key])[0];
     if(!(g.stats.ext.upper?.[field]>=n*max))throw Error("passive "+field);
     result.push([key,"passive"]);continue;
   }
   if(!g.weapons.some(w=>w.id===id))g.addWeapon(id,false);
   const w=g.weapons.find(w=>w.id===id);
   if(!w||survivorBaseSkillRank(g,w)!==max)throw Error("rank");
   if(key==="IG_GUARDIAN_SHIELD"&&!upperActive(g,"IG_GUARD_STANCE")){
     g.charExp.upperAP=200;
     if(w.aim(g))throw Error("shield without stance");
     survivorSetRenewalBuff(g,upperId("IG_GUARD_STANCE"),Infinity,()=>{});
   }
   const cost=survivorRenewalValue(skill.cost,max),gain=survivorRenewalValue(skill.gain,max)+(/^WH_(SOLID|FLAME|DEEPBLIND|SWIFT)TRAP$/.test(key)&&load.survivorPassiveRanks.ro_wh_advanced_trap>=3?1:0);
   if(cost){
     g.charExp.upperAP=cost-1;
     if(w.aim(g)||w.fire(g,{kind:"enemy",e})||survivorAP(g)!==cost-1)throw Error("insufficient AP");
     g.charExp.upperAP=cost;
   }
   if(gain){
     if(!survivorUsesAP(g))throw Error("AP hidden");
     g.charExp.upperAP=cap?199:0;
     if(!boss){
     const second=g.spawnEnemy("lunatic",g.mobHp,false,{x:e.x+3,y:e.y});
     second.hp=second.maxHp=1e9;
     }
   }
   if(key==="GC_POISONSMOKE"){
     const jobs=[];g.schedule=(delay,fn)=>jobs.push([delay,fn]);g.rebuildGrid();
     if(!w.fire(g,{kind:"enemy",e})||!jobs.some(([t])=>t===8+max*2))throw Error("poison cloud");
     result.push([key,"cloud"]);continue;
   }
   const original=g.damageEnemy.bind(g);
   let hit=0,casts=0,damage=0,attempts=0;
   g.damageEnemy=(enemy,value,meta)=>{if(meta?.src===id)attempts++;const hp=enemy.hp;original(enemy,value,meta);if(meta?.src===id&&enemy.hp<hp){hit++;damage+=hp-enemy.hp}};
   const fire=w.fire;
   w.fire=function(...args){
     // Inject just before the selected cast so earlier summons, combo
     // openers and independent support casts retain their own AP behavior.
     if(cap)g.charExp.upperAP=199;
     const before=survivorAP(g),ok=fire.apply(this,args);
     if(ok){
       casts++;
       if(cap&&(survivorAP(g)!==200||g.snapshot().charExp.upperAP!==200))throw Error("AP cap/save");
     }
     if(survivorAP(g)!==(ok?Math.min(200,before-cost+gain):before))throw Error("AP accounting");
     return ok;
   };
   let done=false;
   for(let i=0;i<900&&!done;i++){
     e.x=g.player.x+26;e.y=g.player.y;g.tick(1/30);
     const immune=boss&&survivorOriginalHitElement(g,e,{src:id,element:skill.element?.toLowerCase(),survivorAttackKind:skill.magic?"magic":"weapon"})===0&&skill.element&&skill.element!=="Weapon";
     if(immune&&skill.magic&&hit)throw Error("element immunity");
     done=casts>0&&(kind==="attack"?hit>0||immune&&attempts>0:skill.control?!!e.upperEffects?.[key]:upperActive(g,key));
   }
   if(key==="GC_DARKCROW"&&done){
     for(let i=0;i<12&&!e.upperCrow;i++)g.tick(1/30);
     if(e.upperCrow?.rank!==max||Math.abs(e.upperCrow.until-g.time-20)>.04)throw Error("wound "+JSON.stringify(e.upperCrow)+" hits "+hit);
   }
   if(!done)throw Error("no effect "+casts+" "+hit+" "+g.time+" "+g.state+" "+survivorAP(g));
   if(cap){

     if(key==="WH_CRESCIVE_BOLT"){
       const snapshot=JSON.parse(JSON.stringify(g.snapshot()));
       g.charExp.upperAP=0;g.restore(snapshot);
       if(survivorAP(g)!==200)throw Error("restore AP");
     }
     continue;
   }
   if(!boss&&!lowerRanks&&key==="WH_CRESCIVE_BOLT"){
     const finisher=upperId("WH_HAWKBOOMERANG");
     const paired=learnJobSkill(tree,learned,"WH_HAWKBOOMERANG",1,true);
     if(!paired)throw Error("AP pair prerequisites");
     const rank=yg(paired).survivorAttackRanks[finisher];
     if(!rank)throw Error("missing finisher");
     g.loadout.survivorAttackRanks[finisher]=rank;
     g.addWeapon(finisher,false);
     const spend=g.weapons.find(v=>v.id===finisher),cast=spend.fire;
     let spent=false;
     spend.fire=function(...args){
       const before=survivorAP(g),ok=cast.apply(this,args);
       if(ok){
         if(before<12||survivorAP(g)!==before-12||casts<6)throw Error("AP cycle accounting");
         spent=true;
       }
       return ok;
     };
     for(let i=0;i<2700&&!spent;i++){
       e.x=g.player.x+26;e.y=g.player.y;g.tick(1/30);
     }
     if(!spent)throw Error("no automatic AP spend "+casts+" "+survivorAP(g));
   }
   if(key!=="WH_CRESCIVE_BOLT"&&gain&&survivorAP(g)<gain)throw Error("cold gain "+survivorAP(g)+"/"+gain);
   result.push([key,kind,casts,hit,cost,gain,damage,max]);
  }catch(err){result.push([key,"FAIL",max,String(err),err.stack?.split("\n")[1]])}
  finally{g?.destroy()}
 }
 return result;
};
