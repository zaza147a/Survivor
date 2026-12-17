// Tree, AP, timers and restrictions: rAthena db/re at 1c3305835acb7387463b9e1395c2b58082bc8a1b.
// Damage references: landgris ROCalculator skills.json. PvP, party, crafting,
// mount and persistent summon mechanics use the solo adaptations described below.
const upperAttack={
 RK_SONICWAVE:[550,200],RK_HUNDREDSPEAR:[600,200],RK_WINDCUTTER:[0,300],RK_IGNITIONBREAK:[0,450],
 RK_DRAGONBREATH:[0,100],RK_PHANTOMTHRUST:[0,100],RK_DRAGONBREATH_WATER:[0,100],
 LG_CANNONSPEAR:[0,120],LG_BANISHINGPOINT:[0,100],LG_SHIELDPRESS:[0,200],LG_PINPOINTATTACK:[0,100],
 LG_RAGEBURST:[1000,100],LG_OVERBRAND:[0,350],LG_MOONSLASHER:[0,150],LG_RAYOFGENESIS:[0,350],
 LG_EARTHDRIVE:[0,380],LG_HESPERUSLIT:[0,300],
 RA_ARROWSTORM:[1000,100],RA_AIMEDBOLT:[500,20],RA_DETONATOR:[100,150],RA_CLUSTERBOMB:[200,200],
 RA_WUGDASH:[300,100],RA_WUGSTRIKE:[0,200],RA_WUGBITE:[400,200],RA_SENSITIVEKEEN:[0,150],
 RA_FIRINGTRAP:[100,100],RA_ICEBOUNDTRAP:[100,100],
 GC_CROSSIMPACT:[1000,230],GC_DARKILLUSION:[0,100],GC_COUNTERSLASH:[300,100],GC_VENOMPRESSURE:[400,100],
 GC_POISONSMOKE:[0,80],GC_PHANTOMMENACE:[200,100],GC_ROLLINGCUTTER:[50,80],GC_CROSSRIPPERSLASHER:[0,80],GC_DARKCROW:[0,100],
 SC_FATALMENACE:[0,120],SC_TRIANGLESHOT:[0,230],SC_FEINTBOMB:[0,150],
 DK_SERVANT_W_PHANTOM:[300,450,5],DK_SERVANT_W_DEMOL:[500,600,5],DK_HACKANDSLASHER:[350,820,7],
 DK_DRAGONIC_BREATH:[3550,0,7],DK_DRAGONIC_AURA:[0,3650,10],DK_MADNESS_CRUSHER:[1000,3800,10],
 DK_STORMSLASH:[300,750,5],DK_DRAGONIC_PIERCE:[850,600,7],
 IG_GRAND_JUDGEMENT:[250,1500,10],IG_JUDGEMENT_CROSS:[0,1950,10],IG_SHIELD_SHOOTING:[1000,3500,10],
 IG_OVERSLASH:[0,220,7],IG_CROSS_RAIN:[0,450,7],IG_IMPERIAL_CROSS:[1650,1350,5],
 IG_RADIANT_SPEAR:[3500,1150,5],IG_IMPERIAL_PRESSURE:[5600,1850,7],
 WH_HAWKRUSH:[200,300,5],WH_HAWKBOOMERANG:[500,1500,10],WH_GALESTORM:[0,1350,10],
 WH_DEEPBLINDTRAP:[400,750,5],WH_SOLIDTRAP:[500,800,5],WH_SWIFTTRAP:[500,800,5],WH_FLAMETRAP:[600,900,5],
 WH_CRESCIVE_BOLT:[300,600,7],WH_WILD_WALK:[1800,2800,5],
 SHC_DANCING_KNIFE:[100,250,5],SHC_SAVAGE_IMPACT:[0,105,5],SHC_ETERNAL_SLASH:[0,300,2],
 SHC_SHADOW_STAB:[0,550,5],SHC_IMPACT_CRATER:[0,80,3],SHC_FATAL_SHADOW_CROW:[0,1300,10],SHC_CROSS_SLASH:[0,300,5],
 ABC_ABYSS_DAGGER:[350,1400,5],ABC_UNLUCKY_RUSH:[100,300,5],ABC_CHAIN_REACTION_SHOT:[500,600,7],
 ABC_ABYSS_STRIKE:[0,2650,10],ABC_DEFT_STAB:[700,550,7],ABC_ABYSS_SQUARE:[0,750,5],ABC_FRENZY_SHOT:[250,800,15],
 ABC_HIT_AND_SLIDING:[500,850,5],ABC_CHASING_BREAK:[1550,450,5],ABC_CHASING_SHOT:[1500,700,5],ABC_ABYSS_FLAME:[0,500,5],
 SKE_RISING_SUN:[300,400,5],SKE_RISING_MOON:[300,400,5],SKE_TWINKLING_GALAXY:[400,350,5],
 SKE_NOON_BLAST:[1600,1250,5],SKE_MIDNIGHT_KICK:[800,1500,5],SKE_STAR_BURST:[800,1100,5],
 SKE_SUNSET_BLAST:[1000,1800,7],SKE_DAWN_BREAK:[1000,1800,7],SKE_STAR_CANNON:[800,1600,7],
 SKE_ALL_IN_THE_SKY:[250,1200,10],SKE_SKY_SUN:[0,1500,5],SKE_SKY_MOON:[1200,450,7],SKE_STAR_LIGHT_KICK:[400,200,3]
};
// Each effect is per learned rank. Timed buffs use the native buff scheduler.
// Utility conversions are explicit so no registered key can silently fall through.
const upperBuff={
 RK_ENCHANTBLADE:{blade:5},RK_DEATHBOUND:{reflect:20},RK_DRAGONTRAINING:{dragon:5,hp:1},RK_RUNEMASTERY:{str:1},
 ALL_FULL_THROTTLE:{all:2,speed:4},
 LG_REFLECTDAMAGE:{reflect:6},LG_FORCEOFVANGUARD:{hp:3,def:2},LG_SHIELDSPELL:{def:10,physical:4},
 LG_EXEEDBREAK:{next:100},LG_PRESTIGE:{magicGuard:4,def:5},LG_BANDING:{physical:5,def:5},
 LG_PIETY:{magicGuard:4},LG_INSPIRATION:{all:3,hp:5},LG_KINGS_GRACE:{guard:6,regen:2},
 RA_FEARBREEZE:{double:5},RA_RANGERMAIN:{dex:1,flee:1},RA_WUGMASTERY:{wolf:100},RA_WUGRIDER:{speed:8},
 RA_TOOTHOFWUG:{fang:6},RA_CAMOUFLAGE:{flee:12,crit:2},RA_RESEARCHTRAP:{trap:5,int:1},RA_UNLIMIT:{ranged:50,def:-18},
 GC_RESEARCHNEWPOISON:{toxin:3},GC_CREATENEWPOISON:{toxin:10},GC_ANTIDOTE:{regen:3,guard:5},GC_POISONINGWEAPON:{poison:10},
 GC_WEAPONBLOCKING:{parry:4},GC_CLOAKINGEXCEED:{speed:5,flee:10},GC_HALLUCINATIONWALK:{flee:40,magicGuard:4},
 SC_REPRODUCE:{copy:6},SC_AUTOSHADOWSPELL:{spell:8},SC_INVISIBILITY:{crit:10,flee:10},SC_DEADLYINFECT:{poison:5},
 SC_MAELSTROM:{magicGuard:12},SC_BLOODYLUST:{physical:10,def:-5},SC_ESCAPE:{speed:6,flee:12},
 DK_SERVANTWEAPON:{servant:1},DK_CHARGINGPIERCE:{pierce:2},DK_TWOHANDDEF:{def:4},DK_VIGOR:{physical:6},
 IG_GUARD_STANCE:{def:10,guard:3},IG_GUARDIAN_SHIELD:{barrier:10},IG_REBOUND_SHIELD:{reflect:10,guard:2},
 IG_SHIELD_MASTERY:{def:2},IG_SPEAR_SWORD_M:{physical:2},IG_ATTACK_STANCE:{physical:6,magic:6},
 IG_ULTIMATE_SACRIFICE:{guard:5,hp:5},IG_HOLY_SHIELD:{magicGuard:5,magic:4},
 WH_ADVANCED_TRAP:{trap:15},WH_NATUREFRIENDLY:{dex:2,hawkPower:6},WH_HAWK_M:{hawk:150},WH_CALAMITYGALE:{crit:30,ranged:50},
 SHC_SHADOW_EXCEED:{physical:6,crit:2},SHC_SHADOW_SENSE:{crit:1,flee:5},SHC_POTENT_VENOM:{toxin:8,physical:3},SHC_ENCHANTING_SHADOW:{shadow:15},
 ABC_DAGGER_AND_BOW_M:{physical:2},ABC_MAGIC_SWORD_M:{magic:2},ABC_FROM_THE_ABYSS:{abyss:1},ABC_ABYSS_SLAYER:{physical:4,magic:4},
 SKE_WAR_BOOK_MASTERY:{physical:2},SKE_SKY_MASTERY:{sky:3},SKE_ENCHANTING_SKY:{sky:5,all:1},
 CR_REFLECTSHIELD:{reflect:3},RG_GANGSTER:{guard:3},RG_CLEANER:{flee:5},RG_FLAGGRAFFITI:{dex:1}
};
const upperControl={
 RK_DRAGONHOWLING:{fear:1},LG_TRAMPLE:{root:1},RA_ELECTRICSHOCKER:{root:1},
 RA_MAGENTATRAP:{element:"Fire"},RA_COBALTTRAP:{element:"Water"},RA_MAIZETRAP:{element:"Earth"},RA_VERDURETRAP:{element:"Wind"},
 GC_VENOMIMPRESS:{venom:10},GC_WEAPONCRUSH:{weak:10},SC_SHADOWFORM:{weak:6,expose:4},SC_BODYPAINT:{slow:10},
 SC_ENERVATION:{weak:15},SC_GROOMY:{slow:15},SC_IGNORANCE:{silence:1},SC_LAZINESS:{slow:20},
 SC_UNLUCKY:{expose:10},SC_WEAKNESS:{weak:10,expose:6},SC_STRIPACCESSARY:{expose:6},
 SC_MANHOLE:{root:1},SC_DIMENSIONDOOR:{repel:1},SC_CHAOSPANIC:{fear:1},
 DK_SERVANT_W_SIGN:{mark:10},WH_WIND_SIGN:{wind:10},ABC_STRIP_SHADOW:{expose:10},
 HT_SHOCKWAVE:{silence:1},RG_STRIPHELM:{expose:2},RG_STRIPSHIELD:{expose:3},RG_STRIPARMOR:{expose:4},RG_STRIPWEAPON:{weak:6}
};
const upperLabels={blade:"普攻追加魔法攻擊",reflect:"近戰反傷%",dragon:"龍息增傷%",hp:"生命%",str:"STR",dex:"DEX",int:"INT",all:"全素質",
 speed:"移速%",def:"防禦%",guard:"減傷%",physical:"物理增傷%",magicGuard:"魔法減傷%",magic:"魔法增傷%",next:"下次普攻增傷%",
 regen:"每秒回復",double:"普攻追擊機率%",flee:"迴避",crit:"暴擊率%",wolf:"狼追擊倍率%",fang:"狼增傷%",trap:"陷阱增傷%",ranged:"遠距增傷%",
 toxin:"毒系增傷%",poison:"普攻毒傷%",parry:"普攻格擋%",copy:"抄襲強化%",spell:"普攻追加魔法%",servant:"死侍武器",pierce:"刺擊增傷%",
 barrier:"護盾生命%",hawkPower:"鷹增傷%",hawk:"鷹追擊倍率%",shadow:"暗影追擊%",abyss:"深淵法球",sky:"天體增傷%",
 fear:"恐懼",root:"定身",element:"轉換目標屬性",venom:"毒傷加深%",weak:"削弱傷害%",expose:"受到傷害增加%",slow:"緩速%",silence:"封鎖施法",repel:"擊退",mark:"死侍標記%",wind:"獵鷹標記%"};
const upperChains=[
 ["SKE_RISING_SUN","SKE_NOON_BLAST","SKE_SUNSET_BLAST"],
 ["SKE_RISING_MOON","SKE_MIDNIGHT_KICK","SKE_DAWN_BREAK"],
 ["SKE_TWINKLING_GALAXY","SKE_STAR_BURST","SKE_STAR_CANNON"]
];
const upperId=key=>"ro_"+key.toLowerCase();
function survivorRegisterUpper(){
 for(const row of Object.values(survivorUpperData)){
  const {key,id,name,max}=row,attack=!!upperAttack[key],control=!!upperControl[key];
  if(!attack&&!control&&!upperBuff[key])throw Error("Missing upper skill "+key);
  const passive=!row.target&&!control;
  const kind=attack?"attack":passive?"upperPassive":"highSupport";
  const ranged=row.ranged||row.weapons?.includes("활")||key.startsWith("WH_")||key.includes("TRAP");
  const icon=key.toLowerCase();
  const area=row.area??(row.target==="Ground"||row.target==="Self"&&attack?2:0);
  survivorRenewal[id]={...row,upper:true,rank:max,kind,area,ranged,control,
    ratio:attack?Array.from({length:max},(_,i)=>upperAttack[key][0]+upperAttack[key][1]*(i+1)):undefined};
  if(attack&&!row.magic)survivorWeaponAttackKeys.add(key);
  we[id]={...we.bash,id,name,icon:re.icons.has(icon)?icon:we.bash.icon,rank:max,maxLevel:max,
    weapons:row.weapons,needsShield:!!row.shield,tags:[ranged?"ranged":"melee",area?"aoe":"single",row.magic?"magic":"physical"]};
 }
}
function survivorUpperDescription(s,r){
 const k=s.key,profile=upperAttack[k],parts=["單人版"];
 if(profile){
  const [fixed,step,scale]=profile;
  if(k==="RK_DRAGONBREATH"||k==="RK_DRAGONBREATH_WATER")parts.push("依目前 HP、最大 SP、技能等級、Base 等級與龍駕馭等級計算");
  else parts.push((s.magic?"魔法":"物理")+"攻擊，基礎 "+(fixed+r*step)+"%"+(scale?" + "+upperTrait(k,s)+" × "+scale:"")+"，依 Base 等級調整");
  const hits=survivorRenewalValue(s.hits,r,1);
  if(Math.abs(hits)>1)parts.push(hits>0?hits+" 次攻擊":"總傷分 "+(-hits)+" 段顯示");
  if(s.area)parts.push("範圍 "+survivorRenewalValue(s.area,r)+" m");
 }else{
  parts.push(...Object.entries(upperBuff[k]??upperControl[k]).map(([a,b])=>upperLabels[a]+" "+(typeof b==="string"?b:b*r)));
  if(s.kind!=="upperPassive")parts.push("持續 "+upperDuration(s,r)+" 秒");
 }
 if(upperTrapKeys.has(k))parts.push("設置於目標腳下，敵人靠近時觸發，可用雷管引爆");
 if(k==="RA_DETONATOR")parts.push("立即引爆範圍內的遊俠與風鷹攻擊陷阱");
 if(k==="SC_REPRODUCE")parts.push("可在技能樹另選一招可複製的外職三轉攻擊技能，仍需符合裝備限制");
 const chain=upperChains.find(a=>a.includes(k));
 if(chain&&chain.indexOf(k)>0)parts.push("接續 "+survivorUpperData[chain[chain.indexOf(k)-1]].name);
 if(k==="GC_CROSSRIPPERSLASHER"||k==="SHC_IMPACT_CRATER")parts.push("需累積迴旋刀刃");
 if(s.cost)parts.push("消耗 "+survivorRenewalValue(s.cost,r)+" AP");
 if(s.gain)parts.push("施放成功 +"+survivorRenewalValue(s.gain,r)+" AP");
 if(s.shield)parts.push("需盾牌");
 if(s.weapons)parts.push(s.weapons.map(w=>({"검":"單手劍","단검":"短劍","활":"弓","양손검":"雙手劍","창":"矛","양손창":"雙手矛","카타르":"拳刃","양손도끼":"雙手斧"})[w]).join("／"));
 if(s.cd)parts.push("獨立冷卻 "+survivorRenewalValue(s.cd,r)/1000+" 秒");
 return parts.join(" · ");
}
function survivorUpperArt(s){
 const key=s.key.toLowerCase(),art=re.manifest?.advancedJobs?.[s.owner]?.skills[key];
 return art?survivorVisualOptions(key,art)[0]?.id:null;
}
function upperDuration(s,r){
 const ms=survivorRenewalValue(s.duration,r);
 return ms>0?ms/1000:s.control?5:30;
}
function survivorUsesAP(g){return ["dragon_knight","imperial_guard","windhawk","shadow_cross","abyss_chaser","sky_emperor"].includes(g.stats.ext?.renewalLoadout?.upperJob)}
function survivorAP(g){
 const n=g.charExp?.upperAP;
 return Number.isInteger(n)?Math.max(0,Math.min(200,n)):0;
}
function upperTrait(k,s){return s.magic?"SPL":k.startsWith("WH_")||k.startsWith("ABC_")&&k.endsWith("SHOT")?"CON":"POW"}
function survivorUpperApply(stats,s,r){
 const ext=stats.ext,x=ext.upper??={};
 for(const [key,value] of Object.entries(upperBuff[s.key])){
  const n=value*r;
  x[key]=(x[key]??0)+n;
  switch(key){
   case "physical":ext.highPhysical=(ext.highPhysical??1)*(1+n/100);break;
   case "all":for(const stat of ["agi","vit","dex","luk","str","int"])stats[stat]+=n;break;
   case "str":case "int":case "dex":stats[key]+=n;break;
   case "speed":stats.speedMult*=1+n/100;break;
   case "flee":ext.highFlee=(ext.highFlee??0)+n;break;
   case "def":ext.highDefense=(ext.highDefense??1)*(1+n/100);break;
   case "parry":ext.highParry=Math.max(ext.highParry??0,n/100);break;
   case "hp":stats.maxHp=Math.round(stats.maxHp*(1+n/100));break;
   case "crit":stats.critChance+=n/100;break;
   case "regen":stats.regen=(stats.regen??0)+n;break;
  }
 }
}
function upperActive(g,key){return g.survivorRenewalBuffs?.get(upperId(key))?.until>g.time}
function upperStacks(g,key){const v=g.upperStacks?.[key];return v?.until>g.time?v.count:0}
function upperPush(g,key,count,seconds){(g.upperStacks??={})[key]={count,until:g.time+seconds}}
function survivorUpperReady(g,s,r){
 if(survivorAP(g)<survivorRenewalValue(s.cost,r))return false;
 const key=s.key;
 if(s.kind==="highSupport"&&!s.control&&survivorBuffBlocksRefresh(g,s.id))return false;
 const chain=upperChains.find(a=>a.includes(key));
 if(chain){
  const step=upperStacks(g,chain[0]);
  if(step!==chain.indexOf(key)&&!(step>0&&key===chain[0]&&!g.weapons.some(w=>w.id===upperId(chain[step]))))return false;
 }
 if(["GC_CROSSRIPPERSLASHER","SHC_IMPACT_CRATER"].includes(key)&&!upperStacks(g,"spin"))return false;
 if(key==="DK_SERVANT_W_PHANTOM"||key==="DK_SERVANT_W_DEMOL")return upperActive(g,"DK_SERVANTWEAPON");
 if(key==="RA_WUGDASH"&&!upperActive(g,"RA_WUGRIDER"))return false;
 if(key==="IG_ATTACK_STANCE"||key==="IG_GUARD_STANCE")
   return !upperActive(g,key==="IG_GUARD_STANCE"?"IG_ATTACK_STANCE":"IG_GUARD_STANCE");
 return true;
}
function survivorUpperAim(g,w,s){
 const r=survivorBaseSkillRank(g,w);
 if(!survivorUpperReady(g,s,r))return null;
 if(upperBuff[s.key])return {kind:"self",e:g.player};
 const reach=Math.max(w.reach(g),s.target==="Self"?(survivorRenewalValue(s.area,r)||2)*32*survivorAreaScale(g,w):0);
 const e=g.priorityEnemies(32,reach).find(e=>!e.dead&&!e.removed&&!(e.hiddenUntil>g.time)&&
   (!s.control||!(e.upperEffects?.[s.key]?.until>g.time)&&(!survivorEnemyStatusImmune(e)||s.key==="DK_SERVANT_W_SIGN"||s.key==="WH_WIND_SIGN")));
 return e?{kind:"enemy",e}:null;
}
function upperDebuff(g,e,key,r,duration){
 const data=upperControl[key];
 if(survivorEnemyStatusImmune(e)&&!data.mark&&!data.wind)return false;
 const until=g.time+duration;
 (e.upperEffects??={})[key]={until,r};
 if(data.root||data.fear)e.stunUntil=Math.max(e.stunUntil??0,until);
 if(data.silence)e.survivorSilenceUntil=Math.max(e.survivorSilenceUntil??0,until);
 if(data.weak){e.weak=Math.max(e.weakUntil>g.time?e.weak:0,Math.min(.8,data.weak*r/100));e.weakUntil=Math.max(e.weakUntil??0,until)}
 if(data.slow)e.slowUntil=Math.max(e.slowUntil??0,until);
 if(data.element)e.survivorElementChange={element:data.element,until};
 if(data.repel||data.fear){
  const dx=e.x-g.player.x,dy=e.y-g.player.y,l=Math.hypot(dx,dy)||1;
  const x=e.x+dx/l*96,y=e.y+dy/l*96;
  if(g.walk.walkable(x,y)&&g.walk.lineClear(e.x,e.y,x,y)){e.x=x;e.y=y}
 }
 return true;
}
function upperIncoming(game,enemy,damage,magic,normal){
 const x=game.stats.ext?.upper;
 if(!x)return damage;
 let raw=damage*(1-Math.min(.8,((x.guard??0)+(magic?x.magicGuard??0:0))/100));
 if(normal&&x.reflect&&enemy&&!enemy.dead)game.damageEnemy(enemy,Math.floor(raw*x.reflect/100),{src:"ro_cr_reflectshield",part:"反射",final:true});
 if(game.upperBarrier>0&&upperActive(game,"IG_GUARDIAN_SHIELD")){
  const blocked=Math.min(raw,game.upperBarrier);
  game.upperBarrier-=blocked;raw-=blocked;
 }
 return raw;
}
function upperOutgoing(g,e,h,amount){
 const x=g.stats.ext?.upper,k=survivorRenewal[h.src]?.key??"";
 if(x){
  if(h.survivorAttackKind==="magic")amount*=1+(x.magic??0)/100;
  if(h.survivorWeaponRange==="ranged"||h.src===g.basicAttack&&survivorPhysicalRanged(h.src))amount*=1+(x.ranged??0)/100;
  if(k.includes("TRAP")||k==="RA_CLUSTERBOMB")amount*=1+(x.trap??0)/100;
  if(k.includes("WUG"))amount*=1+(x.fang??0)/100;
  if(k.includes("HAWK"))amount*=1+(x.hawkPower??0)/100;
  if(k.includes("DRAGON")&&k.includes("BREATH"))amount*=1+(x.dragon??0)/100;
  if(k.startsWith("SKE_"))amount*=1+(x.sky??0)/100;
  if(k.includes("PIERCE")||k.includes("SPEAR"))amount*=1+(x.pierce??0)/100;
  if(k.includes("POISON")||k.includes("VENOM")||h.element==="poison")amount*=1+(x.toxin??0)/100;
  if(h.src===g.basicAttack&&!h.part&&g.upperNext&&x.next)amount*=1+x.next/100;
 }
 for(const [key,data] of Object.entries(e.upperEffects??{})){
  if(data.until<=g.time)continue;
  const a=upperControl[key];
  const bonus=a.expose??(a.venom&&h.element==="poison"?a.venom:a.mark&&k.startsWith("DK_SERVANT")?a.mark:a.wind&&k.startsWith("WH_")?a.wind:0);
  amount*=1+bonus*data.r/100;
 }
 if(e.upperCrow>g.time&&h.survivorWeaponRange==="melee")amount*=1.5;
 return amount;
}
function upperFollowUp(g,e,h,damage){
 const x=g.stats.ext?.upper;
 if(!x||h.src!==g.basicAttack||h.part||h.final||h.survivorSecondary||!(damage>0)||e.dead)return;
 g.upperNext=false;
 const proc=(key,ratio,magic=false,element="neutral")=>{
  if(!(ratio>0)||e.dead)return;
  const value=Math.max(1,Math.round((magic?g.stats.matk:g.stats.atk)*ratio/100));
  g.damageEnemy(e,value,{src:upperId(key),part:"技能追擊",element,survivorAttackKind:magic?"magic":"weapon",survivorSecondary:true});
 };
 proc("RK_ENCHANTBLADE",x.blade,true);
 proc("RA_WUGMASTERY",x.wolf);
 proc("WH_HAWK_M",x.hawk);
 proc("SC_AUTOSHADOWSPELL",x.spell?x.spell+(x.copy??0):x.copy,true,"dark");
 proc("GC_POISONINGWEAPON",x.poison,false,"poison");
 proc("SHC_ENCHANTING_SHADOW",x.shadow,false,"dark");
 if(x.double&&ge()<x.double/100)proc("RA_FEARBREEZE",100);
 if(x.servant&&!(g.upperSwordAt>g.time)){
  g.upperSwordAt=g.time+3-.5*x.servant;proc("DK_SERVANTWEAPON",600+850*x.servant);
 }
 if(x.abyss&&!(g.upperOrbAt>g.time)){
  g.upperOrbAt=g.time+1;proc("ABC_FROM_THE_ABYSS",150+650*x.abyss,true,"dark");
 }
}
function upperRatio(g,s,r){
 const k=s.key,[base,step,scale=0]=upperAttack[k],stats=g.stats,ctx=stats.ext.renewalLoadout??{};
 const learned=key=>g.loadout?.survivorPassiveRanks?.[upperId(key)]??0;
 const level=g.charExp?.level??ctx.level??1,job=g.charExp?.jobLevel??1;
 const item=survivorOriginalEquipment[ctx.mainWeapon?.itemId],shield=g.loadout?.shield;
 let value=base+step*r+scale*(ctx.traitValues?.[upperTrait(k,s)]??0),flat=0;
 switch(k){
  case "RK_HUNDREDSPEAR":flat=50*(g.loadout?.survivorAttackRanks?.ro_lk_spiralpierce??0);break;
  case "RK_WINDCUTTER":value=r*(ctx.weaponType==="2hSword"?250:ctx.weaponType?.includes("Spear")?400:300);break;
  case "RK_IGNITIONBREAK":break;
  case "LG_CANNONSPEAR":value+=stats.str*r;break;
  case "LG_BANISHINGPOINT":value+=70*(g.loadout?.survivorAttackRanks?.bash??0);break;
  case "LG_SHIELDPRESS":value+=stats.str+(shield?.weight??0);break;
  case "LG_RAGEBURST":value+=Math.floor(1000*(1-g.hp/stats.maxHp));break;
  case "LG_OVERBRAND":value+=stats.str+stats.dex;break;
  case "LG_MOONSLASHER":value+=stats.str*2;break;
  case "LG_RAYOFGENESIS":value+=3*stats.int;break;
  case "LG_EARTHDRIVE":value+=stats.str+stats.vit;break;
  case "RA_CLUSTERBOMB":case "RA_FIRINGTRAP":case "RA_ICEBOUNDTRAP":value+=stats.dex+stats.int;break;
  case "GC_COUNTERSLASH":value+=2*stats.agi+4*job;break;
  case "GC_CROSSRIPPERSLASHER":flat=3*stats.agi+200*upperStacks(g,"spin");break;
  case "SC_FATALMENACE":value+=2*stats.agi;break;
  case "SC_TRIANGLESHOT":value+=3*stats.agi;break;
  case "SC_FEINTBOMB":value+=Math.floor(stats.dex/2)*r;break;
  case "DK_DRAGONIC_BREATH":value+=Math.floor(stats.maxHp/8)+Math.floor((stats.maxSp??0)/4);break;
  case "DK_MADNESS_CRUSHER":value+=(item?.WeaponLevel??0)*(item?.Weight??0)/10;break;
  case "IG_SHIELD_SHOOTING":value+=150*r*learned("IG_SHIELD_MASTERY")+100*(shield?.refine??0)+(shield?.weight??0);break;
  case "IG_OVERSLASH":value+=50*r*learned("IG_SPEAR_SWORD_M");break;
  case "IG_CROSS_RAIN":value+=10*r*learned("IG_SHIELD_MASTERY");break;
  case "IG_IMPERIAL_CROSS":value+=25*learned("IG_SPEAR_SWORD_M");break;
  case "IG_RADIANT_SPEAR":value+=50*learned("IG_SPEAR_SWORD_M");break;
  case "IG_IMPERIAL_PRESSURE":value+=50*learned("IG_SHIELD_MASTERY");break;
  case "WH_WILD_WALK":value+=30*(learned("WH_NATUREFRIENDLY")+learned("RA_RANGERMAIN"));break;
  case "WH_CRESCIVE_BOLT":value*=1+.1*upperStacks(g,"bolt");break;
  case "SHC_ETERNAL_SLASH":value*=1+upperStacks(g,"slash");break;
  case "ABC_ABYSS_SQUARE":value+=40*r*learned("ABC_MAGIC_SWORD_M");break;
  case "ABC_ABYSS_FLAME":value+=15*r*learned("ABC_MAGIC_SWORD_M");break;
  case "SKE_NOON_BLAST":case "SKE_MIDNIGHT_KICK":case "SKE_STAR_LIGHT_KICK":value+=5*r*learned("SKE_SKY_MASTERY");break;
  case "SKE_SKY_SUN":value+=7*r*learned("SKE_SKY_MASTERY");break;
  case "SKE_SKY_MOON":value+=9*r*learned("SKE_SKY_MASTERY");break;
 }
 return (value*level/100+flat)/100;
}
function upperStrike(g,w,s,r,targets,center,radius){
 const k=s.key,stats=g.stats,ctx=stats.ext.renewalLoadout??{},mod=w.mod(g),ratio=upperRatio(g,s,r);
 const bow=["Bow","Musical","Whip"].includes(ctx.weaponType);
 const base=Math.max(1,s.magic?stats.matk:bow?stats.atkRanged??stats.atk:stats.atk);
 let element=s.element&&s.element!=="Weapon"?s.element.toLowerCase():survivorEndowedWeaponElement(g,w.element);
 if(k==="RK_DRAGONBREATH_WATER")element="water";
 if(k==="RK_DRAGONBREATH")element="fire";
 if(k==="GC_POISONSMOKE"||k==="GC_VENOMPRESSURE")element="poison";
 const breath=k==="RK_DRAGONBREATH"||k==="RK_DRAGONBREATH_WATER";
 const amount=breath?(Math.floor(g.hp/50)+Math.floor((stats.maxSp??0)/4))*r*(ctx.level/100)*(1+.05*(g.loadout.survivorPassiveRanks?.ro_rk_dragontraining??0)):base*ratio;
 const hits=k==="RK_WINDCUTTER"&&ctx.weaponType==="2hSword"||k==="SC_FATALMENACE"&&ctx.weaponType==="Dagger"?2:survivorRenewalValue(s.hits,r,1);
 const hit={...mod.hit,src:s.id,part:"技能",element,fromX:g.player.x,fromY:g.player.y,survivorAttackKind:s.magic?"magic":"weapon",
   ...(s.magic?survivorMagicComponents(ratio,mod.dmg??0):{survivorWeaponRange:s.ranged?"ranged":"melee",...survivorWeaponSkillComponents(g,base,bow)})};
 if(k==="LG_SHIELDPRESS"||k==="LG_MOONSLASHER"||k==="WH_SOLIDTRAP")Object.assign(hit,{stunChance:.5,stun:2});
 if(k==="RA_ICEBOUNDTRAP")Object.assign(hit,{freezeChance:1,freeze:3});
 const strike=()=>{
  const origin=k==="SHC_DANCING_KNIFE"?g.player:center;
  const current=radius&&(s.target==="Ground"||k==="SHC_DANCING_KNIFE")?g.enemiesInRadius(origin.x,origin.y,radius):targets;
  for(const e of current){
   if(e.dead||e.removed||e.hiddenUntil>g.time)continue;
   survivorDisplaySplitHit(g,hits<0?-hits:1,()=>g.damageEnemy(e,Math.max(1,Math.round(amount*(1+(mod.dmg??0)))),{...hit}));
   if(e.dead)continue;
   if(k==="GC_DARKCROW"||k==="SHC_FATAL_SHADOW_CROW")e.upperCrow=g.time+5;
   if(survivorEnemyStatusImmune(e))continue;
   if(k==="RA_WUGBITE"||k==="WH_SOLIDTRAP")e.stunUntil=g.time+1+.4*r;
   if(k==="WH_SWIFTTRAP"||k==="DK_DRAGONIC_PIERCE")e.slowUntil=g.time+3;
   if(k==="WH_DEEPBLINDTRAP"||k==="ABC_UNLUCKY_RUSH")upperDebuff(g,e,"SC_UNLUCKY",2,4);
   if(k==="GC_VENOMPRESSURE"||k==="GC_POISONSMOKE")survivorEnvenomPoison(g,e,r,ge,{chance:1,duration:5,source:s.id});
   if(k==="RK_PHANTOMTHRUST"&&g.walk.lineClear(e.x,e.y,g.player.x,g.player.y)){
    e.x=g.player.x+.15*(e.x-g.player.x);e.y=g.player.y+.15*(e.y-g.player.y);
   }
   if(k==="SC_FEINTBOMB"||k==="ABC_HIT_AND_SLIDING")upperDebuff(g,e,"SC_DIMENSIONDOOR",1,1);
  }
 };
 strike();
 for(let i=1;i<hits;i++)g.schedule(i*(s.target==="Ground"?.3:.09),strike);
 if(k==="WH_FLAMETRAP"||k==="GC_POISONSMOKE"||k==="SHC_DANCING_KNIFE")for(let i=1;i<=3;i++)g.schedule(i,strike);
 if(k==="GC_ROLLINGCUTTER")upperPush(g,"spin",Math.min(10,upperStacks(g,"spin")+1),5);
 if(k==="GC_CROSSRIPPERSLASHER"||k==="SHC_IMPACT_CRATER")upperPush(g,"spin",0,0);
 if(k==="WH_CRESCIVE_BOLT")upperPush(g,"bolt",Math.min(3,upperStacks(g,"bolt")+1),3);
 if(k==="SHC_ETERNAL_SLASH")upperPush(g,"slash",Math.min(4,upperStacks(g,"slash")+1),3);
 if(k==="DK_DRAGONIC_AURA")survivorSetRenewalBuff(g,s.id,upperDuration(s,r),st=>{st.ext.highPhysical=(st.ext.highPhysical??1)*(1+.03*r)});
 for(const chain of upperChains)if(chain.includes(k))upperPush(g,chain[0],(chain.indexOf(k)+1)%3,10);
}
const upperTrapKeys=new Set(["RA_CLUSTERBOMB","RA_FIRINGTRAP","RA_ICEBOUNDTRAP","WH_SOLIDTRAP","WH_FLAMETRAP","WH_SWIFTTRAP","WH_DEEPBLINDTRAP"]);
function survivorUpperCast(g,w,s,aim){
 const r=survivorBaseSkillRank(g,w),k=s.key;
 if(!survivorUpperReady(g,s,r))return false;
 let focus=g.player;
 if(upperBuff[k]){
  if(k==="IG_GUARDIAN_SHIELD")g.upperBarrier=Math.round(g.stats.maxHp*.1*r);
  if(k==="LG_EXEEDBREAK")g.upperNext=true;
  if(k==="ALL_FULL_THROTTLE"||k==="LG_KINGS_GRACE")g.healPlayer(Math.floor(g.stats.maxHp*(k==="ALL_FULL_THROTTLE"?1:.1*r)));
  if(k==="GC_ANTIDOTE")g.poisonUntil=0;
  survivorSetRenewalBuff(g,s.id,upperDuration(s,r),stats=>survivorUpperApply(stats,s,r));
 }else{
  const e=aim?.e;
  if(!e||e.dead||e.removed||e===g.player||e.hiddenUntil>g.time)return false;
  if(s.target!=="Self")focus=e;
  const radius=survivorRenewalValue(s.area,r)*32*survivorAreaScale(g,w);
  const targets=radius?g.enemiesInRadius(focus.x,focus.y,radius):[e,...g.priorityEnemies(survivorExtraTargetCount(w,g)+1,w.reach(g)).filter(o=>o!==e).slice(0,survivorExtraTargetCount(w,g))];
  const live=[...new Set(targets)].filter(o=>!o.dead&&!o.removed&&!(o.hiddenUntil>g.time));
  if(!live.length)return false;
  if(s.control){
   if(!live.filter(o=>upperDebuff(g,o,k,r,upperDuration(s,r))).length)return false;
  }else{
   const point={x:focus.x,y:focus.y};
   const release=()=>upperStrike(g,w,s,r,live,point,radius);
   if(upperTrapKeys.has(k)){
    const trap={...point,ownerX:g.player.x,ownerY:g.player.y,end:g.time+upperDuration(s,r)};
    const remove=()=>{g.survivorHunterTraps=g.survivorHunterTraps.filter(t=>t!==trap)};
    const pulse=(forced=false)=>{
     if(!g.survivorHunterTraps?.includes(trap))return;
     if(trap.survivorDisarmed||g.time>=trap.end||g.player.dead){remove();return}
     if(forced||g.enemiesInRadius(point.x,point.y,32*survivorAreaScale(g,w)).some(o=>!o.dead&&!o.removed&&!(o.hiddenUntil>g.time))){
      remove();release();return;
     }
     g.schedule(.15,()=>pulse());
    };
    trap.detonate=()=>pulse(true);
    (g.survivorHunterTraps??=[]).push(trap);
    g.schedule(.15,()=>pulse());
   }else{
    if(k==="RA_DETONATOR")for(const t of g.survivorHunterTraps??[]){
     if(Math.hypot(t.x-point.x,t.y-point.y)<=radius)t.detonate?.();
    }
    release();
   }
  }
 }
 // Charge once per successful release, including multi-hit and multi-target casts.
 if(g.charExp&&(s.cost||s.gain))g.charExp.upperAP=Math.min(200,survivorAP(g)-survivorRenewalValue(s.cost,r)+survivorRenewalValue(s.gain,r));
 const fx=survivorUpperArt(s);
 if(fx&&re.strs.get(fx)?.data.ready)coffeePlayImpact(g,focus,fx);
 return true;
}
