// Per-battle observations only. No new rolls, timers, account writes, or changes
// to the native damage log. Match the world's (time - 1, time] window.
function survivorReportState(g){
 return g.survivorCombatReport??={
  // Legacy checkpoints have cumulative totals but no cast, survival or peak
  // timeline. Never divide newly observed hits by the pre-checkpoint playtime.
  resume:g.survivorReportResumeAt??(g.dmgLog?.size?g.time:0),
  rows:new Map(),total:0,window:0,peak:0,peakAt:0,buckets:[],taken:0,prevented:0,healed:0,
  enemies:new Map(),lastFatal:null
 };
}
function survivorReportRow(report,source){
 const id=source??"otros";
 let row=report.rows.get(id);
 if(!row)report.rows.set(id,row={id,hits:0,casts:0,critical:0,total:0,window:0,peak:0});
 return row;
}
function survivorReportCast(g,id){
 if(!g.offlineRandom&&id)survivorReportRow(survivorReportState(g),id).casts++;
}
function survivorReportHit(g,source,damage,critical){
 if(g.offlineRandom||!(damage>0)||!Number.isFinite(damage)||!Number.isFinite(g.time))return;
 const run=g.towerRun,now=g.time;
 if(run?.world&&!g.trainingDamage&&(!run.boss||run.timedOut||now<run.started||now>=run.deadline))return;
 const report=survivorReportState(g),row=survivorReportRow(report,source);
 row.total+=damage;row.hits++;if(critical)row.critical++;
 report.total+=damage;
 // One bucket per simulation step with damage, reused after expiry. Multiple
 // hits in the same step only need one full copy when the record changes.
 const buckets=report.buckets;
 let bucket=buckets.at(-1);
 if(bucket?.time!==now){
  bucket=null;
  while(buckets.length&&buckets[0].time<=now-1+1e-8){
   bucket=buckets.shift();
   report.window-=bucket.total;
   for(const [r,n] of bucket.parts)r.window-=n;
  }
  if(!bucket)bucket={parts:new Map()};
  bucket.parts.clear();bucket.time=now;bucket.total=0;
  buckets.push(bucket);
 }
 bucket.total+=damage;
 bucket.parts.set(row,(bucket.parts.get(row)??0)+damage);
 row.window+=damage;report.window+=damage;
 if(report.window>report.peak){
  if(report.peakAt===now)row.peak=row.window;
  else for(const r of report.rows.values())r.peak=r.window;
  report.peak=report.window;report.peakAt=now;
 }
}
function survivorReportHeal(g,amount){
 if(!g.offlineRandom&&amount>0&&Number.isFinite(amount))survivorReportState(g).healed+=amount;
}
function survivorReportHurt(g,enemy,raw,amount,source){
 if(g.offlineRandom||!(g.hp>0)||!(amount>=0)||!Number.isFinite(amount))return;
 const report=survivorReportState(g);
 const name=source||enemy?.def?.name||enemy?.def?.id||"環境傷害";
 const taken=Math.min(g.hp,amount);
 // Do not mistake the part of a lethal strike beyond zero HP for mitigation.
 const prevented=Number.isFinite(raw)?Math.max(0,raw-amount-(report.deferred??0)):0;
 report.deferred=0;
 let e=report.enemies.get(name);
 if(!e)report.enemies.set(name,e={name,taken:0,prevented:0,count:0,max:0});
 e.count++;e.taken+=taken;e.prevented+=prevented;e.max=Math.max(e.max,amount);
 report.taken+=taken;report.prevented+=prevented;
 if(g.hp<=amount)report.lastFatal={name,amount,time:g.time};
}
function survivorReportName(id){
 if(id==="otros")return "其他傷害";
 if(id==="card_reflect")return "卡片反射";
 const skill=typeof we!=="undefined"&&we[id];
 return skill?.name||id;
}
function survivorReportSnapshot(g){
 const r=survivorReportState(g),resume=g.survivorReportResumeAt??r.resume;
 const start=g.towerRun?.world?g.towerRun.started??0:resume;
 const elapsed=Math.max(0,g.time-start);
 const rows=Array.from(r.rows.values(),({id,total,hits,casts,critical,peak})=>({
  id,name:survivorReportName(id),hits,casts,critical,total,peak:Math.max(0,peak),dps:elapsed>0?total/elapsed:0
 })).sort((a,b)=>b.total-a.total);
 return {elapsed,resume,rows,total:r.total,dps:elapsed>0?r.total/elapsed:0,peak:r.peak,
  peakAt:r.peakAt-start,taken:r.taken,prevented:r.prevented,healed:r.healed,
  lastFatal:r.lastFatal,dead:!!g.player?.dead,enemies:Array.from(r.enemies.values(),row=>({...row})).sort((a,b)=>b.taken-a.taken)};
}
function survivorReportCompare(now,previous){
 const prior=new Map(previous.rows.map(r=>[r.id,r]));
 const rows=now.rows.map(row=>{
  const old=prior.get(row.id);
  prior.delete(row.id);
  return {name:row.name,before:old?.dps??0,after:row.dps,delta:row.dps-(old?.dps??0)};
 });
 for(const r of prior.values())rows.push({name:r.name,before:r.dps,after:0,delta:-r.dps});
 return rows.filter(r=>r.before||r.after).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));
}

// Save only the latest completed test per character, in this page. Switching
// gear in town can be compared without changing cloud saves or inventory.
const survivorPreviousTests=new Map();
function survivorReportConfig(room){
 const c=room.original,g=room.game,load=g.loadout??{},target=room.target;
 const skillList=values=>Object.entries(values??{}).map(([id,n])=>survivorReportName(id)+" Lv."+n).join("、")||"無";
 const config={
  "測試條件":room.info.textContent,
  "職業":(typeof upperNames!=="undefined"&&upperNames[c.upperJob]||g.classDef?.name||c.job)+" Lv."+c.level,
  "攻擊":skillList(load.survivorAttackRanks),"輔助":skillList(load.survivorSupportRanks),
  "施放設定":Object.entries(load.survivorCastRules??{}).map(([id,v])=>(id==="basic"?"普攻":survivorReportName(id))+
   " "+[v.priority&&"順位 "+v.priority,v.interval&&v.interval+" 秒"].filter(Boolean).join(" / ")).join("、")||"自動"
 };
 if(target.worldEntry){
  const entry=target.worldEntry;
  const modes={off:"手動",still:"原地",smart:"智慧",hunt:"追擊",circle:"繞圈"};
  const kinds={arrow:"箭矢",endow:"武器賦予",converter:"肯貝特",fist:"魔力拳",shape:"形態轉換",fragment:"榴彈碎片",integration:"元素整合",wind:"溫暖的風",spirit:"召喚精靈",crest:"自身紋章",enemyCrest:"對敵紋章",mado:"魔導機甲"};
  const names={neutral:"無",fire:"火",water:"水",wind:"風",earth:"地",holy:"聖",dark:"暗",ghost:"念",poison:"毒",ro_pr_aspersio:"灑水祈福",enchant_poison:"塗毒",clear:"解除",firebolt:"火箭術",coldbolt:"冰箭術",lightning:"雷擊術",none:"不召喚",on:"啟動",off:"解除",high_fire:"阿爾多雷",high_water:"迪盧比奧",high_wind:"普羅賽拉",high_earth:"泰雷莫圖斯",high_poison:"塞爾彭斯"};
  config["世界首領入場"]=[entry.worldSpeed+" 倍速",modes[entry.worldMode]??entry.worldMode,...Object.keys(kinds).filter(k=>entry[k]).map(k=>kinds[k]+" "+(names[entry[k]]??entry[k]))].join(" · ");
  if(entry.worldCrow)config["手動施放"]=Object.keys(entry.worldCrow).filter(k=>entry.worldCrow[k]).map(k=>typeof survivorUpperData!=="undefined"&&survivorUpperData[k]?.name||k).join("、")||"無";
 }
 const slots={head_top:"頭上",head_mid:"頭中",head_low:"頭下",armor:"鎧甲",garment:"披肩",shoes:"鞋子",weapon:"武器",shield:"副手",acc1:"飾品一",acc2:"飾品二"};
 for(const [key,uid] of Object.entries(c.equipped??{})){
  const item=uid&&c.inventory?.find(i=>i.uid===uid);
  if(!item)continue;
  const cards=(item.cards??[]).filter(Boolean).map(id=>typeof jt==="function"?jt(id):id);
  const enchants=(item.enchantments??[]).map((id,i)=>id&&(typeof enchantEntry==="function"?enchantEntry(item,i)?.name??id:id)).filter(Boolean);
  config[slots[key]??key]=["+"+(item.refine??0),item.equipmentGrade,typeof kt==="function"?kt(item.itemId):item.itemId,...cards,...enchants].filter(Boolean).join(" · ");
 }
 if(typeof Pt==="function"){
  const wallet=Pt();
  if(typeof shadowGear==="function")for(const [key,item] of Object.entries(shadowGear(wallet,c)))
   config["影子"+(slots[key]??key)]=["+"+(item.r??0),shadowBook[item.id]?.name??item.id,...(item.lines??[])].filter(Boolean).join(" · ");
  if(g.trainingDamage.custom&&typeof survivorRuneRows==="function")
   for(const row of survivorRuneRows(runeJobPlan(wallet.customRunes?.[c.id],c)))config["符文 · "+row.slot]=[row.name,row.details].filter(Boolean).join(" ");
 }
 return config;
}
function survivorReportRemember(room){
 if(room.result||!room.game||!(room.game.time>0))return;
 const result=survivorReportSnapshot(room.game);
 result.config=room.reportConfig;
 room.result=result;
 survivorPreviousTests.set(room.id,result);
 if(survivorPreviousTests.size>15)survivorPreviousTests.delete(survivorPreviousTests.keys().next().value);
}
// Same half-open interval as the world boss, even on multi-step catch-up frames.
function survivorReportTimer(game,seconds){
 if(![10,30,60].includes(seconds))return;
 const tick=game.tick;
 game.tick=function(dt){
  if(this.trainingDamage.finished)return;
  if(this.time+dt>=seconds-1e-8){
   this.time=seconds;
   this.trainingDamage.finished=true;
   return;
  }
  tick.call(this,dt);
 };
}
function survivorReportTrainingStart(room){
 room.previous=survivorPreviousTests.get(room.id);
 room.result=null;
 room.completed=false;
 room.reportNext=0;
 room.reportConfig=survivorReportConfig(room);
 survivorReportTimer(room.game,room.target.testSeconds);
 survivorReportTrainingUpdate(room);
}
function survivorReportFinish(room){
 if(room.completed)return;
 room.completed=room.paused=true;
 room.game.releaseKeys?.();
 survivorReportRemember(room);
 survivorReportTrainingUpdate(room);
 survivorReportOpen(room.game,room);
}
function survivorReportTrainingUpdate(room){
 const g=room.game;
 if(!room.progress)return;
 if(g.trainingDamage.finished&&!room.completed){survivorReportFinish(room);return}
 if(!room.completed&&g.time<room.reportNext)return;
 room.reportNext=g.time+.15;
 const avg=g.time>0?(g.survivorCombatReport?.total??0)/g.time:0;
 const seconds=room.target.testSeconds;
 const time=seconds?Math.min(seconds,g.time).toFixed(1)+" / "+seconds+" 秒":g.time.toFixed(1)+" 秒";
 room.progress.textContent=(room.completed?"已完成 · ":"")+time+"　平均 DPS "+survivorReportNumber(avg);
}
function survivorReportPanel(g,panel,final=false){
 if(!panel||!g||g.trainingDamage||!panel.querySelector)return;
 let b=panel.querySelector("[data-combat-report]");
 if(!b){
  b=document.createElement("button");b.type="button";b.className="ro-btn small";
  b.dataset.combatReport="";b.style.cssText="margin:5px auto;display:block;min-height:32px;max-width:100%";
  panel.append(b);
 }
 if(final){
  // The game-over DOM survives the round. Keep only detached numbers and labels.
  b.reportGame=null;
  b.onclick=survivorReportFinalClick(survivorReportSnapshot(g));
 }else if(b.reportGame!==g){
  b.reportGame=g;
  b.onclick=()=>survivorReportOpen(g);
 }
 const label=final?"查看戰報":"輸出與生存";
 if(b.textContent!==label)b.textContent=label;
}
function survivorReportFinalClick(snapshot){
 return ()=>survivorReportOpen(null,null,snapshot);
}
const survivorReportFormat=new Intl.NumberFormat("zh-TW",{maximumFractionDigits:2});
function survivorReportNumber(n){
 return n&&Math.abs(n)<.01?n.toPrecision(2):survivorReportFormat.format(n);
}
function survivorReportDelta(n){return (n>0?"+":"")+survivorReportNumber(n)}
function survivorReportEnemy(name){
 return typeof d==="function"?d(name):String(name);
}
function survivorReportOpen(g,room,final){
 if(document.querySelector(".sv-combat-report[open]"))return;
 const now=final??room?.result??survivorReportSnapshot(g),prev=room?.previous;
 const panel=document.createElement("dialog");
 panel.lang="zh-Hant";panel.className="sv-combat-report";panel.setAttribute("aria-label",room?"木樁戰報":"本局戰報");
 panel.innerHTML=`<style>
 .sv-combat-report{color:#203b63;background:#f1f6fe;border:2px solid #7d9ddb;border-radius:15px;padding:0;width:min(780px,96vw);max-width:none;max-height:92dvh;box-sizing:border-box;font:14px/1.5 system-ui;font-variant-numeric:tabular-nums;overflow:hidden;box-shadow:0 12px 52px #102a5380}
 .sv-combat-report[open]{display:flex;flex-direction:column}
 .sv-combat-report::backdrop{background:#0a183d85}
 .sv-combat-report *{box-sizing:border-box}
 .sv-combat-report header,.sv-combat-report footer,.sv-combat-report nav,.sv-combat-report .sv-totals{display:flex;align-items:center;gap:6px;padding:9px 12px;flex-wrap:wrap}
 .sv-combat-report header{background:linear-gradient(#5180c6,#294e92);color:white;font-size:17px;justify-content:space-between}
 .sv-combat-report button{font:600 14px/1.3 system-ui;border:1px solid #b2c7e7;border-radius:8px;background:white;color:#25477d;padding:7px 10px;min-height:34px;cursor:pointer}
 .sv-combat-report button[aria-pressed=true],.sv-combat-report .sv-main{background:#2959a5;color:white;border-color:#2959a5}
 .sv-combat-report nav{padding-top:2px}
 .sv-combat-report nav button{flex:1 0 auto}
 .sv-combat-report .sv-totals>div{background:#fff;padding:6px 10px;border:1px solid #d4e0f0;border-radius:9px;color:#445f86;flex:1 1 0;min-width:0;font-size:13px}
 .sv-combat-report .sv-totals b{display:block;color:#133e7f;font-size:clamp(14px,2.4vw,19px);overflow-wrap:anywhere}
 .sv-combat-report article{margin:0 12px 10px;min-height:80px;overflow:auto;overscroll-behavior:contain;text-align:left;scrollbar-gutter:stable;overflow-wrap:anywhere}
 .sv-combat-report footer{border-top:1px solid #cfdbed;justify-content:flex-end}
 .sv-combat-report .sv-row{display:grid;gap:8px;align-items:center;border-radius:9px;background:#fff;padding:9px 10px;margin-bottom:5px;border:1px solid #dce7f4;grid-template-columns:minmax(0,1.35fr) repeat(3,minmax(0,1fr))}
 .sv-combat-report .sv-row>div{min-width:0;text-align:right}
 .sv-combat-report .sv-row b{color:#17477e}
 .sv-combat-report small{display:block;color:#476385;font-size:13px}
 .sv-combat-report .sv-line{padding:6px 2px 8px;color:#395477}
 .sv-combat-report .sv-line.sv-fatal{color:#9e321b;font-weight:700}
 .sv-combat-report .sv-change{background:#fff;padding:8px 10px;border-radius:8px;margin-bottom:6px}
 .sv-combat-report .sv-up{color:#006047}
 .sv-combat-report .sv-down{color:#a73621}
 .sv-combat-report progress{width:100%;display:block;accent-color:#487dc7;height:7px;margin-top:5px}
 @media(max-width:570px){
  .sv-combat-report .sv-row{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
  .sv-combat-report .sv-row>strong{grid-column:1/-1}
  .sv-combat-report .sv-row>div{text-align:left}
  .sv-combat-report header,.sv-combat-report footer,.sv-combat-report nav,.sv-combat-report .sv-totals{padding:6px 8px;gap:4px}
  .sv-combat-report .sv-totals>div{padding:5px 7px}
  .sv-combat-report nav button{padding:5px}
  .sv-combat-report article{margin:0 8px 8px}
 }
 </style>`;
 function el(parent,tag,text,cls){
  const node=document.createElement(tag);
  if(text!=null)node.textContent=text;
  if(cls)node.className=cls;
  parent.append(node);return node;
 }
 function button(parent,label,click){
  const b=el(parent,"button",label);b.type="button";b.onclick=click;return b;
 }
 const num=survivorReportNumber;
 const header=el(panel,"header");
 el(header,"strong",(room?"木樁戰報":now.resume?"續局後戰報":"本局戰報")+" · "+now.elapsed.toFixed(1)+" 秒");
 button(header,"關閉",()=>panel.close());
 const totals=el(panel,"div",null,"sv-totals");
 function metric(label,value){el(el(totals,"div",label),"b",num(value))}
 metric("平均 DPS",now.dps);metric("最高 1 秒",now.peak);metric("總傷害",now.total);
 const tabs=el(panel,"nav"),body=el(panel,"article");
 function line(text,cls){return el(body,"div",text,"sv-line "+(cls??""))}
 function row(title,values,share){
  const node=el(body,"div",null,"sv-row");
  const head=el(node,"strong",title);
  if(share!=null){
   const bar=el(head,"progress");bar.max=1;bar.value=Math.min(1,share);
   bar.setAttribute("aria-label",title+"傷害占比");
  }
  for(const [name,value,detail,style] of values){
   const cell=el(node,"div");el(cell,"small",name);el(cell,"b",value,style);
   if(detail)el(cell,"small",detail);
  }
 }
 function output(){
  line("出手計成功施放，命中計造成傷害的次數。多目標、追擊與持續傷害可能讓命中高於出手。");
  if(!now.rows.length)line("目前沒有攻擊或成功施放紀錄。");
  for(const r of now.rows)row(r.name,[
   ["總傷害",num(r.total),"DPS "+num(r.dps)],
   ["出手／命中",num(r.casts)+" / "+num(r.hits),r.hits?"每次 "+num(r.total/r.hits):"—"],
   ["暴擊比例",r.hits?(100*r.critical/r.hits).toFixed(1)+"%":"—",num(r.critical)+" 次暴擊"]
  ],now.total?r.total/now.total:0);
 }
 function peak(){
  if(!now.peak){line("尚無有效傷害。");return}
  line("最高傷害區間　"+Math.max(0,now.peakAt-1).toFixed(2)+" 至 "+now.peakAt.toFixed(2)+" 秒");
  const sources=now.rows.filter(r=>r.peak>1e-8).sort((a,b)=>b.peak-a.peak);
  for(const r of sources)row(r.name,[["該秒傷害",num(r.peak)],["該秒占比",(r.peak*100/now.peak).toFixed(1)+"%"],["全程平均 DPS",num(r.dps)]],r.peak/now.peak);
 }
 function survival(){
  const f=now.lastFatal;
  if(f)line((now.dead?"死亡來源":"最近致命傷")+" · "+survivorReportEnemy(f.name)+" · "+(f.time-now.resume).toFixed(1)+" 秒 · "+num(f.amount)+" 傷害","sv-fatal");
  row("生存統計",[["實際承傷",num(now.taken)],["減免",num(now.prevented)],["有效治療",num(now.healed)]]);
  line("承傷只計實際扣除的 HP。減免依結算前後差額統計，不含閃避。治療扣除溢補，不計復活。");
  for(const e of now.enemies)row(survivorReportEnemy(e.name),[["承傷",num(e.taken),num(e.count)+" 次結算"],["減免",num(e.prevented)],["最高單擊",num(e.max)]],now.taken?e.taken/now.taken:0);
 }
 function compare(){
  const config=room.reportConfig;
  if(!prev)line("尚無前次紀錄。完成測試或按重測後，即可在本頁與前一次比對。");
  if(prev){
   line("前次 "+prev.elapsed.toFixed(1)+" 秒 · 本次 "+now.elapsed.toFixed(1)+" 秒。每招皆以全程平均 DPS 比較。");
   const comparison=(name,a,b)=>row(name,[["前次",num(a)],["本次",num(b)],["差額",survivorReportDelta(b-a),a?survivorReportDelta((b-a)*100/a)+"%":b?"新增":"",b>a?"sv-up":b<a?"sv-down":""]]);
   comparison("平均 DPS",prev.dps,now.dps);comparison("最高 1 秒",prev.peak,now.peak);
   const changed=[...new Set([...Object.keys(prev.config),...Object.keys(config)])].filter(k=>prev.config[k]!==config[k]);
   line(changed.length?"測試配置差異":"記錄的測試配置相同");
   for(const key of changed){
    const box=el(body,"div",null,"sv-change");el(box,"b",key);
    el(box,"small","前次　"+(prev.config[key]||"無"));el(box,"div","本次　"+(config[key]||"無"));
   }
   line("各技能平均 DPS 差額");
   for(const r of survivorReportCompare(now,prev))comparison(r.name,r.before,r.after);
  }else for(const [key,value] of Object.entries(config)){
   const box=el(body,"div",null,"sv-change");el(box,"b",key);el(box,"div",value);
  }
 }
 function tab(name,draw){
  const b=button(tabs,name,()=>{
   for(const item of tabs.children)item.setAttribute("aria-pressed",String(item===b));
   body.replaceChildren();draw();body.scrollTop=0;
  });
  return b;
 }
 const first=tab("輸出",output);
 tab("最高一秒",peak);
 if(room)tab(prev?"前次對照":"測試配置",compare);
 else tab("生存",survival);
 if(room){
  room.paused=true;g.releaseKeys?.();
  const footer=el(panel,"footer");
  if(!room.completed)button(footer,"繼續測試",()=>panel.close());
  button(footer,"重測",()=>{panel.close();survivorDummyStart(room,room.target)}).className="sv-main";
 }
 panel.onclose=()=>{
  if(room&&room.game===g&&!room.completed)room.paused=false;
  panel.remove();
 };
 document.body.append(panel);
 first.click();panel.showModal();
}
