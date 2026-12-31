// Custom 285 only. The wallet stores ids, never caller-supplied coefficients.
function runePair(row,p) {
 return typeof p==="string"&&p.length<=6&&(!row.tags.includes("法術")||!/[載暴率球]/.test(p)||p.includes("咒"))&&new Set(p).size===p.length&&
  [...p].filter(k=>runeVitals.includes(k)).length<=1&&
  [...p].every(c=>row.allow.includes(c)&&runeSupports[c])&&
  !runeConflicts.some(pair=>[...pair].every(c=>p.includes(c)));
}
// Build each preset in socket order, so every prefix works with fewer sockets.
function runePresets(row){
 const named=row.suggest.map((p,i)=>["AB"[i],p]);
 if(!row.tags.includes("傷害"))return named;
 for(const [label,order] of [["清怪","星返廣域擴勇網爆殺擊雙詠先響斬溢武電火冰暗"],["打王","殊聚刻咒率暴武近慢術點毀機雙盛響狂懾火冰電暗"]]){
  let pair="";
  for(const key of order+row.allow){
   if(key!=="觸"&&runePair(row,pair+key))pair+=key;
   if(pair.length===6)break;
  }
  named.push([label,pair]);
 }
 return named;
}
function runeRow(c,value){
 if(!c?.newPayonEnabled||!(c.level>=285)||!Number.isInteger(value?.core))return null;
 const row=runeCatalog[value.core-1];
 return row&&row.job===upperNames[c.upperJob]&&runePair(row,value.pair)?row:null;
}
function runeAttach(g,id){
 runeEquip(g,st(id),Pt().customRunes?.[id]);
}
// Resolve the link from the character, never from a saved rank or coefficient.
function runeLinkOptions(c,row){
 const weapon=zo(c).find(x=>x.slot==="weapon")?.def.wtype;
 return survivorLearnedRanks(c,weapon,Dc(c),id=>survivorAttackCard(id)&&
  !row.keys.includes(survivorRenewal[id].key)&&!survivorAutoHealingIds.has(id)&&typeof we[id]?.create==="function");
}
function runeTriggerIds(v){
 const ids=Array.isArray(v?.triggerIds)?v.triggerIds:[v?.triggerId];
 return [...new Set(ids.filter(x=>typeof x==="string"&&x))];
}
function runeLinks(c,row,v,mode){
 if(!v.pair.includes("觸"))return [];
 const options=runeLinkOptions(c,row);
 return runeTriggerIds(v).map(triggerId=>runeLink(c,row,{pair:v.pair,triggerId},mode,options)).filter(Boolean);
}
function runeLink(c,row,v,mode,options){
 if(!v.pair.includes("觸")||!v.triggerId)return;
 const id=v.triggerId,rank=(options??runeLinkOptions(c,row))[id];
 if(!Number.isInteger(rank)||rank<1)return;
 const skill=survivorRenewal[id];
 const target=runeCatalog.find(x=>x.job===row.job&&x.keys.includes(skill.key));
 // Skills without a core can still use generic hit and matching type supports.
 const projectile=we[id].tags?.includes("projectile")||typeof survivorArrowIds!=="undefined"&&survivorArrowIds.has(id);
 const ranged=skill.ranged||survivorPhysicalRanged(id)||projectile;
 const tags=target?.tags??["傷害",skill.magic?"魔法":"攻擊",skill.magic?"法術":ranged?"遠距":"近戰",
  ...(projectile?["投射物"]:[]),
  ...(skill.area?["範圍"]:[]),...(skill.element==="Weapon"?["武器屬性"]:[])];
 const p=[...v.pair].filter(k=>{
  if("觸連印獵蓄推速普猛七繼".includes(k))return false;
  if(target)return target.allow.includes(k)&&!(target.tags.includes("法術")&&"暴率球載".includes(k)&&!v.pair.includes("咒"));
  return runeGemRules[k]?.[0].split(" ").some(t=>tags.includes(t))||
   "響雙破刃溢斬盛危先決擴".includes(k)||tags.includes("近戰")&&"擊步殘".includes(k)||
   tags.includes("投射物")&&"短遠返裂彈環穿星多".includes(k)||tags.includes("範圍")&&"聚廣爆".includes(k);
 }).join("");
 return {id:0,skill:id,rank,p,tags,mode,ids:new Set([id]),count:0,last:-Infinity,units:[]};
}
function runeCastLinked(g,r){
 const link=r.links?.[r.nextLink??0]??r.link;
 if(!link||r.trigger>g.time||g.player.dead||g.state==="over")return;
 r.trigger=g.time+.3;
 runeLater(g,r,.001,()=>{
  const w=we[link.skill].create();
  w.survivorCastRank=link.rank;
  // The separate weapon never enters the attack queue. Delayed projectiles
  // retain this cast's context even if the same skill is equipped normally.
  const view=new Proxy(g,{get(target,key,receiver){
   if(key==="runeLink")return link;
   if(key==="damageEnemy")return (enemy,n,h,...rest)=>target.damageEnemy(enemy,n,
    h?.src===link.skill&&!h.runeEcho?{...h,runeLink:link}:h,...rest);
   return Reflect.get(target,key,receiver);
  }});
  const aim=w.aim(view);
  if(aim&&w.fire(view,aim)!==false)link.casts=(link.casts??0)+1;
  // An out-of-range skill must not stall the rest of the rotation.
  if(r.links?.length)r.nextLink=((r.nextLink??0)+1)%r.links.length;
 });
}
function runeBuild(g,c,v,mode){
 const row=runeRow(c,v);
 if(!row)return;
 const ids=new Set(),known=survivorKnownRanks(c,()=>true);
 for(const key of Object.keys(known)){
  const skill=survivorRenewal[key];
  if(!row.keys.includes(skill?.key))continue;
  const autoField=skill.key==="ABC_ABYSS_SQUARE"&&g.stats?.ext?.upper?.abyss;
  if(!autoField&&(survivorAttackCard(key)||survivorAutomaticSupport(key))&&
   !g.loadout?.survivorAttackRanks?.[key]&&!g.loadout?.survivorSupportRanks?.[key]&&
   !g.survivorPermanentSkills?.has(key)&&!g.weapons?.some(w=>w.id===key))continue;
  ids.add(key);
 }
 if(!ids.size||row.id===1&&ids.size<2)return;
 const links=runeLinks(c,row,v,mode);
 return {mode,id:row.id,p:v.pair,ids,links,link:links[0],copies:row.id===73?survivorShadowOptions(c):[],count:0,bonus:0,units:[],last:-Infinity};
}
const runeStone=980203;
const runeSlots=["one","two","defense","aura"];
function runeRollHoles(random=Math.random){
 const n=random()*100;
 return [30,55,75,90,98,100].findIndex(t=>n<t)+1;
}
function runePlan(v){
 const plan={holes:{},threshold:Number.isInteger(v?.threshold)&&v.threshold>=0&&v.threshold<=99?v.threshold:3};
 for(const k of runeSlots){
  const n=v?.holes?.[k];
  plan.holes[k]=Number.isInteger(n)&&n>=1&&n<=6?n:1;
  const choice=v?.[k]??(k==="one"&&v?.core?v:null);
  plan[k]=typeof choice?.pair==="string"?{core:choice.core,pair:choice.pair.slice(0,plan.holes[k])}:null;
  if((k==="one"||k==="two")&&plan[k]?.pair.includes("觸")){
   const ids=runeTriggerIds(choice);
   if(ids.length===1)plan[k].triggerId=ids[0];
   if(ids.length>1)plan[k].triggerIds=ids;
  }
  if(k==="aura"&&plan[k])plan[k].sand=choice.sand===true;
 }
 return plan;
}
function runeJobKey(c){
 return c?.upperJob??(c?.emperor?"star_emperor":c?.advanced?"high_"+c.rebirthJob+"_"+c.job:c?.job);
}
// Before job memory, only the two attack cores identified the owner of a plan.
function runePlanOwner(raw,c){
 if(raw?.jobKey)return raw.jobKey;
 const core=raw?.one?.core??raw?.two?.core??raw?.core;
 const name=runeCatalog[core-1]?.job;
 return (name&&Object.keys(upperNames).find(key=>upperNames[key]===name))||runeJobKey(c);
}
// A legacy aura-only save has no core to identify its class after a switch.
function runeBindPreviousJob(c){
 const w=Pt(),raw=w.customRunes?.[c.id];
 if(!raw||raw.jobKey)return;
 raw.jobKey=runePlanOwner(raw,c);
 Yo(w);
}
function runeSnapshot({one,two,defense,aura,threshold}){
 return {one,two,defense,aura,threshold};
}
function runeFitSlot(slot,entry){
 if(!entry)return;
 if(!entry.pair.includes("觸")){delete entry.triggerId;delete entry.triggerIds}
 if(slot==="aura"){
  try{runeAuraConfig(entry)}catch{entry.core=""}
 }else if(runeCatalog[entry.core-1]?.tags.includes("法術")&&!entry.pair.includes("咒"))entry.pair=entry.pair.replace(/[載暴率球]/g,"");
}
// Sockets belong to the character. A roll on another job can shorten a saved pair.
function runeRestore(choices,holes){
 const plan=runePlan({...choices,holes});
 for(const slot of runeSlots)if(plan[slot]&&plan[slot].pair!==choices?.[slot]?.pair)runeFitSlot(slot,plan[slot]);
 return plan;
}
function runeJobPlan(raw,c){
 const key=runeJobKey(c);
 return runePlanOwner(raw,c)===key?runePlan(raw):runeRestore(raw.byJob?.[key],raw.holes);
}
// Keep the last edited plan at the top level for existing saves and tools.
function runeRemember(raw,c,plan,previous=c){
 const jobKey=runeJobKey(c),owner=runePlanOwner(raw,previous),byJob={...raw?.byJob};
 if(raw&&owner&&owner!==jobKey)byJob[owner]=runeSnapshot(runePlan(raw));
 delete byJob[jobKey];
 return {...plan,jobKey,byJob};
}
function runeCraft(wallet,id,plan,action,random=Math.random,count=1,target=null,c=null){
 const m={...wallet.raidMaterials};
 if(action==="buy"){
  const dust=m[runeDust]??0,stones=m[runeStone]??0;
  if(!Number.isSafeInteger(count)||count<1||!Number.isSafeInteger(dust)||count>Math.floor(dust/10))throw Error("請確認兌換數量及符文砂餘額");
  if(!Number.isSafeInteger(stones)||stones<0||!Number.isSafeInteger(stones+count))throw Error("工匠石數量超出範圍");
  m[runeDust]=dust-count*10;m[runeStone]=stones+count;
  return {...wallet,raidMaterials:m};
 }
 const v=runePlan(plan);
 if(runeSlots.includes(action)){
  if(target!==null){
   if(!Number.isInteger(target)||target<2||target>6)throw Error("目標孔數須為 2～6");
   if(v.holes[action]>=target)return wallet;
  }
  if(!Number.isSafeInteger(m[runeStone])||m[runeStone]<1)throw Error("工匠石不足");
  // Only the final roll changes equipped supports. The entire batch is saved once.
  do{
   m[runeStone]--;
   v.holes[action]=runeRollHoles(random);
  }while(target!==null&&v.holes[action]<target&&m[runeStone]>0);
  if(v[action])v[action].pair=v[action].pair.slice(0,v.holes[action]);
  runeFitSlot(action,v[action]);
 }else if(action!=="save")throw Error("未知操作");
 const saved=c?runeRemember(wallet.customRunes?.[id],c,v):v;
 return {...wallet,raidMaterials:m,customRunes:{...wallet.customRunes,[id]:saved}};
}
function runePreferred(g){
 const r=g.runes;
 if(!r?.second||!r.threshold||r.mode!==gauntletMode(g))return;
 if(!(r.inspectAt>g.time)){
  r.inspectAt=g.time+.15;
  const count=g.priorityEnemies(r.threshold,480).filter(runeLive).length;
  r.prefer=count<r.threshold?r.second:r;
  // A projectile basic can outrange a self-centred damage skill. Refresh
  // alongside the actual priority choice, including changes in area bonuses.
  if(r.mode==="runeField"||r.mode==="runeVault"){
   delete r.huntReach;
   if(!runeBasicCores.has(r.prefer.id)&&runeCatalog[r.prefer.id-1]?.pattern!=="淵球"){
    for(const w of g.weapons??[]){
     if(!r.prefer.ids.has(w.id))continue;
     const s=survivorRenewal[w.id];
     if(s?.target!=="Self"||!s.area||!survivorAttackCard(w.id))continue;
     const cells=archClimaxArea(s.key,g.stats?.ext?.upper?.climax)??survivorRenewalValue(s.area,survivorBaseSkillRank(g,w));
     const radius=cells*32*survivorAreaScale(g,w);
     if(radius>0)r.huntReach=Math.min(r.huntReach??200,Math.max(24,radius-8));
    }
   }
  }
 }
 const other=r.prefer===r?r.second:r;
 const keys=state=>runeBasicCores.has(state.id)||runeCatalog[state.id-1]?.pattern==="淵球"?new Set([g.basicAttack]):state.ids;
 return {first:keys(r.prefer),fallback:keys(other)};
}
function runeOverlap(a,b){
 return !!a&&!!b&&(a.keys.some(k=>b.keys.includes(k))||runeBasicCores.has(a.id)&&runeBasicCores.has(b.id));
}
function runeEquip(g,c,v){
 delete g.runeAura;delete g.runes;delete g.runeDefense;delete g.runePreferred;
 const mode=gauntletMode(g);
 if(!mode||!c?.newPayonEnabled||!(c.level>=285))return;
 const {one,two,defense,threshold,aura}=runeJobPlan(v,c);
 if(aura)runeAuraAttach(g,aura,mode);
 if(runeDefenseValid(defense))g.runeDefense={mode,core:defense.core,p:defense.pair,shield:0,triggers:0,next:g.time+1,debt:new Map()};
 const a=runeRow(c,one),b=runeRow(c,two);
 for(const entry of [one,runeOverlap(a,b)?null:two]){
  const state=runeBuild(g,c,entry,mode);
  if(state){
   // Permanent buffs can be applied by the constructor before route attachment.
   if(state.id===13&&g.upperBarrier>0)state.shield=g.upperBarrier;
   if(g.runes){g.runes.second=state;g.runes.threshold=threshold;g.runePreferred=()=>runePreferred(g)}
   else g.runes=state;
  }
 }
}
function runeStates(g){
 if(!g.runes||g.runes.mode!==gauntletMode(g))return [];
 return g.runes.second?[g.runes,g.runes.second]:[g.runes];
}
function runeBy(g,id){return runeStates(g).find(r=>r.id===id)}
function runeSkill(g,key){return g.runeLink?.ids.has(key)?g.runeLink:runeStates(g).find(r=>r.ids.has(key))}
function runeMenu(panel,id,valid,refreshBalance,targets={}){
 const c=st(id),rows=runeCatalog.filter(row=>row.job===upperNames[c?.upperJob]);
 const box=document.createElement("div");
 box.className="rune-menu";panel.querySelector(".gm-scope").after(box);
 let original=Pt().customRunes?.[id];
 const plan=runeJobPlan(original,c);

 if(!(c?.level>=285)){box.append("達到 Base 285 後開放。");return box}
 const known=Object.keys(survivorKnownRanks(c,()=>true)).map(k=>survivorRenewal[k]?.key);
 const picks=[],m=Pt().raidMaterials??{};
 const shop=document.createElement("div");
 shop.className="rune-shop";
 shop.innerHTML='<b></b><div><input type="number" inputmode="numeric" aria-label="工匠石兌換數量" min="1" step="1" value="1"><button type="button">最大</button><button type="button">兌換工匠石</button></div><small role="status"></small>';
 box.append(shop);
 const quantity=shop.querySelector("input"),[max,buy]=shop.querySelectorAll("button"),receipt=shop.querySelector("small");
 function quote(){
  const materials=Pt().raidMaterials??{},dust=materials[runeDust]??0,stones=materials[runeStone]??0;
  const cap=Math.floor(dust/10);
  shop.querySelector("b").textContent="符文砂 "+dust+" · 工匠石 "+stones+" 顆";
  quantity.max=cap;
  max.disabled=quantity.disabled=cap<1;
  buy.disabled=cap<1||!quantity.value||!quantity.checkValidity();
  receipt.textContent=cap<1?"每顆需 10 份符文砂，還差 "+(10-dust)+" 份":buy.disabled?"請輸入 1～"+cap+" 的整數":"消耗 "+quantity.valueAsNumber*10+" 份符文砂，兌換 "+quantity.valueAsNumber+" 顆";
 }
 quantity.oninput=quote;
 max.onclick=()=>{quantity.value=quantity.max;quote()};
 quote();
 buy.onclick=async()=>{
  if(panel.dataset.busy||!valid()||buy.disabled)return;
  const count=quantity.valueAsNumber;
  panel.dataset.busy="1";buy.disabled=max.disabled=quantity.disabled=true;
  try{
   if(!await customAuthorize(id)||!valid()||!panel.open)throw Error("角色或模式已變更");
   const next=runeCraft(Pt(),id,null,"buy",Math.random,count);
   Yo(next);
   const saved=Pt().raidMaterials;
   if(saved?.[runeDust]!==next.raidMaterials[runeDust]||saved?.[runeStone]!==next.raidMaterials[runeStone])throw Error("儲存失敗");
   for(const wash of box.querySelectorAll("fieldset > button"))wash.disabled=false;
   refreshAuto();
   refreshBalance?.();quantity.value=1;quote();
   receipt.textContent="已兌換 "+count+" 顆工匠石 · 剩餘 "+saved[runeDust]+" 份符文砂";
  }catch(err){quote();receipt.textContent=err.message}finally{delete panel.dataset.busy}
 };
 const skills=document.createElement("div");
 skills.className="rune-skills";box.append(skills);
 skills.append("兩套攻擊同時生效，須不同技能，普攻流限一套。符文與光環依職業記憶，同一角色共用孔數。選擇未裝備可卸下。");
 const help=document.createElement("p");
 help.textContent="每欄初始 1 孔。1～6 孔機率依序 30%、25%、20%、15%、8%、2%。換技能保留孔數，洗孔可能變少。";
 skills.append(help);
 const limit=document.createElement("label");
 limit.innerHTML='切換門檻<input aria-label="打王切換門檻" type="number" min="0" max="99" step="1">';
 const input=limit.querySelector("input");input.value=plan.threshold;
 skills.append(limit,"15 格內可攻擊目標少於門檻，優先攻擊二，否則優先攻擊一。0 關閉。");
 for(const [slot,label] of [["one","攻擊一 · 清怪"],["two","攻擊二 · 打王"],["defense","防禦"]]){
  const def=slot==="defense",value=plan[slot],size=plan.holes[slot];
  const block=document.createElement("fieldset");skills.append(block);
  block.innerHTML='<legend>'+label+' · '+size+' 孔</legend><button type="button">工匠石洗孔</button><select aria-label="'+label+'核心"></select><div class="rune-supports"><p></p><div class="rune-presets"></div><p></p></div>';
  const wash=block.querySelector("button");
  wash.disabled=!(m[runeStone]>=1);
  wash.onclick=()=>{if(confirm(label+"目前 "+size+" 孔。消耗 1 顆工匠石，可能減孔並卸下超出孔數的輔助，同時儲存所有欄位。繼續？"))commit(slot)};
  const sel=block.querySelector("select"),supports=block.querySelector(".rune-supports");
  const [info,note]=supports.querySelectorAll("p");
  sel.add(new Option("未裝備",""));
  if(def)for(const [key,[name]] of Object.entries(runeDefenses))sel.add(new Option(name,key));
  else for(const row of rows)sel.add(new Option(row.skill+" · "+row.name,row.id));
  if(def?runeDefenseValid(value):runeRow(c,value))sel.value=value.core;
  const current=()=>def?sel.value:Number(sel.value);
  const presets=block.querySelector(".rune-presets");
  const fields=Array.from({length:size},(_,i)=>{
   const line=document.createElement("label"),text=document.createElement("p");
   line.textContent="輔助 "+(i+1);const pick=document.createElement("select");line.append(pick);
   note.before(line,text);return {pick,text};
  });
  const link=document.createElement("div");
  let selected=runeTriggerIds(value);
  const read=()=>fields.map(f=>f.pick.value).join("");
  const show=preset=>{
   const key=current(),row=def?null:runeCatalog[key-1];
   const allow=def?runeDefAllow[key]:row.allow;
   const pair=preset.slice(0,size);
   if(!def){
    const star=runeStars.has(key)||pair.includes("星");
    const rate=runeInitialRate(pair,star,true,true)*(pair.includes("聚")?1.45:1);
    const active=key===1?row.keys.every(k=>known.includes(k)):row.keys.some(k=>known.includes(k));
    const spell=pair.includes("咒")?" 法術暴擊已解鎖，基礎機率 "+(pair.includes("率")?35:20)+"%，暴擊倍率 "+(pair.includes("載")?100:pair.includes("暴")?190:140)+"%。":row.allow.includes("咒")?" 先插法術暴擊，再選暴擊率、暴擊球、暴擊傷害或元素超載。":"";
    const coreRate=runeCoreRate(key,pair);
    note.textContent=(coreRate===1?"":"核心傷害 ×"+Number(coreRate.toFixed(4))+"。")+spell+(active?"進場須符合技能與裝備條件。":"尚未學會或形態不符，僅儲存預設。")+
      (rate!==1?"同段全觸發時初傷 "+Number((100*rate).toFixed(3))+"%":"");
   }
   link.remove();
   if(!def&&pair.includes("觸")){
    link.replaceChildren();
    const options=runeLinkOptions(c,row);
    selected=selected.filter(id=>Object.hasOwn(options,id));
    const children=runeLinks(c,row,{pair,triggerIds:selected});
    for(let i=0;i<=selected.length;i++){
     const add=i===selected.length;
     if(add&&i===Object.keys(options).length)break;
     const pick=document.createElement("select"),caption=document.createElement("label");
     caption.textContent="輪放 "+(i+1);
     pick.add(new Option(add?"新增輪放技能":"移除此技能",""));
     for(const [id,lv] of Object.entries(options))
      if(selected[i]===id||!selected.includes(id))pick.add(new Option(we[id].name+" Lv."+lv,id));
     pick.value=selected[i]??"";
     pick.onchange=()=>{selected.splice(i,1,...(pick.value?[pick.value]:[]));show(read())};
     caption.append(pick);link.append(caption);
     if(children[i]){
      const note=document.createElement("p");
      note.textContent="同串生效："+([...children[i].p].map(k=>runeSupports[k][0]).join("、")||"無");
      link.append(note);
     }
    }
   }
   for(const [i,{pick,text}] of fields.entries()){
    pick.replaceChildren(new Option("空孔",""));
    for(const k of allow){
     const requirement=!def&&runeGemRules[k]?.[0].split(" ").find(t=>row.tags.includes(t));
     const opt=new Option(def?runeDefMods[k]:runeSupports[k][0]+(requirement?" · "+requirement:""),k);
     const next=pair.slice(0,i)+k+pair.slice(i+1);
     opt.disabled=def?!runeDefenseValid({core:key,pair:next}):!runePair(row,next);
     pick.add(opt);
    }
    pick.value=pair[i]??"";
    text.textContent=!pick.value?"":def?runeDefMods[pick.value]:runeSupports[pick.value].slice(1).join(" ");
    if(!def&&pick.value==="觸"){
     text.after(link);
     if(!selected.length)text.textContent+=" 請指定符合目前武器與形態的其他攻擊技能。";
    }
    pick.onchange=()=>{
     const next=read();
     show(row?.tags.includes("法術")&&!next.includes("咒")?next.replace(/[載暴率球]/g,""):next);
    };
   }
  };
  sel.onchange=()=>{
   supports.hidden=!sel.value;
   if(!sel.value)return;
   const key=current(),row=def?null:runeCatalog[key-1];
   selected=key===value?.core?runeTriggerIds(value):[];
   info.textContent=def?runeDefenses[key][1]:"【"+row.tags.join(" · ")+"】"+row.description+" "+row.guide+(runeBasicCores.has(key)?" 血量輔助套用直接普攻。":"");
   presets.replaceChildren();
   if(row)for(const [label,p] of runePresets(row)){
    const btn=document.createElement("button");btn.type="button";
    btn.textContent=label+" "+[...p.slice(0,size)].map(x=>runeSupports[x][0]).join("＋");
    btn.onclick=()=>show(p);presets.append(btn);
   }
   show(value?.core===key?value.pair:def?runeDefAllow[key].slice(0,2):row.suggest[0]);
  };
  sel.onchange();
  picks.push(()=>[slot,sel.value?{core:current(),pair:read(),...(!def&&read().includes("觸")?{triggerIds:selected}:{})}:null]);
 }
 const readAura=runeAuraMenu(box,plan,m,commit);
 const autos=[...box.querySelectorAll("fieldset")].map((field,i)=>{
  const slot=runeSlots[i],size=plan.holes[slot],name=["攻擊一","攻擊二","防禦","光環"][i];
  const row=document.createElement("div");
  row.className="rune-auto";
  row.innerHTML='<span>目標</span><select aria-label="'+name+'目標孔數"></select><button type="button"></button>';
  const select=row.querySelector("select"),auto=row.querySelector("button");
  for(let n=2;n<=6;n++)select.add(new Option(n+" 孔",n));
  select.value=targets[slot]??Math.min(6,size+1);
  const refresh=()=>{
   const done=size>=Number(select.value);
   auto.textContent=done?"已達標":"自動洗孔";
   auto.disabled=done||!(Pt().raidMaterials?.[runeStone]>=1);
  };
  select.onchange=()=>{targets[slot]=Number(select.value);refresh()};
  auto.onclick=()=>{
   const target=Number(select.value),budget=Pt().raidMaterials?.[runeStone]??0;
   if(panel.dataset.busy||size>=target||!budget)return;
   if(confirm(name+"目前 "+size+" 孔，洗到 "+target+" 孔以上或工匠石用完即停止。每次消耗 1 顆，最多消耗 "+budget+" 顆。會儲存全部配置，依最後一次孔數卸下超出的輔助，光環容量不足會停用。確定開始？")){
    targets[slot]=target;
    commit(slot,target,budget);
   }
  };
  field.querySelector("button").after(row);
  return refresh;
 });
 function refreshAuto(){for(const refresh of autos)refresh()}
 refreshAuto();
 const save=document.createElement("button"),status=document.createElement("p");
 save.type="button";save.textContent="儲存符文與光環";status.setAttribute("role","status");const actions=document.createElement("div");actions.className="rune-actions";actions.append(status,save);box.append(actions);
 save.onclick=()=>commit("save");
 async function commit(action,target=null,budget=null){
  if(panel.dataset.busy||!valid())return;
  if(!input.checkValidity()||input.value===""){status.textContent="門檻請填 0～99 整數";return}
  const v={holes:plan.holes,aura:readAura(),threshold:Number(input.value),...Object.fromEntries(picks.map(read=>read()))};
  panel.dataset.busy="1";status.textContent="儲存中…";
  try{
   runeAuraConfig(v.aura);
   const a=runeRow(c,v.one),b=runeRow(c,v.two);
   for(const [row,entry] of [[a,v.one],[b,v.two]])
    if(row&&entry.pair.includes("觸")&&(!entry.triggerIds.length||runeLinks(c,row,entry).length!==entry.triggerIds.length))
    throw Error("暴擊時施放請指定其他已學會且符合裝備與形態的攻擊技能。");
   if(runeOverlap(a,b))throw Error("不可重複主技或同時選兩套普攻流");
   if(v.one&&!a||v.two&&!b||v.defense&&!runeDefenseValid(v.defense))throw Error("請調整符文組合");
   if(!await customAuthorize(id)||!valid()||!panel.open||runeJobKey(st(id))!==runeJobKey(c))throw Error("角色或模式已變更");
   const wallet=Pt(),customRunes={...wallet.customRunes};
   if(JSON.stringify(customRunes[id])!==JSON.stringify(original))throw Error("設定已變動，請重新開啟");
   const before=wallet.raidMaterials?.[runeStone]??0;
   if(target!==null&&before!==budget)throw Error("工匠石數量已變動，請重新確認");
   const next=runeCraft(wallet,id,v,action,Math.random,1,target,c);Yo(next);
   if(action!=="save"&&Pt().raidMaterials?.[runeStone]!==next.raidMaterials[runeStone])throw Error("工匠石扣款未確認，請重新開啟");
   if(JSON.stringify(Pt().customRunes?.[id])!==JSON.stringify(next.customRunes[id]))throw Error("儲存失敗");
   if(action==="save"){
    status.textContent="已儲存符文與光環";original=next.customRunes[id];
    return;
   }
   // Rebuild from the saved plan without dismissing the dialog or losing the active slot.
   const anchor=menu=>menu.querySelectorAll("fieldset")[runeSlots.indexOf(action)].querySelector(target===null?"button":".rune-auto button");
   const top=anchor(box).getBoundingClientRect().top;
   const updated=runeMenu(panel,id,valid,refreshBalance,targets);
   box.remove();
   refreshBalance?.();
   const button=anchor(updated);
   const result=document.createElement("span");
   result.setAttribute("role","status");
   const left=Pt().raidMaterials?.[runeStone]??0;
   const end=next.customRunes[id].holes[action];
   result.className="rune-result";
   result.textContent=(target===null?"":end>=target?"已達標 · ":"工匠石已用完 · ")+plan.holes[action]+" 孔 → "+end+" 孔 · 消耗 "+(before-left)+" 顆 · 剩 "+left+" 顆";
   button.closest("fieldset").querySelector(".rune-auto").after(result);
   if(!button.disabled)button.focus({preventScroll:true});
   panel.scrollTop+=button.getBoundingClientRect().top-top;
  }catch(err){status.textContent=err.message}finally{delete panel.dataset.busy}
 };
 return box;
}
function runeFor(g,id,key){
 const r=runeSkill(g,id);
 return r?.ids.has(id)&&(!key||r.p.includes(key));
}
function runeLive(e){return !!e&&!e.dead&&!e.removed&&e.hp>0}
function runeNear(g,e,range=320){
 return g.enemiesInRadius(e.x,e.y,range).filter(t=>runeLive(t)&&g.survivorCanHit(t)&&
  (!g.walk?.lineClear||g.walk.lineClear(e.x,e.y,t.x,t.y)));
}
// Route damage through the same non-recursive settlement as other echoes.
function runeTrace(g,r,src,raw,points,primary){
 const seen=new Set();
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],x=b.x-a.x,y=b.y-a.y,d=x*x+y*y;
  if(g.walk?.lineClear&&!g.walk.lineClear(a.x,a.y,b.x,b.y))continue;
  for(const t of runeNear(g,a,Math.sqrt(d)+64)){
   const u=Math.min(1,Math.max(0,((t.x-a.x)*x+(t.y-a.y)*y)/(d||1)));
   if(seen.has(t)||Math.hypot(t.x-a.x-u*x,t.y-a.y-u*y)>Math.max(16,t.def.radius||0))continue;
   seen.add(t);runeRepeat(g,r,t,src,raw,.03*i+.12*u);
  }
 }
 if(primary&&!seen.has(primary))runeRepeat(g,r,primary,src,raw,.16,true);
}
function runeOrbit(g,r,e,src,value,seconds,limit,group="orbit"){
 const queue=r[group]??=[];
 const start=g.time,phase=queue.length*2*Math.PI/limit;
 const fire=t=>{
  const index=queue.indexOf(fire);
  if(index<0)return;
  queue.splice(index,1);runeRepeat(g,r,t??e,src,value,.01,true);
 };
 if(queue.length>=limit)queue[0]();
 queue.push(fire);
 function scan(){
  if(!queue.includes(fire))return;
  const elapsed=g.time-start,angle=phase+elapsed*Math.PI*2;
  const point={x:g.player.x+48*Math.cos(angle),y:g.player.y+48*Math.sin(angle)};
  const target=runeNear(g,g.player,96).find(t=>Math.hypot(t.x-point.x,t.y-point.y)<=20+(t.def.radius??0));
  if(target||elapsed>=seconds-.001)return fire(target);
  runeLater(g,r,.1,scan);
 }
 runeLater(g,r,.1,scan);
}
function runeTrap(g,r,e,src,raw,point,follow){
 const start=g.time;
 const scan=()=>{
  const target=runeNear(g,point,24).find(t=>Math.hypot(t.x-point.x,t.y-point.y)<=24+(t.def.radius??0));
  if(target)return runeRepeat(g,r,target,src,raw);
  if(g.time-start>=.999){if(follow)runeRepeat(g,r,e,src,raw,.01,true);return}
  runeLater(g,r,.1,scan);
 };
 runeLater(g,r,.1,scan);
}
function runeLoss(g,loss){
 const r=runeBy(g,60);
 if(!r)return loss;
 const samples=r.lossHistory??=[];
 while(samples.length&&samples[0].end<=g.time)samples.shift();
 while(samples.length&&samples.at(-1).loss<=loss)samples.pop();
 if(loss>0)samples.push({loss,end:g.time+2});
 return samples[0]?.loss??loss;
}
function runeFieldHit(g,e,h,raw){
 const key=survivorRenewal[h.src]?.key;
 const element={EM_CONFLAGRATION:"fire",EM_VENOM_SWAMP:"poison",EM_LIGHTNING_LAND:"wind",EM_DIAMOND_STORM:"water",EM_TERRA_DRIVE:"earth"}[key];
 if(!element||!h.runeField)return;
 const fields=g.runeFields??={};
 fields[element]={...h.runeField,raw};
}
function runeTargets(g,cast,list,index){
 const r=runeSkill(g,cast.weapon.id);
 if(!r)return list;
 const p=r.p;
 let live=list.filter(runeLive);
 if(r.id===23&&!live.length&&index%5===4)cast.eruption=true;
 if(r.id===25&&!live.length){
  const host=cast.hosts?.find(t=>runeLive(t)&&g.survivorCanHit(t));
  if(host&&(cast.transfers??0)<5){
   cast.transfers=(cast.transfers??0)+1;
   cast.primary=host;
   return [host];
  }
  return [];
 }
 if(r.id===14&&g.stats.ext.upper?.inspiration&&runeLive(cast.primary)&&!live.length)live=[cast.primary];
 if(!live.length&&((p.includes("引")&&!cast.reaimed)||p.includes("移")||[41,47,94,99,100,122,123].includes(r.id)||r.id===133&&index===cast.total-1||
    p.includes("接")&&index>0&&!runeLive(cast.primary))){
  const reach=cast.weapon.reach?.(g)??cast.radius;
  const t=p.includes("引")&&runeLive(cast.primary)&&g.survivorCanHit(cast.primary)&&Math.hypot(cast.primary.x-g.player.x,cast.primary.y-g.player.y)<=reach?cast.primary:g.priorityEnemies(1,reach)[0];
  if(p.includes("引"))cast.reaimed=true;
  if(runeLive(t)){
   cast.primary=t;
   if(p.includes("移"))cast.anchor=t;
   live=cast.radius?runeNear(g,t,cast.radius):[t];
  }
 }
 if(p.includes("移")&&runeLive(cast.anchor))live=runeNear(g,cast.anchor,cast.radius||64);
 if(!live.length&&index>0&&p.includes("接"))r.relay=true;
 if(r.id===47){
  const local=runeNear(g,g.player,cast.radius);
  if(local.length)live=local;
  else{
   const t=runeLive(cast.primary)?cast.primary:g.priorityEnemies(1,cast.weapon.reach(g))[0];
   if(t)live=runeNear(g,t,cast.radius);
  }
 }
 if(r.id===94&&index>0&&index%4===0&&runeLive(cast.primary))live=runeNear(g,cast.primary,cast.radius/2);
 if(!live.length&&r.id===133)r.cats=Math.min(3,(r.cats??0)+1);
 if(p.includes("爆")&&cast.radius>0){
  const center=cast.anchor??cast.origin??cast.center;
  const a=cast.axis??=Math.atan2(center.y-g.player.y,center.x-g.player.x);
  const counts=cast.zones=new Map(live.map(t=>[t,1]));
  for(const sign of [-1,1]){
   const offset=sign*cast.radius*.75;
   const point={x:center.x+Math.cos(a)*offset,y:center.y+Math.sin(a)*offset};
   if(g.walk?.lineClear&&!g.walk.lineClear(center.x,center.y,point.x,point.y))continue;
   if(index===0&&g.fxRoom?.()){
    const skill=survivorRenewal[cast.weapon.id];
    if(skill&&g.fxLayer)survivorOptionalImpact(g,point,survivorUpperArt(skill,g,cast.rank));
    if(g.fxRoom())survivorSpreadRing(g,point,cast.radius,0x956eff,320);
   }
   for(const t of new Set(runeNear(g,point,cast.radius))){
    if(Math.hypot(t.x-point.x,t.y-point.y)<=cast.radius)counts.set(t,(counts.get(t)??0)+1);
   }
  }
  live=[...counts.keys()];
 }
 if(!live.includes(cast.primary))cast.primary=live[0];

 return live;
}
// Never run the original skill a second time. A derived hit enters settlement
// at the final-damage boundary and still pays the live route divisor once.
function runeLater(g,r,delay,fn){
 g.schedule(Math.max(.001,delay),()=>{
  if(!g.player.dead&&g.state!=="over"&&runeStates(g).some(x=>x===r||x.link===r||x.links?.includes(r)))fn();
 });
}
function runeRepeat(g,r,e,id,value,delay=.01,retarget=false,back=false){
 if(!Number.isFinite(value)||value<=0)return;
 runeLater(g,r,delay,()=>{
  const t=runeLive(e)?e:retarget?g.priorityEnemies(1,384)[0]:null;
  if(runeLive(t)&&g.survivorCanHit(t))
   g.damageEnemy(t,Math.max(1,Math.round(value)),{src:id,part:"符文",element:"neutral",final:true,survivorSecondary:true,runeEcho:true,runeOwner:r,runeReturn:back});
 });
}
function runeReset(g,r,cast,id){
 if(cast.reset)return;
 cast.reset=true;
 // The native weapon writes its timer after fire(). Commit in the next tick.
 runeLater(g,r,.001,()=>{
  const w=g.weapons.find(w=>w.id===id);
  if(!w||w.casting)return;
  if(!(w.timer>Math.max(0,(g.survivorAttackReadyAt??0)-g.time)))r.echo=true;
  else w.timer=0;
 });
}
function runeCharge(g,r,id){
 const w=g.weapons.find(w=>w.id===id);
 if(!w)return;
 const cd=survivorIndependentCooldown(g,w);
 if(!(cd>0)){
  runeLater(g,r,.001,()=>{r.echo=true});
  return;
 }
 const q=(r.rechargeBySkill??=new Map());
 const due=(q.get(id)??[]).filter(t=>t>g.time);
 due.push((due.at(-1)??g.time)+cd);
 q.set(id,due);
 runeLater(g,r,.001,()=>{w.timer=due.length<2?0:Math.max(0,due[0]-g.time)});
}
function runeCollect(r,n,points=1){
 r.stack??=0;
 if(r.p.includes("速")&&r.warmWave!==r.waveNumber){r.stack=Math.max(r.stack,Math.floor(n/2));r.warmWave=r.waveNumber}
 if(r.p.includes("速")&&!r.events)r.stack=Math.max(r.stack,Math.floor(n/2));
 r.events=(r.events??0)+1;
 r.stack+=points+Number(r.p.includes("推")&&r.events%3===0);
 if(r.stack<n)return false;
 r.stack-=n;
 return true;
}
// Vigor spends life after the hit settles. Only a paid attack advances
// the summon counter. The shadow copies attacks instead of using a timer.
function runeBloodShadow(g,e,paid){
 const r=runeBy(g,5);
 if(!r||!paid||!runeCollect(r,5))return;
 const end=g.time+3*(r.p.includes("駐")?1.5:1);
 if(!(r.bloodUntil>g.time)){r.bloodIndex=0;r.bloodPower=0;r.bloodTarget=null}
 r.bloodUntil=end;
 if(r.p.includes("錨"))runeLater(g,r,end-g.time,()=>{
  if(r.bloodUntil===end&&r.bloodPower)runeRepeat(g,r,r.bloodTarget??e,g.basicAttack,r.bloodPower*.5,.01,true);
 });
}
function runeSummon(g,r,t,src,power,duration,cap,interval=1){
 r.units=r.units.filter(u=>u.end>g.time);
 if(r.units.length>=cap)r.units.shift();
 if(r.p.includes("衛"))power*=.85;
 if(r.p.includes("祭"))power*=1.35;
 if(r.p.includes("疾"))interval/=1.4;
 const unit={end:g.time+duration*(r.p.includes("駐")?1.5:1),target:t,index:0};
 r.units.push(unit);
 const strike=()=>{
  if(!r.units.includes(unit))return;
  const list=g.priorityEnemies(cap,480).filter(runeLive);
  if(r.p.includes("令"))unit.target=runeLive(r.focus)?r.focus:list[0];
  else if(r.p.includes("伍")&&list.length)unit.target=list[r.units.indexOf(unit)%list.length];
  else if(!runeLive(unit.target))unit.target=list[0];
  if(unit.target){
   unit.index++;
   unit.streak=unit.last===unit.target?unit.streak+1:1;
   unit.last=unit.target;
   const plus=r.p.includes("伍")&&unit.index===1||r.p.includes("令")&&unit.streak%3===0;
   if(r.p.includes("群")&&unit.index===1)r.frenzy=g.time+3;
   const frenzy=runeStates(g).some(x=>x.frenzy>g.time);
   const damage=power*(frenzy?1.2:1)*runeInfusion(g,unit.target,true,true);
   runeRepeat(g,r,unit.target,src,damage);
   if(plus)runeRepeat(g,r,unit.target,src,damage*.5,.04);
  }
  if(g.time+interval<=unit.end+.05)runeLater(g,r,interval,strike);
  else if(r.p.includes("錨")&&unit.target)runeRepeat(g,r,unit.target,src,power*.5,.05,true);
 };
 if(r.p.includes("獻"))runeLater(g,r,unit.end-g.time,()=>{
  if(!r.units.includes(unit)||!runeLive(unit.target))return;
  for(const t of runeNear(g,unit.target,64).slice(0,6))runeRepeat(g,r,t,src,power*.8);
 });
 runeLater(g,r,interval,strike);
}
const runeStars=new Set([31,59,70,91,102,115,116,137,139]);
const runeCurve=[0,1,1.65,2.1,2.4,2.62,2.79,2.91,3];
// Visual only. Snapshot both ends at the same instant as the hit test.
function runeFlightFx(g,from,to,back){
 if(!g.fxRoom?.()||!g.world3d?.project||!g.addFx)return;
 const x=from.x,y=from.y,dx=to.x-x,dy=to.y-y;
 const distance=Math.hypot(dx,dy);
 if(!(distance>0))return;
 const start=g.world3d.project(x,y),end=g.world3d.project(to.x,to.y);
 const color=back?0xffbb53:0x65ddff;
 const sprite=new no()
  .poly([-34,0,-5,-6,8,0,-5,6]).fill({color,alpha:.36})
  .poly([-26,0,-3,-3,7,0,-3,3]).fill(color)
  .poly([-12,0,0,-2,6,0,0,2]).fill(0xffffff);
 sprite.rotation=Math.atan2(end.y-start.y,end.x-start.x);
 const view=new be(),anchor={x,y};
 view.addChild(sprite);
 const duration=Math.min(290,Math.max(125,distance/1.6));
 let elapsed=0;
 g.addFx({view,anchor,upright:true,lift:40,update(ms){
  elapsed+=ms;
  const t=Math.min(1,elapsed/duration);
  anchor.x=x+dx*t;anchor.y=y+dy*t;
  view.alpha=Math.min(1,(1-t)*5);
  return t>=1;
 }});
}
function runeNova(g,r,enemy,id,raw,aim=enemy){
 const a={x:g.player.x,y:g.player.y},dir=Math.atan2(aim.y-a.y,aim.x-a.x);
 const dist=Math.hypot(enemy.x-a.x,enemy.y-a.y);
 const reach=Math.max(160,dist+32,Math.hypot(aim.x-a.x,aim.y-a.y)),rays=Array.from({length:8},(_,i)=>[Math.cos(dir+i*Math.PI/4),Math.sin(dir+i*Math.PI/4)]);
 // A returning ray travels from its original endpoint to the player's
 // current position. Moving must not translate all eight launch points.
 const ends=rays.map(([vx,vy])=>({x:a.x+reach*vx,y:a.y+reach*vy}));
 const masks=new Map([[enemy,1]]);
 const pass=(origin,back)=>{
  for(const end of ends)runeFlightFx(g,back?end:origin,back?origin:end,back);
  const range=reach+64+Math.hypot(origin.x-a.x,origin.y-a.y);
  const targets=new Set([...runeNear(g,origin,range),enemy]);
  for(const e of targets){
   if(!runeLive(e)||!g.survivorCanHit(e)||g.walk?.lineClear&&!g.walk.lineClear(origin.x,origin.y,e.x,e.y))continue;
   const x=e.x-origin.x,y=e.y-origin.y,radius=Math.max(16,e.def.radius||0);
   let bits=masks.get(e)??0,total=0;
   for(let i=0;i<8;i++)if(bits&(1<<i))total++;
   const before=total;
   for(let i=0;i<ends.length;i++){
    if(bits&(1<<i))continue;
    const vx=ends[i].x-origin.x,vy=ends[i].y-origin.y;
    const along=Math.max(0,Math.min(1,(x*vx+y*vy)/(vx*vx+vy*vy||1)));
    if(Math.hypot(x-vx*along,y-vy*along)<=radius){bits|=1<<i;total++}
   }
   masks.set(e,bits);
   if(total>before)runeRepeat(g,r,e,id,raw*(runeCurve[total]-runeCurve[before]),.01,false,back);
  }
 };
 pass(a,false);
 if(r.p.includes("返"))runeLater(g,r,.35,()=>pass(g.player,true));
}
function runeMissile(g,r,e,id,raw,star,landed){
 const p=r.p;
 if(star){
  const wire=r.id===139?r.wire:null;
  const target=wire&&runeLive(wire.target)&&g.survivorCanHit(wire.target)?wire.target:e;
  runeNova(g,r,e,id,raw,target);
  if(wire)r.wire=null;
 }
 else if(p.includes("返")){
  const end={x:e.x,y:e.y};
  runeLater(g,r,.3,()=>{
   runeFlightFx(g,end,g.player,true);
   const vx=end.x-g.player.x,vy=end.y-g.player.y;
   const near=new Set(runeNear(g,g.player,Math.hypot(vx,vy)+64));
   for(const target of near){
    const x=target.x-g.player.x,y=target.y-g.player.y;
    const t=Math.max(0,Math.min(1,(x*vx+y*vy)/(vx*vx+vy*vy||1)));
    if(Math.hypot(x-vx*t,y-vy*t)>Math.max(16,target.def.radius||0))continue;
    if(g.walk?.lineClear&&!g.walk.lineClear(end.x,end.y,target.x,target.y))continue;
    runeRepeat(g,r,target,id,raw*.35,.01,false,true);
   }
  });
 }
 if(p.includes("環"))runeOrbit(g,r,e,id,raw*.3,2,3);
 if(!/[裂彈穿多]/.test(p))return;
 const near=runeNear(g,e).filter(t=>t!==e);
 if(p.includes("多"))for(const t of [...new Set([...near,e])].slice(0,2))runeRepeat(g,r,t,id,raw*.3,.1);
 if(p.includes("裂"))for(const t of (near.length?near.slice(0,3):[e]))runeRepeat(g,r,t,id,raw*.2,.12);
 if(p.includes("彈")){
  const group=[...near,e];
  for(let i=0;i<Math.min(5,near.length?group.length*2:1);i++)runeRepeat(g,r,group[i%group.length],id,raw*.2,.1*(1+i));
 }
 if(p.includes("穿")){
  const x=e.x-g.player.x,y=e.y-g.player.y;
  const line=near.filter(t=>(t.x-e.x)*x+(t.y-e.y)*y>0&&Math.abs((t.x-e.x)*y-(t.y-e.y)*x)<32*Math.hypot(x,y));
  // Resolve after the native target loop, regardless of primary ordering.
  const pierce=()=>{
   for(const t of line.filter(t=>!landed?.has(t)).slice(0,3))runeRepeat(g,r,t,id,raw*.4);
   if(!near.length)runeRepeat(g,r,e,id,raw*.2);
  };
  if(landed)runeLater(g,r,.001,pierce);else pierce();
 }
}
// Cast-wide counters advance only on the primary. "total" is the actual
// pulse count from upperStrike, not a cosmetic split in the number renderer.
function runeInitialRate(p,star,missile,first){
 return (first&&p.includes("擊")?.7:1)*(first&&p.includes("詠")?.75:1)*(p.includes("爆")?.55:1)*(star?.75:1)*(p.includes("齊")?.9:1)*(missile&&p.includes("多")?.8:1)*(first&&p.includes("擴")?.85:1);
}
function runeVitalDamage(g,e,p,raw){
 const own=g.stats.maxHp,target=e.maxHp;
 const factor=p.includes("盛")&&!runeAura(g,"赤")&&own>0&&g.hp>=own?1.25:
  p.includes("危")&&g.hp>0&&runeLow(g)?1.6:
  p.includes("先")&&target>0&&e.hp>=target?1.5:
  p.includes("決")&&target>0&&e.hp<=target*.3&&!g.towerRun?.world?1.4:1;
 return Math.round(raw*factor);
}
function runeGemCrit(g,r){
 return !r?0:(r.p.includes("率")?.15:0)+(r.chargedUntil>g.time?.05*r.charges:0);
}
function runeGemElement(g,r,e,h,random=ge){
 const p=r.p;
 if(!/[火冰電暗元焰寒雷輪]/.test(p))return 1;
 const el=renewalCanonicalElement(h.element??"Neutral"),target=survivorOriginalMonster(e);
 const rate=k=>target?Math.max(0,survivorOutgoingRate(g,k,target,e)??100)/100:1;
 let factor=1;
 if(p.includes("火"))factor+=.2*rate("Fire");
 if(p.includes("冰"))factor+=.2*rate("Water");
 if(p.includes("電"))factor+=(.05+.3*random())*rate("Wind");
 if(p.includes("暗"))factor+=.2*rate("Dark");
 if(["Fire","Water","Wind","Earth"].includes(el)){
  const key={Fire:"焰",Water:"寒",Wind:"雷"}[el];
  if(key&&p.includes(key)){
   const a=rate(el);
   if(a>0&&a<1)factor+=Math.min(1-a,.3)/a;
  }
  if(p.includes("元"))factor*=1.35;
  if(p.includes("輪")){
   const seen=r.elements??={};
   seen[el]=g.time+4;
   factor*=1+.15*(Object.values(seen).filter(t=>t>g.time).length-1);
  }
 }
 return factor;
}
// One cast may have many targets and pulses. Share the cast counters but
// recompute target affinity and status separately. Echoes never re-enter.
function runeGemDefense(g,amount){
 const states=runeStates(g);
 if(states.some(x=>x.fortify>g.time||x.link?.fortify>g.time||x.links?.some(l=>l.fortify>g.time)))amount*=.85;
 if(states.some(x=>x.p.includes("衛")&&x.units.some(u=>u.end>g.time)))amount*=.88;
 return Math.ceil(amount);
}
function runeGemCounter(g,e,amount){
 for(const r of runeStates(g)){
  const spell=r.lastSpell;
  if(!r.p.includes("反")||!spell||spell.end<=g.time||r.counter>g.time)continue;
  r.loss=(r.loss??0)+amount;
  if(r.loss<g.stats.maxHp*.15)continue;
  r.loss=0;r.counter=g.time+1;
  runeRepeat(g,r,e,spell.src,spell.raw*.6,.01,true);
 }
}
function runeGemHit(g,r,e,h,raw,cast,random=ge){
 const p=r.p;
 if(e.runeIntimidate>g.time&&(r.tags??runeCatalog[r.id-1].tags).includes("攻擊"))raw*=1.12;
 if(!r.gemKeys||r.gemKeys.p!==p)r.gemKeys={p,active:[...p].some(k=>runeGemRules[k])};
 const spell=["magic","singleMagic"].includes(h.survivorAttackKind);
 if(!r.gemKeys.active&&!spell)return raw;
 const first=!cast.gemStarted;
 if(first){
  cast.gemStarted=true;
  if(p.includes("骨"))cast.ruthless=(r.strikes=(r.strikes??0)+1)%3===0;
  if(p.includes("拳")&&!(r.fist>g.time)){cast.fist=true;r.fist=g.time+1.5}
  if(p.includes("浪")&&(r.surge=(r.surge??0)+1)%3===0)r.wave=g.time+4;
  if(p.includes("術")||p.includes("點")){
   const target=cast.primary??e;
   cast.focusLevel=r.lastFocus===target?Math.min(3,r.focusLevel+1):0;
   r.focusLevel=cast.focusLevel;r.lastFocus=target;
  }
 }
 raw*=runeGemElement(g,r,e,h,random);
 if(p.includes("近"))raw*=1+Math.max(0,Math.min(.4,.5-Math.hypot(e.x-g.player.x,e.y-g.player.y)/320));
 if(p.includes("狂")){
  if(!(r.rageEnd>g.time))r.rage=0;
  if(!(r.rageNext>g.time)){r.rage=Math.min(10,r.rage+1);r.rageNext=g.time+.3}
  r.rageEnd=g.time+3;raw*=1+.03*r.rage;
 }
 if(p.includes("殺")&&!e.def.boss)e.runeLife=g.time+1;
 if(p.includes("殊")&&(e.runeRank||e.def.boss))raw*=1.25;
 if(p.includes("武"))raw*=1.3;
 if(p.includes("快"))raw*=1.1;
 if(p.includes("慢"))raw*=1.35;
 if(p.includes("機"))raw*=1.35;
 if(p.includes("凍")&&(e.freezeUntil>g.time||e.upperFreezingUntil>g.time))raw*=1.4;
 if(cast.ruthless)raw*=1.8;
 if(cast.fist)raw*=1.8;
 if(cast.focusLevel)raw*=1+.12*cast.focusLevel;
 if(r.wave>g.time)raw*=1.3;
 if(p.includes("堡"))r.fortify=g.time+3;
 if(/[盲暈]/.test(p)&&!survivorEnemyStatusImmune(e)){
  if(p.includes("盲")&&random()<.2)e.blindUntil=Math.max(e.blindUntil??0,g.time+2);
  if(p.includes("暈")&&random()<.15)e.stunUntil=Math.max(e.stunUntil??0,g.time+.6);
 }
 if(cast.gemProc||cast.primary&&cast.primary!==e)return raw;
 cast.gemProc=true;
 if(!h.runePeriodic&&spell)
  r.lastSpell={src:h.src,raw,end:g.time+5};
 if(p.includes("懾"))e.runeIntimidate=g.time+3;
 if(p.includes("重")&&!e.def.boss&&!(r.push>g.time)&&!survivorEnemyStatusImmune(e)){
  const angle=Math.atan2(e.y-g.player.y,e.x-g.player.x);
  const x=e.x+32*Math.cos(angle),y=e.y+32*Math.sin(angle);
  if(g.spawnable(x,y)&&g.walk.lineClear(e.x,e.y,x,y)){e.x=x;e.y=y;r.push=g.time+.5}
 }
 const repeat=(t,f,d,retarget=false)=>runeRepeat(g,r,t,h.src,raw*f,d,retarget);
 if(p.includes("幻")&&!(r.archer>g.time)){
  r.archer=g.time+2;
  for(let i=1;i<=4;i++)repeat(e,.25,.5*i,true);
 }
 if(p.includes("取")&&!(r.leech>g.time)){r.leech=g.time+.5;g.healPlayer(Math.ceil(g.stats.maxHp*.01))}
 if(p.includes("勇"))for(const t of runeNear(g,e,96).filter(t=>t!==e).slice(0,2))repeat(t,.65);
 if(p.includes("震")&&!(r.shock>g.time)){
  r.shock=g.time+1;
  for(const t of runeNear(g,e,96).slice(0,8))repeat(t,.65);
 }
 if(p.includes("密"))for(let i=1;i<=3;i++)repeat(e,.25,.08*i,true);
 if(p.includes("封")){
  const n=Math.min(3,Math.floor((g.time-(r.unleashAt??0))/.8));
  r.unleashAt=n===3?g.time:(r.unleashAt??0)+n*.8;
  for(let i=1;i<=n;i++)repeat(e,.3,.12*i);
 }
 if(p.includes("網")){
  const angle=Math.atan2(e.y-g.player.y,e.x-g.player.x);
  for(const sign of [-1,1]){
   const point={x:e.x+sign*64*Math.sin(angle),y:e.y-sign*64*Math.cos(angle)};
   if(!g.walk.lineClear(e.x,e.y,point.x,point.y))continue;
   for(const t of runeNear(g,point,64).slice(0,8))repeat(t,.45);
  }
 }
 return raw;
}
function runeCull(g,e,h,value){
 if(value<=0||e.def.boss||g.towerRun?.world||h.final||h.survivorSecondary||h.runeEcho||h.survivorFireExtra||h.survivorEquipmentProc||e.hp-value>e.maxHp*.1)return value;
 const r=h.runeLink??(h.src===g.basicAttack||h.survivorFistRatio>0?runeStates(g).find(x=>runeBasicCores.has(x.id)):runeSkill(g,h.src));
 return r?.p.includes("撲")?Math.max(value,e.hp):value;
}
// Each depleted quarter is an independent hit, including before the first attack.
function runeShockwaves(g,r,e,src,raw,count){
 for(let i=0;i<count;i++)runeRepeat(g,r,e,src,raw*.3,.01+i*.04,true);
}
function runeSpread(g,r,e,src,raw){
 const targets=new Set(runeNear(g,e,64));
 targets.delete(e);
 let count=0;
 for(const t of targets){
  if(Math.hypot(t.x-e.x,t.y-e.y)>64)continue;
  runeRepeat(g,r,t,src,raw*.5);
  if(++count===6)break;
 }
}
function runeCoreRate(id,p){
 const rates=runeCoreRates[id];
 return rates ? (p.includes("咒") ? rates[1] : undefined) ?? rates[0] : 1;
}
// Settle after all raw echoes have been queued. Links own no core, even
// when their designated skill is also equipped in the other attack slot.
function runeCoreDamage(g,h,value){
 if(!(value>0)||h.runeLink||h.survivorEquipmentProc||h.survivorFireExtra)return value;
 const states=runeStates(g);
 const r=h.runeOwner??states.find(x=>x.ids.has(h.src));
 if(!r||!states.includes(r))return value;
 const rate=runeCoreRate(r.id,r.p);
 return rate===1?value:Math.max(1,Math.round(value*rate));
}
function runeHit(g,e,h,raw,accuracy,feedback){
 const states=runeStates(g);
 const r=h.runeLink??states.find(x=>x.ids.has(h.src))??states.find(x=>runeBasicCores.has(x.id));
 if(!states.length||raw<=0||h.runeEcho||h.survivorFireExtra||h.survivorEquipmentProc)return raw;
 // Spell Fist replaces the source with the bolt before damage settlement.
 const src=h.src,basic=(src===g.basicAttack||h.survivorFistRatio>0)&&!h.part&&!h.survivorSecondary;
 if(!h.survivorSecondary&&!h.final){
  const key=survivorRenewal[src]?.key;
  if(h.runeField)runeFieldHit(g,e,h,raw);
  for(const state of states){
   state.waveNumber=g.nextBoss??0;
   if(state.id===24&&key==="EM_LIGHTNING_LAND"&&state.crystals?.has(e)){
    runeRepeat(g,state,e,src,state.crystals.get(e));state.crystals.delete(e);
   }
   if(state.id===138&&key==="AT_GLACIER_MONOLITH"&&!(h.runeIndex>0))state.stack=1;
  }
 }
 for(const r of states){
 if(r.retaliate&&!h.survivorSecondary){r.retaliate=false;runeRepeat(g,r,e,src,raw*.3)}
 if(r.id===13&&!basic&&!h.survivorSecondary&&!h.final){
  r.lastDirect={e,src,raw};
  if(r.pending){runeShockwaves(g,r,e,src,raw,r.pending);r.pending=0}
 }
 }
 if(!r)return raw;
 const n=r.id,p=r.p;
 if(n===28&&h.survivorElementalBoltKey&&r.integration){
  r.integration=false;
  if(runeCollect(r,3))runeSummon(g,r,e,src,raw,4,1);
 }
 if(basic){
  if(!runeBasicCores.has(n))return raw;
  if(n===26&&!h.survivorFistRatio||n===5&&!g.stats.ext?.upper?.vigor||n===67&&!g.stats.ext?.renewalDoubleAttack)return raw;
  if(feedback&&!h.final&&!h.coffeeExtra&&!h.coffeeUtility)feedback.cueCore=r;
  if(p.includes("觸")&&!h.final&&!h.runeLink&&!h.coffeeExtra&&!h.coffeeUtility){
   r.basicDry=h.survivorCritical?0:(r.basicDry??0)+1;
   if(h.survivorCritical||r.basicDry>=3){
    r.basicDry=0;
    runeCastLinked(g,r);
   }
  }
  const spread=p.includes("擴")&&!h.final&&!h.coffeeExtra&&!h.coffeeUtility;
  if(spread)raw*=runeInitialRate("擴",false,false,true);
  raw=runeGemHit(g,r,e,h,raw,{});
  if(spread)runeSpread(g,r,e,src,raw);
  r.basics=(r.basics??0)+1;
  if(p.includes("猛")&&r.basics%4===0)runeRepeat(g,r,e,src,raw*.6);
  if(p.includes("普")&&ge()<.3)runeRepeat(g,r,e,src,.7*raw);
  if(p.includes("七")&&r.basics%7===0)runeRepeat(g,r,e,src,r.follow?.8*r.follow:raw);
  if(p.includes("繼")&&r.basics%6===1&&r.basics>1)runeRepeat(g,r,e,src,r.stored);
  r.stored=raw;
  if(n===5&&!survivorPhysicalRanged(src)){
   if(r.bloodUntil>g.time){
    const target=p.includes("伍")?runeNear(g,e,96).find(t=>t!==e)??e:e;
    r.bloodIndex++;
    r.bloodStreak=r.bloodTarget===target?r.bloodStreak+1:1;
    r.bloodTarget=target;
    const bonus=p.includes("伍")&&r.bloodIndex===1||p.includes("令")&&r.bloodStreak%3===0;
    r.bloodPower=raw*.4*runeInfusion(g,target,true,true);
    runeRepeat(g,r,target,src,r.bloodPower*(bonus?1.5:1),.01,true);
   }
  }
  if(n===26&&runeCollect(r,4))for(let i=0;i<3;i++)runeRepeat(g,r,e,src,.35*raw,.08*(i+1),true);
  if(n===67&&accuracy?.profile.hits===2&&!accuracy.chain&&runeCollect(r,3))runeRepeat(g,r,e,src,raw);
  return runeVitalDamage(g,e,p,raw);
 }
 if(!r.ids.has(src))return raw;
 if(h.survivorSecondary&&!h.runeOrb){
  r.follow=raw;
  if(n===8&&runeCollect(r,9))runeSummon(g,r,e,src,raw,4,2);
  return raw;
 }
 if(h.final&&n!==58)return raw;
 const cast=h.runeCast??{primary:e,total:1,center:e,radius:0},index=h.runeIndex??0,total=cast.total;
 const first=!cast.started,end=index===total-1;
 // A basic core's support belongs to direct basic hits, not its secondary skill.
 const skillPair=runeBasicCores.has(n)?p.replace("擴",""):p;
 const nativeStar=runeStars.has(n)&&(n!==139||total===3);
 const missile=nativeStar?end:index===0;
 const star=missile&&(nativeStar||p.includes("星"));
 raw*=runeInitialRate(cast.zones?skillPair:skillPair.replace("爆",""),star,missile,index===0);
 if(p.includes("聚"))raw*=1.45;
 if(!h.final||n===58)raw=runeGemHit(g,r,e,h,raw,cast);
 let landed;
 if(p.includes("穿")&&missile){
  const pulses=cast.pierced??=new Map();
  landed=pulses.get(index);
  if(!landed){landed=new Set();pulses.set(index,landed)}
  landed.add(e);
 }
 const distance=p.includes("遠")?(cast.startDistance??=Math.hypot(e.x-g.player.x,e.y-g.player.y)):0;
 const scale=1+Number(p.includes("短"))+
  (p.includes("遠")?Math.min(10,Math.floor(distance/32))*.1:0);
 const value=Math.max(1,runeVitalDamage(g,e,p,raw*scale));
 const overlaps=cast.zones?.get(e)??1;
 for(let i=1;i<overlaps;i++)runeRepeat(g,r,e,src,value,.01*i);
 if(n===25){cast.hosts??=[];if(!cast.hosts.includes(e))cast.hosts.push(e)}
 if(n===24){
  const crystals=r.crystals??=new WeakMap();
  if(crystals.has(e)){runeRepeat(g,r,e,src,crystals.get(e));crystals.delete(e)}
  else crystals.set(e,raw*.45);
 }
 if(cast.primary&&e!==cast.primary)return value;
 if(first){
  if(p.includes("擊")){runeRepeat(g,r,e,src,raw*.7,.1,true);runeRepeat(g,r,e,src,raw*.9,.2,true)}
  if(p.includes("詠"))runeRepeat(g,r,e,src,raw,.25,true);
  if(feedback)feedback.cueCore=r;
  cast.started=true;r.focus=e;r.count++;
  cast.elapsed=g.time-r.last;r.last=g.time;
  if(p.includes("連")&&ge()<.3)runeReset(g,r,cast,src);
  if(p.includes("蓄"))runeCharge(g,r,src);
  if(p.includes("雙"))cast.double=ge()<.25;
  if(p.includes("獵")){
   const boss=e.def.boss==="mvp";
   if(boss){
    r.hunt=r.hunted===e?(r.hunt??0)+1:1;r.hunted=e;
    if(r.hunt>=3){r.hunt=0;runeReset(g,r,cast,src)}
   }else (e.runeMarks??=new Map()).set(r.id,{r,cast,src,until:g.time+6});
  }
  if(r.relay){r.relay=false;runeRepeat(g,r,e,src,raw)}
  if(r.echo){r.echo=false;runeRepeat(g,r,e,src,.35*raw)}
  if(p.includes("弦")&&cast.elapsed>=1)runeRepeat(g,r,e,src,.4*raw);
  if(p.includes("步")&&r.stepped){r.stepped=false;runeRepeat(g,r,e,src,.4*raw)}
  if(p.includes("殘")&&r.blade?.until>g.time){runeRepeat(g,r,e,src,r.blade.value);r.blade=null}
  if(p.includes("斬")&&e.hp<e.maxHp*.35)runeRepeat(g,r,e,src,.4*raw);
  if(r.overflow){runeRepeat(g,r,e,src,Math.min(raw*.5,r.overflow));r.overflow=0}
 }
 const hit=(factor,delay=.01)=>runeRepeat(g,r,e,src,raw*factor,delay,true);
 if(p.includes("印")&&(cast.brandHits??0)<3){
  cast.brandHits=(cast.brandHits??0)+1;
  if(r.brand!==e&&runeLive(r.brand))r.marks=0;
  r.brand=e;r.marks=(r.marks??0)+1;
  if(r.marks>=5){r.marks=0;runeReset(g,r,cast,src)}
 }
 if(p.includes("殘")&&end)r.blade={value:raw*.4,until:g.time+2};
 if(p.includes("響")&&r.count%3===0)hit(.45,.3);
 if(first&&p.includes("破")){
  const guarded=e.runeGuard?.until>g.time&&e.runeGuard.left>0;
  r.breakCount=!guarded&&r.breakTarget===e?r.breakCount+1:guarded?0:1;
  r.breakTarget=e;
  if(r.breakCount&&r.breakCount%3===0)hit(.45);
 }
 if(cast.double)hit(.6,.15);
 if(p.includes("影")&&r.count%3===0)hit(.55);
 if(first&&p.includes("刃")&&r.count>1){
  const blades=Math.min(3,Math.floor(cast.elapsed/.25));
  for(let i=0;i<blades;i++)hit(.12,.01+i*.04);
 }
 if(p.includes("齊")){
  cast.same=first?e:cast.same;
  if(cast.same===e)cast.num=(cast.num??0)+1;
  if(end&&cast.num===total)hit(.7);
 }
 if(p.includes("溢")){
  const before=survivorRaidDamage(e,value,g);
  if(before>e.hp)r.overflow=raw*.5*(1-e.hp/before);
 }
 if(p.includes("域")&&!(n===94&&first)){
  const zones=r.zones??=[];
  if(!cast.echoZone){
   const far=runeNear(g,cast.center,Math.max(320,cast.radius*2)).find(t=>t!==e&&Math.hypot(t.x-cast.center.x,t.y-cast.center.y)>cast.radius);
   const center=far??cast.center;
   cast.echoZone={x:center.x,y:center.y};
   if(zones.length>=2)zones.shift();
   zones.push(cast.echoZone);
  }
  if(zones.includes(cast.echoZone))for(const t of runeNear(g,cast.echoZone,cast.radius||80))runeRepeat(g,r,t,src,raw*.4,.08);
 }
 const fieldCenter=cast.anchor??cast.origin??cast.center??e;
 if(p.includes("界")&&fieldCenter&&cast.radius&&Math.hypot(g.player.x-fieldCenter.x,g.player.y-fieldCenter.y)<=cast.radius){
  r.inside=(r.inside??0)+1;if(r.inside%3===0)hit(1);
 }
 if(p.includes("霧")&&end){
  const seen=new Set();
  const mistCenter={x:fieldCenter.x,y:fieldCenter.y};
  const mist=i=>{
   for(const t of runeNear(g,mistCenter,cast.radius||80)){
    if(seen.has(t))continue;
    seen.add(t);runeRepeat(g,r,t,src,raw);
    if(seen.size>=5)return;
   }
   if(i<10)runeLater(g,r,.2,()=>mist(i+1));
  };
  mist(0);
 }
 if(p.includes("吸")&&(first||index===Math.floor(total/2))){
  for(const t of runeNear(g,fieldCenter,cast.radius||80)){
   if(survivorEnemyStatusImmune(t)){runeRepeat(g,r,t,src,raw*.5);continue}
   const dx=fieldCenter.x-t.x,dy=fieldCenter.y-t.y,s=Math.min(1,32/(Math.hypot(dx,dy)||1));
   if(g.spawnable(t.x+dx*s,t.y+dy*s)){t.x+=dx*s;t.y+=dy*s}
  }
 }
 if(index===0&&skillPair.includes("擴"))runeSpread(g,r,e,src,raw);
 if(missile&&g.runeAura&&(r.tags??runeCatalog[n-1].tags).includes("投射物"))
  runeRepeat(g,r,e,src,raw*.4*runeAura(g,"投"),.15,true);
 if(!missile&&p.includes("環"))runeOrbit(g,r,e,src,raw*.3,2,3);
 if(missile&&(star||/[返裂彈穿環多]/.test(p)))
  runeMissile(g,r,e,src,n===45?raw*.4:raw,star,landed);
 runeCore(g,r,cast,e,src,raw,index,first,end,hit,h);
 return value;
}
// Resolve geometry in the player's frame. Never move the player to aim an echo.
function runePatternTargets(g,e,shape,origin){
 const p=g.player,dx=e.x-p.x,dy=e.y-p.y,dist=Math.hypot(dx,dy);
 const ux=dist?dx/dist:1,uy=dist?dy/dist:0;
 const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const a=(t)=>(t.x-e.x)*ux+(t.y-e.y)*uy;
 const b=(t)=>(t.y-e.y)*ux-(t.x-e.x)*uy;
 const at=(q,d=128)=>runeNear(g,q,d).filter(t=>t!==e);
 const closest=(q,x)=>x.sort((s,t)=>len(s,q)-len(t,q));
 if(shape==="護")return closest(p,at(p,64)).slice(0,3);
 if(shape==="鏈"){
  const path=[];
  for(let q=e;path.length<3;){
   q=closest(q,at(q,96).filter(t=>!path.includes(t)))[0];
   if(!q)break;
   path.push(q);
  }
  return path;
 }
 if(shape==="徑"||shape==="跡"){
  const start=shape==="徑"?p:origin,x=e.x-start.x,y=e.y-start.y,d=Math.hypot(x,y);
  if(d<1)return closest(e,at(e,48)).slice(0,3);
  return closest(start,at(e,Math.min(d+24,384)).filter(t=>{
   const u=t.x-start.x,v=t.y-start.y,k=(u*x+v*y)/d;
   return k>=0&&k<=d&&Math.abs(u*y-v*x)<=24*d;
  })).slice(0,3);
 }
 const list=closest(e,at(e));
 const sectors=(items,key)=>{
  const map=new Map();
  for(const t of items)if(!map.has(key(t)))map.set(key(t),t);
  return [...map.values()];
 };
 switch(shape){
 case "叉":return sectors(list.filter(t=>a(t)>=0&&Math.abs(b(t))>=a(t)*.4),t=>b(t)>=0);
 case "夾":return sectors(list.reverse().filter(t=>Math.abs(b(t))<=48),t=>a(t)>=0);
 case "十":return sectors(list.filter(t=>Math.min(Math.abs(a(t)),Math.abs(b(t)))<=24),
  t=>Math.abs(a(t))>=Math.abs(b(t))?a(t)>=0?0:1:b(t)>=0?2:3);
 case "三":return sectors(list,t=>Math.floor((Math.atan2(b(t),a(t))+Math.PI)*1.5/Math.PI)%3);
 case "穿":return list.filter(t=>a(t)>=0&&Math.abs(b(t))<=24).slice(0,3);
 case "橫":return list.filter(t=>Math.abs(a(t))<=24).sort((s,t)=>b(s)-b(t)).slice(0,4);
 case "扇":return list.filter(t=>a(t)>=0&&Math.abs(b(t))<=a(t)+16).slice(0,4);
 case "圈":return list.filter(t=>len(e,t)<=64).slice(0,4);
 case "環":return list.filter(t=>len(e,t)>=64).slice(0,4);
 case "群":{
  // Bound the density pass even in very large packs.
  let group=[];
  const pool=list.slice(0,16);
  for(const t of pool){
   const cluster=pool.filter(v=>len(t,v)<=64);
   if(cluster.length>group.length)group=cluster;
  }
  return group.slice(0,4);
 }
 case "弱":return list.sort((s,t)=>s.hp/s.maxHp-t.hp/t.maxHp).slice(0,2);
 case "遠":return list.reverse().slice(0,2);
 case "強":{
  const rank=t=>t.def?.boss?2:t.runeRank?1:0;
  return list.sort((s,t)=>rank(t)-rank(s)||t.maxHp-s.maxHp).slice(0,2);
 }
 default:throw Error("未知核心範圍 "+shape);
 }
}
function runePatternSides(g,r,e,src,raw,shape,impact,origin,lead){
 const targets=runePatternTargets(g,e,shape,origin);
 if(lead==="擺"&&r.count%2===0)targets.reverse();
 const other=(p,d)=>runeNear(g,p,d).filter(t=>t!==e&&!targets.includes(t));
 const strike=(t,f,delay=.01,back=false)=>runeRepeat(g,r,t,src,raw*f,delay,false,back);
 if(impact==="汲"&&r.soulFragment){
  const t=other(e,160)[0];
  if(t){strike(t,.3);r.soulFragment=false}
 }
 for(const [i,t] of targets.entries()){
  const delay=.01+i*(lead==="跳"?.06:.035);
  if(impact==="折"||impact==="奏"){
   strike(t,impact==="折"?.175:.2,delay);
   runeRepeat(g,r,t,src,raw*(impact==="折"?.175:.15),delay+.12,impact==="奏",impact==="折");
  }else runeRepeat(g,r,t,src,.35*raw,delay,impact==="逐");
  if(i===0&&impact==="引")for(const x of other(t,48).slice(0,2))strike(x,.2,.12);
  if(i===0&&impact==="震"){
   const center={x:t.x,y:t.y},inside=new Set(other(center,64));
   runeLater(g,r,.18,()=>{
    const x=other(center,64).find(v=>!inside.has(v));
    if(x)strike(x,.4);
   });
  }
  if(impact==="汲")r.soulFragment=true;
  if(impact==="裂"&&t.runeGuard?.until>g.time&&t.runeGuard.left>0)t.runeGuard.left--;
  if(impact==="釘"&&Number.isFinite(t.runeBlink)&&!(t.runePinUntil>g.time)){
   t.runeBlink=Math.max(g.time,t.runeBlink)+.25;t.runePinUntil=g.time+2;
  }
  if(survivorEnemyStatusImmune(t))continue;
  if(impact==="凝")t.upperFreezingUntil=Math.max(t.upperFreezingUntil??0,g.time+.6);
  if(impact==="絆"&&Number.isFinite(t.runeNext)&&!(t.runeBindUntil>g.time)){
   t.runeNext=Math.max(g.time,t.runeNext)+.35;t.runeBindUntil=g.time+2;
  }
  if(impact==="聚"||impact==="推"||impact==="牽"&&!i){
   const to=impact==="聚"?e:g.player,dx=to.x-t.x,dy=to.y-t.y;
   const k=Math.min(1,(impact==="牽"?32:16)/(Math.hypot(dx,dy)||1))*(impact==="推"?-1:1);
   const x=t.x+dx*k,y=t.y+dy*k;
   if(g.spawnable(x,y)&&(!g.walk?.lineClear||g.walk.lineClear(t.x,t.y,x,y))){t.x=x;t.y=y}
  }
  if(i===0&&"穿鏈徑叉三".includes(shape))runeFlightFx(g,e,t,false);
 }
}
// Only the owning core keeps its sequence. A new cast never inherits another
// slot's marks or targets. Field callbacks deduplicate the primary pulse.
function runePatternHit(pattern,g,r,c,e,src,raw,index,first,hit){
 if(pattern==="淵球"||pattern==="墓陣"||pattern[0]==="波"){
  if(c.lastPulse===index)return;
  c.lastPulse=index;
  if(pattern==="淵球"){if(index===4){hit(.7,.06);hit(.7,.15)}return}
  if(pattern==="墓陣"){if(index===2||index===5||index===8)hit(.8);return}
  if(index%3)return;
 }else if(!first)return;
 const [lead,shape,impact]=pattern;
 const same=r.sequenceTarget===e,now=g.time,p=g.player;
 const range=Math.hypot(p.x-e.x,p.y-e.y),origin=r.sequencePoint??p;
 const moved=r.stepPoint&&Math.hypot(r.stepPoint.x-p.x,r.stepPoint.y-p.y)>=32;
 r.sequenceTarget=e;r.sequencePoint={x:e.x,y:e.y};r.stepPoint={x:p.x,y:p.y};
 const companion=()=>runeStates(g).find(x=>x!==r&&x.last>now-2&&x.last>=now-c.elapsed);
 let sides=true;
 switch(lead){
 case "裂":hit(.35);hit(.35,.09);break;
 case "移":hit(.4);hit(moved?.45:.3,.1);break;
 case "咬":
  r.bites=same?Math.min(4,(r.bites??0)+1):0;
  hit(.35);if(same)hit(.35,.20-r.bites*.04);break;
 case "返":
  hit(.65,Math.min(.4,.06+range/800));runeFlightFx(g,e,p,true);break;
 case "凍":{
  const frozen=e.freezeUntil>now||e.upperFreezingUntil>now||same&&r.frostUntil>now;
  hit(frozen?.75:.35);r.frostUntil=frozen?0:now+3;break;
 }
 case "震":
  if(e.runeGuard?.until>now&&e.runeGuard.left>0)e.runeGuard.left--;
  hit(survivorEnemyStatusImmune(e)?.85:.5,.25);break;
 case "跳":for(let i=0;i<3;i++)hit(.2,.01+.06*i);break;
 case "拍":hit(r.count%3?.35:.8);break;
 case "蓄":hit(.25);if(r.count%3===0)for(let i=1;i<=3;i++)hit(.25,i*.06);break;
 case "魂":hit(.35);if(r.count%2===0)hit(.3,.16);break;
 case "獵":hit(.45);hit(.45,.12);break;
 case "波":hit(.4);break;
 case "唱":hit(.35);if(r.count>1)hit(companion()?.30:.15,.18);break;
 case "擺":hit(.4);hit(.3,.14);break;
 case "鎖":hit(same?.75:.3);break;
 case "射":if(range>64)hit(.75);else for(let i=0;i<3;i++)hit(.25,.01+.04*i);break;
 case "影":hit(.35,.12);hit(.35,.24);break;
 case "爆":{
  const point=r.sequencePoint;
  runeLater(g,r,.18,()=>{
   const escaped=Math.hypot(e.x-point.x,e.y-point.y)>64;
   hit(.6,escaped?.01:.27);
  });break;
 }
 case "星":r.sights=same?Math.min(3,r.sights+1):1;for(let i=0;i<r.sights;i++)hit(.25,.01+i*.08);break;
 case "夜":hit(.35);if(e.nightmareUntil>now||same&&r.dream){hit(.4,.14);r.dream=false}else r.dream=true;break;
 case "護":runeRepeat(g,r,e,src,raw*.7,.01,true,true);break;
 case "印":
  if(same&&r.sealUntil>=now){hit(.95);r.sealUntil=-1}
  else{r.sealUntil=now+8;sides=false}
  break;
 case "連":{
  const other=companion(),joined=other&&r.joinedAt!==other.last;
  hit(joined?.9:.3);if(joined)r.joinedAt=other.last;break;
 }
 case "火":hit(.45,.3);runeLater(g,r,.3,()=>runePatternSides(g,r,e,src,raw,shape,impact,origin,lead));return;
 case "聯":hit(.3);if(companion()){hit(.3,.06);hit(.3,.12)}break;
 case "耗":hit(.35);if(same||e.hp<e.maxHp*.5)hit(.35,.1);break;
 default:throw Error("未知核心效果 "+pattern);
 }
 if(sides)runePatternSides(g,r,e,src,raw,shape,impact,origin,lead);
}
function runeCore(g,r,c,e,src,raw,index,first,end,hit,h){
 const pattern=runeCatalog[r.id-1]?.pattern;
 if(pattern)return runePatternHit(pattern,g,r,c,e,src,raw,index,first,hit);
 const n=r.id,add=(count,points)=>runeCollect(r,count,points);
 const volley=(count,ratio,target=e)=>{for(let i=0;i<count;i++)runeRepeat(g,r,target,src,raw*ratio,.01+i*.04,true)};
 const fields=()=>Object.values(g.runeFields??{}).filter(f=>f.until>g.time&&Math.hypot(e.x-f.x,e.y-f.y)<=f.radius).slice(0,2);
 const summon=(f,life,max,interval)=>runeSummon(g,r,e,src,raw*f,life,max,interval);
 const active=key=>upperActive(g,key);
 const pop=(threshold,factor)=>{if(add(threshold))hit(factor)};
 switch(n){
 case 1:{
  const other=[...r.ids].find(x=>x!==src);
  if(other){
   const skill=survivorRenewal[other],rank=g.loadout.survivorAttackRanks[other];
   if(rank)runeLater(g,r,.05,()=>{if(runeLive(e))g.damageEnemy(e,Math.round(.7*upperBreath(g,rank)),{...h,runeEcho:true,survivorSecondary:true,src:other,element:skill.key==="RK_DRAGONBREATH"?"fire":"water"})});
  }
  break;
 }
 case 2:pop(active("DK_DRAGONIC_AURA")?2:3,.6);break;
 case 3:if(add(5))volley(2,1);break;
 case 4:if(end&&c.total>=5){
  const a=Math.atan2(e.y-g.player.y,e.x-g.player.x),origin={x:e.x+32*Math.cos(a),y:e.y+32*Math.sin(a)};
  for(const t of new Set([e,...runeNear(g,origin,96)]))if((t.x-origin.x)*Math.cos(a)+(t.y-origin.y)*Math.sin(a)<=0)volley(2,1,t);
 }break;
 case 6:if(add(6))volley(3,1,runeNear(g,e).find(t=>t.upperEffects?.DK_SERVANT_W_SIGN?.until>g.time)??e);break;
 case 9:if(first){
  const shields=r.shields??=[];
  const recall=()=>{
   const at=shields.indexOf(recall);if(at<0)return;
   shields.splice(at,1);runeRepeat(g,r,e,src,raw*.35,.01,false,true);runeReset(g,r,c,src);
  };
  if(shields.length===2)shields[0]();
  shields.push(recall);runeLater(g,r,.28,recall);
 }break;
 case 10:if(index%4===3)hit(1);break;
 case 16:if(index===1)volley(4,.2);break;
 case 19:if(add(14))volley(3,1);break;
 case 69:if(first){r.dagger=e;e.runeDagger=r}
  if(end&&r.dagger===e){if(add(2))hit(1);r.dagger=null}break;
 case 119:case 136:
  if(first&&r.stash)for(const v of r.stash)runeRepeat(g,r,e,src,v);
  if(end)r.stash=Array(n===136?3:active("SS_NOBORU")?2:1).fill(n===136?.15*raw:raw);
  break;
 case 11:case 12:case 37:case 49:
  if(first&&r.stash){runeRepeat(g,r,e,src,r.stash);r.stash=0}
  if(end){
   if(n===12)pop(3,1);
   else if(n===37)hit(e.upperSoundBlendUntil>g.time?.5:.3,.2);
   else r.stash=raw;
  }break;
 case 14:pop(2,.5);break;
 case 74:runeTrap(g,r,e,src,raw*.4,{x:e.x,y:e.y},true);break;
 case 15:case 120:
  if(first&&r.mine){r.mine.used=true;runeRepeat(g,r,e,src,r.mine.value);r.mine=null}
  if(end){
   const mine=r.mine={value:raw*(n===15?.35:.4)};
   runeLater(g,r,1,()=>{if(!mine.used){runeRepeat(g,r,e,src,mine.value,.01,true);if(r.mine===mine)r.mine=null}});
  }break;
 case 17:pop(3,.7);break;
 case 18:case 30:case 76:
  if(r.pit&&g.time<r.pit.until){
   const overlap=Math.hypot(e.x-r.pit.x,e.y-r.pit.y)<=(c.radius||96);
   const old=n===30?r.pit.target:n===76?runeNear(g,r.pit,c.radius||96)[0]:e;
   runeRepeat(g,r,overlap?e:old??e,src,raw*(n===76?.5:overlap?.4:.2),.01,true);
  }
  r.pit={x:e.x,y:e.y,target:e,until:n===18?g.time+3:Infinity};break;
 case 20:hit(.3);break;
 case 21:for(let i=1;i<=6;i++)hit(.12,i*.1);break;
 case 22:{
  const activeFields=fields();
  if(activeFields.length)volley(activeFields.length,.2);
  else if(index===6)hit(1);
  break;
 }
 case 23:if(c.eruption||index%5===4){hit(2);c.eruption=false}break;
 case 87:case 109:if(r.crystal)runeRepeat(g,r,e,src,r.crystal);r.crystal=raw*(n===109?.5:.4);break;
 case 27:if(add(2)){
  hit(.5);const a=fields();if(a.length===2)for(const f of a)runeRepeat(g,r,e,src,f.raw);
 }break;
 case 29:if(upperStacks(g,"bolt")>=3){hit(.35,.08);hit(.35,.16)}break;
 case 32:case 51:{
  const race=survivorOriginalMonster(e)?.Race;
  pop(n===32?["Brute","Fish"].includes(race)?3:4:["Demon","Undead"].includes(race)?2:3,n===32?1:.8);break;
 }
 case 33:if(add(2))summon(.4,3,2);break;
 case 34:for(let i=0;i<3;i++){
  const a=i*2*Math.PI/3;
  runeTrap(g,r,e,src,raw*.25,{x:e.x+40*Math.cos(a),y:e.y+40*Math.sin(a)},true);
 }break;
 case 36:if((c.fieldPulse??index)%2===1){
  const a=Math.atan2(e.y-c.center.y,e.x-c.center.x),d=Math.min(32,Math.hypot(e.x-c.center.x,e.y-c.center.y));
  runeTrap(g,r,e,src,raw*.5,{x:c.center.x+d*Math.cos(a),y:c.center.y+d*Math.sin(a)},false);
 }break;
 case 38:if(end&&add(3))volley(8,.2);break;
 case 39:if(add(3))summon(.25,4,2);break;
 case 40:pop(3,g.stats.ext.upper?.mystic?1:.5);break;
 case 41:if(index%4===3)volley(2,1);break;
 case 42:if(add(16))volley(4,1);break;
 case 43:if(end)for(let i=0;i<2;i++)runeOrbit(g,r,e,src,raw*.2,2,2,"petals");break;
 case 44:if(end&&add(3))summon(1,3,2);break;
 case 45:{
  const angle=Math.atan2(e.y-g.player.y,e.x-g.player.x);
  runeTrace(g,r,src,raw*.4,[g.player,{x:e.x+96*Math.cos(angle),y:e.y+96*Math.sin(angle)}],e);break;
 }
 case 46:if(add(2))summon(.25,3,2);break;
 case 47:if(index%4===3)hit(.4);break;
 case 48:if(end)for(let i=0;i<4;i++)runeOrbit(g,r,e,src,raw*.5,1,4,"arrows");break;
 case 50:if(index)hit(.5);if(end)hit(.5,.2);break;
 case 54:if(end&&add(3,e.judgementBrandUntil>g.time?2:1))volley(3,.5);break;
 case 55:pop(g.massiveFlameUntil>g.time?2:3,1);break;
 case 56:if(e.upperOil?.until>g.time)hit(.4);else if(r.count>1)hit(.25);break;
 case 57:hit(.15*Math.max(1,Math.min(3,Math.floor(Math.min(Number.isFinite(c.elapsed)?c.elapsed:0,c.weapon?.cdTotal??Infinity)))));break;
 case 58:for(let i=1;i<=9;i++)hit(.08,i*.04);break;
 case 60:if(g.hp>=g.stats.maxHp)pop(3,.5);else r.stack=0;break;
 case 68:if(first&&r.afterimage){runeRepeat(g,r,e,src,r.afterimage);r.afterimage=0}
  if(end&&c.total>=3)r.afterimage=raw;break;
 case 61:case 95:if(end)hit(1);break;
 case 62:if(add(5)){hit(1,.12);hit(1,.36)}break;
 case 63:if(r.count%7===0)hit(1);break;
 case 64:if(end&&c.total===5)hit(1.5);break;
 case 65:if(survivorEnemyStatusImmune(e))pop(3,1);else if(e.newPoison&&e.newPoison===g.loadout?.survivorConsumables?.poison)hit(.5);break;
 case 71:if(end&&r.count>1)hit(c.total>=3?.5:1);break;
 case 72:if(first)c.flame=e;
  if(c.flame===e)c.flames=(c.flames??0)+1;
  if(index===4&&c.flames===5)summon(1,4,3);break;
 case 75:if(add(4))summon(.2,4,2,.5);break;
 case 77:if(first&&r.count>1)hit(.5);break;
 case 78:if(end)summon(1,3,2);break;
 case 79:pop(2,g.stats.ext.upper?.abrWarrior?1:.5);break;
 case 80:if(survivorEnemyStatusImmune(e))pop(3,1);else if(e.stunUntil>g.time)hit(.5);break;
 case 81:if(add(6))volley(2,1);break;
 case 82:if(add(3))runeTrace(g,r,src,raw*.8,[g.player,e],e);break;
 case 83:if(first){if(r.sample&&r.sample!==src||add(3)){c.react=true;r.sample=null;r.stack=0}else r.sample=src}
  if(c.react)hit(.8);break;
 case 84:for(let i=1;i<=3;i++)runeLater(g,r,i*.3,()=>{
   const targets=runeNear(g,e).slice(0,2);for(const t of targets)runeRepeat(g,r,t,src,raw*.15);
  });break;
 case 85:if(add(5))summon(1,3,2);break;
 case 86:if(first)c.dust=add(3,active("BO_RESEARCHREPORT")?2:1);if(c.dust)hit(1);break;
 case 88:hit(.25);runeRepeat(g,r,e,src,raw*.25,.28,false,true);break;
 case 89:case 130:{
  const other=runeNear(g,e).filter(t=>t!==e).slice(0,2);
  const f=n===89?.15:.25;hit(f);
  if(other.length)runeRepeat(g,r,other[0],src,raw*f);else if(n===130)hit(f);
  break;
 }
 case 90:if(e.runeHole){runeRepeat(g,r,e,src,e.runeHole);e.runeHole=0}
  if(h.survivorCritical||add(3)){e.runeHole=raw*.4;r.stack=0}break;
 case 92:if(end&&add(3))summon(1,3,2,.5);break;
 case 93:{
  const origin={x:e.x,y:e.y};
  for(const delay of [.12,.36])runeLater(g,r,delay,()=>{
   if(runeLive(e)&&Math.hypot(e.x-origin.x,e.y-origin.y)<=48+(e.def.radius??0))hit(.2);
  });break;
 }
 case 96:if(r.sonic){
  const third=Math.floor(raw/3);hit(third/raw);hit(third/raw,.05);hit((raw-2*third)/raw,.09);
 }r.sonic=add(3);break;
 case 97:{const other=runeNear(g,e).find(x=>x!==e);runeRepeat(g,r,other||e,src,raw*(other?.6:.35));break}
 case 98:hit(.3,.24);break;
 case 99:if(index>0&&index%5===0)hit(1);break;
 case 100:if(index%6===4||index%6===5)hit(.5);break;
 case 101:{
  const notes=r.notes??=[];
  if(add(3)){for(const v of notes)runeRepeat(g,r,e,src,v*.3);r.notes=[]}
  else notes.push(raw);
  break;
 }
 case 103:if(end)pop(upperStacks(g,"sunPhase")===3||active("SKE_ENCHANTING_SKY")?2:3,.7);break;
 case 104:pop(2,survivorFusionActive(g)?1:.5);break;
 case 105:pop(3,.8);break;
 case 106:if(add(7))volley(3,1);break;
 case 107:if(upperStacks(g,"SKE_SEVENTH_KICK"))summon(.05,10,7);else r.units=[];break;
 case 108:if(survivorEnemyStatusImmune(e))pop(3,1);else e.survivorAnkleUntil=g.time+.3;break;
 case 110:if(add(e.upperEffects?.SP_SOULCURSE?.until>g.time?1:2))summon(.2,4,2);break;
 case 111:if(add(3))summon(.25,4,2);break;
 case 112:if(end)hit(upperStacks(g,"directionsCircle")?1.5:1);break;
 case 113:if(g.stats.ext.upper?.spiritEarth||add(2))summon(.25,3,2);break;
 case 117:if(add(2))summon(.3,3,2);break;
 case 118:if(r.lastCannon!==src){r.oldCannon=r.cannon;r.lastCannon=src}
  r.cannon=raw;if(r.count%3===0)runeRepeat(g,r,e,src,(r.oldCannon||raw)*.5);break;
 case 121:summon(.2,3,3);if(active("KG_KAGEMUSYA"))summon(.2,3,3);break;
 case 122:if((index+1)%4===0)(c.bends??=[]).push({x:e.x,y:e.y});
  if(end)runeTrace(g,r,src,raw,[g.player,...(c.bends??[]),e],e);
  break;
 case 124:if(add(3))for(let i=0;i<3;i++)summon(.2,2,3);break;
 case 125:pop(2,.45);break;
 case 126:if(add(2))summon(.25,4,1);break;
 case 127:hit(.35,.4);break;
 case 128:hit(active("KG_KYOMU")?.7:.4);break;
 case 129:if(add(5))summon(1,3,3);break;
 case 132:if(!first&&add(3))summon(.5,4,2);break;
 case 133:if(r.cats){hit(.5*r.cats);r.cats=0}break;
 case 134:if(end)pop(drMadness(g)>=3?1:2,1);break;
 case 135:summon(.2,3,2);break;
 case 138:if(add(2))summon(.25,3,2);break;
 case 139:if(c.total===2&&end)r.wire={target:e,x:e.x,y:e.y};break;
 case 140:hit(survivorEnemyStatusImmune(e)?.6:.3,1);break;
 }
}

function runeRoll(g,id,chance,random=ge){
 const success=random()<chance,r=g.runes&&runeBy(g,id);
 if(r?.id!==id||!r.p.includes("穩"))return success;
 r.misses=success?0:(r.misses??0)+1;
 if(r.misses<5)return success;
 r.misses=0;
 return random()<chance;
}
function runeHeal(g,id,value){
 const before=g.hp;
 g.healPlayer(value);
 const r=g.runes&&runeBy(g,id);
 if(r?.id!==id||g.hp<=before)return;
 runeProtection(g,r,Math.max(0,value-(g.hp-before)));
 if(id!==114&&!r.heal&&runeCollect(r,3))r.heal=Math.floor(value/2);
}
function runeProtection(g,r,spare){
 if(typeof survivorSkillCue==="function")survivorSkillCue(g,g.player,r.id===13?"shield":"heal",r.id===13?"Water":"Leaf","protection");
 if(r.p.includes("泉")&&!(r.spring>g.time)){r.spring=g.time+1;g.healPlayer(Math.floor(g.stats.maxHp*.02))}
 if(r.p.includes("護")&&((r.aids=(r.aids??0)+1)%3===0))r.retaliate=true;
 if(r.p.includes("備"))r.reserve=Math.min(g.stats.maxHp*.1,(r.reserve??0)+spare*.25);
 if(r.p.includes("援"))r.cover=g.time+5;
 if(r.p.includes("守"))r.guard=true;
 if(r.p.includes("淨")){
  const key=["curse","slow","freeze","stone"].find(k=>g.survivorPlayerStatuses?.[k]>g.time);
  if(key)g.survivorPlayerStatuses[key]=0;
 }
}
function runeShadowStep(g,r){
 if(!r.p.includes("步")||r.stepped||r.stepCheck>g.time)return;
 r.stepCheck=g.time+.1;
 if(!runeNear(g,g.player,96).length)r.stepped=true;
}
function runeTick(g){
 if(g.hp<=0)return;
 for(const r of runeStates(g)){
 if(r.id===60)runeLoss(g,survivorSkillMaxHp(g.stats)-survivorSkillCurrentHp(g));
 runeShadowStep(g,r);
 if(r.links){for(const child of r.links)runeShadowStep(g,child)}
 else if(r.link)runeShadowStep(g,r.link);
 if(r.heal&&g.hp<g.stats.maxHp*(r.id===131?.7:.5)){g.healPlayer(r.heal);r.heal=0}
 if(r.reserve>=1&&g.hp<g.stats.maxHp*.4){g.healPlayer(Math.floor(r.reserve));r.reserve=0}
 }
}
function runeKill(g,e,direct=true){
 if(e.runeDagger?.dagger===e){e.runeDagger.dagger=null;e.runeDagger.stack=1}
 if(e.runeLife>g.time&&g.hp>0){delete e.runeLife;g.healPlayer(Math.ceil(g.stats.maxHp*.01))}
 const states=runeStates(g),r=runeBy(g,66);
 for(const mark of e.runeMarks?.values()??[])if(direct&&states.includes(mark.r)&&mark.until>g.time)runeReset(g,mark.r,mark.cast,mark.src);
 if(r&&e.upperCrow?.until>g.time&&!e.upperCrow.moved){
  const wound=e.upperCrow;
  runeLater(g,r,.01,()=>{
   const t=g.priorityEnemies(1,384)[0];
   if(t&&t!==e&&!(t.upperCrow?.until>g.time))t.upperCrow={...wound,moved:true};
  });
 }
}
