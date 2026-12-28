// Distinct expedition instances. Shared terrain, original sprites and monster
// records are read-only. A normal run on the same terrain never gets this flag.
const runeDust=980201,runeShard=980202;
// Three independent tiers. Only the tier string travels through the picker,
// retry and checkpoint. Never trust client-provided rates or reward amounts.
function runeRollMods(random=ge){
 return Array.from({length:3},()=>1+Math.min(2,Math.floor(random()*3))).join("");
}
function runeMods(code){
 if(typeof code!=="string"||!/^[123]{3}$/.test(code))return;
 const [blink,crit,pace]=[...code].map(Number);
 return {code,interval:14-2*blink,chance:5+5*crit,extra:20+10*crit,speed:10*pace,drop:5*(blink+crit+pace)};
}
function runePreview(raid){
 const m=raid.mods;
 if(!m)return raid.reward;
 return raid.reward+"\n瞬移 · 每 "+m.interval+" 秒可向玩家瞬移一次（距離 4～15 格，預警 0.8 秒）。"+
  "\n致命 · 普攻與直接武技暴擊率 "+m.chance+"%，暴擊傷害 "+(100+m.extra)+"%。"+
  "\n迅捷 · 移速、普攻與特殊動作頻率 +"+m.speed+"%。"+
  "\n每份"+(raid.bossOnly?"封印晶核":"符文砂")+"有 "+m.drop+"% 機率額外掉落 1 份，固定獎勵不變。"+
  (raid.bossOnly?"":"\n魔法怪 15%（生命 +50%）、稀有怪 5%（生命 ×3）。稀有怪隨機強化 6 格內其他怪物，橘圈猛攻增傷 25%、藍圈疾風加速 20% 或紫圈殘酷提高暴擊率 15 個百分點。同名不疊加。");
}
function runeBaseLoot(zone,kills,bosses){
 return zone==="runeVault"?1:5+Math.floor((Number.isSafeInteger(kills)?Math.max(0,kills-bosses):0)/20);
}
function runeBonus(g,random=ge){
 const zone=runeZone(g),m=g.script?.survivorRaid?.mods;
 if(!zone||!m)return 0;
 if(g.runeBonus!=null)return g.runeBonus;
 const count=runeBaseLoot(zone,g.kills,g.mvpsKilled?.length??0);
 let bonus=0;
 for(let i=0;i<count;i++)if(random()*100<m.drop)bonus++;
 return g.runeBonus=bonus;
}
const runeRareNames=["猛攻","疾風","殘酷"];
function runePack(g,e){
 let flags=0;
 if(g.runeRares)for(const source of g.runeRares){
  if(!runeLive(source)){g.runeRares.delete(source);continue}
  if(source!==e&&(source.x-e.x)**2+(source.y-e.y)**2<=192**2)flags|=1<<source.runeRare;
 }
 return flags;
}
function runeNearby(g,e,key,radius=192){
 return g.runeAura&&(g.player.x-e.x)**2+(g.player.y-e.y)**2<=radius**2?runeAura(g,key):0;
}
function runePackPower(g,e){
 return Math.max(0,1-.6*runeNearby(g,e,"破"));
}
function runePace(g,e,walk=false){
 const m=g.script.survivorRaid?.mods;
 if(!m)return 1;
 const haste=(runePack(g,e)&2) ? .2*runePackPower(g,e) : 0;
 return (1+m.speed/100+haste)*(walk?1-.15*runeNearby(g,e,"錨",256):1);
}
function runeIncoming(g,e,value,weapon,random=ge){
 const m=g.script.survivorRaid?.mods;
 if(!m||value<=0)return value;
 const flags=runePack(g,e),power=flags?runePackPower(g,e):1;
 if(flags&1)value*=1+.25*power;
 if(weapon&&random()*100<m.chance+(flags&4?15*power:0))value*=1+m.extra/100;
 return Math.round(value);
}
function runeBlink(g,e,len,dx,dy){
 const m=g.script.survivorRaid?.mods;
 if(!m||!(g.time>=e.runeBlink)||len<128||g.hiddenUntil>g.time||runeNearby(g,e,"錨"))return false;
 e.runeBlink=g.time+m.interval;
 const x=g.player.x-dx/len*48,y=g.player.y-dy/len*48;
 if(!g.spawnable(x,y))return false;
 e.busyUntil=g.time+.8;
 ke(g,e,{kind:"circle",x,y,r:32},800,()=>{
  if(!runeZone(g)||g.state==="over"||g.player.dead||!runeLive(e)||e.stopped(g.time)||!g.spawnable(x,y))return;
  e.x=x;e.y=y;
 });
 return true;
}
function runeRoute(zone,code){
 const field=zone==="runeField";
 if(!field&&zone!=="runeVault")throw Error("未知符文區域");
 const pool=["raid_22370","raid_21943","raid_20893","raid_20572"];
 return {custom:true,mods:runeMods(code),routeId:zone,sourceId:field?"sp_rudus4":"nif_dun02",
  bossOnly:!field,bosses:field?[pool[0]]:pool.slice(1,4),
  name:field?"裂隙採掘場":"三印封庫",material:field?runeDust:runeShard,
  titles:field?["裂隙監工"]:["鐵壁守門者","鏡步巡守","破陣獸王"],
  reward:field?"每秒保底 2,500 Zeny（最多 600 秒，套用局內加成）。通關得符文砂 5，每擊倒 20 隻小怪再加 1。":"每王 50 萬 Zeny（套用局內加成）。連勝三王獲得封印晶核、極限勳章、工匠石各 ×1。"};
}
function runeZone(g){
 const raid=g.script?.survivorRaid;
 if(!raid?.custom||!g.script.survivorExpedition?.customRaid)return;
 if(raid.routeId==="runeField"||raid.routeId==="runeVault")return raid.routeId;
}
// Called before killEnemy records this MVP in mvpsKilled (also restored on resume).
function runeKillZeny(game,enemy){
 const zone=runeZone(game);
 if(!zone||game.script.survivorExpeditionVersion!==1||game.coop||game.replayMoves||game.serverDrops)return;
 if(zone==="runeField"){
  survivorMapZenyFloor(game,game.script.survivorExpedition.sourceId,game.scriptSecs());
  return;
 }
 const {id,boss}=enemy.def;
 if(boss!=="mvp"||!game.script.survivorRaid.bosses.includes(id)||game.mvpsKilled.includes(id))return;
 const mult=game.stats.zenyMult;
 survivorCreditZeny(game,Math.round(500000*(Number.isFinite(mult)?Math.max(0,mult):1)));
}
function runeSelect(c,depart,valid){
 if(c.level<285)return qe("渡橋使者","符文區需 Base 285。",[{label:"極限連戰",run:()=>valid()&&survivorOpenRaidPicker(c,depart,gauntletRaid())}]);
 const routes=[runeRoute("runeField",runeRollMods()),runeRoute("runeVault",runeRollMods()),gauntletRaid()];
 qe("渡橋使者","選擇自創挑戰。符文砂與封印晶核可在勳章強化師兌換。",[
  ...routes.map(r=>({label:r.name,run:()=>{if(valid())survivorOpenRaidPicker(c,depart,r)}})),
  {label:"自創木樁",run:()=>{if(valid()&&survivorCanTrainCustom(c))survivorDummyDialog(c,null,true)}},{label:"返回"}]);
}
function runeReward(result,w){
 const zone=result.runeZone;
 if(!result.win||result.skipped||!["runeField","runeVault"].includes(zone))return;
 const raid=runeRoute(zone);
 if(result.raidFinal!==raid.bosses.at(-1)||!raid.bosses.every(id=>result.mvps?.includes(id)))return;
 const materials={...w.raidMaterials};
 const count=runeBaseLoot(zone,result.kills,result.mvps.length);
 const bonus=Number.isSafeInteger(result.runeBonus)&&result.runeBonus>0&&result.runeBonus<=count&&runeMods(result.runeMods)?result.runeBonus:0;
 if(zone==="runeField"){
  materials[runeDust]=(materials[runeDust]??0)+count+bonus;
 }else{
  materials[runeStone]=(materials[runeStone]??0)+1;
  materials[runeShard]=(materials[runeShard]??0)+1+bonus;
  materials[gauntletMedal]=gauntletMedals(w)+1;
 }
 return {...w,raidMaterials:materials};
}
function runeExchange(w){
 const m=w.raidMaterials??{};
 if(!(m[runeDust]>=30&&m[runeShard]>=1))throw Error("需要符文砂 30、封印晶核 1");
 return {...w,raidMaterials:{...gauntletAward(w,3),[runeDust]:m[runeDust]-30,[runeShard]:m[runeShard]-1}};
}
function runeSpawn(g,e,saved,random=ge){
 const route=g.script.survivorRaid,boss=route.bosses.indexOf(e.def.id);
 const type=boss>=0?(route.bossOnly?boss:2):Math.abs(e.def.id.split("").reduce((n,c)=>n+c.charCodeAt(0),0))%3;
 e.runeKind=type;
 e.def={...e.def,name:boss>=0?route.titles[boss]:["岩甲礦奴","幻砂斥候","鑽地獸"][type]};
 e.hp=e.maxHp=Math.ceil(e.maxHp*(boss>=0?2+Math.max(0,boss):1.4));
 e.runeNext=g.time+(boss>=0?1:2+type);
 if(!route.mods)return;
 e.runeBlink=saved?.blink??g.time+route.mods.interval;
 e.runeNext=saved?.next??e.runeNext;
 if(boss>=0||e.def.boss)return;
 const roll=saved?1:random();
 e.runeRank=saved?.rank??(roll<.05?2:roll<.2?1:0);
 if(!e.runeRank)return;
 e.hp=e.maxHp=Math.ceil(e.maxHp*(e.runeRank===2?3:1.5));
 if(e.runeRank===2){
  e.runeRare=saved?.aura??Math.floor(random()*3);
  (g.runeRares??=new Set()).add(e);
  e.def.name="稀有·"+runeRareNames[e.runeRare]+" "+e.def.name;
 }else e.def.name="魔法·"+e.def.name;
}
function runeEnemyAction(g,e){
 if(e.runeRare!=null&&!(e.runePulse>g.time)&&runeLive(e)){
  e.runePulse=g.time+1;
  if(g.fxRoom?.())survivorSpreadRing(g,e,192,[0xff842c,0x36bffc,0xc574fc][e.runeRare],650);
 }
 if(e.runeKind==null||(g.time<e.runeNext&&!(g.time>=e.runeBlink))||e.busyUntil>g.time||e.castLockUntil>g.time||e.dead||e.removed||e.stopped(g.time))return;
 const dx=g.player.x-e.x,dy=g.player.y-e.y,len=Math.max(1,Math.hypot(dx,dy));
 if(len>480||runeBlink(g,e,len,dx,dy)||g.time<e.runeNext)return;
 const kind=e.runeKind;
 if(kind===2&&len<128)return;
 e.runeNext=g.time+[10,9,10][kind]/runePace(g,e);
 const x=e.x+(kind===2?dx*Math.min(1,192/len):kind===1?-dy/len*64:0);
 const y=e.y+(kind===2?dy*Math.min(1,192/len):kind===1?dx/len*64:0);
 const ms=[900,1000,1200][kind];
 e.busyUntil=Math.max(e.busyUntil||0,g.time+ms/1000);
 ke(g,e,{kind:"circle",x,y,r:kind===1?24:56},ms,()=>{
  if(e.dead||e.removed||g.player.dead||g.state==="over"||!runeZone(g))return;
  if(kind===0){e.runeGuard={until:g.time+1.5,dx:dx/len,dy:dy/len,left:3};return}
  if(!g.spawnable(x,y)||!g.walk.lineClear(e.x,e.y,x,y))return;
  const vx=x-e.x,vy=y-e.y,t=Math.max(0,Math.min(1,((g.player.x-e.x)*vx+(g.player.y-e.y)*vy)/(vx*vx+vy*vy||1)));
  const contact=Math.hypot(e.x+t*vx-g.player.x,e.y+t*vy-g.player.y)<=56;
  e.x=x;e.y=y;
  if(kind!==2)return;
  e.busyUntil=g.time+1.5;e.survivorAnkleUntil=e.busyUntil;
  if(contact&&!(g.hiddenUntil>g.time)){
   const r=runeStates(g).find(x=>x.cover>g.time),covered=r?.cover>g.time;
   if(covered)r.cover=0;
   g.hurtPlayer(e.damage*(covered?.6:1),e,false,undefined,true,false);
  }
 });
}
function runeGuard(g,e,h,value){
 const guard=e.runeGuard;
 if(!guard||guard.until<=g.time||guard.left<=0||h.runeReturn)return value;
 const dx=g.player.x-e.x,dy=g.player.y-e.y;
 if(dx*guard.dx+dy*guard.dy<Math.hypot(dx,dy)*.5)return value;
 if(!h.survivorSecondary&&!(h.runeIndex>0)){
  // A linked attack can also be equipped as the other slot’s main skill.
  const source=h.runeLink??runeSkill(g,h.src);
  if(source?.p.includes("破")||(h.runeCast?.weapon?.cdTotal??0)>=2)guard.left=0;
  else guard.left--;
 }
 return Math.max(1,Math.round(value*(guard.left>0?.5:.8)));
}
