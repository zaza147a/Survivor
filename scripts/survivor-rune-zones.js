// Distinct expedition instances. Shared terrain, original sprites and monster
// records are read-only. A normal run on the same terrain never gets this flag.
const runeDust=980201,runeShard=980202;
function runeRoute(zone){
 const field=zone==="runeField";
 if(!field&&zone!=="runeVault")throw Error("未知符文區域");
 const pool=["raid_22370","raid_21943","raid_20893","raid_20572"];
 return {custom:true,routeId:zone,sourceId:field?"sp_rudus4":"nif_dun02",
  bossOnly:!field,bosses:field?[pool[0]]:pool.slice(1,4),
  name:field?"裂隙採掘場":"三印封庫",material:field?runeDust:runeShard,
  titles:field?["裂隙監工"]:["鐵壁守門者","鏡步巡守","破陣獸王"],
  reward:field?"通關得符文砂 5，每擊倒 20 隻小怪再加 1。":"連勝三王獲得封印晶核、極限勳章、工匠石各 ×1。"};
}
function runeZone(g){
 const raid=g.script?.survivorRaid;
 if(!raid?.custom||!g.script.survivorExpedition?.customRaid)return;
 if(raid.routeId==="runeField"||raid.routeId==="runeVault")return raid.routeId;
}
function runeSelect(c,depart,valid){
 if(c.level<285)return qe("渡橋使者","符文區需 Base 285。",[{label:"極限連戰",run:()=>valid()&&survivorOpenRaidPicker(c,depart,gauntletRaid())}]);
 const routes=[runeRoute("runeField"),runeRoute("runeVault"),gauntletRaid()];
 qe("渡橋使者","選擇自創挑戰。符文砂與封印晶核可在勳章強化師兌換。",[
  ...routes.map(r=>({label:r.name,run:()=>{if(valid())survivorOpenRaidPicker(c,depart,r)}})),{label:"返回"}]);
}
function runeReward(result,w){
 const zone=result.runeZone;
 if(!result.win||result.skipped||!["runeField","runeVault"].includes(zone))return;
 const raid=runeRoute(zone);
 if(result.raidFinal!==raid.bosses.at(-1)||!raid.bosses.every(id=>result.mvps?.includes(id)))return;
 const materials={...w.raidMaterials};
 if(zone==="runeField"){
  const kills=Number.isSafeInteger(result.kills)?Math.max(0,result.kills-result.mvps.length):0;
  materials[runeDust]=(materials[runeDust]??0)+5+Math.floor(kills/20);
 }else{
  materials[runeStone]=(materials[runeStone]??0)+1;
  materials[runeShard]=(materials[runeShard]??0)+1;
  materials[gauntletMedal]=gauntletMedals(w)+1;
 }
 return {...w,raidMaterials:materials};
}
function runeExchange(w){
 const m=w.raidMaterials??{};
 if(!(m[runeDust]>=30&&m[runeShard]>=1))throw Error("需要符文砂 30、封印晶核 1");
 return {...w,raidMaterials:{...gauntletAward(w,3),[runeDust]:m[runeDust]-30,[runeShard]:m[runeShard]-1}};
}
function runeSpawn(g,e){
 const route=g.script.survivorRaid,boss=route.bosses.indexOf(e.def.id);
 const type=boss>=0?(route.bossOnly?boss:2):Math.abs(e.def.id.split("").reduce((n,c)=>n+c.charCodeAt(0),0))%3;
 e.runeKind=type;
 e.def={...e.def,name:boss>=0?route.titles[boss]:["岩甲礦奴","幻砂斥候","鑽地獸"][type]};
 e.hp=e.maxHp=Math.ceil(e.maxHp*(boss>=0?2+Math.max(0,boss):1.4));
 e.runeNext=g.time+(boss>=0?1:2+type);
}
function runeEnemyAction(g,e){
 if(e.runeKind==null||g.time<e.runeNext||e.dead||e.removed||e.stopped(g.time))return;
 const dx=g.player.x-e.x,dy=g.player.y-e.y,len=Math.max(1,Math.hypot(dx,dy));
 if(len>480)return;
 const kind=e.runeKind;
 if(kind===2&&len<128)return;
 e.runeNext=g.time+[10,9,10][kind];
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
  if(runeFor(g,h.src,"破")||(h.runeCast?.weapon?.cdTotal??0)>=2)guard.left=0;
  else guard.left--;
 }
 return Math.max(1,Math.round(value*(guard.left>0?.5:.8)));
}
