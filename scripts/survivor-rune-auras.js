// Custom 285. Save keys only. Rebuild reservation and runtime state on entry.
const runeAuras={
 怒:["憤怒",50,"物理與法術命中附加 30% 火屬性傷害。"],
 恨:["憎恨",50,"物理與法術命中附加 25% 水屬性傷害，冰凍時提高為 35%。"],
 雷:["雷霆",50,"直接命中（含法術）附加 5～50% 風屬性傷害。"],
 驕:["驕傲",50,"6 格內同敵連續受擊，每秒多受 10% 物理傷害，上限 40%，斷 2 秒重算。"],
 狂:["狂熱",50,"已解鎖法術暴擊率 +30 個百分點。暴擊時腳下產生 3 格聖地，4 秒內站在其中再 +10 個百分點。"],
 迅:["迅捷",50,"行動速度 +15%，於局內攻速上限後獨立相乘。加快移動、普攻、攻擊動作與變動詠唱，不縮短固定詠唱及技能冷卻。"],
 準:["精準",25,"命中 +50、物理與已解鎖法術暴擊率 +15 個百分點。"],
 肉:["血肉",25,"血姿態直接傷害 +15%，沙姿態範圍半徑 +25%。"],
 定:["堅定",50,"硬 DEF +40%，物理直接受傷 -12%。"],
 雅:["優雅",50,"FLEE +50，另有 15% 機率閃避普通攻擊。"],
 律:["紀律",35,"能量護盾上限為最大 HP 的 25%，未受傷 2 秒後每秒回復盾量的 25%。"],
 活:["活力",25,"每秒回復最大 HP 的 2%。"],
 淨:["元素淨化",50,"非無屬性直接受傷 -25%，免疫冰凍與石化。"],
 風:["暴風之盾",25,"15% 法術格擋，成功時反擊來襲傷害的 50%。"],
 旗:["抗爭之旗",10,"6 格內敵人普攻命中 -40。"],
 孤:["孤獨信使",100,"獨占光環。主動攻擊技能直接傷害 +45%。"],
 赤:["赤血誓約",35,"額外保留 50% 生命。視為低血，不算滿血。"],
 時:["時間扭曲",50,"持續場地的傷害間隔縮短 30%，保留跳數。"],
 投:["投射掌控",35,"投射符文主彈延後 0.15 秒補一枚 40% 追擊，不複製整輪。"],
 魂:["靈魂盛宴",35,"每擊殺 1 隻小怪存 1 魂，最多 20。首次命中王消耗全部，每魂增傷 2%，持續 8 秒。"],
 錨:["空間錨定",25,"特殊 · 6 格內怪物無法發起裂隙瞬移，8 格內怪物移速降低 15%。"],
 破:["破陣領域",35,"特殊 · 6 格內怪物受到的稀有怪光環增益降低 60%。"],
 節:["共鳴節拍",35,"特殊 · 每第 5 次直接命中額外造成 80% 傷害，可跨目標累積。"],
 戰:["戰鬥專注",25,"連續命中同一敵人每擊增傷 3%，最多 10 層，換敵歸零。"]
};
const runeAuraMods={
 啟:"啟蒙 · 保留消耗 ×80%",
 賦:"賦予 · 效果 +25%，保留消耗 ×120%",
 傲:"傲慢 · 改用生命保留，須留至少 1% HP",
 和:"和善 · 僅強化符文召喚物，效果 +40%，限憤怒、憎恨、雷霆",
 祝:"神聖祝福 · 單一光環免保留，每 12 秒生效 5 秒，不能搭配傲慢或赤血誓約",
 至:"至高自我 · 限一個光環，效果 +60%"
};
function runeAuraConfig(v){
 const ids=v?.core??"",mods=v?.pair??"";
 if(typeof ids!=="string"||typeof mods!=="string"||new Set(ids).size!==ids.length||new Set(mods).size!==mods.length||
  [...ids].some(k=>!runeAuras[k])||[...mods].some(k=>!runeAuraMods[k]))throw Error("光環或輔助無效");
 if(ids.length>1&&(ids.includes("孤")||/[祝至]/.test(mods)))throw Error("此配置只能啟用一個光環");
 if(mods.includes("和")&&/[^怒恨雷]/.test(ids))throw Error("和善僅支援憤怒、憎恨、雷霆");
 if(mods.includes("祝")&&(ids.includes("赤")||mods.includes("傲")))throw Error("神聖祝福與保留生命互斥");
 const base=[...ids].reduce((n,k)=>n+runeAuras[k][1],0);
 const cost=mods.includes("祝")?0:Math.ceil(base*(mods.includes("啟")?80:100)*(mods.includes("賦")?120:100)/10000);
 const hp=(ids.includes("赤")?50:0)+(mods.includes("傲")?cost:0);
 const capacity=mods.includes("傲")?0:cost;
 if(capacity>100||hp>=100)throw Error("超過光環容量或無剩餘生命");
 const power=1+(mods.includes("賦")?.25:0)+(mods.includes("至")?.6:0)+(mods.includes("和")?.4:0);
 return {ids,mods,capacity,hp,power,sand:v?.sand===true};
}
function runeAuraMenu(box,plan,m,commit){
 const field=document.createElement("fieldset"),size=plan.holes.aura,v=plan.aura;
 field.className="rune-aura";
 field.innerHTML='<legend>光環 · '+size+' 孔</legend><button type="button">工匠石洗孔</button><p role="status"></p><div class="aura-list"><h3>選擇光環</h3></div><div class="aura-list"><h3>光環輔助</h3></div><label>血肉姿態<select><option>血</option><option>沙</option></select></label>';
 box.append(field);
 const wash=field.querySelector("button"),status=field.querySelector("p"),stance=field.querySelector("select");
 wash.disabled=!(m[runeStone]>=1);
 wash.onclick=()=>{if(confirm("消耗 1 顆工匠石並儲存全部配置，洗少會卸下後段輔助。若容量不足將停用光環。"))commit("aura")};
 stance.selectedIndex=v?.sand?1:0;
 const lists=field.querySelectorAll(".aura-list");
 const picks=[runeAuras,runeAuraMods].map((catalog,i)=>Object.entries(catalog).map(([key,row])=>{
  const label=document.createElement("label"),check=document.createElement("input");
  check.type="checkbox";check.value=key;check.checked=!!(i?v?.pair:v?.core)?.includes(key);
  check.onchange=refresh;
  label.append(check,i?row:row[0]+" · "+row[1]+"%　"+row[2]);lists[i].append(label);
  return check;
 }));
 const selected=i=>picks[i].filter(x=>x.checked).map(x=>x.value).join("");
 function read(){return {core:selected(0),pair:selected(1),sand:stance.selectedIndex===1}}
 function refresh(){
  const value=read();
  for(const el of picks[1])el.disabled=!el.checked&&value.pair.length>=size;
  try{
   const a=runeAuraConfig(value);
   status.textContent="容量 "+a.capacity+"/100 · 保留生命 "+a.hp+"% · 效果 "+Math.round(a.power*100)+"% · 輔助 "+a.mods.length+"/"+size+"　"+[...a.ids].map(k=>runeAuras[k][0]).join("、");
  }catch(err){status.textContent=err.message}
 }
 refresh();return read;
}
function runeAuraAttach(g,v,mode){
 if(!v?.core)return;
 let a;
 try{a=runeAuraConfig(v)}catch{return}
 g.runeAura={...a,mode,start:g.time,next:g.time+1,ward:0,souls:0};
 g.hp=Math.min(g.hp,runeHpCap(g));
 g.runeAura.ward=runeWardCap(g);
}
function runeAura(g,key,summon=false){
 const a=g.runeAura;
 if(!a||!a.ids.includes(key)||a.mode!==gauntletMode(g)||a.mods.includes("和")!==summon)return 0;
 return a.mods.includes("祝")&&(g.time-a.start)%12>=5?0:a.power;
}
// Apply once, after the ordinary attack-speed cap. Route and blessing uptime
// are checked on use so neither a saved plan nor an expired buff gives speed.
function runeActionSpeed(g){
 return g?.runeAura ? 1+.15*runeAura(g,"迅") : 1;
}
function runeHpCap(g){
 const a=g.runeAura;
 return a?.hp&&a.mode===gauntletMode(g)?Math.max(1,Math.floor(g.stats.maxHp*(100-a.hp)/100)):g.stats.maxHp;
}
function runeLow(g){return !!(g.runeAura&&runeAura(g,"赤"))||g.hp<=g.stats.maxHp*.3}
function runeWardCap(g){return Math.floor(g.stats.maxHp*.25*runeAura(g,"律"))}
function runeAuraTick(g){
 const a=g.runeAura;
 if(!a||a.mode!==gauntletMode(g)||g.player.dead||g.hp<=0)return;
 g.hp=Math.min(g.hp,runeHpCap(g));
 const cap=runeWardCap(g);
 a.ward=Math.min(a.ward,cap);
 if(g.time<a.next)return;
 a.next+=1;
 if(!(a.hurtAt+2>g.time))a.ward=Math.min(cap,a.ward+Math.ceil(cap/4));
 const heal=Math.floor(g.stats.maxHp*.02*runeAura(g,"活"));
 if(heal)g.healPlayer(heal);
}
function runeAuraIncoming(g,value,physical,element){
 const a=g.runeAura;
 if(!a||a.mode!==gauntletMode(g)||value<=0)return value;
 if(physical)value*=1-.12*runeAura(g,"定");
 if(element&&renewalCanonicalElement(element)!=="Neutral")value*=1-.25*runeAura(g,"淨");
 a.hurtAt=g.time;
 const damage=Math.ceil(value),paid=Math.min(damage,a.ward,runeWardCap(g));
 a.ward-=paid;
 if(paid>0&&typeof survivorSkillCue==="function")survivorSkillCue(g,g.player,"shield","Ghost","defense");
 return damage-paid;
}
function runeStormBlock(g,e,value){
 const chance=.15*runeAura(g,"風");
 if(!(chance>0&&value>0&&ge()<chance))return false;
 g.survivorShowGuard?.();
 if(typeof survivorSkillCue==="function")survivorSkillCue(g,g.player,"shield","Wind","defense");
 if(runeLive(e))g.damageEnemy(e,Math.max(1,Math.round(value*.5)),{src:g.basicAttack,part:"暴風之盾",final:true,survivorSecondary:true,runeEcho:true});
 return true;
}
function runeInfusion(g,e,eligible,summon=false){
 if(!g.runeAura)return 1;
 const fire=eligible ? .3*runeAura(g,"怒",summon):0;
 const water=eligible ? (e.freezeUntil>g.time?.35:.25)*runeAura(g,"恨",summon):0;
 const wind=runeAura(g,"雷",summon);
 if(!(fire||water||wind))return 1;
 const target=survivorOriginalMonster(e);
 const rate=el=>target?Math.max(0,survivorOutgoingRate(g,el,target,e)??100)/100:1;
 return 1+fire*rate("Fire")+water*rate("Water")+(wind?wind*(.05+.45*ge())*rate("Wind"):0);
}
function runeAuraDamage(g,e,h,physical,magic){
 const a=g.runeAura;
 if(!a||a.mode!==gauntletMode(g))return 1;
 const near=Math.hypot(e.x-g.player.x,e.y-g.player.y)<=192;
 if(physical){
  if(!near||a.pride!==e||g.time-a.prideTime>2)a.since=g.time;
  a.pride=near?e:null;a.prideTime=g.time;
 }
 a.count=a.focus===e?Math.min(10,a.count+1):0;a.focus=e;
 if(e.def.boss&&a.souls&&runeAura(g,"魂")){
  a.feast=a.souls;a.souls=0;a.feastEnd=g.time+8;
 }
 const rhythm=runeAura(g,"節");
 if(rhythm)a.beat=((a.beat??0)+1)%5;
 return runeInfusion(g,e,physical||magic)*(1+(a.beat===0?.8*rhythm:0))*(1+.03*a.count*runeAura(g,"戰"))*
  (1+(physical&&near?Math.min(.4,(g.time-a.since)*.1)*runeAura(g,"驕"):0))*
  (1+(a.sand?0:.15*runeAura(g,"肉")))*
  (1+(h.src===g.basicAttack?0:.45*runeAura(g,"孤")))*
  (1+(a.feastEnd>g.time?a.feast*.02*runeAura(g,"魂"):0));
}
function runeSpellChance(g,p,r){
 if(!p.includes("咒")||p.includes("毀"))return 0;
 const ground=g.runeAura?.ground;
 const inside=ground?.end>g.time&&Math.hypot(g.player.x-ground.x,g.player.y-ground.y)<=96;
 return Math.min(1,.2+runeGemCrit(g,r)+(.3+(inside?.1:0))*runeAura(g,"狂")+.15*runeAura(g,"準"));
}
// The spell roll never enters Renewal's physical CRI, C.RATE or critical gear path.
function runeDirect(g,e,h,value,critical,random=ge){
 if(h.runeLink&&!h.runeEcho)value=Math.round(value*.7);
 if(h.runeOrb&&h.survivorSecondary&&!h.runeEcho&&g.runes&&runeFor(g,h.src,"毀"))value*=1.45;
 if(h.final||h.runeEcho||h.survivorSecondary||h.survivorEquipmentProc||h.survivorFireExtra||value<=0)return {value,critical};
 const magic=h.survivorAttackKind==="magic"||h.survivorAttackKind==="singleMagic";
 const physical=!magic&&(h.survivorAttackKind==="weapon"||h.src===g.basicAttack);
 const r=h.runeLink??(g.runes&&runeSkill(g,h.src));
 const p=r?.p??"";
 value*=runeAuraDamage(g,e,h,physical,magic);
 if(magic&&r){
  if(p.includes("毀"))value*=1.45;
  const chance=h.runePeriodic||runePeriodicCores.has(r.id)?0:runeSpellChance(g,p,r);
  critical=chance>0&&random()<chance;
  if(critical){
   if(runeAura(g,"狂"))g.runeAura.ground={x:g.player.x,y:g.player.y,end:g.time+4};
   if(p.includes("載"))r.overload=g.time+4;
   else value*=p.includes("暴")?1.9:1.4;
  }
  if(p.includes("載")&&r.overload>g.time&&["Fire","Water","Wind","Earth"].includes(renewalCanonicalElement(h.element)))value*=1.4;
 }else if(physical&&critical&&p.includes("暴"))value*=1.5;
 if(critical&&!h.runeLink&&!h.fourClone&&p.includes("觸")&&!runeBasicCores.has(r.id))runeCastLinked(g,r);
 if(critical&&p.includes("球")){
  r.charges=r.chargedUntil>g.time?Math.min(3,r.charges+1):1;
  r.chargedUntil=g.time+runeChargeSeconds;
 }
 return {value:Math.round(value),critical};
}
function runeAuraRows(g,rows){
 const a=g.runeAura;
 if(a&&a.mode===gauntletMode(g)){
  rows.push(["光環容量",a.capacity+"/100"],["生命保留",a.hp+"%"],["可用 HP 上限",runeHpCap(g)]);
  if(a.ids.includes("律"))rows.push(["能量護盾",a.ward+" / "+runeWardCap(g)]);
  if(a.mods.includes("祝"))rows.push(["神聖祝福",(g.time-a.start)%12<5?"生效中":"等待中"]);
  if(runeAura(g,"節"))rows.push(["共鳴節拍",(a.beat??0)+"/5"]);
  if(runeAura(g,"魂"))rows.push(["靈魂盛宴",a.souls+"/20"]);
 }
 for(const r of runeStates(g)){
  if(!r.p.includes("咒"))continue;
  const label=runeCatalog[r.id-1].skill;
  rows.push([label+" · 法術暴擊率",Number((100*runeSpellChance(g,r.p,r)).toFixed(2))+"%"],
    [label+" · 法術暴擊倍率",(r.p.includes("載")?100:r.p.includes("暴")?190:140)+"%"]);
 }
}
