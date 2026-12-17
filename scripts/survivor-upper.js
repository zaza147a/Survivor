// Tree, AP, timers and restrictions: rAthena db/re at 1c3305835acb7387463b9e1395c2b58082bc8a1b.
// Damage references: landgris ROCalculator skills.json. PvP, party, crafting,
// mount and persistent summon mechanics use the solo adaptations described below.
const upperAttack={
 RK_SONICWAVE:[550,200],RK_HUNDREDSPEAR:[600,200],RK_WINDCUTTER:[0,300],RK_IGNITIONBREAK:[0,450],
 RK_DRAGONBREATH:[0,100],RK_PHANTOMTHRUST:[0,50],RK_DRAGONBREATH_WATER:[0,100],
 LG_CANNONSPEAR:[0,120],LG_BANISHINGPOINT:[0,100],LG_SHIELDPRESS:[0,200],LG_PINPOINTATTACK:[0,100],
 LG_RAGEBURST:[3000,0],LG_OVERBRAND:[0,350],LG_MOONSLASHER:[0,120],LG_RAYOFGENESIS:[0,350],
 LG_EARTHDRIVE:[0,380],LG_HESPERUSLIT:[0,300],
 RA_ARROWSTORM:[1000,100],RA_AIMEDBOLT:[500,20],RA_DETONATOR:[100,150],RA_CLUSTERBOMB:[200,100],
 RA_WUGDASH:[300,0],RA_WUGSTRIKE:[0,200],RA_WUGBITE:[400,200],RA_SENSITIVEKEEN:[100,50],
 RA_FIRINGTRAP:[100,0],RA_ICEBOUNDTRAP:[100,0],
 GC_CROSSIMPACT:[1000,230],GC_DARKILLUSION:[100,0],GC_COUNTERSLASH:[300,150],GC_VENOMPRESSURE:[1000,0],
 GC_PHANTOMMENACE:[300,0],GC_ROLLINGCUTTER:[50,80],GC_CROSSRIPPERSLASHER:[0,80],GC_DARKCROW:[0,100],
 SC_FATALMENACE:[0,120],SC_TRIANGLESHOT:[0,230],SC_FEINTBOMB:[0,0],
 DK_SERVANT_W_PHANTOM:[200,300,5],DK_SERVANT_W_DEMOL:[0,500,5],DK_HACKANDSLASHER:[350,820,7],
 DK_DRAGONIC_BREATH:[3550,0,7],DK_DRAGONIC_AURA:[0,3650,10],DK_MADNESS_CRUSHER:[1000,3800,10],
 DK_STORMSLASH:[300,750,5],DK_DRAGONIC_PIERCE:[850,600,7],
 IG_GRAND_JUDGEMENT:[250,1500,10],IG_JUDGEMENT_CROSS:[0,1950,10],IG_SHIELD_SHOOTING:[1000,3500,10],
 IG_OVERSLASH:[0,220,7],IG_CROSS_RAIN:[0,450,7],IG_IMPERIAL_CROSS:[1650,1350,5],
 IG_RADIANT_SPEAR:[3500,1150,5],IG_IMPERIAL_PRESSURE:[5600,1850,7],
 WH_HAWKRUSH:[0,500,5],WH_HAWKBOOMERANG:[0,600,10],WH_GALESTORM:[0,1350,10],
 WH_DEEPBLINDTRAP:[0,850,5],WH_SOLIDTRAP:[0,850,5],WH_SWIFTTRAP:[0,850,5],WH_FLAMETRAP:[0,850,5],
 WH_CRESCIVE_BOLT:[500,1300,10],WH_WILD_WALK:[1800,2800,5],
 SHC_DANCING_KNIFE:[0,200,5],SHC_SAVAGE_IMPACT:[0,105,5],SHC_ETERNAL_SLASH:[0,300,2],
 SHC_SHADOW_STAB:[0,550,5],SHC_IMPACT_CRATER:[0,80,3],SHC_FATAL_SHADOW_CROW:[0,1300,10],SHC_CROSS_SLASH:[0,300,5],
 ABC_ABYSS_DAGGER:[350,1400,5],ABC_UNLUCKY_RUSH:[100,300,5],ABC_CHAIN_REACTION_SHOT:[0,850,15],
 ABC_ABYSS_STRIKE:[0,2650,10],ABC_DEFT_STAB:[700,550,7],ABC_ABYSS_SQUARE:[0,750,5],ABC_FRENZY_SHOT:[250,800,15],
 ABC_HIT_AND_SLIDING:[500,850,5],ABC_CHASING_BREAK:[1550,450,5],ABC_CHASING_SHOT:[1500,700,5],ABC_ABYSS_FLAME:[0,500,5],
 SKE_RISING_SUN:[500,600,5],SKE_RISING_MOON:[700,450,5],SKE_TWINKLING_GALAXY:[250,600,5],
 SKE_NOON_BLAST:[1600,1250,5],SKE_MIDNIGHT_KICK:[800,1500,5],SKE_STAR_BURST:[500,400,5],
 SKE_SUNSET_BLAST:[1200,500,5],SKE_DAWN_BREAK:[750,850,5],SKE_STAR_CANNON:[150,650,5],
 SKE_ALL_IN_THE_SKY:[250,1200,10],SKE_SKY_SUN:[0,1500,5],SKE_SKY_MOON:[1200,450,7],SKE_STAR_LIGHT_KICK:[400,200,3]
};
// Each effect is per learned rank. Timed buffs use the native buff scheduler.
// Utility conversions are explicit so no registered key can silently fall through.
const upperBuff={
 RK_ENCHANTBLADE:{blade:5},RK_DEATHBOUND:{reflect:20},RK_DRAGONTRAINING:{dragon:10,hp:1},RK_RUNEMASTERY:{},
 ALL_FULL_THROTTLE:{all:2,speed:4},
 LG_REFLECTDAMAGE:{reflect:6},LG_FORCEOFVANGUARD:{hp:3,def:2},LG_SHIELDSPELL:{def:10,physical:4},
 LG_EXEEDBREAK:{next:100},LG_PRESTIGE:{magicGuard:4,def:5},LG_BANDING:{physical:5,def:5},
 LG_PIETY:{magicGuard:4},LG_INSPIRATION:{all:3,hp:5},LG_KINGS_GRACE:{guard:6,regen:2},
 RA_FEARBREEZE:{double:5},RA_RANGERMAIN:{dex:1,flee:1},RA_WUGMASTERY:{wolf:100},RA_WUGRIDER:{speed:8},
 RA_TOOTHOFWUG:{fang:6},RA_CAMOUFLAGE:{flee:12,crit:2},RA_RESEARCHTRAP:{trap:5,int:1},RA_UNLIMIT:{ranged:50,def:-18},
 GC_RESEARCHNEWPOISON:{},GC_CREATENEWPOISON:{},GC_POISONINGWEAPON:{},
 GC_WEAPONBLOCKING:{parry:4},GC_CLOAKINGEXCEED:{speed:5,flee:10},GC_HALLUCINATIONWALK:{flee:40,magicGuard:4},
 SC_REPRODUCE:{reproduceRank:1},SC_AUTOSHADOWSPELL:{shadowRank:1},
 SC_MAELSTROM:{magicGuard:12},SC_BLOODYLUST:{physical:10,def:-5},SC_ESCAPE:{speed:6,flee:12},
 DK_SERVANTWEAPON:{servant:1},DK_CHARGINGPIERCE:{pierce:2},DK_TWOHANDDEF:{def:4},DK_VIGOR:{physical:6},
 IG_GUARD_STANCE:{def:10,guard:3},IG_GUARDIAN_SHIELD:{barrier:10},IG_REBOUND_SHIELD:{reflect:10,guard:2},
 IG_SHIELD_MASTERY:{def:2},IG_SPEAR_SWORD_M:{physical:2},IG_ATTACK_STANCE:{physical:6,magic:6},
 IG_ULTIMATE_SACRIFICE:{guard:5,hp:5},IG_HOLY_SHIELD:{magicGuard:5,magic:4},
 WH_ADVANCED_TRAP:{advancedTrap:20},WH_NATUREFRIENDLY:{dex:2,hawkPower:10},WH_HAWK_M:{hawk:150},WH_CALAMITYGALE:{crit:30,ranged:50},
 SHC_SHADOW_EXCEED:{physical:6,crit:2},SHC_SHADOW_SENSE:{crit:1,flee:5},SHC_POTENT_VENOM:{toxin:8,physical:3},SHC_ENCHANTING_SHADOW:{shadow:15},
 ABC_DAGGER_AND_BOW_M:{physical:2},ABC_MAGIC_SWORD_M:{magic:2},ABC_FROM_THE_ABYSS:{abyss:1},ABC_ABYSS_SLAYER:{physical:4,magic:4},
 SKE_WAR_BOOK_MASTERY:{physical:2},SKE_SKY_MASTERY:{mastery:1},SKE_ENCHANTING_SKY:{sky:5,all:1},
 CR_REFLECTSHIELD:{reflect:3},RG_GANGSTER:{guard:3},RG_CLEANER:{flee:5},RG_FLAGGRAFFITI:{dex:1}
};
const upperControl={
 GC_POISONSMOKE:{},
 RK_DRAGONHOWLING:{fear:1},LG_TRAMPLE:{root:1},RA_ELECTRICSHOCKER:{root:1},
 RA_MAGENTATRAP:{element:"Fire"},RA_COBALTTRAP:{element:"Water"},RA_MAIZETRAP:{element:"Earth"},RA_VERDURETRAP:{element:"Wind"},
 GC_VENOMIMPRESS:{venom:10},GC_WEAPONCRUSH:{weak:10},

 SC_STRIPACCESSARY:{expose:6},
 SC_MANHOLE:{root:1},SC_DIMENSIONDOOR:{repel:1},SC_CHAOSPANIC:{fear:1},
 DK_SERVANT_W_SIGN:{mark:10},WH_WIND_SIGN:{wind:10},ABC_STRIP_SHADOW:{expose:10},
 HT_SHOCKWAVE:{silence:1},RG_STRIPHELM:{expose:2},RG_STRIPSHIELD:{expose:3},RG_STRIPARMOR:{expose:4},RG_STRIPWEAPON:{weak:6}
};
const upperLabels={advancedTrap:"風鷹陷阱倍率加成%",mastery:"天帝技能公式精熟等級",blade:"普攻追加魔法攻擊",reflect:"近戰反傷%",dragon:"龍息增傷%",hp:"生命%",str:"STR",dex:"DEX",int:"INT",all:"全素質",
 speed:"移速%",def:"防禦%",guard:"減傷%",physical:"物理增傷%",magicGuard:"魔法減傷%",magic:"魔法增傷%",next:"下次普攻增傷%",
 regen:"每秒回復",double:"普攻追擊機率%",flee:"迴避",crit:"暴擊率%",wolf:"狼追擊倍率%",fang:"狼增傷%",trap:"陷阱增傷%",ranged:"遠距增傷%",
 toxin:"毒系增傷%",poison:"普攻毒傷%",parry:"普攻格擋%",reproduceRank:"複製等級上限",shadowRank:"自動魅影唸咒等級",servant:"死侍武器",pierce:"刺擊增傷%",
 barrier:"護盾生命%",hawkPower:"鷹增傷%",hawk:"鷹追擊倍率%",shadow:"暗影追擊%",abyss:"深淵法球",sky:"天體增傷%",
 fear:"恐懼",root:"定身",element:"轉換目標屬性",venom:"毒傷加深%",weak:"削弱傷害%",expose:"受到傷害增加%",slow:"緩速%",silence:"封鎖施法",repel:"擊退",mark:"死侍標記%",wind:"獵鷹標記%"};
const upperId=key=>"ro_"+key.toLowerCase();
function survivorRegisterUpper(){
 for(const row of Object.values(survivorUpperData)){
  const {key,id,name,max}=row,attack=!!upperAttack[key],control=!!upperControl[key];
  if(!attack&&!control&&!upperBuff[key])throw Error("Missing upper skill "+key);
  const passive=!row.target&&!control;
  const kind=attack?"attack":passive?"upperPassive":"highSupport";
  const ranged=!windhawkFields.has(key)&&(row.ranged||row.weapons?.includes("활")||key.startsWith("WH_")||key.includes("TRAP"));
  const icon=key.toLowerCase();
  const area=windhawkFields.has(key)?[1,1,2,2,3]:row.area??(row.target==="Ground"||row.target==="Self"&&attack?2:0);
  survivorRenewal[id]={...row,upper:true,rank:max,kind,area,ranged,control,
    ratio:attack?Array.from({length:max},(_,i)=>upperAttack[key][0]+upperAttack[key][1]*(i+1)):undefined};
  if(attack&&!row.magic)survivorWeaponAttackKeys.add(key);
  we[id]={...we.bash,id,name,icon:re.icons.has(icon)?icon:we.bash.icon,rank:max,maxLevel:max,
    weapons:row.weapons,needsShield:!!row.shield,tags:[ranged?"ranged":"melee",area?"aoe":"single",row.magic?"magic":"physical"]};
 }
}
const upperFixedLevel=new Set(["RA_WUGBITE","RA_CLUSTERBOMB","RA_FIRINGTRAP","RA_ICEBOUNDTRAP","RA_WUGDASH","RA_WUGSTRIKE","RA_SENSITIVEKEEN","GC_VENOMPRESSURE","GC_DARKILLUSION","GC_DARKCROW","GC_PHANTOMMENACE"]);
function survivorUpperDescription(s,r){
 if(s.key==="GC_DARKCROW")return "近距離物理，每擊 "+(100*r)+"% × 3。命中後留下 20 秒傷口，後續近距離物理傷害對一般怪 ×"+((100+30*r)/100)+"、首領 ×"+((100+15*r)/100)+"。獨立冷卻 60 秒。未實裝反射解除。";
 if(s.key==="SHC_FATAL_SHADOW_CROW")return "近距離物理 "+(1300*r)+"%，人形與龍族 "+(1450*r)+"%，另依 Base Lv、POW 增加。可暴擊，暴傷加成減半。依已學致命爪痕等級留下 10 秒傷口。範圍 "+(2*s.area[r-1]+1)+" × "+(2*s.area[r-1]+1)+" 格，消耗 150 AP，獨立冷卻 60 秒。未實裝反射解除。";
 if(s.key==="GC_POISONSMOKE")return "需選配新毒。5 × 5 格內每 2 秒有 20% 機率施加新毒，持續 "+(8+2*r)+" 秒。";
 if(s.key==="GC_VENOMPRESSURE")return "近距離物理傷害 1000%，有 "+(70+5*r)+"% 機率施加所選新毒。";
 if(s.key==="RK_RUNEMASTERY")return "技能樹最多選四種已解鎖的盧恩石，整場生效。";
 if(s.key==="GC_RESEARCHNEWPOISON")return "依研究等級解鎖可選新毒。";
 if(s.key==="GC_CREATENEWPOISON")return "解鎖新毒選配，免耗材料。";
 if(s.key==="GC_POISONINGWEAPON")return "技能樹選一種新毒。近距離物傷 +10%，近戰命中有 "+(2+r*2)+"% 機率使一般魔物中毒。";
 const k=s.key,profile=upperAttack[k],parts=["單人版"];
 if(profile){
  const [fixed,step,scale]=profile;
  if(k==="SC_FATALMENACE")parts.push("短劍每擊 "+120*r+"% × 2 ＝ "+240*r+"%，其他武器 "+120*r+"% × 1。每擊另加 AGI × 2，深淵匕首期間改為每擊 "+150*r+"% + AGI × 3，再依 Base 等級調整");
  else if(k==="RK_WINDCUTTER")parts.push("雙手劍每擊 "+250*r+"% × 2，矛為遠距 "+400*r+"% × 1，其他武器 "+300*r+"% × 1，依 Base 等級調整");
  else if(k==="RK_DRAGONBREATH"||k==="RK_DRAGONBREATH_WATER")parts.push("依目前 HP、技能等級、Base 等級與龍駕馭計算，單人版無 SP 池，SP 項為 0");
  else if(k==="SC_FEINTBOMB")parts.push("依技能等級、DEX、Job 等級與 Base 等級計算");
  else if(k==="DK_DRAGONIC_BREATH")parts.push("受最大 HP、POW 及 Base 等級影響，天龍光環期間改用技能等級與最大 HP 計算");
  else if(k==="LG_RAGEBURST")parts.push("3000% + 已損失 HP × 1%，依 Base 等級調整");
  else parts.push((s.magic?"魔法":"物理")+"攻擊，基礎 "+(fixed+r*step)+"%"+(scale?" + "+upperTrait(k,s)+" × "+scale:"")+(upperFixedLevel.has(k)?"":"，依 Base 等級調整"));
  const hits=survivorRenewalValue(s.hits,r,1);
  if(k!=="SHC_IMPACT_CRATER"&&Math.abs(hits)>1)parts.push(hits>0?hits+" 段獨立計傷，每段套用上述倍率":"總傷分 "+(-hits)+" 段顯示");
  if(s.area)parts.push("範圍 "+survivorRenewalValue(s.area,r)+" m");
 }else{
  parts.push(...Object.entries(upperBuff[k]??upperControl[k]).map(([a,b])=>upperLabels[a]+" "+(typeof b==="string"?b:b*r)));
  if(s.kind!=="upperPassive")parts.push("持續 "+upperDuration(s,r)+" 秒");
 }
 if(k==="SHC_SAVAGE_IMPACT")parts.push("偽裝強化中改為 5 次");
 if(k==="SHC_ETERNAL_SLASH")parts.push("首次 1 擊，3 秒內連用每次增加 1 擊，最多 5 擊，每擊獨立計傷");
 if(k==="ABC_FRENZY_SHOT")parts.push("每次施放有 "+5*r+"% 機率追加第 3 擊");
 if(k==="ABC_CHASING_BREAK"||k==="ABC_CHASING_SHOT")parts.push("追擊中改為 "+(k==="ABC_CHASING_BREAK"?7:3)+" 次");
 if(k==="RA_WUGBITE"&&r===5)parts.push("滿級額外 +100%");
 if(k==="RA_CLUSTERBOMB"||k==="RA_FIRINGTRAP"||k==="RA_ICEBOUNDTRAP")parts.push("另加 DEX、INT、Base 等級及陷阱研究計算的傷害");
 if(k==="WH_ADVANCED_TRAP")parts.push("風鷹陷阱持續時間增加 "+r+" 秒"+(r>=3?"，施放另回復 1 AP":""));
 if(windhawkFields.has(k))parts.push("每 0.5 秒攻擊範圍內敵人，基礎持續 "+upperDuration(s,r)+" 秒");
 else if(upperTrapKeys.has(k))parts.push("設置於目標腳下，敵人靠近時觸發，可用雷管引爆");
 if(k==="RA_DETONATOR")parts.push("立即引爆範圍內的遊俠與風鷹攻擊陷阱");
 if(k==="SC_AUTOSHADOWSPELL")parts.push("普攻命中 "+(r===10?15:30-2*r)+"% 機率施放選定複製法術，上限 Lv."+Math.floor((r+5)/2)+" 且不超過複製等級");
 if(k==="SC_REPRODUCE")parts.push("在技能樹另選一招可繁殖的一至三轉技能，仍需符合裝備限制");
 if(k==="ABC_HIT_AND_SLIDING")parts.push("持弓改為遠距離，基礎 "+3500*r+"% + POW × 3");
 if(k==="WH_HAWKBOOMERANG")parts.push("對動物及魚貝額外 +50%");
 if(k==="SKE_MIDNIGHT_KICK")parts.push("天氣地神期間套用午夜倍率");
 if(k==="WH_CRESCIVE_BOLT")parts.push("連用每層 +20%，最多 3 層，持續 3 秒");
 if(k==="SHC_IMPACT_CRATER")parts.push("可直接攻擊 1 次，迴旋刀刃累積時依次數攻擊，最多 10 次");
 if(k==="ABC_CHAIN_REACTION_SHOT")parts.push("第二擊 800 + 2550 × 技能等級 + 15 × CON，依 Base 等級調整");
 if(k==="IG_CROSS_RAIN"||k==="IG_IMPERIAL_PRESSURE")parts.push("矛與劍精熟增加倍率");
 if(k==="IG_SHIELD_SHOOTING")parts.push("盾牌精熟、盾重及精煉增加倍率");
 if(k==="WH_WILD_WALK")parts.push("熱愛自然與鋼製喙增加倍率");
 if(k==="SKE_ALL_IN_THE_SKY")parts.push("對人形及惡魔攻擊 3 次");
 if(k==="ABC_ABYSS_FLAME")parts.push("主目標 5 次，周圍目標另計 3 次");
 if(k==="ABC_ABYSS_SQUARE")parts.push("近身 2 m 內攻擊 20 次");
 if(k==="DK_SERVANTWEAPON"||k==="ABC_FROM_THE_ABYSS")parts.push("普攻觸發 "+s.hits+" 次追擊");
 if(s.cost)parts.push("消耗 "+survivorRenewalValue(s.cost,r)+" AP");
 if(s.gain&&s.kind!=="highSupport")parts.push("施放成功 +"+survivorRenewalValue(s.gain,r)+" AP");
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
 if(["GC_VENOMPRESSURE","GC_POISONSMOKE"].includes(s.key)&&!g.survivorPermanentSkills?.has("ro_gc_poisoningweapon"))return false;
 if(s.key==="GC_POISONINGWEAPON"&&!g.loadout?.survivorConsumables?.poison)return false;
 if(survivorAP(g)<survivorRenewalValue(s.cost,r))return false;
 const key=s.key;
 if(s.kind==="highSupport"&&!s.control&&survivorBuffBlocksRefresh(g,s.id))return false;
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
function upperIncoming(game,enemy,damage,magic,normal,ranged){
 if(game.survivorRunes?.has(12728)&&!magic&&!ranged)damage*=.5;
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
 if(g.stats.ext?.newPoison&&survivorCoatedMelee(g,h))amount+=Math.floor(amount*.1);
 if(g.survivorRunes&&h.src===g.basicAttack&&survivorCoatedMelee(g,h))amount=survivorRuneBasic(g,amount);
 const x=g.stats.ext?.upper,k=survivorRenewal[h.src]?.key??"";
 if(x){
  if(h.survivorAttackKind==="magic")amount*=1+(x.magic??0)/100;
  if(h.survivorWeaponRange==="ranged"||h.src===g.basicAttack&&survivorPhysicalRanged(h.src))amount*=1+(x.ranged??0)/100;
  if(k.includes("TRAP")||k==="RA_CLUSTERBOMB")amount*=1+(x.trap??0)/100;
  if(k.includes("WUG"))amount*=1+(x.fang??0)/100;
  if(k==="WH_HAWK_M")amount*=1+(x.hawkPower??0)/100;

  if(k.startsWith("SKE_"))amount*=1+(x.sky??0)/100;
  if(k.includes("PIERCE")||k.includes("SPEAR"))amount*=1+(x.pierce??0)/100;
  if(k.includes("POISON")||k.includes("VENOM")||h.element==="poison")amount*=1+(x.toxin??0)/100;
  if(h.src===g.basicAttack&&!h.part&&g.upperNext&&x.next)amount*=upperExceed(g,x.next/100);
 }
 for(const [key,data] of Object.entries(e.upperEffects??{})){
  if(data.until<=g.time)continue;
  const a=upperControl[key];
  const bonus=a.expose??(a.venom&&h.element==="poison"?a.venom:a.mark&&k.startsWith("DK_SERVANT")?a.mark:a.wind&&k.startsWith("WH_")?a.wind:0);
  amount*=1+bonus*data.r/100;
 }
 const wound=e.upperCrow;
 if(wound?.until>g.time&&!h.final&&h.survivorAttackKind!=="magic"&&
    (h.survivorWeaponRange==="melee"||h.src===g.basicAttack&&!h.part&&!survivorPhysicalRanged(h.src))){
  const mob=survivorOriginalMonster(e);
  const boss=e.def?.boss||mob?.Class==="Boss"||mob?.Modes?.Mvp;
  amount+=Math.floor(amount*wound.rank*(boss?15:30)/100);
 }
 return amount;
}
function upperFollowUp(g,e,h,damage){
 survivorDeadlyPoison(g,e,h,damage);
 if(g.loadout?.survivorConsumables)survivorItemHit(g,e,h,damage);
 const x=g.stats.ext?.upper;
 if(!x||h.src!==g.basicAttack||h.part||h.final||h.survivorSecondary||!(damage>0)||e.dead)return;
 g.upperNext=false;
 const proc=(key,ratio,magic=false,element="neutral",numbers)=>{
  if(!(ratio>0)||e.dead)return;
  const value=Math.max(1,Math.round((magic?g.stats.matk:g.stats.atk)*ratio/100));
  g.damageEnemy(e,value,{src:upperId(key),part:"技能追擊",survivorNumbers:numbers,survivorFollowNumbers:!!numbers,element,survivorAttackKind:magic?"magic":"weapon",survivorSecondary:true,
    ...(key==="ABC_FROM_THE_ABYSS"?survivorMagicComponents(ratio/100):{})});
 };
 proc("RK_ENCHANTBLADE",x.blade,true);
 proc("RA_WUGMASTERY",x.wolf);
 proc("WH_HAWK_M",x.hawk);
 survivorShadowProc(g,e,h,damage);

 proc("SHC_ENCHANTING_SHADOW",x.shadow,false,"dark");
 if(x.double&&ge()<x.double/100)proc("RA_FEARBREEZE",100);
 if(x.servant&&!(g.upperSwordAt>g.time)){
  g.upperSwordAt=g.time+3-.5*x.servant;upperSummon(g,"DK_SERVANTWEAPON",x.servant,proc);
 }
 if(x.abyss&&!(g.upperOrbAt>g.time)){
  g.upperOrbAt=g.time+1;upperSummon(g,"ABC_FROM_THE_ABYSS",x.abyss,proc);
 }
}
function upperLevel(g){return g.charExp?.level??g.stats.ext.renewalLoadout?.level??1}
function upperSummon(g,key,r,proc){
 const ctx=g.stats.ext.renewalLoadout,magic=key==="ABC_FROM_THE_ABYSS";
 const ratio=((magic?150+650*r:600+850*r)+5*(ctx.traitValues?.[magic?"SPL":"POW"]??0))*upperLevel(g)/100;
 const numbers=new WeakMap();
 const strike=()=>proc(key,ratio,magic,magic?"dark":survivorEndowedWeaponElement(g,"neutral"),numbers);
 strike();
 for(let i=1;i<survivorUpperData[key].hits;i++)g.schedule(.09*i,strike);
}
function upperExceed(g,r){
 const ctx=g.stats.ext.renewalLoadout,item=survivorOriginalEquipment[ctx.mainWeapon?.itemId];
 return 1+r+(g.charExp?.jobLevel??1)/10+(item?.WeaponLevel??0)*(item?.Weight??0)/10*upperLevel(g)/10000;
}
function upperBreath(g,r){
 const ctx=g.stats.ext.renewalLoadout;
 const training=g.loadout.survivorPassiveRanks?.ro_rk_dragontraining??0;
 // Solo has no consumable SP pool. Avoid applying P.ATK and Dragon Training twice.
 const patk=1+(ctx.traits?.patk??0)/100;
 return (Math.floor(g.hp/50)+Math.floor((g.sp??g.stats.maxSp??0)/4))*r*upperLevel(g)/100*
  Math.floor((90+10*training+(ctx.traitValues?.POW??0)/5)*patk)/(100*patk);
}
function upperProfile(g,s,r,race="",near=false,second=false,splash=false){
 const ctx=g.stats.ext.renewalLoadout,wp=ctx.weaponType,k=s.key;
 const active=key=>upperActive(g,key)||upperStacks(g,key)>0;
 const aura=active("DK_DRAGONIC_AURA"),grand=active("IG_GRAND_JUDGEMENT"),shadow=active("SHC_SHADOW_EXCEED"),chase=active("ABC_HIT_AND_SLIDING");
 const plant=race==="Plant"||race==="Insect",human=race==="DemiHuman",angel=race==="Angel";
 let hits=survivorRenewalValue(s.hits,r,1),profile=upperAttack[k],ranged=s.ranged;
 switch(k){
  case "RK_WINDCUTTER":hits=wp==="2hSword"?2:1;ranged=wp?.includes("Spear");break;
  case "RK_HUNDREDSPEAR":if(aura)profile=[700,350];break;
  case "DK_DRAGONIC_AURA":if(human||angel)profile=[0,3800,10];break;
  case "DK_DRAGONIC_PIERCE":if(aura)profile=[950,650,10];break;
  case "DK_HACKANDSLASHER":ranged=wp?.includes("Spear");break;
  case "LG_CANNONSPEAR":if(grand)profile=[0,200];break;
  case "LG_BANISHINGPOINT":if(grand)profile=[0,180];break;
  case "LG_OVERBRAND":if(active("LG_MOONSLASHER"))profile=[0,500];break;
  case "IG_GRAND_JUDGEMENT":if(plant)profile=[350,1650,10];break;
  case "IG_JUDGEMENT_CROSS":if(plant)profile=[0,2100,10];break;
  case "IG_CROSS_RAIN":if(active("IG_HOLY_SHIELD"))profile=[0,650,7];break;
  case "IG_RADIANT_SPEAR":if(grand){profile=[3500,1400,7];hits=-3}break;
  case "IG_IMPERIAL_CROSS":if(grand)profile=[1750,1650,8];break;
  case "RA_ARROWSTORM":if(active("RA_FEARBREEZE"))profile=[1000,170];break;
  case "RA_AIMEDBOLT":if(active("RA_FEARBREEZE"))profile=[550,60];break;
  case "SHC_SAVAGE_IMPACT":if(active("GC_CLOAKINGEXCEED"))hits=5;if(shadow)profile=[0,125,7];break;
  case "SHC_ETERNAL_SLASH":hits=1+upperStacks(g,"slash");if(shadow)profile=[0,420,3];break;
  case "SHC_SHADOW_STAB":if(active("GC_CLOAKINGEXCEED"))profile=[0,650,7];break;
  case "SHC_FATAL_SHADOW_CROW":if(human||race==="Dragon")profile=[0,1450,10];break;
  case "SHC_CROSS_SLASH":if(shadow)profile=[0,360,7];break;
  case "SHC_IMPACT_CRATER":hits=Math.max(1,upperStacks(g,"spin"));break;
  case "SC_FATALMENACE":hits=wp==="Dagger"?2:1;if(active("ABC_ABYSS_DAGGER"))profile=[0,150];break;
  case "ABC_ABYSS_FLAME":if(splash){profile=[0,820,7];hits=3}break;
  case "ABC_ABYSS_SQUARE":if(near)hits=20;break;
  case "ABC_ABYSS_STRIKE":if(angel||race==="Demon")profile=[0,2850,10];break;
  case "ABC_UNLUCKY_RUSH":if(chase)profile=[100,2800,5];break;
  case "ABC_CHASING_BREAK":if(chase){profile=[1750,500,7];hits=7}break;
  case "ABC_CHASING_SHOT":if(chase){profile=[1500,700,10];hits=3}break;
  case "ABC_CHAIN_REACTION_SHOT":if(second)profile=[800,2550,15];break;
  case "ABC_HIT_AND_SLIDING":if(wp==="Bow"){profile=[0,3500,3];ranged=true}break;
  case "SKE_MIDNIGHT_KICK":if(active("SKE_ENCHANTING_SKY"))profile=[1750,1750,5];break;
  case "SKE_ALL_IN_THE_SKY":if(human||race==="Demon")hits=3;break;
 }
 return {hits,ranged,ratio:upperRatio(g,s,r,profile,race)};
}
function upperRatio(g,s,r,profile,race){
 const k=s.key,[base,step,scale=0]=profile,stats=g.stats,ctx=stats.ext.renewalLoadout??{};
 const learned=key=>ctx.upperRanks?.[upperId(key)]??g.loadout?.survivorPassiveRanks?.[upperId(key)]??0;
 const level=upperLevel(g),job=g.charExp?.jobLevel??1;
 const item=survivorOriginalEquipment[ctx.mainWeapon?.itemId],shield=ctx.shieldGear;
 let value=base+step*r+scale*(ctx.traitValues?.[upperTrait(k,s)]??0),flat=0;
 // rAthena RE_LVL_DMOD only scales after Base 99. The calculator
 // entries below use its own BLV/100 convention, including at Base 99.
 if(upperFixedLevel.has(k))return (value+(k==="RA_WUGBITE"&&r===5?100:0))/100;
 const renewal=(percent,divisor=100)=>(level>99?Math.floor(percent*level/divisor):percent)/100;
 switch(k){
  case "RK_PHANTOMTHRUST":return renewal(value+10*learned("KN_SPEARMASTERY"),150);
  case "LG_PINPOINTATTACK":return renewal(value+5*stats.agi,120);
  case "LG_HESPERUSLIT":return renewal((upperActive(g,"LG_INSPIRATION")?450:300)*r+Math.floor(stats.vit/6));
  case "RK_HUNDREDSPEAR":flat=50*(ctx.upperRanks?.ro_lk_spiralpierce??g.loadout?.survivorAttackRanks?.ro_lk_spiralpierce??0);break;
  case "RK_WINDCUTTER":value=r*(ctx.weaponType==="2hSword"?250:ctx.weaponType?.includes("Spear")?400:300);break;
  case "RK_IGNITIONBREAK":break;
  case "LG_CANNONSPEAR":value+=stats.str*r;break;
  case "LG_BANISHINGPOINT":value+=70*(ctx.upperRanks?.bash??g.loadout?.survivorAttackRanks?.bash??0);break;
  case "LG_SHIELDPRESS":value+=stats.str+(shield?.weight??0);break;
  case "LG_RAGEBURST":return renewal(value+Math.max(0,stats.maxHp-g.hp));
  case "LG_OVERBRAND":value+=stats.str+stats.dex;break;
  case "LG_MOONSLASHER":return renewal(value+80*learned("LG_OVERBRAND"));
  case "LG_RAYOFGENESIS":value+=3*stats.int;break;
  case "LG_EARTHDRIVE":value+=stats.str+stats.vit;break;

  case "GC_COUNTERSLASH":return renewal(value,120)+(2*stats.agi+4*(ctx.thirdJobLevel??job))/100;
  case "GC_CROSSRIPPERSLASHER":flat=3*stats.agi+200*upperStacks(g,"spin");break;
  case "SC_FATALMENACE":value+=(step===150?3:2)*stats.agi;break;
  case "SC_TRIANGLESHOT":value+=3*stats.agi;break;
  case "SC_FEINTBOMB":return renewal(Math.floor((r+1)*stats.dex/2)*Math.floor(job/10),120);
  case "DK_SERVANT_W_PHANTOM":case "DK_SERVANT_W_DEMOL":case "SHC_DANCING_KNIFE":return renewal(value);
  case "WH_HAWKRUSH":case "WH_HAWKBOOMERANG":
   value+=Math.floor(value*learned("WH_NATUREFRIENDLY")/10);
   if(k==="WH_HAWKBOOMERANG"&&(race==="Brute"||race==="Fish"))value+=Math.floor(value/2);
   return renewal(value);
  case "WH_DEEPBLINDTRAP":case "WH_SOLIDTRAP":case "WH_SWIFTTRAP":case "WH_FLAMETRAP":{
   const scaled=Math.round(renewal(value)*100);
   return (scaled+Math.floor(scaled*learned("WH_ADVANCED_TRAP")/5))/100;
  }
  case "SKE_STAR_BURST":case "SKE_TWINKLING_GALAXY":return renewal(value+3*r*learned("SKE_SKY_MASTERY"));
  case "SKE_DAWN_BREAK":if(upperActive(g,"SKE_ENCHANTING_SKY"))value+=200+200*r;
   // fall through
  case "SKE_RISING_SUN":case "SKE_RISING_MOON":case "SKE_SUNSET_BLAST":case "SKE_STAR_CANNON":
   return renewal(value+5*r*learned("SKE_SKY_MASTERY"));
  case "DK_DRAGONIC_BREATH":{
   const sp=stats.maxSp??0;
   if(upperActive(g,"DK_DRAGONIC_AURA"))return (50+(350+.0175*stats.maxHp+.035*sp)*r+10*(ctx.traitValues?.POW??0))*level/10000;
   return Math.ceil((value+Math.floor(stats.maxHp/8)+Math.floor(sp/4))*level/100)/100;
  }
  case "DK_MADNESS_CRUSHER":value+=(item?.WeaponLevel??0)*(item?.Weight??0)/10;break;
  case "IG_SHIELD_SHOOTING":value+=150*r*learned("IG_SHIELD_MASTERY")+100*(shield?.refine??0)+(shield?.weight??0);break;
  case "IG_OVERSLASH":value+=50*r*learned("IG_SPEAR_SWORD_M");break;
  case "IG_CROSS_RAIN":value+=(step===650?15:10)*r*learned("IG_SPEAR_SWORD_M");break;
  case "IG_IMPERIAL_CROSS":value+=25*learned("IG_SPEAR_SWORD_M");break;
  case "IG_RADIANT_SPEAR":value+=50*learned("IG_SPEAR_SWORD_M");break;
  case "IG_IMPERIAL_PRESSURE":value+=50*learned("IG_SPEAR_SWORD_M");break;
  case "WH_WILD_WALK":value+=30*(learned("WH_NATUREFRIENDLY")+learned("HT_STEELCROW"));break;
  case "WH_CRESCIVE_BOLT":value*=1+.2*upperStacks(g,"bolt");break;
  case "ABC_ABYSS_SQUARE":value+=40*r*learned("ABC_MAGIC_SWORD_M");break;
  case "ABC_ABYSS_FLAME":value+=(step===820?30:15)*r*learned("ABC_MAGIC_SWORD_M");break;
  case "SKE_NOON_BLAST":case "SKE_MIDNIGHT_KICK":case "SKE_STAR_LIGHT_KICK":value+=5*r*learned("SKE_SKY_MASTERY");break;
  case "SKE_SKY_SUN":value+=7*r*learned("SKE_SKY_MASTERY");break;
  case "SKE_SKY_MOON":value+=9*r*learned("SKE_SKY_MASTERY");break;
 }
 return (value*level/100+flat)/100;
}
function upperTrapBonus(g,k,r){
 if(!["RA_CLUSTERBOMB","RA_FIRINGTRAP","RA_ICEBOUNDTRAP"].includes(k))return 0;
 const ctx=g.stats.ext.renewalLoadout,rank=ctx.upperRanks?.ro_ra_researchtrap??g.loadout.survivorPassiveRanks?.ro_ra_researchtrap??0;
 const v=r*g.stats.dex+5*g.stats.int;
 const amount=upperLevel(g)>99?Math.floor(v*1.5)+Math.floor(v*upperLevel(g)/100):v;
 return Math.floor(amount*20*rank/(k==="RA_CLUSTERBOMB"?50:100));
}
function upperStrike(g,w,s,r,targets,center,radius,primary){
 const k=s.key,stats=g.stats,ctx=stats.ext.renewalLoadout??{},mod=w.mod(g);
 const bow=["Bow","Musical","Whip"].includes(ctx.weaponType);
 const base=Math.max(1,s.magic?stats.matk:bow?stats.atkRanged??stats.atk:stats.atk);
 let element=s.element&&s.element!=="Weapon"?s.element.toLowerCase():survivorEndowedWeaponElement(g,w.element);
 if(k==="RK_DRAGONBREATH_WATER")element="water";
 if(k==="RK_DRAGONBREATH")element="fire";

 const breath=k==="RK_DRAGONBREATH"||k==="RK_DRAGONBREATH_WATER";
 if(k==="IG_IMPERIAL_PRESSURE"&&upperActive(g,"IG_GUARD_STANCE"))element="holy";
 const hit={...mod.hit,src:s.id,part:"技能",element,fromX:g.player.x,fromY:g.player.y,survivorAttackKind:s.magic?"magic":"weapon"};
 if(k==="LG_SHIELDPRESS"||k==="LG_MOONSLASHER"||k==="WH_SOLIDTRAP")Object.assign(hit,{stunChance:.5,stun:2});
 if(k==="RA_ICEBOUNDTRAP")Object.assign(hit,{freezeChance:1,freeze:3});
 // Snapshot cast modifiers before consuming stacks. Race and distance are per target.
 const crowRank=k==="GC_DARKCROW"?r:k==="SHC_FATAL_SHADOW_CROW"?(ctx.upperRanks?.ro_gc_darkcrow??0):0;
 const wounded=crowRank?new Set():null;
 const profiles=new Map(),normal=upperProfile(g,s,r);
 if(k==="ABC_FRENZY_SHOT"&&ge()<r/20)normal.hits=3;
 const chain=k==="ABC_CHAIN_REACTION_SHOT"?upperProfile(g,s,r,"",false,true):null;
 let ticks=chain?2:normal.hits;
 for(const e of targets){
  const p=upperProfile(g,s,r,survivorOriginalMonster(e)?.Race,
   Math.hypot(e.x-hit.fromX,e.y-hit.fromY)<=64,false,e!==primary);
  if(k==="ABC_FRENZY_SHOT")p.hits=normal.hits;
  profiles.set(e,p);ticks=Math.max(ticks,p.hits);
 }
 if(k==="ABC_ABYSS_SQUARE")ticks=20;
 if(ticks>1){hit.survivorNumbers=new WeakMap();hit.survivorNumberWait=s.target==="Ground"?.36:.15}
 const breathDamage=breath?upperBreath(g,r):0,trapBonus=upperTrapBonus(g,k,r);
 const strike=(index=0)=>{
  const origin=k==="SHC_DANCING_KNIFE"?g.player:center;
  const current=radius&&(s.target==="Ground"||k==="SHC_DANCING_KNIFE")?g.enemiesInRadius(origin.x,origin.y,radius):targets;
  for(const e of current){
   if(e.dead||e.removed||e.hiddenUntil>g.time)continue;
   if(!profiles.has(e)&&k==="ABC_ABYSS_SQUARE"){
    profiles.set(e,{...normal,hits:Math.hypot(e.x-hit.fromX,e.y-hit.fromY)<=64?20:10});
   }
   const {hits,ratio,ranged}=index===1&&chain?chain:profiles.get(e)??normal;
   if(!chain&&index>=Math.max(hits,1))continue;
   const amount=breath?breathDamage:base*ratio;
   const components=s.magic?survivorMagicComponents(ratio,mod.dmg??0):{survivorWeaponRange:ranged?"ranged":"melee",...survivorWeaponSkillComponents(g,base,bow)};
   const hpBefore=e.hp;
   survivorDisplaySplitHit(g,hits<0?-hits:1,()=>g.damageEnemy(e,Math.max(1,Math.round(amount*(1+(mod.dmg??0))+1e-9)),{...hit,...components}));
   if(trapBonus&&!e.dead)g.damageEnemy(e,trapBonus,{src:s.id,part:"陷阱",final:true,survivorSecondary:true});
   if(e.dead)continue;
   // Apply the wound after the cast's last strike. Its own hits cannot
   // amplify one another, and misses alone never leave a wound.
   if(wounded){
    if(e.hp<hpBefore)wounded.add(e);
    if(index===Math.max(hits,1)-1&&wounded.has(e))e.upperCrow={rank:crowRank,until:g.time+upperDuration(s,r)};
   }
   if(survivorEnemyStatusImmune(e))continue;
   if(k==="RA_WUGBITE"||k==="WH_SOLIDTRAP")e.stunUntil=g.time+1+.4*r;
   if(k==="WH_SWIFTTRAP"||k==="DK_DRAGONIC_PIERCE")e.slowUntil=g.time+3;

   if(k==="GC_VENOMPRESSURE"&&g.loadout?.survivorConsumables)survivorNewPoison(g,e,(70+5*r)/100);
   if(k==="RK_PHANTOMTHRUST"&&g.walk.lineClear(e.x,e.y,g.player.x,g.player.y)){
    e.x=g.player.x+.15*(e.x-g.player.x);e.y=g.player.y+.15*(e.y-g.player.y);
   }
   if(k==="SC_FEINTBOMB"||k==="ABC_HIT_AND_SLIDING")upperDebuff(g,e,"SC_DIMENSIONDOOR",1,1);
  }
 };
 strike();
 for(let i=1;i<ticks;i++)g.schedule(i*(k==="ABC_ABYSS_SQUARE"?.15:s.target==="Ground"?.3:.09),()=>strike(i));
 if(["IG_GRAND_JUDGEMENT","LG_MOONSLASHER","ABC_ABYSS_DAGGER","ABC_HIT_AND_SLIDING"].includes(k))upperPush(g,k,1,upperDuration(s,r));
 if(k==="SHC_DANCING_KNIFE")for(let i=1;i<=3;i++)g.schedule(i,()=>strike());
 if(k==="GC_ROLLINGCUTTER")upperPush(g,"spin",Math.min(10,upperStacks(g,"spin")+1),5);
 if(k==="GC_CROSSRIPPERSLASHER"||k==="SHC_IMPACT_CRATER")upperPush(g,"spin",0,0);
 if(k==="WH_CRESCIVE_BOLT")upperPush(g,"bolt",Math.min(3,upperStacks(g,"bolt")+1),3);
 if(k==="SHC_ETERNAL_SLASH")upperPush(g,"slash",Math.min(4,upperStacks(g,"slash")+1),3);
 if(k==="DK_DRAGONIC_AURA")survivorSetRenewalBuff(g,s.id,upperDuration(s,r),st=>{st.ext.highPhysical=(st.ext.highPhysical??1)*(1+.03*r)});
}
const windhawkFields=new Set(["WH_SOLIDTRAP","WH_FLAMETRAP","WH_SWIFTTRAP","WH_DEEPBLINDTRAP"]);
const upperTrapKeys=new Set(["RA_CLUSTERBOMB","RA_FIRINGTRAP","RA_ICEBOUNDTRAP"]);
function windhawkMastery(g){
 return g.stats.ext.renewalLoadout?.upperRanks?.ro_wh_advanced_trap??g.loadout.survivorPassiveRanks?.ro_wh_advanced_trap??0;
}
function windhawkField(g,s,r,release){
 const pulses=2*(upperDuration(s,r)+windhawkMastery(g));
 release();
 for(let i=1;i<pulses;i++)g.schedule(i*.5,()=>{if(!g.player.dead)release()});
}
function survivorUpperCast(g,w,s,aim){
 const r=survivorBaseSkillRank(g,w),k=s.key;
 if(!survivorUpperReady(g,s,r))return false;
 let focus=g.player;
 if(upperBuff[k]){
  if(k==="IG_GUARDIAN_SHIELD")g.upperBarrier=Math.round(g.stats.maxHp*.1*r);
  if(k==="LG_EXEEDBREAK")g.upperNext=true;
  if(k==="ALL_FULL_THROTTLE"||k==="LG_KINGS_GRACE")g.healPlayer(Math.floor(g.stats.maxHp*(k==="ALL_FULL_THROTTLE"?1:.1*r)));

  if(k==="GC_POISONINGWEAPON"){
   const poison=g.loadout.survivorConsumables.poison;
   survivorSetRenewalBuff(g,s.id,Infinity,stats=>{
    stats.ext.newPoison=poison;
    if(poison===12717)stats.speedMult*=1.5;
    if(poison===12722)stats.ext.runCritical=(stats.ext.runCritical??0)+15;
    if(poison===12720)stats.regen+=stats.maxHp*.01;
   });
  }else survivorSetRenewalBuff(g,s.id,upperDuration(s,r),stats=>survivorUpperApply(stats,s,r));
 }else{
  const e=aim?.e;
  if(!e||e.dead||e.removed||e===g.player||e.hiddenUntil>g.time)return false;
  if(s.target!=="Self")focus=e;
  const radius=survivorRenewalValue(s.area,r)*32*survivorAreaScale(g,w);
  const targets=radius?g.enemiesInRadius(focus.x,focus.y,radius):[e,...g.priorityEnemies(survivorExtraTargetCount(w,g)+1,w.reach(g)).filter(o=>o!==e).slice(0,survivorExtraTargetCount(w,g))];
  const live=[...new Set(targets)].filter(o=>!o.dead&&!o.removed&&!(o.hiddenUntil>g.time));
  if(!live.length)return false;
  if(k==="GC_POISONSMOKE"){
   survivorPoisonCloud(g,focus,r,survivorAreaScale(g,w));
  }else if(s.control){
   if(!live.filter(o=>upperDebuff(g,o,k,r,upperDuration(s,r))).length)return false;
  }else{
   const point={x:focus.x,y:focus.y};
   const release=()=>upperStrike(g,w,s,r,live,point,radius,e);
   if(windhawkFields.has(k))windhawkField(g,s,r,release);
   else if(upperTrapKeys.has(k)){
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
 if(g.charExp&&!g.survivorPermanentSkills?.has(s.id)&&(s.cost||s.gain))g.charExp.upperAP=Math.min(200,survivorAP(g)-survivorRenewalValue(s.cost,r)+survivorRenewalValue(s.gain,r)+(windhawkFields.has(k)&&windhawkMastery(g)>=3?1:0));
 const fx=survivorUpperArt(s);
 if(fx&&re.strs.get(fx)?.data.ready)coffeePlayImpact(g,focus,fx);
 return true;
}
