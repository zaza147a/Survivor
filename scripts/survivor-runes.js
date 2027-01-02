// Custom 285 only. The wallet stores ids, never caller-supplied coefficients.
runeSupports.伏=["伏雷陣","燎原地帶或石閘搭配追蹤索雷，開啟職業連段後主陷阱直接命中疊至 12 層，滿層 ×11.5。","同一目標，間隔逾 2 秒重置。"];
runeSupports.撕=["撕裂連爪","狼王雙牙搭配齧合，開啟職業連段後狼王之爪直接命中疊至 12 層，滿層 ×22.4。","同一目標，間隔逾 2 秒重置。"];
runeSupports.鏡=["鏡影陣","逆流影刃搭配閃光拔刀，開啟職業連段後暗影激流每 5 段直接命中凝成一影，記下詭影閃光首擊。每 4 幀（60 FPS）合擊一次，持續 28 秒，至多 38 影。","限同一目標，換敵或中斷逾 5 秒清空，超出射程或視線受阻時不補發。合擊不觸發裝備或符文追擊。"];
for(const row of runeCatalog){
 if(row.id===36||row.id===243)row.allow+="伏";
 if(row.id===134)row.allow+="撕";
 if(row.id===200)row.allow+="鏡";
}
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
 // Previously enabled combos used the original rotation. Never override an explicit opt-out.
 const guided=v?.guided===true||(v?.guided===undefined&&v?.style===true&&v?.resonance===true);
 const plan={guided,style:v?.style===true,resonance:v?.resonance===true,holes:{},threshold:Number.isInteger(v?.threshold)&&v.threshold>=0&&v.threshold<=99?v.threshold:3};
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
function runeSnapshot({one,two,defense,aura,threshold,resonance,style,guided}){
 return {one,two,defense,aura,threshold,resonance,style,guided};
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
 if(!r?.second||r.mode!==gauntletMode(g))return;
 const guided=r.guided&&r.styleOn&&moveStyle(g);
 if(guided){
  // An unoccupied pair of array positions takes priority over a normal raid.
  if(guided==="113,155"&&r.id===113){
   const now=Math.round(g.time*60);
   let need=0;
   for(const e of g.enemies){
    if(!runeLive(e)||e.hiddenUntil>g.time||Math.hypot(e.x-g.player.x,e.y-g.player.y)>288||!g.survivorCanHit(e))continue;
    const node=r.styleCache?.get(e)?.field24;
    if(node?.stamp!=null&&now-node.stamp<30)continue;
    if(++need===2)return {first:new Set(["ro_soa_talisman_of_four_bearing_god"]),fallback:new Set()};
   }
  }
  // A wind eye needs two exposed enemies. Return to ice while they are whirling.
  if(guided==="16,216"&&r.id===16){
   let exposed=0;
   const now=Math.round(g.time*60);
   for(const o of g.enemies){
    if(!runeLive(o)||o.hiddenUntil>g.time||Math.hypot(o.x-g.player.x,o.y-g.player.y)>448||!g.survivorCanHit(o))continue;
    const seal=r.styleCache?.get(o),eye=seal?.field24;
    if(!adjacent24(g,o,"16,216"))continue;
    if(seal?.key==="16,216"&&seal.other===r.second&&eye?.wind!=null&&now-eye.wind<22&&seal.bank>=(eye.ready??0))continue;
    if(++exposed===2)return {first:r.second.ids,fallback:r.ids};
   }
  }
 }
 // Manual ordering wins. Mirror targeting still needs a scan with priority off.
 const mirror=shadowStyle(g);
 const manual=!guided&&r.styleOn&&Object.values(g.loadout?.survivorCastRules??{}).some(rule=>rule?.priority>0);
 const auto=r.threshold&&!manual;
 if(guided&&!r.threshold)return;
 if(!auto){
  delete r.huntReach;
  delete r.prefer;
  if(!mirror)return;
 }
 if(!(r.inspectAt>g.time)||auto&&!r.prefer){
  r.inspectAt=g.time+.15;
  const visible=g.priorityEnemies(mirror&&!guided?Math.max(2,r.threshold||0):r.threshold,480).filter(runeLive),count=visible.length;
  if(mirror){
   r.singleShadow=count===1;
   // Reuse the priority scan; never attack a hidden or obstructed target.
   const e=visible[0];
   if(!r.singleShadow||!g.survivorCanHit(e)||e.hiddenUntil>g.time)r.shadowFocus=null;
   else if(r.shadowFocus!==e){
    r.shadowFocus=e;
   }
  }
  if(!auto)return;
  r.prefer=guided==="197,200"&&fourMode(g,runeBy(g,200))===18?runeBy(g,200):count<r.threshold?r.second:r;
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
 if(!auto)return;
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
 const {one,two,defense,threshold,aura,resonance,style,guided}=runeJobPlan(v,c);
 if(aura)runeAuraAttach(g,aura,mode);
 if(runeDefenseValid(defense))g.runeDefense={mode,core:defense.core,p:defense.pair,shield:0,triggers:0,next:g.time+1,debt:new Map()};
 const a=runeRow(c,one),b=runeRow(c,two);
 for(const entry of [one,runeOverlap(a,b)?null:two]){
  const state=runeBuild(g,c,entry,mode);
  if(state){
   // Permanent buffs can be applied by the constructor before route attachment.
   if(state.id===13&&g.upperBarrier>0)state.shield=g.upperBarrier;
   if(g.runes){g.runes.second=state;g.runes.threshold=threshold;g.runePreferred=()=>runePreferred(g)}
   else {g.runes=state;if(resonance)state.resonanceEnabled=true;if(style&&resonance){state.styleOn=true;if(guided)state.guided=true}}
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
 const resonanceCheck=document.createElement("input"),resonanceLabel=document.createElement("label");
 resonanceCheck.type="checkbox";resonanceCheck.checked=plan.resonance===true;
 resonanceLabel.append(resonanceCheck," 啟用核心共鳴（僅指定自創區核心組合生效，記錄直接攻擊，週期性釋放殘響）");
 box.append(resonanceLabel);
 const styleCheck=document.createElement("input"),styleLabel=document.createElement("label");
 styleCheck.type="checkbox";styleCheck.checked=plan.style===true;
 styleLabel.append(styleCheck," 職業連段（需啟用核心共鳴，可搭配血量輔助與生命保留光環。指定技能部分傷害留到收招。手動出招順位優先於目標數門檻，推薦調度除外）");box.append(styleLabel);
 const guidedCheck=document.createElement("input"),guidedLabel=document.createElement("label");
 guidedCheck.type="checkbox";guidedCheck.checked=plan.guided===true;
 guidedLabel.append(guidedCheck," 使用職業連段推薦調度（需開啟連段，沿用原本追擊距離與核心優先順序，可能蓋過手動順位、目標數門檻與智慧站位）");box.append(guidedLabel);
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
  const v={guided:guidedCheck.checked,style:styleCheck.checked,resonance:resonanceCheck.checked,holes:plan.holes,aura:readAura(),threshold:Number(input.value),...Object.fromEntries(picks.map(read=>read()))};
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
function independentStyle(g){return !!(g?.runes?.styleOn&&g.runes.resonanceEnabled&&liftCustom(g))}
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
// Prefer the enemy-facing exit only when a telegraph leaves time for the crossing.
function bladeStep(g,mode,legacy){
 if((mode!=="smart"&&mode!=="hunt")||g.coop||g.replayMoves||!shadowStyle(g))return legacy;
 const r=g.runes,p=g.player;
 if(r.shadowFocus&&!runeLive(r.shadowFocus)){
  r.inspectAt=0;runePreferred(g);
 }
 const e=r.shadowFocus;
 if(!e||!r.singleShadow||!runeLive(e)||!g.survivorCanHit(e)||e.hiddenUntil>g.time)return legacy;
 if(r.bladeTarget!==e){
  r.bladeRelay=!!r.bladeTarget&&!runeLive(r.bladeTarget);
  r.bladeTarget=e;r.bladeAt=g.time;
 }
 const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy);
 if(d<1||d>480||!g.survivorBossWarnings?.size)return legacy;
 if(g.walk?.lineClear&&!g.walk.lineClear(p.x,p.y,e.x,e.y))return legacy;
 const warnings=[...g.survivorBossWarnings].filter(z=>!z.cancelled&&runeLive(z.enemy));
 if(warnings.length!==1)return legacy;
 const z=warnings[0];
 if(g.time-r.bladeAt>3.1||z.enemy!==e||z.kind!=="line"||!z.box||!(z.until>g.time)||z.until-r.bladeAt<1.6)return legacy;
 const a=z.ang+0.3,R=r.bladeRelay?55:82;
 const tx=e.x+Math.cos(a)*R,ty=e.y+Math.sin(a)*R;
 if(!soloWarningClear(g,tx,ty)||g.walk?.lineClear&&!g.walk.lineClear(p.x,p.y,tx,ty))return legacy;
 const l=Math.hypot(tx-p.x,ty-p.y);
 if(l<=2)return soloWarningClear(g,p.x,p.y)?{x:0,y:0}:legacy;
 if(l>(z.until-g.time-.12)*150||soloWarningClear(g,p.x,p.y)&&!soloWarningClear(g,p.x+(tx-p.x)*.5,p.y+(ty-p.y)*.5))return legacy;
 if(!r.bladeRelay&&g.time-r.bladeAt<1&&!r.firstEntry)r.firstEntry=e;
 return {x:(tx-p.x)/l,y:(ty-p.y)/l};
}
function shadowDummy(g){
 return gauntletMode(g)==="customDummy"&&!g.coop&&!g.replayMoves&&(shadowPursuit(g)||trapHunt(g))&&["smart","hunt"].includes(survivorUi?.preferences?.mode);
}
function trapHunt(g){
 if(!independentStyle(g))return false;
 const a=runeStates(g);
 return a.length===2&&a[0].mode===a[1].mode&&a.some(r=>r.id===244)&&a.some(r=>r.id===36||r.id===243)&&g.weapons?.some(w=>w.id==="ro_wh_solidtrap"||w.id==="ro_wh_flametrap");
}
function shadowPursuit(g){
 if(!independentStyle(g)||!runeStates(g).some(r=>[117,119,183,124,193,197,200].includes(r.id)))return false;
 return !!g.weapons?.some(w=>w.id==="ro_ss_kagegekiryu");
}
function liftCustom(g){const mode=gauntletMode(g);return !!mode&&g.runes?.mode===mode}
const roundTwoMap={"69,252": 1.6, "254,258": 1.6, "257,259": 1.6, "252,259": 1.6, "69,258": 1.6, "257,258": 1.6, "252,258": 1.6, "69,257": 1.6, "254,257": 1.6, "69,254": 1.6, "252,254": 1.6, "258,259": 1.6, "69,259": 1.6, "254,259": 1.6, "104,107": 1.6, "107,268": 1.6, "104,266": 1.6, "104,268": 1.6, "4,229": 1.5, "3,232": 1.5, "3,6": 1.5, "124,197": 2, "124,200": 2, "193,197": 2, "124,193": 2, "197,200": 2, "193,200": 2, "117,119": 2, "117,183": 2, "119,183": 2, "201": 2, "141,143": 1.8, "134,135": 1.8, "134,141": 1.8, "134,143": 1.8, "135,141": 1.8, "135,143": 1.8, "96,99": 2, "206,213": 2.5, "207,213": 2.5, "213,214": 2, "54,213": 2, "54,214": 2, "76,165": 1.8, "165,168": 1.8, "76,168": 1.8};
function roundTwoFactor(g){
 const a=g.runes,b=a?.second;
 if(!a||!liftCustom(g))return 1;
 const key=b?Math.min(a.id,b.id)+","+Math.max(a.id,b.id):String(a.id);
 return roundTwoMap[key]??1;
}
const roundThreeMap={"201": 1.15, "96,99": 1.85, "206,213": 2.1, "207,213": 2.1, "141,143": 1.55, "134,135": 1.55, "134,141": 1.55, "134,143": 1.55, "135,141": 1.55, "135,143": 1.55, "54,213": 1.4, "54,214": 1.4, "213,214": 1.4};
function roundThreeFactor(g){
 if(!liftCustom(g))return 1;
 const a=g.runes,b=a.second;
 const key=b?Math.min(a.id,b.id)+","+Math.max(a.id,b.id):String(a.id);
 return roundThreeMap[key]??1;
}
function liftRate(g,r,h){return independentStyle(g)&&h.src!==g.basicAttack?(liftMap[r.id]??1)*roundTwoFactor(g)*roundThreeFactor(g):1}
function liftDistance(g,n,scale){return n===29&&independentStyle(g)?1+(scale-1)*(1.6-1):scale}
function liftArrow(g){return independentStyle(g) ? .175 : .35}
function liftBlocked(g,source){return !!(source.runeLink||source.fourClone||source.resonancePulse)&&liftCustom(g)}
const liftMap={"72": 1.5, "253": 1.5, "70": 1.15, "71": 1.15, "252": 1.15, "256": 1.15, "257": 1.15, "255": 1.5, "69": 2, "254": 2, "258": 2, "259": 2, "15": 1.3, "21": 1.3, "221": 1.3, "16": 1.3, "216": 1.3, "219": 1.3, "19": 1.3, "20": 1.3, "215": 1.3, "218": 1.3, "103": 1.5, "107": 1.5, "263": 1.5, "266": 1.5, "267": 1.5, "104": 1.75, "268": 1.75, "261": 2, "264": 2, "171": 2, "89": 1.5, "90": 1.5, "174": 1.5, "2": 1.75, "232": 1.75, "233": 1.75, "4": 1.75, "6": 1.75, "229": 2, "3": 2, "125": 1.5, "126": 1.5, "124": 2, "193": 2, "197": 2, "200": 2, "123": 1.3, "196": 1.3, "198": 1.3, "326": 1.3, "118": 1.5, "190": 1.5, "117": 2, "119": 2, "183": 2, "116": 1.3, "185": 1.3, "188": 1.3, "323": 1.3, "45": 1.75, "176": 1.75, "130": 1.5, "158": 1.5, "160": 1.5, "286": 1.5, "129": 1.75, "156": 1.75, "157": 1.75, "159": 1.75, "289": 1.75, "11": 1.75, "237": 1.75, "9": 2, "10": 1.3, "14": 1.3, "236": 1.3, "239": 1.3, "24": 1.5, "27": 1.5, "164": 1.5, "23": 1.5, "25": 1.5, "162": 1.5, "163": 1.5, "201": 2, "49": 1.15, "50": 1.15, "205": 1.15, "39": 1.75, "40": 1.75, "161": 1.75, "293": 1.75, "138": 1.75, "145": 1.75, "146": 1.75, "147": 1.75, "140": 1.75, "150": 1.75, "151": 1.75, "152": 1.75, "134": 2, "135": 2, "141": 2, "143": 2, "136": 1.75, "137": 1.75, "274": 1.75, "139": 1.75, "148": 1.75, "149": 1.75, "281": 1.75, "96": 2, "99": 1.5, "100": 1.5, "177": 1.5, "179": 1.5, "111": 1.3, "112": 1.3, "113": 1.5, "155": 1.3, "208": 2, "209": 2, "212": 2, "213": 2, "206": 1.75, "207": 1.75, "54": 1.75, "55": 1.75, "56": 1.75, "214": 2, "76": 2, "165": 1.75, "168": 2, "81": 1.75, "166": 1.75, "83": 1.75, "85": 1.75, "86": 1.75, "226": 1.75, "228": 1.75, "227": 1.75};
function fourMode(g,r){
 if(!independentStyle(g))return 0;
 const slots=runeStates(g);
 if(slots.length!==2||!slots.includes(r)||slots[1].mode!==slots[0].mode)return 0;
 const other=slots[0]===r?slots[1]:slots[0];
 if(r.id===200&&other.id===197&&r.p.includes("鏡"))return 18;
 if(r.id===134&&other.id===143&&r.p.includes("撕"))return 40;
 if((r.id===36||r.id===243)&&other.id===244&&r.p.includes("伏"))return 68;
 return 0;
}
function fourCombo(g,e,h){
 if(!e||h.runeLink||h.survivorEquipmentProc||h.survivorFireExtra)return 1;
 const r=runeStates(g).find(x=>x.ids.has(h.src));
 if(!r)return 1;
 const mode=fourMode(g,r);
 if(!((mode===40&&h.src==="ro_at_alpha_claw")||(mode===68&&["ro_wh_solidtrap","ro_wh_flametrap"].includes(h.src))))return 1;
 const cache=r.fourTargets??=new WeakMap();
 let state=cache.get(e);
 if(!state||g.time-state.at>2){state={at:g.time,n:0};cache.set(e,state)}
 if(!h.runeEcho&&!h.survivorSecondary&&!h.final){state.at=g.time;state.n=Math.min(12,state.n+1)}
 return 1+state.n/12*((mode===40?22.4:11.5)-1);
}
// Only a live mirror pair enters this path. Avoid building slot arrays and sorting IDs per pulse.
function shadowPair(g){
 const a=g.runes,b=a?.second;
 if(!b||a.mode!==b.mode||!independentStyle(g))return;
 const r=a.id===200&&b.id===197?a:b.id===200&&a.id===197?b:null;
 if(r?.p?.includes("鏡"))return r;
}
function shadowStyle(g){
 const a=g.runes,b=a?.second;
 return !!(a?.styleOn&&a.resonanceEnabled&&b&&shadowPair(g));
}
function mirrorActive(g,r,a){
 return r.mirror===a&&shadowPair(g)===r&&a.owner===(g.runes===r?r.second:g.runes)&&!g.player.dead&&g.state!=="over"&&runeLive(a.e)&&g.time-a.last<=5;
}
function mirrorReady(g,a){
 const {e,tool}=a;
 if(e.hiddenUntil>g.time||!g.survivorCanHit(e))return false;
 const range=tool.reach(g),single=g.runes?.singleShadow&&shadowStyle(g);
 const near=a.relay&&single&&Math.hypot(e.x-a.originX,e.y-a.originY)<=range;
 return Math.hypot(g.player.x-e.x,g.player.y-e.y)<=range+(near?100:0)+(single?4:0)&&(!g.walk?.lineClear||g.walk.lineClear(g.player.x,g.player.y,e.x,e.y));
}
function mirrorRingEvict(a){
 const q=a.queue;
 a.sum-=q.values[q.front];q.front=(q.front+1)%a.capacity;q.length--;
}
function mirrorRingAppend(a,v,expiry){
 if(Array.isArray(a.queue))a.queue={values:new Float64Array(a.capacity),expires:new Float64Array(a.capacity),front:0,length:0};
 const q=a.queue;
 if(q.length===a.capacity)mirrorRingEvict(a);
 const pos=(q.front+q.length)%a.capacity;
 q.values[pos]=v;q.expires[pos]=expiry;q.length++;a.sum+=v;
}
function mirrorStore(g,e,h,amount){
 const a=h.mirrorSeed;
 if(!a||e!==a.e||!(amount>0)||!Number.isFinite(amount)||h.runeEcho||h.runeLink||h.survivorEquipmentProc||h.survivorSecondary||h.src!=="ro_ss_kagegissen")return;
 const r=runeBy(g,200);
 if(!r||!mirrorActive(g,r,a))return;

 mirrorRingAppend(a,amount,g.time+a.life);
 if(!a.running){
  a.running=true;a.next=g.time+a.period;
  const focused=!a.started&&g.runes?.shadowFocus===e&&shadowStyle(g);
  a.started=true;
  if(focused&&mirrorReady(g,a))mirrorPulse(g,r,a);
  else runeLater(g,r,a.period,()=>mirrorPulse(g,r,a));
 }
}
function mirrorPulse(g,r,a){
 if(!mirrorActive(g,r,a)){
  if(r.mirror===a){
   if(!runeLive(a.e)&&shadowStyle(g)&&g.time-a.last<=5)
    r.retiredSeal={owner:a.owner,tool:a.tool,last:a.last};
   r.mirror=null;
  }
  return;
 }
 while(a.queue.length&&a.queue.expires[a.queue.front]<=g.time+1e-8)mirrorRingEvict(a);
 if(!a.queue.length){a.sum=0;a.running=false;return}
 // Footwork records only recent blade reach, never damage or target credits.
 const owner=g.runes,near18=mirrorReady(g,a);
 const seal18=owner?.styleCache?.get(a.e);
 // An opening afterimage can complete its stroke at its anchor during a brief retreat.
 // No fresh cast or new mirror may be created from this exception.
 if(near18&&seal18?.key==="197,200"&&(!seal18.round||seal18.lateReturn18&&seal18.round<4)&&!a.relay){
  a.anchor18={x:a.e.x,y:a.e.y,at:g.time};
 }
 const pin18=a.anchor18;
 const recall18=pin18&&g.time-pin18.at<=2.8&&a.waiting?.length>=6&&!near18&&owner?.singleShadow&&!a.relay&&owner.firstEntry===a.e&&
   seal18?.key==="197,200"&&(!seal18.round||seal18.lateReturn18&&seal18.round<4)&&seal18.first28!=null&&
   g.time*60-seal18.first28>=5*107&&owner.shadowFocus===a.e&&shadowStyle(g)&&
   a.returning?.until>=g.time&&g.survivorCanHit(a.e)&&!(a.e.hiddenUntil>g.time)&&
   Math.hypot(a.e.x-pin18.x,a.e.y-pin18.y)<=a.tool.reach(g)&&
   Math.hypot(g.player.x-a.e.x,g.player.y-a.e.y)<=a.tool.reach(g)+110&&
   (!g.walk?.lineClear||g.walk.lineClear(g.player.x,g.player.y,a.e.x,a.e.y));
 const ready=near18||recall18;
 const close=ready&&owner?.singleShadow&&Math.hypot(g.player.x-a.e.x,g.player.y-a.e.y)<=a.tool.reach(g)+4;
 if(owner?.singleShadow&&shadowStyle(g)){
  const elapsed=Math.max(0,g.time-(owner.lastMirrorStep??g.time));
  owner.lastMirrorStep=g.time;
  owner.footing=(owner.footing??.5)*Math.exp(-elapsed/6)+(close?1-Math.exp(-elapsed/6):0);
 }
 if(ready){
  const echo=a.returning&&a.returning.until>=g.time?a.returning.value:0;
  a.returning=null;
  let amount=a.sum+echo;
  if(g.runes?.firstEntry===a.e&&!a.relay&&shadowStyle(g)){
   // One rotation feeds the next. Missed swings can be recovered at most
   // once, on this same enemy, while the afterimages remain in reach.
   const pending=a.waiting;
   while(pending?.length&&pending[0].until<g.time)pending.shift();
   const dt=g.time-(a.swung??g.time);
   a.swung=g.time;
   // Sustained blade contact lets the owner take over from the returning shadows.
   const first=owner.styleCache?.get(a.e);
   const earlyCycle=(first?.round||0)<4||first?.round===4&&first.slowMirror18;
   const pace=earlyCycle?(first?.slowMirror18?18.5:18):owner.footing>0.61?10.5:owner.footing<.48?18:14;
   a.slots=Math.min(20,(a.slots??20)+dt*pace);
   if(a.slots>=1){
    if(!echo&&pending?.length&&a.slots>=2)amount+=pending.shift().value;
    a.slots=Math.max(0,a.slots-(amount>a.sum?2:1));
   }else amount=0;
  }
  // During a relay, reserve a beat for the blade according to recent contact.
  if(a.relay&&shadowStyle(g)&&g.runes.singleShadow){
   a.beats=(a.beats??0)+1;
   const early=!owner.styleCache?.get(a.e)?.round;
   const cadence=early&&a.queue.length>=20?9:owner.footing>.61?10:owner.footing<.48?30:16;
   // After breaking contact the next shadow can finish one unpaid pass.
   if(a.pause&&a.pause.until>=g.time&&!early&&!echo&&owner.footing<.71){
    amount+=a.pause.value;a.pause=null;
   }else if(owner.footing<.56&&(!early||a.queue.length<20)&&a.recover&&a.recover.until>=g.time&&!echo&&a.beats<cadence){
    amount+=a.recover.value;a.recover=null;
   }
   const missed=a.fades;
   while(missed?.length&&missed[0].until<g.time)missed.shift();
   if(!early&&owner.footing<.55&&amount===a.sum&&missed?.length&&a.beats<cadence)
    amount+=missed.shift().value;
   if(a.beats>=cadence&&amount===a.sum){
    a.beats=0;
    // Let an interrupted mirror complete its swing when the owner rejoins.
    if(a.recover&&a.recover.until>=g.time&&!echo){amount=a.recover.value;a.recover=null}
    else {a.pause={value:a.sum,until:g.time+1};amount=0;}
   }
  }
  if(amount>0)g.damageEnemy(a.e,amount,{src:a.tool.id,part:"鏡影陣",element:"neutral",final:true,runeEcho:true,survivorSecondary:true,fourClone:true,mirrorBatch:true});
 }
 if(shadowStyle(g)){
  if(!ready&&g.survivorCanHit(a.e)&&!(a.e.hiddenUntil>g.time)){
   // During a relay only, the old mark can complete one missed afterimage
   // before it is replaced. It cannot cast a skill or seed a new clone.
   const prior=a.returning,e=a.e;
   if(g.runes.firstEntry===e&&!a.relay&&prior&&prior.until>=g.time){
    const q=a.waiting??=[];
    if(q.length>=12)q.shift();
    q.push({value:prior.value,until:prior.until+((g.runes.styleCache?.get(e)?.round||0)<4?1.8:1)});
   }
   if(a.relay&&prior&&prior.until>=g.time&&g.runes.singleShadow&&g.runes.shadowFocus===e&&
      Math.hypot(e.x-a.originX,e.y-a.originY)<=a.tool.reach(g)+45&&
      Math.hypot(e.x-g.player.x,e.y-g.player.y)<=a.tool.reach(g)+145&&
      (!g.walk?.lineClear||g.walk.lineClear(g.player.x,g.player.y,e.x,e.y))){
    a.returning=null;
    g.damageEnemy(e,prior.value,{src:a.tool.id,part:"鏡影陣",element:"neutral",final:true,runeEcho:true,survivorSecondary:true,fourClone:true,mirrorBatch:true});
   }
   if(a.relay&&a.returning&&prior.until>=g.time&&g.runes.singleShadow){
    if(a.recover&&a.recover.until>=g.time){
     const q=a.fades??=[];
     if(q.length>=12)q.shift();
     q.push(a.recover);
    }
    a.recover={value:prior.value,until:g.time+1.5};
   }
   a.returning={value:a.sum,until:g.time+.5};
  }
  a.period=3/60;
 }
 a.next+=a.period;
 if(a.next<=g.time)a.next=g.time+a.period;
 runeLater(g,r,Math.max(.001,a.next-g.time-1e-8),()=>mirrorPulse(g,r,a));
}
// Adjust only the reserve's sampling cycle. Base skill cooldowns are unchanged.
// Each variant depends on the preceding core events on this specific target.
function stylePulse(g,a,src,t){
 switch(a.spec){
 case resonanceProfiles["104,266"]:
  if(src==="ro_ske_all_in_the_sky"){
   a.stars=(a.stars||0)+1;
   if(a.stars===7){a.constellation=t+190;a.stars=0}
  }break;
 case resonanceProfiles["118,190"]:
  if(src==="ro_ss_sekienhou"||src==="ro_ss_raidenpou"){
   if(a.cannon!==src&&a.shot===t)a.duet=t+165;
   a.shot=t;a.cannon=src;
  }break;
 case resonanceProfiles["96,99"]:
  if(src==="ro_hn_jack_frost_nova")a.ice=t+36;
  if(src==="ro_hn_mega_sonic_blow"&&t<=a.ice)a.thaw=t+90;
  break;
 case resonanceProfiles["64,66/dual/0"]:
  if(src==="ro_shc_eternal_slash"&&t>a.hand&&t-a.hand<=12)a.paired=t+155;
  a.hand=t;break;
 case resonanceProfiles["64,66/Dagger/0"]:
  if(src==="ro_shc_eternal_slash"&&t-a.hand>=12)a.draw=t+95;
  a.hand=t;break;
 case resonanceProfiles["9"]:
  if(t-a.throwAt>=8&&t-a.throwAt<=15)a.catchAt=t+122;
  a.throwAt=t;break;
 case resonanceProfiles["45,176"]:
  if(src==="ro_tr_soundblend"){
   a.verse=t+178;
   a.verse28=(a.verse28||0)+1;
  }else if(src==="ro_tr_metalic_fury"&&t-a.start<1150)a.verse=t+88;break;
 }
}
function styleLength(a,t){
 const [life,cycle,width]=a.spec;
 if(t<=a.constellation)return 47;
 if(t<=a.duet)return 110; // 12 paired cannon steps
 if(t<=a.thaw)return 50;
 if(t<=a.paired)return 126;
 if(t<=a.draw)return 84;
 if(t<=a.catchAt)return 108;
 if(t<=a.verse)return (a.verse28||0)<=4?64:76;
 return cycle;
}
// A move is unlocked only by the skill events listed here. Resonance pulses cannot advance a move.
// Sequence entries are [animation frame, share]. Later hits can be interrupted.
const styleBook={
 "71,256":["追獵齊射","追襲累積箭矢，狂暴射擊可提前補足箭袋，先兩箭再齊射","abc_chasing_shot abc_frenzy_shot","dex",[[2,2],[10,2],[26,5],[31,2]],(a,i)=>i?a.x+=5:a.x++,a=>a.x>=9],
 "252,255":["墓碑落星","墳場刻印，深淵球或彗星加速，先落星再擴散墓火","abc_abyss_square abc_from_the_abyss wl_comet","magic",[[17,7],[27,2],[43,2],[83,1],[115,1]],(a,i)=>a.x+=[1,12,30][i],a=>a.x>=45],
 "69,254":["反手收刀","匕首開口後以刺擊收刀，連續刺擊亦能破防","abc_deft_stab abc_abyss_dagger","agi",[[2,1],[5,2],[9,3],[13,4]],(a,i)=>i?a.y=1:a.x++,a=>a.x>=(a.y?5:22)],
 "16,216":["晶核風眼","颶風捲起冰晶，命中水晶波爆時縮短聚晶，外圈延遲碎裂","ag_destructive_hurricane ag_crystal_impact ag_violent_quake","magic",[[6,1],[18,2],[30,4],[42,2],[88,2]],(a,i)=>a.x+=i?25:1,a=>a.x>=38],
 "103,263":["日輪東昇","日系兩段交接累積日照，天陽直接升到正午","ske_noon_blast ske_sunset_blast ske_sky_sun","str",[[1,1],[12,2],[24,4],[38,6],[83,1]],(a,i)=>a.x+=i===2?9:i!==a.last?3:1,a=>a.x>=9],
 "104,266":["七星踏","天羅萬象刻星，七星天腳補兩星，七星依序落下","ske_all_in_the_sky ske_seventh_kick ske_midnight_kick","agi",Array.from({length:7},(_,i)=>[2+i*6,i===6?4:1]),(a,i)=>a.x+=i===1?2:1,a=>a.x>=7],
 "264,268":["月盈月缺","晨月引潮，神月反轉潮向，雙波夾擊後退潮","ske_dawn_break ske_sky_moon ske_midnight_kick","agi",[[5,5],[37,5],[96,2]],(a,i)=>{a.x++;if(i!==a.last)a.y++},a=>a.y>=3||a.x>=14],
 "171":["分裂引信","三枚手榴彈串聯，依彈跳距離分三次引爆","nw_basic_grenade","dex",[[12,3],[33,4],[48,5]],(a,i,t)=>{if(t>=a.next){a.next=t+9;a.x++}},a=>a.x>=3],
 "2,232":["龍息換氣","吐息逐段累積熱量，龍魂光環加速換氣，尾焰兩次灼燒","dk_dragonic_breath dk_dragonic_aura","breath",[[4,2],[12,3],[20,4],[28,3],[36,2],[78,2],[93,1]],(a,i)=>a.x+=i?6:1,a=>a.x>=5],
 "4,232":["返刃風暴","風暴連斬後等橫揮回鋒，長連斬可自行回鋒","dk_stormslash dk_hackandslasher dk_servant_w_cleave","str",[[3,3],[12,1],[21,1],[34,5]],(a,i)=>{a.x++;if(i===1&&a.x>2)a.y=1},a=>a.y||a.x>=16],
 "4,229":["死侍點兵","不同時刻的標記召集四把飛刃，風暴斬擊可補兵","dk_servant_w_sign dk_stormslash","str",[[7,1],[13,1],[19,1],[25,1],[90,1]],(a,i,t)=>{if(i)a.x+=2;else if(t!==a.lastTime)a.x++},a=>a.x>=4],
 "196,326":["逆旋十字鏢","構築定軸，飛舞反轉，飛刀可代替反轉，兩次回旋","ss_fuumakouchiku ko_huumaranka ss_hitouakumu","agi",[[4,2],[16,3],[39,3],[51,2]],(a,i)=>{if(!i)a.x++;else if(a.x)a.y++},a=>a.x>=2&&a.y>0||a.x>=9],
 "118,190":["雷火連砲","不同忍砲交替三次接龍砲，同屬連射需重新裝填","ss_raidenpou ss_sekienhou ss_antenpou ss_kinryuuhou ss_reiketsuhou","magic",[[3,2],[12,2],[21,2],[45,6]],(a,i)=>{if(i!==a.last)a.y++;a.x++},a=>a.y>=3||a.x>=20],
 "116,323":["千本紙鳶","飛舞放線，構築收線加速，飛刀收尾後散成千本","ko_huumaranka ss_fuumakouchiku ss_hitouakumu","dex",[[1,4],[24,1],[28,1],[32,1],[36,1],[40,1],[44,1]],(a,i)=>a.x+=[1,2,4][i],a=>a.x>=9],
 "44,48":["三拍玫瑰","節奏射擊按三拍計，玫瑰箭矢補足一拍，第三拍重擊","tr_rhythmshooting tr_roseblossom tr_fugue_des_fleches","dex",[[1,2],[19,2],[37,5]],(a,i,t)=>{if(i||t>=a.next){a.next=t+12;a.x++}},a=>a.x>=3],
 "45,176":["烙印踏拍","烙印開啟副歌，金屬狂怒踏拍後回音反彈","tr_metalic_fury tr_soundblend","magic",[[5,5],[17,3],[29,2],[73,1],[91,1]],(a,i)=>i?a.y=1:a.x++,a=>a.x>=(a.y?3:10)],
 "158,160":["玄鹿分枝","靈力滋養，葉風使枝幹分岔，主枝命中後再散葉","sh_hyun_rok_spirit_power sh_hyun_roks_breeze sh_hyun_rok_cannon","magic",[[8,4],[22,2],[28,2],[42,1],[48,1],[93,2]],(a,i)=>{if(!i)a.x++;else a.y++},a=>Math.min(a.x,a.y)>=3||a.x+a.y>=28],
 "129,156":["虎鉗撲殺","空心爪鉗制接亂舞，連續虎擊也能撲殺","sh_chul_ho_battering sh_chul_ho_sonic_claw sh_hogogong_strike","str",[[3,2],[7,1],[11,1],[15,1],[24,6]],(a,i)=>{if(i===1)a.y=1;else a.x++},a=>a.x>=(a.y?5:30)],
 "11,237":["縱橫瞬斬","瞬間斬擊刻縱痕，帝國十字斬補足橫痕，自行連斬需兩輪","ig_overslash ig_imperial_cross","str",[[2,4],[18,4],[23,2]],(a,i,t)=>{if(t!==a.lastTime)a.x+=i?4:1},a=>a.x>=6],
 "9":["飛盾折返","飛盾連續命中後去程撞擊、回程重擊，依裝備攻擊、角色與職業等級決定盾勢","ig_shield_shooting","shield",[[6,4],[44,6]],(a,i,t)=>{if(t>=a.next){a.next=t+14;a.x++}},a=>a.x>=3],
 "10,236":["天幕聖雨","雨幕累積後降下五道聖光，交錯審判可提前集滿","ig_cross_rain ig_judgement_cross","magic",[[1,1],[12,1],[23,3],[34,1],[45,1],[102,1]],(a,i)=>a.x+=i?60:1,a=>a.x>=60],
 "27,164":["元素折射","元素破壞與心靈波流各留一印，交替後先聚束再折射","em_elemental_buster em_psychic_stream","magic",[[11,6],[21,2],[31,2],[89,2]],(a,i)=>{if(i)a.x++;else a.y++},a=>a.x*a.y>=4||a.x+a.y>=15],
 "201":["聖槌裁決","三次分開命中的聖光打擊蓄滿，落槌後地面再震","cd_petitio","str",[[11,8],[39,2]],(a,i,t)=>{if(t!==a.lastTime)a.x++},a=>a.x>=3],
 "49,205":["赦令輪唱","赦令與謳歌輪唱後追加終曲，保留單人長詠","cd_lex_expiatrix cd_arbitrium","magic",[[3,3],[25,3],[47,4],[117,2]],(a,i)=>{if(a.last!==i)a.y++;a.x++},a=>a.y>=4||a.x>=33],
 "39,40":["戰波變奏","戰波交替金屬狂怒觸發切分節奏，末拍延音","tr_rhythmical_wave tr_metalic_fury tr_soundblend","magic",[[1,2],[9,1],[25,2],[33,1],[41,4],[108,2]],(a,i)=>{a.x+=a.last!==i?4:1},a=>a.x>=12],
 "138,146":["稜鏡崩冰","碎片疊冰層，爆破可提早碎冰，冰碑分兩側崩解","at_glacier_shard at_chilling_blast","magic",[[15,5],[27,2],[39,2],[51,1]],(a,i)=>a.x+=i?24:1,a=>a.x>=24],
 "134,143":["狼王咬合","狼爪接獠牙完成撕咬，只有爪擊則須六段，撕裂持續流血","at_alpha_claw at_frenzy_fang at_primal_claw","agi",[[2,3],[8,3],[21,5],[67,1],[82,1],[98,1]],(a,i)=>{if(!i)a.x++;else if(a.x)a.y=1},a=>a.y||a.x>=6],
 "96,99":["破冰音速拳","新霜凍術先結冰，音速投擲碎冰八連擊，未結冰需打滿三次","hn_mega_sonic_blow hn_jack_frost_nova","str",Array.from({length:8},(_,i)=>[2+4*i,i===7?3:1]),(a,i)=>{if(i)a.y=1;else a.x+=a.y?3:1},a=>a.x>=3],
 "55,207":["合掌爆破","爆彈點火，散彈引爆後留下兩次火傷","iq_blazing_flame_blast iq_massive_f_blaster","str",[[3,2],[19,7],[81,1],[119,1]],(a,i)=>{if(!i)a.x++;else if(a.x)a.y++},a=>a.y||a.x>=6],
 "83":["四相酸蝕","酸液分四階反應，切換屬性可跳階，後段持續腐蝕","bo_acidified_zone_wind bo_acidified_zone_fire bo_acidified_zone_ground bo_acidified_zone_water","dex",[[4,1],[18,2],[32,3],[46,4],[92,2],[132,2]],(a,i)=>a.x+=i===a.last?1:12,a=>a.x>=48],
 "85,227":["藤蔓絞纏","荊棘逐節長出，藤蔓直接結網，先纏再刺","bo_mayhemic_thorns bo_rampant_vine","dex",[[1,1],[7,1],[13,1],[19,1],[45,6],[112,1]],(a,i,t)=>{if(i)a.x=6;else if(t>=a.next){a.next=t+4;a.x++}},a=>a.x>=6],
 "61,250/Katar/0":["狂獸剪殺","野蠻衝擊起手，接十字斬擊才完成剪殺，未銜接不釋放","shc_savage_impact shc_cross_slash","agi",[[2,2],[6,2],[14,3],[18,3]],(a,i,t)=>{if(!i)a.mark=t+90;else if(t<=a.mark)a.x++},a=>a.x>=2],
 "64,66/Dagger/0":["爪痕終刃","永恆斬疊痕，影爪縮短準備時間，再集中收刃","shc_eternal_slash shc_fatal_shadow_crow","agi",[[2,1],[8,1],[14,1],[20,7]],(a,i)=>a.x+=i?8:1,a=>a.x>=9],
 "64,66/dual/0":["雙持交刃","永恆斬與十字斬交錯，左右手各三次","shc_eternal_slash shc_cross_slash shc_fatal_shadow_crow","agi",[[1,1],[4,2],[10,1],[13,2],[19,1],[22,2]],(a,i)=>a.x+=i===a.last?1:4,a=>a.x>=10],
 "66,250/Dagger/1":["引燃烙爪","十字斬點燃影爪烙痕，分三次餘燼","shc_cross_slash shc_fatal_shadow_crow","agi",[[6,6],[22,3],[76,1],[100,1],[124,1]],(a,i)=>a.x+=i?12:1,a=>a.x>=16],
 "66,250/dual/1":["雙焰十字","左右刃分別留下火花，影爪補滿一側，兩邊同時爆開","shc_cross_slash shc_fatal_shadow_crow","agi",[[3,1],[7,1],[18,4],[22,4],[104,2]],(a,i,t)=>{if(i)a.y=4;else if(t!==a.lastTime){if(a.x<=a.y)a.x++;else a.y++}},a=>Math.min(a.x,a.y)>=4],
 "29,245":["疾行拉弦","漸進狙擊逐次拉弦，疾行可提早完成瞄準，最後一箭貫穿","wh_crescive_bolt wh_wild_walk","dex",[[4,1],[16,2],[35,7]],(a,i,t)=>{if(!i&&a.lastTime!==t)a.x++;if(i)a.y=1},a=>a.x>=(a.y?2:4)],
 "30,241":["隼擊迴獵","奇襲蓄勢，風暴指定俯衝路徑，折返後追加一擊","wh_hawkrush wh_galestorm wh_hawkboomerang","dex",[[5,4],[38,5],[104,2]],(a,i)=>{if(!i)a.x++;else a.y++},a=>a.x>=(a.y?3:12)],
 "243,244":["石閘連鎖","磐石陷阱逐次布雷，急速或冰凍陷阱縮短引信，按布雷順序爆破","wh_solidtrap wh_swifttrap ht_freezingtrap wh_deepblindtrap","dex",[[9,3],[23,3],[37,4],[97,2]],(a,i,t)=>{if(i)a.y=1;else if(t>=a.next){a.next=t+6;a.x++}},a=>a.x>=(a.y?2:4)]
};
Object.assign(styleBook,{
 "72,253":["燈火燎原","深淵之焰留火種，終結深淵攻擊補燃，餘焰延燒兩次","abc_abyss_flame abc_abyss_strike","magic",[[3,2],[16,4],[28,4],[83,1],[118,1]],(a,i)=>a.x+=i?18:1,a=>a.x>=22],
 "19,21":["七魂連星","七道魂擊蓄滿後逐一解放，彗星能補回缺失的星位","ag_soul_vc_strike wl_comet ag_astral_strike","magic",Array.from({length:7},(_,i)=>[2+i*7,i+1]),(a,i,t)=>{if(i)a.x+=4;else if(t!==a.lastTime)a.x++},a=>a.x>=7],
 "89,90":["彈巢輪轉","槍擊輪轉六發，獨一槍彈直接復位，最後一發重擊","nw_magazine_for_one nw_only_one_bullet nw_wild_shot","dex",[[3,1],[7,1],[11,1],[15,1],[19,1],[33,5]],(a,i)=>a.x+=i===1?6:1,a=>a.x>=6],
 "162,164":["引雷地網","雷霆陣地交織四個電場，心靈波流也能接通地網","em_lightning_land em_psychic_stream em_venom_swamp em_conflagration","magic",[[7,3],[19,3],[31,3],[43,3],[110,2]],(a,i,t)=>{if(i)a.x+=2;else if(t>=a.next){a.next=t+4;a.x++}},a=>a.x>=4],
 "37,38":["玫瑰輪唱","玫瑰箭矢三次獨立落點引出兩輪四拍，節奏射擊補拍","tr_roseblossom tr_rhythmshooting","dex",[[1,1],[6,1],[11,1],[16,2],[28,1],[33,1],[38,1],[43,2]],(a,i,t)=>{if(i||t!==a.lastTime)a.x++},a=>a.x>=3],
 "151,152":["岩盤重壓","大地豐收採集岩層，震踏加速落岩，隨後產生餘震","at_terra_harvest at_solid_stomp at_terra_wave","str",[[12,6],[31,4],[93,2]],(a,i)=>a.x+=i?7:1,a=>a.x>=12],
 "136,137":["羽槍回流","振翅收集散羽，羽槍命中後逆風折返，連續擲槍也能收羽","at_quill_spear at_tempest_flap","dex",[[3,2],[12,2],[21,2],[47,5]],(a,i)=>{if(i)a.y++;else a.x++},a=>a.x>=(a.y?3:13)],
 "139,281":["雷網過載","雷霆召喚佈網，貫穿交替導電，第二波向中心收束","at_roaring_piercer kr_thundering_call at_roaring_charge","magic",[[4,2],[17,2],[32,5],[89,2]],(a,i)=>a.x+=a.last===i?1:5,a=>a.x>=13],
 "99,177":["冰晶導雷","霜凍術疊加冰晶，雷鳴術提前擊碎並傳導三次","hn_jack_frost_nova hn_jupitel_thunder_storm ag_rain_of_crystal","magic",[[6,4],[19,2],[32,2],[45,2]],(a,i)=>a.x+=[1,20,2][i],a=>a.x>=34],
 "113,155":["四方合陣","四方神符按方位排列，五行陣可補方位，最後由中央收束","soa_talisman_of_four_bearing_god soa_circle_of_directions_and_elementals soa_field_of_kirin soa_talisman_of_black_tortoise","magic",[[1,1],[9,1],[17,1],[25,1],[42,6]],(a,i,t)=>{if(t!==a.lastTime)a.x+=i===1?2:1},a=>a.x>=3],
 "111,112":["四神巡符","切換神符加速巡行，同符多次命中也能召回黃龍","soa_talisman_of_blue_dragon soa_talisman_of_white_tiger soa_talisman_of_red_phoenix soa_talisman_of_black_tortoise soa_field_of_kirin","magic",[[3,2],[15,2],[27,2],[39,2],[49,4]],(a,i)=>a.x+=i===a.last?1:3,a=>a.x>=7],
 "81,166":["超載齊射","攻擊裝置與超載協定輪流上膛，雙砲交錯後補射","mt_overdrive_protocal mt_a_machine mt_rush_quake","dex",[[1,2],[5,2],[18,3],[22,3],[85,2]],(a,i)=>a.x+=a.last===i?1:4,a=>a.x>=7],
 "86,226":["星塵引爆","炸藥點火，星塵凝聚後二次引爆，粉末可縮短引信","bo_dust_explosion bo_explosive_powder bo_mystery_powder","dex",[[13,4],[44,6],[97,1]],(a,i,t)=>{if(i!==a.last||t!==a.lastTime)a.x+=i?2:1},a=>a.x>=4],
 "61,250/Katar/1":["燃爪開裂","野蠻衝擊留爪痕，十字斬引爆並留下兩段灼傷","shc_savage_impact shc_cross_slash shc_impact_crater shc_eternal_slash","agi",[[4,4],[13,3],[28,4],[80,1],[117,1]],(a,i,t)=>{if(!i)a.mark=t+90;else a.x+=t<=a.mark?4:1},a=>a.x>=7],
 "3,232":["龍牙鑽進","貫刺旋進三節，橫揮拔出，持續鑽刺也能穿透","dk_dragonic_pierce dk_hackandslasher dk_servant_w_cleave","str",[[2,1],[10,2],[18,3],[32,5]],(a,i,t)=>{if(i)a.x+=3;else if(t!==a.lastTime)a.x++},a=>a.x>=3],
 "117,119":["閃步影潮","閃光連續穿行留下影跡，激流掠過後收束，由閃光蓄積共鳴，激流只參與收招","ss_kagegissen ss_kagegekiryu ss_kagegari","agi",[[2,3],[14,3],[27,2],[39,2]],(a,i)=>{if(!i)a.x++;else a.y++},a=>a.x>=(a.y?1:3)],
 "207,213":["淨焰回氣","散彈命中蓄力，淨化或聖油洗禮加速完成合掌","iq_third_consecration iq_massive_f_blaster iq_oleum_sanctum","str",[[3,4],[16,3],[37,3],[91,1]],(a,i)=>a.x+=i===1?1:3,a=>a.x>=5],
 "197,200":["鏡影合刃","激流鋪影後由詭影閃光收刃，分身合擊仍用原本的批次計算","ss_kagegissen ss_kagegekiryu ss_kagegari ss_kagenomai","agi",[[2,3],[7,3],[11,3],[16,3]],(a,i)=>{if(!i)a.x++;else a.y++},a=>a.x>=1&&a.y>=2||a.x>=5]
});

Object.assign(styleBook,{
 "15,21":["紅箭星雨","赤焰箭連射留星火，彗星或花開補足星火，三輪落星","ag_crimson_arrow wl_comet ag_all_bloom","magic",[[3,2],[16,3],[32,5],[92,1]],(a,i,t)=>{if(i)a.x+=4;else if(t!==a.lastTime)a.x++},a=>a.x>=4],
 "125,126":["五遁輪印","不同遁術換印加速，五印依次解放","ss_sekienhou ss_raidenpou ss_antenpou ss_ankokuryuuakumu ss_kinryuuhou","magic",[[3,1],[11,1],[19,2],[27,2],[35,4]],(a,i)=>a.x+=a.last===i?1:3,a=>a.x>=5],
 "209,212":["烙印爆燃","二擊蓄焰，第三擊引爆，淨化補印，末段延燒","iq_second_flame iq_third_flame_bomb iq_third_consecration iq_first_brand","str",[[4,2],[17,6],[32,2],[96,2]],(a,i)=>{if(i===1)a.y++;else a.x++},a=>a.y>=1&&a.x>=1||a.y>=3],
 "54,214":["懲戒回環","淨化刻印，懲治或破天收印，再落一記重拳","iq_third_consecration iq_third_punish iq_brokenheaven","str",[[4,2],[19,5],[44,3]],(a,i)=>{if(!i)a.x++;else a.y++},a=>a.x&&a.y||a.x>=4||a.y>=3],
 "165,168":["戰斧震源","突進震地蓄勢，重擊或踏斧錘落，餘震向外傳播","mt_rush_quake mt_mighty_smash mt_axe_stomp","str",[[7,6],[25,3],[41,1],[109,2]],(a,i,t)=>{if(!i)a.mark=t+100;else a.x+=a.mark>=t?3:1},a=>a.x>=3]
});

for(const m of Object.values(styleBook))m[2]=m[2].split(" ").map(s=>"ro_"+s);
function styleStat(c,k){
 const w=c.equipAtk||0,m=c.otherMatk||0,l=c.level;
 switch(k){
 case "breath":return w+4*l;
 case "shield":return w+2*l+5*c.jobLevel;
 case "magic":return m+3*l;
 case "str":return w+4*l;
 case "dex":return w+2*l+(c.jobLevel||0)*5;
 default:return w+3*l;
 }
}
function styleReady(m,a,t,src){
 const i=m[2].indexOf(src);if(i<0)return false;
 m[5](a,i,t);a.last=i;a.lastTime=t;
 return !!m[6](a);
}
function styleStart(){return {x:0,y:0,last:-1,lastTime:-1,mark:-1,next:0}}
// Store only named skill damage, before zone reduction. The original packets fund every release.
// No reads of DPS, battle length, opponent name, seed or leaderboard.
// Follow-up hits can enter a finisher, but cannot start a combo, a rune link or an equipment proc.
function professionAssist(g,e,h,value,key,a,t){
 if(h.resonancePulse||h.survivorEquipmentProc||h.survivorFireExtra||h.styleFinish||h.fourClone)return;
 const r=g.runes,src=h.src;
 function strike(amount,delay,part){
  runeLater(g,r,delay/60,()=>{
   if(g.runes===r&&r.styleCache.get(e)===a&&a.other===r.second&&runeLive(e)&&moveStyle(g)===key&&g.survivorCanHit(e)&&!(e.hiddenUntil>g.time))
    g.damageEnemy(e,amount,{src,part,element:"neutral",final:true,runeEcho:true,survivorSecondary:true,resonancePulse:true});
  });
 }
 if(key==="61,250/Katar/0"){
  if(src==="ro_shc_savage_impact")a.shear=t+75;
  else if(src==="ro_shc_cross_slash"&&t<=a.shear&& !h.runeLink){
   a.blades=(a.blades||0)+1;
   strike(value,6,"十字回剪");if(a.blades%3===0)strike(value,13,"爪痕切開")
  }
 }
 if(!resonanceOwner(g,h))return;
 if(key==="29,245"){
  if(src==="ro_wh_wild_walk")a.wind=t+80;
  else if(src==="ro_wh_crescive_bolt"&&t<=a.wind)strike(value,12,"借風回弦");
 }else if(key==="134,143"&&src==="ro_at_alpha_claw"){
  if(a.clawAt+42>=t&&t!==(a.biteFrame??-1)){strike(value,9,"追咬");a.biteFrame=t;}
  a.clawAt=t;
 }else if(key==="243,244"&&src==="ro_wh_solidtrap"){
  if(a.mineAt+48>=t){
   strike(a.mine,7,"串雷");strike(value,14,"返爆");strike(a.mine,23,"殘雷");a.mineAt=-100;
  }else{a.mineAt=t;a.mine=value}
 }
}
const styleTiming=Object.freeze({"72,253": [200, 0.012, 28.489], "71,256": [167, 0.001, 23.12], "252,255": [197, 0.001, 28.57], "69,254": [129, 0.012, 21.539], "15,21": [173, 0.012, 25.845], "16,216": [192, 0.012, 27.649], "19,21": [167, 0.012, 22.691], "103,263": [145, 0.002, 22.408], "104,266": [129, 0.001, 22.653], "264,268": [157, 0.001, 25.82], "171": [167, 0.012, 22.465], "89,90": [167, 0.012, 22.477], "2,232": [158, 0.001, 28.5032], "4,232": [147, 0.001, 21.34], "4,229": [209, 0.012, 25.429], "3,232": [167, 0.012, 20.493], "125,126": [129, 0.004, 22.62], "197,200": [107, 0.001, 22.8448], "196,326": [129, 0.001, 21.89], "118,190": [147, 0.012, 22.983], "117,119": [147, 0.012, 22.897], "116,323": [147, 0.001, 21.69], "44,48": [168, 0.001, 21.1591], "45,176": [157, 0.001, 25.7974], "158,160": [200, 0.001, 26.389], "129,156": [157, 0.012, 20.553], "11,237": [129, 0.012, 17.989], "9": [129, 0.012, 21.271], "10,236": [179, 0.012, 22.803], "27,164": [188, 0.012, 25.742], "162,164": [183, 0.012, 24.774], "201": [129, 0.001, 20.78], "49,205": [178, 0.003, 25.08], "37,38": [129, 0.001, 21.177], "39,40": [200, 0.001, 25.833], "138,146": [167, 0.012, 22.53], "151,152": [200, 0.012, 43.918], "134,143": [164, 0.001, 28.4528], "136,137": [129, 0.001, 21.132], "139,281": [192, 0.012, 29.312], "96,99": [129, 0.001, 20.292], "99,177": [167, 0.012, 22.394], "113,155": [147, 0.004, 22.24], "111,112": [157, 0.001, 22.192], "209,212": [157, 0.004, 26.08], "207,213": [162, 0.012, 21.201], "55,207": [204, 0.012, 25.041], "54,214": [129, 0.001, 20.47], "165,168": [188, 0.012, 24.506], "81,166": [200, 0.012, 26.142], "83": [234, 0.012, 29.792], "86,226": [173, 0.012, 20.546], "85,227": [184, 0.012, 24.741], "61,250/Katar/0": [137, 0.001, 23.2576], "64,66/Dagger/0": [129, 0.002, 22.909], "64,66/dual/0": [147, 0.004, 22.168], "61,250/Katar/1": [178, 0.004, 27.516], "66,250/Dagger/1": [185, 0.001, 32.156], "66,250/dual/1": [165, 0.012, 26.24], "29,245": [156, 0.001, 22.3453], "30,241": [201, 0.001, 27.8857], "243,244": [190, 0.001, 24.83]});
const styleHistory=Object.freeze({"72,253": 131, "71,256": 67, "252,255": 39, "69,254": 57, "15,21": 48, "16,216": 49, "19,21": 101, "103,263": 252, "104,266": 48, "264,268": 54, "171": 108, "89,90": 40, "2,232": 695, "4,232": 212, "4,229": 92, "3,232": 101, "125,126": 123, "196,326": 401, "118,190": 65, "117,119": 145, "116,323": 86, "44,48": 39, "45,176": 185, "158,160": 70, "129,156": 233, "11,237": 304, "9": 227, "10,236": 111, "27,164": 177, "162,164": 210, "201": 116, "49,205": 105, "37,38": 126, "39,40": 56, "138,146": 46, "151,152": 45, "136,137": 191, "139,281": 169, "96,99": 93, "99,177": 19, "113,155": 66, "111,112": 190, "209,212": 237, "207,213": 101, "55,207": 43, "54,214": 96, "165,168": 61, "81,166": 127, "83": 61, "86,226": 51, "85,227": 84, "64,66/Dagger/0": 21, "64,66/dual/0": 79, "61,250/Katar/1": 29, "66,250/Dagger/1": 128, "66,250/dual/1": 66, "30,241": 145});
function moveStyle(g){
 const r=g.runes;
 if(!r?.styleOn||!r.resonanceEnabled||!r.mode||!liftCustom(g))return;
 if((r.id===197||r.id===200)&&shadowStyle(g))return "197,200";
 const key=resonanceKey(g);
 if(!styleTiming[key]||!runeStates(g).every(s=>s.mode===r.mode))return;
 return key;
}
// A spare fuse is armed by primary rock mines only. Its detonation cannot arm another fuse.
// Wolf claws leave a tear on the target. Consume it with a fang, once per second at most.
function tearFinish(g,e,h,v){
 if(h.final||h.runeEcho||h.survivorSecondary||h.runeLink||h.survivorEquipmentProc||h.survivorFireExtra||!(v>0)||!["ro_at_alpha_claw","ro_at_frenzy_fang"].includes(h.src)||moveStyle(g)!=="134,143")return;
 const r=runeBy(g,134);if(!r?.p.includes("撕"))return;
 const map=r.bites??=new WeakMap(),mark=map.get(e);
 if(h.src==="ro_at_alpha_claw"){
  if(!mark||mark.next<=g.time)map.set(e,{until:g.time+.8,next:0,v});
 }else if(mark?.until>=g.time){
  map.set(e,{until:-1,next:g.time+1});
  runeLater(g,r,.15,()=>{
   if(runeLive(e)&&g.survivorCanHit(e)&&!(e.hiddenUntil>g.time)&&moveStyle(g)==="134,143")
    g.damageEnemy(e,mark.v,{src:"ro_at_alpha_claw",part:"獠牙撕裂",final:true,element:"neutral",runeEcho:true,survivorSecondary:true,resonancePulse:true})
  })
 }
}

function rockFuse(g,e,h,v){
 if(!g.runes?.styleOn||h.src!=="ro_wh_solidtrap"||h.final||h.runeEcho||h.survivorSecondary||h.runeLink||h.survivorEquipmentProc||h.survivorFireExtra||!(v>0)||moveStyle(g)!=="243,244")return;
 const r=runeBy(g,243);if(!r?.p.includes("伏"))return;
 const map=r.fuses??=new WeakMap(),old=map.get(e),n=old&&g.time-old.at<2?old.n+1:1;
 if(n<5){map.set(e,{at:g.time,n});return}
 map.delete(e);
 runeLater(g,r,.2,()=>{
  if(runeLive(e)&&g.survivorCanHit(e)&&!(e.hiddenUntil>g.time)&&moveStyle(g)==="243,244")
   g.damageEnemy(e,v,{src:"ro_wh_solidtrap",part:"伏雷副引信",final:true,element:"neutral",runeEcho:true,survivorSecondary:true,resonancePulse:true});
 })
}

const counterStyle={"134,143": [90, 0.2, "獠牙回撕"], "113,155": [244, 0.45, "符陣餘響"], "64,66/Dagger/0": [84, 0.45, "爪痕追刃"]};
const followStyle={"197,200": [77, 0.4, "鏡影回斬"], "113,155": [163, 0.92, "陣眼續符"], "209,212": [95, 0.46, "餘焰連燃"], "207,213": [100, 0.48, "聖油餘火"], "165,168": [107, 0.14, "斧震反衝"], "64,66/Dagger/0": [84, 0.48, "影爪返刃"], "66,250/Dagger/1": [90, 0.25, "爪痕餘燼"]};
const strikePaths=Object.freeze({"72,253": "echo", "71,256": "draw", "252,255": "echo", "69,254": "cross", "15,21": "echo", "16,216": "echo", "19,21": "seal", "103,263": "echo", "104,266": "seal", "171": "return", "89,90": "draw", "2,232": "echo", "4,232": "return", "3,232": "cross", "125,126": "seal", "197,200": "cross", "196,326": "return", "118,190": "seal", "117,119": "cross", "116,323": "return", "44,48": "draw", "45,176": "echo", "129,156": "cross", "11,237": "cross", "9": "return", "10,236": "echo", "27,164": "echo", "162,164": "echo", "201": "seal", "49,205": "echo", "37,38": "draw", "138,146": "echo", "134,143": "cross", "136,137": "draw", "139,281": "echo", "96,99": "cross", "99,177": "echo", "113,155": "seal", "111,112": "seal", "209,212": "echo", "207,213": "echo", "55,207": "echo", "54,214": "cross", "81,166": "draw", "83": "echo", "86,226": "return", "85,227": "echo", "61,250/Katar/0": "cross", "64,66/Dagger/0": "cross", "64,66/dual/0": "cross", "66,250/dual/1": "cross", "29,245": "draw", "30,241": "return", "243,244": "return"});
const leadForms={"103,263": [7], "171": [9], "2,232": [11], "4,232": [8], "196,326": [2], "117,119": [15], "45,176": [7], "129,156": [11], "11,237": [7], "9": [15], "27,164": [10], "162,164": [4], "136,137": [20], "139,281": [12], "209,212": [18], "207,213": [18], "54,214": [18], "81,166": [10], "66,250/Dagger/1": [15]};
const relayForms={"72,253": [0.76, 0], "71,256": [0.76, 0], "252,255": [0.76, 0], "69,254": [0.76, 0], "15,21": [0.76, 0], "16,216": [0.76, 0], "19,21": [0.76, 0], "103,263": [0.76, 0], "104,266": [0.76, 0.72], "264,268": [0.76, 0], "171": [0.76, 0], "89,90": [0.76, 0], "4,232": [0.76, 0.72], "4,229": [0.76, 0], "3,232": [0.76, 0], "125,126": [0.76, 0], "196,326": [0.76, 0], "118,190": [0.76, 0], "117,119": [0.76, 0], "116,323": [0.76, 0], "44,48": [0.76, 0], "158,160": [0.76, 0], "11,237": [0.76, 0], "9": [0.76, 0], "10,236": [0.76, 0], "27,164": [0.76, 0], "162,164": [0.76, 0], "201": [0.76, 0], "49,205": [0.76, 0], "37,38": [0.76, 0], "39,40": [0.76, 0], "138,146": [0.76, 0], "151,152": [0.76, 0], "136,137": [0.76, 0], "139,281": [0.76, 0], "111,112": [0.76, 0], "55,207": [0.76, 0], "54,214": [0.76, 0], "165,168": [0.76, 0], "81,166": [0.76, 0], "83": [0.76, 0], "86,226": [0.76, 0], "85,227": [0.76, 0], "61,250/Katar/0": [0.76, 0], "64,66/dual/0": [0.76, 0.72], "66,250/Dagger/1": [0.76, 0], "66,250/dual/1": [0.76, 0], "29,245": [0.76, 0]};
// Move a subset of the first wave to the skill's first contact beats.
// Each contributing hit keeps its own expiry. Only move ticks on which it
// would still belong to the first wave. Record cancellations by frame/source.
const openingKeys=new Set(["69,254", "15,21", "19,21", "103,263", "264,268", "171", "2,232", "4,232", "4,229", "3,232", "125,126", "196,326", "118,190", "117,119", "45,176", "158,160", "129,156", "11,237", "9", "27,164", "162,164", "201", "39,40", "138,146", "136,137", "139,281", "99,177", "209,212", "207,213", "54,214", "165,168", "81,166", "86,226", "85,227", "61,250/Katar/0", "61,250/Katar/1", "66,250/Dagger/1"]);
// Open on a real core contact. Each style uses the first move's own animation beats.
// Debit each (input, pulse) once; if the target is not hittable, keep the scheduled pulse.
const openingSix={"252,255": [9, 2], "2,232": [8, 2], "4,232": [9, 2], "3,232": [8, 1], "196,326": [12, 2], "117,119": [6, 1], "45,176": [6, 1], "129,156": [4, 1], "11,237": [5, 1], "9": [6, 1], "27,164": [10, 1], "162,164": [12, 1], "201": [7, 1], "136,137": [9, 1], "139,281": [13, 1], "209,212": [8, 1], "207,213": [7, 1], "54,214": [5, 1], "66,250/Dagger/1": [8, 2]};
// The first contact uses this skill's own animation beats. Only move pulses
// still funded by a live entry on this enemy. Never spend an input twice.
function contactSix(g,e,r,a,key,frame,src){
 const spec=entry28(g,e,key)||openingSix[key],m=styleBook[key];
 if(!spec||a.start!==frame||r.openerTarget||!m[2].includes(src))return false;
 r.openerTarget=e;
 const [life,cycle,width]=a.spec,beats=m[4];
 const [spacing,waves]=spec;
 a.early=new Map();
 const ticks=new Set(beats.map(v=>v[0]));
 for(let d=Math.min(spacing,beats[0][0]);d<life+(waves-1)*cycle;d+=spacing)ticks.add(d);
 for(let w=0;w<waves;w++)ticks.add(life+w*cycle-1);
 for(const d of Array.from(ticks).sort((x,y)=>x-y)){
  if(d<=0||d>=life+(waves-1)*cycle)continue;
  runeLater(g,r,(d-.01)/60,()=>{
   if(!runeLive(e)||g.player.dead||r!==g.runes||r.resonance.get(e)!==a||
      moveStyle(g)!==key||!g.survivorCanHit(e)||e.hiddenUntil>g.time)return;
   const now=Math.round(g.time*60),state=r.styleCache?.get(e);
   if(state?.round)return;
   const out=new Map();
   for(let w=0;w<waves;w++){
    const due=frame+life+w*cycle;
    if(due<=now)continue;
    const extra=state?.primed>=due+width-1-360?(styleHistory[key]||0):0;
    for(let j=a.first;j<a.queue.length;j++){
     const hit=a.queue[j];
     if(hit.frame>=now)break;
     const end=Math.min(width,hit.frame+life+extra-due+1);
     const paid=hit.advanced?.[w]||0;
     if(end<=paid)continue;
     (hit.advanced??=[])[w]=end;
     for(let i=paid;i<end;i++){
      if(!a.early.has(due+i))a.early.set(due+i,new Map());
      const bySource=a.early.get(due+i);
      bySource.set(hit.src,(bySource.get(hit.src)||0)+hit.value);
     }
     out.set(hit.src,(out.get(hit.src)||0)+(end-paid)*hit.value);
    }
   }
   for(const [id,v] of out)if(v>=1&&runeLive(e))
    g.damageEnemy(e,v,{src:id,part:m[0]+"・接式",element:"neutral",final:true,runeEcho:true,survivorSecondary:true,resonancePulse:true});
  });
 }
 return true;
}
function openContact(g,e,r,a,key,frame,src){
 if(contactSix(g,e,r,a,key,frame,src))return true;
 const m=styleBook[key],slot=m[2].indexOf(src);
 if(slot<0||a.start!==frame||r.openerTarget||!openingKeys.has(key))return false;
 r.openerTarget=e;
 const [life,cycle,width]=a.spec,beats=m[4],path=strikePaths[key];
 const pivot=beats[Math.min(slot,beats.length-1)][0];
 const entry=path==="draw"?beats[0][0]:path==="return"?Math.min(pivot,beats[1]?.[0]||pivot):
  path==="seal"?Math.min(pivot,beats[0][0]+slot):path==="cross"?beats[slot%beats.length][0]:beats[0][0];
 const step=beats.length>1?Math.max(2,beats[1][0]-beats[0][0]):entry;
 const ticks=new Set(beats.map(b=>b[0]));
 for(let d=entry;d<life;d+=step)ticks.add(d);
 // Preserve existing early contacts in addition to the follow-through.
 const form=leadForms[key];
 if(form)for(let i=0;i<Math.min(width-1,form[0]);i++)
  ticks.add(beats[i%beats.length][0]+Math.floor(i/beats.length)*beats[0][0]);
 a.early=new Map();
 let next=0;
 for(const d of Array.from(ticks).sort((a,b)=>a-b)){
  if(d>=life)break;
  runeLater(g,r,(d-.01)/60,()=>{
   if(!runeLive(e)||g.player.dead||r!==g.runes||r.resonance.get(e)!==a||
      moveStyle(g)!==key||!g.survivorCanHit(e)||e.hiddenUntil>g.time)return;
   const now=Math.round(g.time*60);
   if(now>=frame+life||r.styleCache?.get(e)?.round)return;
   const out=new Map();
   for(;next<a.queue.length&&a.queue[next].frame<now;next++){
    const h=a.queue[next],age=h.frame-frame;
    const n=Math.min(width,age+1);
    for(let i=0;i<n;i++){
     const due=frame+life+i;
     if(!a.early.has(due))a.early.set(due,new Map());
     const debit=a.early.get(due);
     debit.set(h.src,(debit.get(h.src)||0)+h.value);
    }
    out.set(h.src,(out.get(h.src)||0)+n*h.value);
   }
   for(const [id,v]of out)if(v>=1&&runeLive(e))
    g.damageEnemy(e,v,{src:id,part:m[0]+"・起式",element:"neutral",final:true,runeEcho:true,survivorSecondary:true,resonancePulse:true});
  });
 }
 return true;
}
function leadWave(g,e,r,a,key,frame){
 const form=leadForms[key];
 if(!form||a.start!==frame)return;
 const [life,,width]=a.spec;
 const beats=styleBook[key][4];
 a.early=new Map();
 const count=Math.min(width-1,form[0]);
 for(let i=0;i<count;i++){
  const delay=beats[i%beats.length][0]+Math.floor(i/beats.length)*beats[0][0];
  if(delay>=life)continue;
  runeLater(g,r,(delay-.01)/60,()=>{
   if(!runeLive(e)||g.player.dead||r!==g.runes||r.resonance.get(e)!==a||moveStyle(g)!==key||
      !g.survivorCanHit(e)||e.hiddenUntil>g.time)return;
   const now=Math.round(g.time*60),due=frame+life+i;
   if(now>=frame+life)return;
   const debit=new Map();
   for(const hit of a.queue){
    if(hit.frame<frame+i||hit.frame>=now)continue;
    debit.set(hit.src,(debit.get(hit.src)||0)+hit.value);
   }
   a.early.set(due,debit);
   for(const [src,v] of debit)if(v>=1&&runeLive(e))
    g.damageEnemy(e,v,{src,part:styleBook[key][0]+"・先發",element:"neutral",final:true,runeEcho:true,survivorSecondary:true,resonancePulse:true});
  });
 }
}
// On the next enemy, or a side enemy with fewer contacts, advance only
// that enemy's own incoming damage. No marks or reserves cross targets.
function relayOpening(r,e,key,m,a,t,h,cost){
 const rule=relayForms[key];
 if(!rule||a.round||h.resonancePulse||h.survivorEquipmentProc||h.fourClone)return;
 let focus=r.relayFocus;
 if(!focus||focus.key!==key||focus.other!==r.second||t-focus.last>360)
  focus=r.relayFocus={key,other:r.second,target:e,last:t};
 if(!runeLive(focus.target)){
  focus.target=e;focus.last=t;a.relay=true;
 }
 if(focus.target===e)focus.last=t;
 if(!a.relay&&focus.target===e)return;
 const index=m[2].indexOf(h.src);
 if(a.stepAt!==t){
  a.stepAt=t;
  const alt=a.lastSource!=null&&index!==a.lastSource;
  a.lastSource=index;
  const path=strikePaths[key];
  const step=path==="cross"&&alt?2:path==="seal"&&!(a.sigils&(1<<index))?2:
   path==="draw"&&index>0?2:path==="return"&&alt?m[4].length:1;
  a.sigils=(a.sigils||0)|(1<<index);
  a.steps=(a.steps||0)+step;
 }
 const beats=m[4],weight=beats.reduce((s,b)=>s+b[1],0);
 const earned=beats.slice(0,a.steps).reduce((s,b)=>s+b[1],0)/weight;
 a.opening=Math.max(a.opening,cost*Math.min(earned,rule[a.relay?0:1])-a.prepaid);
}

const firstForms=new Set(["69,254", "15,21", "19,21", "103,263", "264,268", "4,229", "158,160", "201", "39,40", "99,177", "165,168", "86,226", "85,227", "61,250/Katar/0", "61,250/Katar/1"]);
const impactScores={"69,254": ["短刀開口，連刺三輪後反手收刀", [[2, 2.0], [8, 1.0], [16, 1.0], [24, 1.0], [34, 1.0], [46, 1.0], [64, 1.0], [72, 2.0]], 10.0], "104,266": ["七星逐點落腳，末星加重", [[2, 1.0], [13, 1.0], [24, 1.0], [35, 1.0], [46, 1.0], [57, 1.0], [68, 2.0]], 8.0], "89,90": ["六發輪射，第六發壓軸再換彈", [[3, 2.0], [16, 2.0], [29, 2.0], [42, 2.0], [55, 2.0], [69, 3.0]], 13.0], "4,232": ["風暴連轉兩圈，橫揮返刃", [[3, 2.0], [10, 1.0], [17, 1.0], [24, 1.0], [34, 2.0], [41, 1.0], [48, 1.0], [55, 1.0], [69, 3.0]], 13.0], "3,232": ["三節鑽進，每節兩擊，拔槍再刺", [[2, 1.0], [9, 1.0], [24, 1.0], [31, 1.0], [46, 1.0], [53, 1.0], [68, 2.0], [77, 2.0]], 10.0], "117,119": ["兩次穿行各留影，激流回掃", [[2, 2.0], [8, 1.0], [14, 1.0], [29, 2.0], [35, 1.0], [41, 1.0], [62, 1.0], [70, 2.0]], 11.0], "116,323": ["放線，收線後千本逐枚散開", [[1, 3.0], [21, 2.0], [28, 1.0], [35, 1.0], [42, 1.0], [49, 1.0], [56, 1.0], [63, 1.0], [70, 1.0]], 12.0], "129,156": ["鉗制後虎爪交替突進，最後撲咬", [[3, 2.0], [12, 1.0], [19, 1.0], [26, 1.0], [33, 1.0], [40, 1.0], [47, 1.0], [54, 1.0], [68, 3.0]], 12.0], "11,237": ["縱斬三刀後橫切三刀", [[2, 2.0], [13, 1.0], [24, 2.0], [43, 2.0], [54, 1.0], [65, 3.0]], 11.0], "96,99": ["先破冰，八拳逐次加速", [[2, 2.0], [15, 1.0], [27, 1.0], [38, 1.0], [48, 1.0], [57, 1.0], [65, 1.0], [72, 1.0], [78, 2.0]], 11.0], "64,66/dual/0": ["左右刃交替三對，末刀收式", [[1, 2.0], [11, 2.0], [26, 2.0], [36, 2.0], [56, 2.0], [66, 2.0]], 12.0], "72,253": ["深淵焰先落火種，補燃後兩次延燒", [[3, 2.0], [13, 2.0], [23, 1.0], [33, 1.0], [43, 1.0], [53, 1.0], [63, 2.0], [73, 1.0], [83, 1.0], [93, 1.0], [103, 1.0], [113, 2.0], [123, 1.0], [133, 1.0]], 18.0], "15,21": ["赤焰箭點火，三輪各三顆星雨", [[3, 2.0], [16, 1.0], [26, 1.0], [36, 2.0], [66, 1.0], [76, 1.0], [86, 2.0], [116, 1.0], [126, 1.0], [136, 2.0]], 14.0], "2,232": ["吐息逐段升溫，尾焰退火前分兩波灼燒", [[4, 1.0], [10, 1.0], [16, 1.0], [22, 2.0], [28, 2.0], [34, 2.0], [40, 2.0], [46, 2.0], [52, 1.0], [58, 1.0], [95, 1.0], [107, 1.0], [119, 1.0], [131, 1.0]], 19.0], "10,236": ["五道聖雨交錯，每道兩次落點", [[1, 1.0], [9, 1.0], [33, 1.0], [41, 1.0], [65, 1.0], [73, 1.0], [97, 1.0], [105, 1.0], [129, 1.0], [137, 1.0]], 10.0], "209,212": ["烙印延燒至引爆前，餘火另燃三跳", [[4, 2.0], [10, 2.0], [16, 2.0], [22, 2.0], [28, 2.0], [34, 2.0], [40, 1.0], [46, 1.0], [52, 1.0], [58, 1.0], [115, 2.0], [127, 2.0], [139, 1.0]], 21.0], "83": ["四階酸蝕各自反應，腐蝕持續到退酸", [[4, 1.0], [18, 1.0], [32, 1.0], [46, 2.0], [60, 1.0], [74, 1.0], [88, 2.0], [102, 1.0], [116, 1.0], [130, 2.0], [144, 1.0], [158, 1.0], [172, 1.0], [186, 1.0], [200, 1.0]], 18.0], "85,227": ["藤蔓逐節纏住，再分批穿刺", [[1, 1.0], [7, 1.0], [13, 1.0], [19, 1.0], [36, 2.0], [53, 1.0], [70, 2.0], [87, 1.0], [104, 2.0], [121, 1.0], [138, 2.0], [155, 1.0]], 16.0], "66,250/Dagger/1": ["十字斬點火，三次餘燼各四跳", [[6, 3.0], [22, 2.0], [30, 1.0], [38, 1.0], [46, 1.0], [54, 1.0], [64, 1.0], [72, 1.0], [80, 1.0], [88, 1.0], [98, 1.0], [106, 1.0], [114, 1.0], [122, 1.0]], 17.0], "252,255": ["墓碑引落彗星，保留兩次墓火", [[17, 8.5], [27, 1.0], [43, 0.5], [83, 1.6], [115, 1.4]], 13.0], "103,263": ["日照蓄至正午集中爆開", [[1, 0.5], [12, 0.5], [24, 1.0], [38, 10.0], [83, 2.0]], 14.0], "138,146": ["碎冰先裂出主峰，再向兩側崩解", [[15, 8.0], [27, 0.5], [39, 0.5], [51, 0.5], [79, 0.5]], 10.0], "54,214": ["淨化刻印，懲治收印後重拳落地", [[4, 1.0], [19, 1.0], [44, 7.5], [80, 0.5]], 10.0], "165,168": ["落斧是主擊，踏擊後地面餘震", [[7, 8.5], [25, 0.6], [41, 0.5], [109, 2.4]], 12.0], "61,250/Katar/0": ["野蠻起手，十字斬交叉瞬間合擊", [[2, 0.5], [6, 0.5], [14, 1.0], [18, 7.5], [78, 0.5]], 10.0], "64,66/Dagger/0": ["永恆斬刻痕，最後一爪集中收刀", [[2, 0.5], [8, 0.5], [14, 0.5], [20, 8.3], [81, 0.2]], 10.0], "29,245": ["拉弦兩次，貫穿箭集中射出", [[4, 0.5], [16, 0.5], [35, 8.6], [81, 0.4]], 10.0], "196,326": ["飛刀定軸，兩次回旋各有去回程", [[4, 2.0], [16, 3.0], [45, 3.0], [67, 2.0]], 10.0], "158,160": ["玄鹿主枝命中，兩側分岔再散葉", [[8, 3.0], [22, 2.0], [28, 2.0], [58, 1.0], [64, 1.0], [93, 3.0]], 12.0], "9": ["飛盾先撞擊，離手一秒後回撞", [[6, 4.0], [69, 6.0]], 10.0], "136,137": ["振翅散羽，羽槍帶回散羽", [[3, 2.0], [12, 2.0], [21, 2.0], [47, 3.0], [68, 2.0]], 11.0], "71,256": ["追獵兩箭後分兩排齊射", [[2, 2.0], [16, 2.0], [39, 3.0], [45, 3.0], [71, 1.0]], 11.0], "19,21": ["七魂按星位逐次解放，尾星最重", [[2, 1.0], [13, 2.0], [24, 3.0], [35, 4.0], [46, 5.0], [57, 6.0], [68, 7.0]], 28.0], "125,126": ["五遁換印，末印集中解放", [[3, 1.0], [19, 1.0], [35, 2.0], [51, 2.0], [67, 4.0]], 10.0], "118,190": ["雷火輪替三拍後龍砲收式", [[3, 2.0], [23, 2.0], [43, 2.0], [67, 6.0]], 12.0], "44,48": ["玫瑰三拍等間隔，第三拍重音", [[1, 2.0], [32, 2.0], [63, 4.0]], 8.0], "49,205": ["赦令和謳歌輪唱，終曲延長", [[3, 3.0], [35, 3.0], [67, 4.0], [117, 2.0]], 12.0], "37,38": ["兩組四拍，第四拍重音", [[1, 1.0], [9, 1.0], [17, 1.0], [25, 2.0], [41, 1.0], [49, 1.0], [57, 1.0], [65, 2.0]], 10.0], "39,40": ["戰波切分兩組，末拍延音", [[1, 2.0], [9, 1.0], [33, 2.0], [41, 1.0], [65, 4.0], [108, 2.0]], 12.0], "111,112": ["四符巡行，黃龍壓軸", [[3, 2.0], [19, 2.0], [35, 2.0], [51, 2.0], [67, 4.0]], 12.0], "171": ["三枚手榴彈按彈跳先後引爆", [[12, 3.0], [41, 4.0], [73, 5.0]], 12.0], "162,164": ["地網四處連通後匯流", [[7, 3.0], [31, 2.0], [55, 2.0], [79, 3.0], [110, 4.0]], 14.0], "99,177": ["先碎冰，再向外傳導三次", [[6, 4.0], [27, 2.0], [48, 2.0], [69, 2.0]], 10.0], "61,250/Katar/1": ["野蠻留痕，交叉引燃後灼燒", [[4, 3.0], [13, 3.0], [28, 4.0], [80, 2.0], [117, 1.0]], 13.0], "243,244": ["逐枚引爆三個地雷，再爆餘震", [[9, 3.0], [39, 3.0], [69, 4.0], [97, 2.0]], 12.0]};
const returnArts=new Set(["4,229", "197,200", "196,326", "158,160", "9", "136,137", "30,241"]);
const duetArts=new Set(["71,256", "19,21", "125,126", "118,190", "44,48", "45,176", "49,205", "37,38", "39,40", "111,112", "207,213", "81,166", "66,250/dual/1"]);
const fieldArts=new Set(["16,216", "171", "27,164", "162,164", "99,177", "113,155", "86,226", "61,250/Katar/1", "243,244"]);
// Each entry can signal nearby plates once. Relayed signals only extend
// the next existing strike and never generate another entry.
function mine26(g,point,list,radius,beat){
 const r=g.runes;
 if(!point||!r?.styleOn||r.id!==243||r.second?.id!==244||moveStyle(g)!=="243,244")return list;
 const valid=o=>runeLive(o)&&!(o.hiddenUntil>g.time)&&g.survivorCanHit(o);
 const near=(a,b,d)=>Math.hypot(a.x-b.x,a.y-b.y)<=d&&(!g.walk?.lineClear||g.walk.lineClear(a.x,a.y,b.x,b.y));
 if(!g.enemies.some(a=>valid(a)&&adjacent24(g,a,"243,244")))return list;
 let mine=point.mine26;
 if(mine&&mine.owner!==r.second)return list;
 if(!mine){
  const dx=point.x-g.player.x,dy=point.y-g.player.y,k=64/(Math.hypot(dx,dy)||1);
  const pad={x:point.x+dx*k,y:point.y+dy*k};
  const nodes=r.mines26=(r.mines26||[]).filter(a=>a.until>=g.time&&a.owner===r.second);
  mine=point.mine26={owner:r.second,pad:near(point,pad,65)?pad:{x:point.x,y:point.y},armed:g.time+.33,until:g.time+2,inside:new Set()};
  nodes.push(mine);
 }
 const inside=new Set(g.enemies.filter(o=>valid(o)&&near(mine.pad,o,radius+128)&&near(point,o,radius+192)));
 const entry=[...inside].some(o=>!mine.inside.has(o));
 mine.inside=inside;
 if(entry&&mine.until>=g.time){
  for(const node of r.mines26||[]){
   if(node!==mine&&node.until>=g.time&&node.owner===r.second&&near(mine.pad,node.pad,256))node.lit=g.time+.55;
  }
 }
 const waiting=o=>{
  const a=r.styleCache?.get(o);
  return !(a?.key==="243,244"&&a.other===r.second&&a.bank>=a.field24?.full);
 };
 const out=new Set(list);
 if(entry||mine.lit>=g.time||mine.armed<=g.time)for(const o of inside)if(waiting(o))out.add(o);
 if(mine.lit>=g.time){
  for(const o of g.enemies)if(!out.has(o)&&waiting(o)&&valid(o)&&near(point,o,radius+224)&&[...inside].some(a=>near(a,o,96)))out.add(o);
  delete mine.lit;
 }
 return out.size>list.length?[...out]:list;
}
// One hop from the original contact set. Never relocate a boss or cross a wall.
function spread25(g,s,list,c,radius,point,beat){
 if(beat!=null&&g.runes?.id===243&&styleBook["243,244"][2].includes(s.id))return mine26(g,point,list,radius,beat);
 if(!list?.length||!g.runes?.styleOn||g.enemies.length<2)return list;
 const key=moveStyle(g);
 if(!["16,216","27,164"].includes(key)||!styleBook[key][2].includes(s.id))return list;
 const valid=o=>runeLive(o)&&!(o.hiddenUntil>g.time)&&g.survivorCanHit(o);
 const near=(a,b,d)=>Math.hypot(a.x-b.x,a.y-b.y)<=d&&(!g.walk?.lineClear||g.walk.lineClear(a.x,a.y,b.x,b.y));
 const hit=list.filter(a=>valid(a)&&near(c,a,Infinity));
 if(!hit.length)return list;
 const out=new Set(list);
 for(const o of g.enemies){
  if(out.has(o)||!valid(o)||!near(c,o,(radius||0)+(key==="16,216"?160:96)))continue;
  if(key==="16,216"){
   const eye=s.id==="ro_ag_destructive_hurricane"&&hit.some(a=>near(a,o,144))||s.id==="ro_ag_crystal_impact"&&hit.some(a=>{
    const seal=g.runes.styleCache?.get(a);
    return seal?.key===key&&seal.other===g.runes.second&&Math.round(g.time*60)-(seal.field24?.wind??-100)<42&&near(a,o,144);
   });
   if(eye)out.add(o);
  }else if(key==="27,164"){
   if(hit.some(a=>near(a,o,s.id==="ro_em_elemental_buster"?96:64)))out.add(o);
  }
 }
 return out.size>list.length?[...out]:list;
}
// Only a fresh target inside a formation may start a field sequence.
// A paid pulse debits the contributing skills of that enemy alone.
const fieldRange24={"16,216":9,"171":6,"27,164":8,"162,164":9,"139,281":7,"99,177":7,"113,155":10,"86,226":8,"61,250/Katar/1":6,"243,244":8};
function adjacent24(g,e,key){
 const range=32*fieldRange24[key];
 return g.enemies?.some(o=>o!==e&&runeLive(o)&&!(o.hiddenUntil>g.time)&&Math.hypot(o.x-e.x,o.y-e.y)<=range&&g.survivorCanHit(o)&&(!g.walk?.lineClear||g.walk.lineClear(e.x,e.y,o.x,o.y)));
}
function field24(g,e,h,value,key,m,a,r,w,t,f,cost){
 const q=a.field24,i=m[2].indexOf(h.src);
 if(key==="243,244")q.full=cost*.35;
 if(key==="16,216")q.ready=cost;
 if(key==="16,216"&&i===0&&!h.resonancePulse&&!h.runeEcho&&!h.runeLink&&!h.survivorEquipmentProc)q.wind=t;
 if(key==="113,155"&&i===0&&!h.resonancePulse&&!h.runeEcho&&!h.runeLink&&!h.survivorEquipmentProc)q.stamp=t;
 if(!h.resonancePulse&&!h.survivorEquipmentProc&&!h.fourClone&&q.at!==t){
  q.cross=q.last!=null&&i!==q.last;
  if(key==="243,244"||key==="113,155"||key==="162,164"){
   // Neighbours send signals, never damage. No recursion on a relayed signal.
   for(const other of g.enemies){
    if(other===e||!runeLive(other)||other.hiddenUntil>g.time)continue;
    const seal=w.get(other),node=seal?.field24;
    if(!node||seal.key!==key||seal.other!==r.second||t-node.at>90||node.at==null)continue;
    const dx=other.x-e.x,dy=other.y-e.y,span=key==="113,155"?224:key==="243,244"?96:144;
    if(Math.hypot(dx,dy)>span||g.walk?.lineClear&&!g.walk.lineClear(e.x,e.y,other.x,other.y))continue;
    if(key==="113,155"){
     const axis=(Math.round(2*Math.atan2(dy,dx)/Math.PI)+4)%4;
     q.faces|=1<<axis;node.faces|=1<<((axis+2)%4);
    }else if(key==="243,244"){
     if(t!==node.at){node.spark=t+24;q.spark=t+24}
    }else{node.wire=t+30;q.wire=t+30}
   }
  }
  q.last=i;q.at=t;q.mask|=1<<i;q.contacts++;
 }
 // Recycle the contact share into the same target’s crystal pool.
 if(key==="16,216")f=0;
 const stored=value*(1-f);
 a.at=t;a.bank+=stored;a.groups.set(h.src,(a.groups.get(h.src)||0)+stored);
 // The original skill combination and cooldown still govern resonance and aim.
 // Charge records contact progress only. All damage debits use a.bank.
 if(!h.resonancePulse&&styleReady(m,a.state,t,h.src))a.primed=t;
 q.charge=(q.charge||0)+stored;
 if(!h.resonancePulse&&a.primed===t&&t>=a.until&&q.charge>=cost*.95){
  q.charge=Math.max(0,q.charge-cost);
  a.round=(a.round||0)+1;a.until=t+styleTiming[key][0];a.state=styleStart();
 }
 /*receipt*/
 if(!q.active){
  q.active=true;
  const close=adjacent24(g,e,key);
  const start=key==="243,244"?(close?Math.max(5,(q.fired??-10)+10-t):14):key==="113,155"?4+3*q.face:key==="171"?11:key==="86,226"?8:3;
  runeLater(g,r,start/60,pulse);
 }
 function pulse(){
  if(g.runes!==r||r.second!==a.other||w.get(e)!==a||moveStyle(g)!==key||!runeLive(e))return;
  const now=Math.round(g.time*60);
  if(!g.survivorCanHit(e)||e.hiddenUntil>g.time){q.active=false;return}
  const step=q.step++,linked=!!(q.mask&(q.mask-1));
  let lag,unit,part;
  switch(key){
   case "16,216": { // Eye, outer ring, returning crystal
    const ring=step%3;
    lag=[2.5,3.5,step%12===11?2:3][ring];unit=ring===2?1/104:1/133.5;
    part=ring===2?"晶核碎裂":"風眼迴旋";break;
   }
   case "171": { // pin, bounce, fragmentation
    const hop=step%3;
    lag=hop===0?6:hop===1?10:20;unit=[1/16,1/12,1/7][hop];part=["引信點火","彈跳爆破","破片散射"][hop];break;
   }
   case "27,164":
    lag=q.cross?6:step%2?7:6;unit=step%2?1/40:1/51;part=step%2?"折射回波":"元素折光";break;
   case "162,164":
    lag=linked||q.wire>=now?7:11;unit=q.last===1?1/9:1/12;part=["雷網傳導","心靈接地","毒沼放電","火線延燒"][q.last??0];break;
   case "139,281":
    lag=step%2?14:q.last===2?3:5;unit=step%2?1/9:1/14;part=step%2?"雷鳴回震":"穿刺導雷";break;
   case "99,177":
    lag=step%3===0?5:q.last===1?10:13;unit=step%3===0?1/8:1/15;part=step%3===0?"冰晶裂解":"碎冰引雷";break;
   case "113,155": {
    const face=(q.face+step)%4;
    const onAxis=q.faces&(1<<face);
    if(onAxis)q.faces&=~(1<<face);
    lag=onAxis?9:linked?12:15;unit=1/13;part=["東方青龍","南方朱雀","西方白虎","北方玄武"][face];break;
   }
   case "86,226":
    const lit=step%3===2||q.last===0&&linked;lag=lit?17:8;unit=lit?1/9:1/16;part=lit?"星塵連爆":"粉塵火花";break;
   case "61,250/Katar/1":
    const burn=step%2||q.last===2&&q.cross;lag=burn?18:6;unit=1/15;part=burn?"爪痕引燃":"十字裂傷";break;
   case "243,244": {
    const dual=linked||q.cross||q.spark>=now;
    // Cross-ignite adjacent loaded mines. Only this target's fuse pays.
    const paired=a.bank>=cost*0.3333333333333333?g.enemies.filter(o=>{
     if(o===e||!runeLive(o)||o.hiddenUntil>g.time||!g.survivorCanHit(o))return false;
     const other=w.get(o);
     return other?.key===key&&other.other===r.second&&other.field24&&other.bank>=cost*0.3333333333333333&&
      Math.hypot(o.x-e.x,o.y-e.y)<=192&&(!g.walk?.lineClear||g.walk.lineClear(e.x,e.y,o.x,o.y));
    }):[];
    // A new trap can arm immediately, but cannot bypass the previous fuse.
    q.fired=now;
    lag=9.5;unit=paired.length?1/42:1/43;
    part=paired.length?"雙閘對爆":dual&&step%2?"副雷連爆":"磐石觸發";break;
   }
  }
  const amount=Math.min(cost*unit,a.bank);
  if(amount>=1){
   const fraction=amount/a.bank;
   /*debit24*/
   a.bank-=amount;
   for(const [src,amt]of a.groups){
    if(fraction===1)a.groups.delete(src);else a.groups.set(src,amt*(1-fraction));
    if(amt*fraction>=1&&runeLive(e))g.damageEnemy(e,amt*fraction,{src,part,element:"neutral",final:true,runeEcho:true,survivorSecondary:true,resonancePulse:true,styleFinish:true});
   }
   a.impact=now;r.lastStyleImpact={target:e,frame:now};
  }
  if(q.contacts||a.bank>=1){
   q.contacts=0;q.cross=false;q.mask=0;
   runeLater(g,r,lag/60,pulse);
  }else{q.active=false;if(!g.enemies?.some(other=>other!==e&&runeLive(other)))delete a.field24;}
 }
 return value*f;
}
// Retain the caster's cadence only. Every new enemy starts with an empty account.
const transitions27={"72,253": [2, 243, 3, 12, [31, 111], 243, 186], "15,21": [2, 165, 3, 12, [25, 90], 234, 177], "16,216": [5, 112, 11, 29, [17, 45], 266, 213], "19,21": [4, 194, 7, 18, [36, 99], 194, 177], "103,263": [1, 102, 8, 37, [15, 34], 278, 194], "104,266": [0, 71, 2, 22, [15, 27], 307, 251], "264,268": [1, 117, 10, 37, [22, 52], 289, 210], "171": [5, 149, 14, 30, [30, 84], 204, 179], "89,90": [0, 73, 2, 23, [18, 28], 190, 259], "2,232": [2, 247, 4, 15, null, 247, 186], "4,232": [0, 83, 2, 28, [16, 22], 147, 239], "3,232": [0, 128, 4, 26, [22, 83], 198, 155], "125,126": [4, 142, 6, 20, null, 178, 164], "197,200": [3, 95, 7, 27, [21, 36], 178, 240], "196,326": [3, 109, 7, 24, [15, 37], 157, 152], "117,119": [0, 72, 2, 23, [15, 32], 124, 241], "45,176": [4, 232, 8, 19, null, 232, 186], "129,156": [0, 106, 4, 23, [19, 49], 209, 165], "11,237": [0, 91, 4, 27, [21, 34], 216, 186], "9": [3, 96, 2, 24, [21, 36], 213, 214], "10,236": [2, 254, 2, 15, [43, 118], 254, 186], "27,164": [5, 103, 13, 25, [15, 36], 210, 179], "201": [1, 96, 5, 39, [13, 33], 205, 207], "49,205": [4, 244, 5, 18, [21, 62], 280, 180], "37,38": [4, 101, 6, 22, [24, 54], 195, 173], "151,152": [1, 171, 24, 38, null, 237, 199], "136,137": [3, 98, 4, 27, [24, 60], 180, 218], "139,281": [5, 125, 8, 28, [29, 82], 199, 231], "99,177": [5, 233, 11, 30, null, 233, 186], "111,112": [4, 178, 7, 17, [32, 114], 178, 185], "209,212": [2, 243, 4, 13, null, 243, 186], "207,213": [4, 118, 6, 18, [22, 51], 218, 197], "54,214": [1, 93, 7, 35, [15, 27], 247, 229], "165,168": [1, 144, 12, 39, [26, 43], 330, 202], "81,166": [4, 113, 6, 21, [23, 58], 268, 219], "86,226": [5, 122, 8, 26, [22, 69], 218, 223], "85,227": [2, 209, 2, 10, [41, 97], 225, 182], "64,66/Dagger/0": [1, 121, 19, 36, [26, 55], 230, 186], "61,250/Katar/1": [5, 124, 5, 31, [20, 63], 246, 179], "66,250/Dagger/1": [2, 87, 3, 10, [15, 21], 219, 264], "66,250/dual/1": [4, 82, 3, 15, [14, 25], 251, 196], "30,241": [3, 210, 7, 25, [29, 103], 210, 186], "83": [2, 244, 4, 12, [32, 126], 267, 203], "44,48": [4, 143, 6, 17, [24, 63], 208, 173], "113,155": [5, 158, 6, 22, [17, 57], 199, 216], "96,99": [0, 102, 4, 22, [18, 38], 215, 215]};
function hand27(g,r,key,e,t){
 const old=r.lastOpponent27;
 return old&&old.key===key&&old.slot===r.second&&old.enemy!==e&&!runeLive(old.enemy)&&t-old.t<=(key==="113,155"?900:360)&&!g.enemies?.some(x=>x!==e&&runeLive(x));
}
function follow27(g,e,h,value,key,m,a,r,w,t,f,cost){
 const q=a.change27,[kind,rush,opening,pause,,recovery,span27]=transitions27[key];
 const src=m[2].indexOf(h.src);
 if(!h.resonancePulse&&!h.runeEcho&&!h.survivorEquipmentProc&&q.last!==t){
  q.switch=q.src!==undefined&&q.src!==src;
  q.last=t;q.src=src;q.mask|=1<<src;q.contacts++;
 }
 const stored=value*(1-f);
 a.at=t;a.bank+=stored;a.groups.set(h.src,(a.groups.get(h.src)||0)+stored);
 if(!h.resonancePulse&&styleReady(m,a.state,t,h.src))a.primed=t;
 /*receipt*/
 if(!q.pending){
  q.pending=true;
  const last=r.lastStyleImpact;
  const grace=last&&last.target!==e&&!runeLive(last.target)?last.frame+(last.recovery27??60)-t:0;
  runeLater(g,r,(Math.max(1,opening,grace,(q.due||0)-t)-.01)/60,pulse);
 }
 function pulse(){
  if(g.runes!==r||a.other!==r.second||w.get(e)!==a||moveStyle(g)!==key||!runeLive(e))return;
  const now=Math.round(g.time*60);
  if(!g.survivorCanHit(e)||e.hiddenUntil>g.time){q.pending=false;return}
  const complete=key==="89,90"&&q.passes>=.94||key==="4,232"&&q.passes>=.88||key==="201"&&q.passes>=.90;
  const forming=!complete&&now-(q.rising??q.start)<span27;
  // A late sigil consumes the current enemy's paid energy only. Rejoin at the binding beat.
  const array=key==="113,155";
  if(array&&q.bond18==null&&a.bank>=cost*.14){
   q.bond18=now;
   q.broken18=now-q.start>=48||q.afterLapse18;
  }
  const rejoin=array&&q.broken18&&now-q.bond18<216;
  const period=rejoin&&!(q.passes>=1.20)?124:array&&q.step>=2&&!q.broken18?(q.passes>=1.20?285:forming?204:226):(forming?rush:recovery);
  const beats=m[4],i=q.step++%beats.length,[delay,weight]=beats[i];
  const span=beats[beats.length-1][0],next=beats[i+1]?.[0];
  const total=beats.reduce((s,v)=>s+v[1],0);
  let lag,unit,part;
  switch(kind){
   case 0:{ // accelerate as a skilled combo builds, then reset after a finisher
    const finish=i===beats.length-1;
    lag=finish?pause:Math.max(4,Math.min(16,next-delay+3));
    unit=weight/total*(pause+span*.6+beats.length*3)/period;
    part=finish?"收刀":"連段";break;
   }
   case 1:{ // build up to a delayed strike instead of paying on initial contact
    const fin=q.step%3===0;
    lag=fin?pause:q.step%3===1?16:24;
    unit=(pause+40)/period*(fin?.58:q.step%3===1?.16:.26);
    part=fin?"蓄滿":"起勢";break;
   }
   case 2:{ // persistent ticks, linked to the spacing of the actual spell
    lag=pause;unit=lag/period;
    part="餘波";break;
   }
   case 3:{ // travel and return
    const back=q.step%2===0;
    lag=back?pause:Math.min(span,31);unit=(pause+Math.min(span,31))/period*(back?.58:.42);
    part=back?"折返":"追擊";break;
   }
   case 4:{ // shorter answer after a skill change
    const response=q.step%2===0;
    lag=response?pause:q.switch?12:20;unit=(pause+18)/period*(response?.61:.39);
    part=response?"應拍":"前拍";break;
   }
   case 5:{ // mark, prime, ignite
    const beat=(q.step-1)%3;
    lag=[10,16,pause][beat];unit=(pause+26)/period*[.22,.24,.54][beat];
    part=["落印","連結","起爆"][beat];break;
   }
  }
  if([0,1,3].includes(kind)&&q.rising==null&&a.bank>=cost*.055)q.rising=Math.min(now,q.start+55);
  const amount=Math.min(cost*unit,a.bank);
  if(amount>=1){
   q.passes=(q.passes||0)+amount/cost;
   const fraction=amount/a.bank;
   part=m[0]+"・"+part;
   /*debit*/
   a.bank-=amount;
   for(const [src,amt]of a.groups){
    if(fraction===1)a.groups.delete(src);else a.groups.set(src,amt*(1-fraction));
    if(amt*fraction>=1&&runeLive(e))g.damageEnemy(e,amt*fraction,{src,part,element:"neutral",final:true,runeEcho:true,survivorSecondary:true,resonancePulse:true,styleFinish:true});
   }
   a.impact=now;r.lastStyleImpact={target:e,frame:now,recovery27:Math.max(lag,kind===1?36:kind===3?30:kind===5?26:14)};
  }
  q.due=now+lag;
  if(q.contacts||a.bank>=1){
   q.contacts=0;q.switch=false;runeLater(g,r,(lag-.01)/60,pulse);
  }else q.pending=false;
 }
 return value*f;
}
const crest27={"10,236": [0.835, [[1, 1], [14, 2], [25, 3], [36, 3], [48, 2], [58, 1]]], "85,227": [0.86, [[3, 1], [10, 1], [18, 2], [33, 3], [53, 4]]], "129,156": [0.95, [[3, 2], [7, 1], [11, 1], [15, 1], [24, 6]]], "11,237": [0.945, [[2, 4], [18, 4], [23, 2]]], "83": [0.68, [[4, 1], [18, 2], [32, 3], [46, 4]]], "61,250/Katar/1": [0.8, [[4, 4], [13, 3], [29, 4]]], "116,323": [0.938, [[1, 4], [24, 1], [28, 1], [32, 1], [36, 1], [40, 1], [44, 1]]], "15,21": [0.86, [[3, 2], [16, 3], [48, 5]]], "89,90": [0.95, [[3, 1], [7, 1], [11, 1], [15, 1], [19, 1], [33, 5]]], "99,177": [0.95, [[6, 4], [19, 2], [32, 2], [45, 2]]], "104,266": [0.94, [[2, 1], [8, 1], [14, 1], [20, 1], [26, 1], [32, 1], [38, 4]]], "4,232": [0.938, [[3, 2], [10, 1], [17, 1], [24, 1], [34, 2], [39, 1], [45, 1]]], "9": [0.95, [[5, 3], [33, 2], [48, 4]]], "117,119": [0.95, [[2, 2], [6, 2], [14, 1], [25, 3]]], "37,38": [0.955, [[1, 1], [6, 1], [11, 1], [16, 2], [28, 1], [33, 1], [38, 1], [43, 2]]], "136,137": [0.94, [[3, 2], [17, 3], [51, 4]]], "243,244": [0.78, [[5, 2], [16, 1], [26, 3], [39, 2], [53, 3]]], "69,254": [0.951, [[2, 1], [5, 2], [9, 3], [13, 4]]], "209,212": [0.78, [[4, 1], [16, 3], [28, 3], [43, 3], [55, 2]]]};
// Per-core recovery, never the independent skill delay. Charge is paid from the current opponent.
const intro28={"71,256": [-19, -12, -14], "252,255": [-32, -26, -22, -12], "69,254": [13, 9, 7, 16, 13, 8], "15,21": [12, 11, 8], "19,21": [-22, -15, -20], "103,263": [-23, -19, -18, -12], "104,266": [34, 24, 17, 13, 9], "89,90": [23, 25, 18, 10], "4,232": [14, 15], "3,232": [-12, -15], "196,326": [-9, -6], "118,190": [-17, -15, -16, -12], "44,48": [-18, -9, -14], "45,176": [-22, -16, -16, -12], "158,160": [-27, -22, -24], "11,237": [-9, -7], "9": [-15, -11], "201": [-15, -18, -12], "138,146": [-20, -18, -16, -14], "151,152": [-29, -23, -18, -17], "134,143": [55, 52, 39, 25, 17], "136,137": [-13, -10], "111,112": [15, 11], "55,207": [-26, -21, -14], "54,214": [-15, -12], "165,168": [-19, -22, -16], "83": [18, 22, 18], "86,226": [-17, -18, -15], "85,227": [32, 32, 26, 14], "61,250/Katar/0": [-8, -12], "64,66/Dagger/0": [-15, -16, -17], "64,66/dual/0": [23, 21, 17, 12], "29,245": [-20, -16, -12], "30,241": [-24, -15, -12], "10,236": [22, 20, 19, 12], "96,99": [18, 16, 9], "209,212": [16, 12, 10], "72,253": [18, 20, 14]};
// Opening chains only. Once the enemy changes, the existing handover handles new contacts.
function cadence28(g,e,a,key,contact,r){
 const v=intro28[key];
 if(!v||!a.alone28||a.round>v.length||g.enemies?.some(o=>o!==e&&runeLive(o)))return;
 // Preserve source-specific finishers, including interleaved blade and hammer requirements.
 let offset=v[a.round-1];
 switch(key){
 case "104,266": if(contact.last===1)offset-=6;break; // The double kick places two stars
 case "134,143": if(contact.last===1)offset-=8;break; // Bite instead of building another claw chain
 case "45,176": if(contact.y)offset-=5;break; // Mark connects directly to the answering bar
 case "196,326": if(contact.y)offset-=3;break; // Reverse spin after axle
 case "89,90": if(contact.last===1)offset-=7;break; // Single round reloads
 case "165,168": if(contact.last===2)offset-=6;break;
 case "103,263": if(contact.last===2)offset-=6;break;
 case "4,232": if(contact.last===1)offset-=4;break;
 case "66,250/Dagger/1": if(a.embers)offset-=4;break;
 }
 a.until+=offset;
}

const flow28={"72,253": [2, -20, 46, 2], "71,256": [4, 20, 74, 2], "252,255": [1, 18, 80, 2], "69,254": [0, -6, 55, 4], "15,21": [2, -14, 43, 3], "16,216": [5, -4, 48, 3], "19,21": [4, 15, 75, 2], "103,263": [1, 20, 83, 2], "104,266": [0, -6, 55, 3], "264,268": [1, 11, 80, 2], "171": [5, -6, 53, 3], "89,90": [0, -13, 58, 3], "2,232": [2, -13, 43, 2], "4,232": [0, -8, 52, 3], "4,229": [3, 18, 82, 2], "3,232": [0, 17, 84, 2], "125,126": [4, 6, 68, 4], "197,200": [3, 0, 62, 4], "196,326": [3, -5, 65, 3], "118,190": [4, 9, 76, 2], "117,119": [0, -7, 58, 3], "116,323": [0, -8, 55, 3], "44,48": [4, 20, 80, 2], "45,176": [4, -15, 51, 2], "158,160": [3, 10, 77, 2], "129,156": [0, -12, 56, 3], "11,237": [0, -15, 55, 2], "9": [3, 9, 74, 2], "10,236": [2, -15, 46, 2], "27,164": [5, -8, 46, 3], "162,164": [5, -9, 51, 3], "201": [1, 17, 81, 2], "49,205": [4, -4, 59, 3], "37,38": [4, 15, 82, 2], "39,40": [4, 8, 69, 4], "138,146": [1, 18, 76, 2], "151,152": [1, 21, 80, 2], "134,143": [0, 18, 52, 3], "136,137": [3, 8, 71, 2], "139,281": [5, -8, 54, 3], "96,99": [0, -10, 59, 2], "99,177": [5, -6, 54, 3], "113,155": [5, -5, 51, 4], "111,112": [4, -8, 55, 3], "209,212": [2, -6, 46, 3], "207,213": [4, 7, 57, 3], "55,207": [1, 19, 82, 2], "54,214": [1, 15, 79, 2], "165,168": [1, 25, 84, 2], "81,166": [4, -4, 62, 3], "83": [2, -27, 44, 3], "86,226": [5, 10, 70, 2], "85,227": [2, -20, 49, 3], "61,250/Katar/0": [1, 20, 84, 2], "64,66/Dagger/0": [1, 17, 81, 2], "64,66/dual/0": [0, -16, 56, 3], "61,250/Katar/1": [5, -13, 50, 2], "66,250/Dagger/1": [2, -16, 48, 2], "66,250/dual/1": [4, -8, 58, 3], "29,245": [1, 18, 80, 2], "30,241": [3, 25, 75, 2], "243,244": [5, -4, 48, 3]};
function lead28(g,e,h,key,m,a,t,cost){
 const v=flow28[key];if(!v)return;
 if(a.alone28===undefined)a.alone28=!g.enemies?.some(o=>o!==e&&runeLive(o));
 if(!a.alone28||a.round||h.resonancePulse||h.fourClone||h.survivorEquipmentProc||h.runeEcho||h.runeLink||a.note28===t)return;
 const [kind,,limit]=v;
 const i=m[2].indexOf(h.src),alt=a.src28!==undefined&&a.src28!==i;
 const newMark=!(a.mask28&(1<<i));
 a.mask28|=1<<i;a.note28=t;a.src28=i;a.first28??=t;
 a.count28=(a.count28||0)+1;
 const k=a.count28;
 let portion;
 switch(kind){
 case 0:portion=(k+(alt?2:0))/5;break;
 case 1:portion=i||k>1?1:.71;break;
 case 2:portion=(1+Math.floor((t-a.first28)/18))/5;break;
 case 3:portion=k>1||i?1:.55;break;
 case 4:portion=alt?1:k/3;break;
 case 5:portion=k>1&&newMark?1:k/4;break;
 }
 a.opening=Math.max(a.opening,cost*limit/100*Math.min(1,portion)-a.prepaid);
}
function recover28(g,e,a,key,contact){
 const v=flow28[key];if(!a.alone28||!v||a.round<v[3]||g.enemies?.some(o=>o!==e&&runeLive(o)))return;
 const [kind,delta]=v;
 // The core's existing readiness test determines which technique has actually finished.
 const shift=Math.sign(delta)*Math.min(6,Math.abs(delta));
 switch(kind){
 case 0:a.until+=delta+(contact.last===1?0:-shift);break;
 case 1:a.until+=delta+(a.round%3===0?shift:0);break;
 case 2:a.until+=delta+(a.round===v[3]?-shift:0);break;
 case 3:a.until+=delta+(a.round%2?shift:-shift);break;
 case 4:a.until+=delta+(contact.last===0?shift:-shift);break;
 case 5:a.until+=delta+(contact.y?-shift:0);break;
 }
}
function entry28(g,e,key){
 if(g.enemies?.some(o=>o!==e&&runeLive(o)))return;
 return {"252,255":[5,3],"103,263":[6,2],"264,268":[6,2],"158,160":[8,2],"9":[4,2],"138,146":[6,2],"151,152":[6,2],"136,137":[5,2],"55,207":[6,2],"64,66/Dagger/0":[4,2],"243,244":[7,1],"96,99":[5,2],"196,326":[6,3],"45,176":[4,2],"27,164":[8,2]}[key]
}

function moveSettle(g,e,h,value){
 if(!runeLive(e)||!(value>0)||h.styleFinish)return value;
 const key=moveStyle(g),m=styleBook[key];
 if(!m||!m[2].includes(h.src))return value;
 if(key==="103,263"&&!h.runeEcho&&!h.runeLink&&!h.resonancePulse&&!h.fourClone&&!h.survivorEquipmentProc){
  const mark=g.runes.solarMark18;
  if(mark&&mark.e!==e&&g.time-mark.time<=.3&&runeLive(mark.e)&&mark.src===h.src)
   g.runes.solarLight18=g.time+3;
  g.runes.solarMark18={e,time:g.time,src:h.src};
 }
 const r=g.runes,w=r.styleCache??=new WeakMap(),t=Math.round(g.time*60);
 let a=w.get(e);
 if(!a||a.key!==key||a.other!==r.second||t-a.at>360){
  a={key,other:r.second,at:t,until:0,bank:0,groups:new Map(),state:styleStart()};w.set(e,a);
 }
 const [cd,f,scale]=styleTiming[key],cost=styleStat(g.stats.ext.renewalLoadout,m[3])*scale*1e10;
 if(!(cost>0&&Number.isFinite(cost)))return value;
 if(!h.resonancePulse&&!h.runeEcho&&!h.survivorEquipmentProc&&!h.fourClone&&!h.runeLink&&branchRule[key]){
  const i=m[2].indexOf(h.src);
  if((key==="69,254"&&i===1)||(key==="4,232"&&i===2)||(key==="197,200"&&i===3)||(key==="134,143"&&i===1)||(key==="96,99"&&i===1)){
   a.linkUntil=g.time+({ "69,254":1.2,"4,232":.9,"197,200":2,"134,143":1.6,"96,99":.65 }[key]||1);
  }
 }
   // The duel sequence belongs to one enemy. Sharing a target area keeps
 // the previous area rotation so independent finishers cannot converge.
 if(a.focusAt==null&&["165,168","64,66/Dagger/0","66,250/dual/1","201","96,99","64,66/dual/0","66,250/Dagger/1","86,226","209,212","207,213"].includes(key)){
  a.focusAt=t;
  a.duel=!g.enemies?.some(x=>x!==e&&runeLive(x));
 }
 const focused=a.duel===true;
 if(focused&&!h.resonancePulse&&!h.runeEcho&&!h.runeLink&&!h.survivorEquipmentProc&&!h.fourClone){
  if(key==="209,212"&&h.src==="ro_iq_first_brand"||key==="207,213"&&h.src==="ro_iq_third_consecration"){
   // Separate brands charge a wick. Close contacts consume it more quickly.
   if(a.branded!==t){
    a.firstBrand??=t;const stamps=a.wick??=[];
    stamps.push(t);
    while(stamps.length&&t-stamps[0]>=1200)stamps.shift();
    a.branded=t;
   }
  }
 }
 professionAssist(g,e,h,value,key,a,t);
 if(fieldRange24[key]){
  if(a.opening===undefined&&!a.field24&&adjacent24(g,e,key)){
   const theta=Math.atan2(e.y-g.player.y,e.x-g.player.x);
   a.field24={step:0,mask:0,contacts:0,face:(Math.round(2*theta/Math.PI)+4)%4};
  }
  if(a.field24)return field24(g,e,h,value,key,m,a,r,w,t,f,cost);
 }
 if(transitions27[key]){
  if(a.switched27===undefined){
   a.switched27=hand27(g,r,key,e,t)||!!r.resonance?.get(e)?.handover27;
   if(a.switched27)a.change27={start:t,contacts:0,mask:0,step:0,afterLapse18:key==="113,155"&&t-(r.lastStyleImpact?.frame??t)>150};
  }
  r.lastOpponent27={key,slot:r.second,enemy:e,t};
  if(a.change27)return follow27(g,e,h,value,key,m,a,r,w,t,f,cost);
 }
 // Pay the opening beats out of actual incoming damage. A target never lends damage to another.
 const held=value*(1-f);
 if(a.opening===undefined){
  const beats=m[4],weight=beats.reduce((sum,item)=>sum+item[1],0);
  const early=beats.filter(([tick])=>tick<=18).reduce((sum,item)=>sum+item[1],0);
  a.opening=["243,244"].includes(key)?0:Math.min(early/weight,.5)*cost;a.prepaid=0;
 }
 // Avoid combining a defeated target's last strike and the next opener in the same second.
 const last=r.lastStyleImpact;
 const overlap=last&&last.target!==e&&!runeLive(last.target)&&t-last.frame<60;
  const path=strikePaths[key];
 if(firstForms.has(key)&&!a.round&&!h.resonancePulse&&!h.runeLink&&!h.survivorEquipmentProc&&!h.fourClone){
  // The first named skill opens the sequence. Only distinct contacts can advance it.
  const index=m[2].indexOf(h.src),beats=m[4];
  if(!r.entryTarget)r.entryTarget=e;
  if(e===r.entryTarget&&a.entryAt!==t){
   const alternate=a.entrySource!=null&&a.entrySource!==index;
   const newSeal=!(a.entryMask&(1<<index));
   const gain=path==="draw"&&index>0||path==="seal"&&newSeal||path==="cross"&&alternate?2:1;
   a.entryMask=(a.entryMask||0)|(1<<index);a.entryAt=t;a.entrySource=index;
   a.entryStage=(a.entryStage||0)+gain;
   const weight=beats.reduce((sum,v)=>sum+v[1],0);
   const earned=beats.slice(0,a.entryStage).reduce((sum,v)=>sum+v[1],0);
   const front=beats.filter(v=>v[0]<=60).reduce((sum,v)=>sum+v[1],0);
   a.opening=Math.max(a.opening,Math.min(.88,earned/weight,front/weight-.04)*cost-a.prepaid);
  }
 }
 if(path){
  // Only direct skill contacts can unlock another part. Echoes may fund it.
  const direct=!h.resonancePulse&&!h.survivorEquipmentProc&&!h.fourClone;
  const index=m[2].indexOf(h.src),beats=m[4],n=beats.length;
  const chain=a.chain??={start:t,at:-1,src:-1,mask:0,step:0};
  if(direct&&chain.at!==t){
   const changed=chain.src>=0&&index!==chain.src;
   const fresh=!(chain.mask&(1<<index));
   const elapsed=t-chain.start;
   switch(path){
    case "draw":chain.step+=index===0?1:2;break;
    case "cross":chain.step+=changed?2:1;break;
    case "echo":chain.step=Math.max(chain.step,beats.filter(([d])=>d<=elapsed).length)+(changed?1:0);break;
    case "return":chain.step=elapsed>=beats[n-1][0]||changed?n:Math.max(1,chain.step);break;
    case "seal":chain.step+=fresh?2:1;break;
   }
   chain.at=t;chain.src=index;chain.mask|=1<<index;
  }
  const lastHit=a.impact??-1000;
  const ready=t>=(a.resumeAt||0)&&t-lastHit>=60&&!overlap;
  const round=a.round||0;
  // A normal completed combination keeps its full final strike. Recover a stalled one in steps.
  const stalled=round&&t>=a.until+beats[0][0];
  if(ready&&chain.step>0&&(!round||round%3===1||stalled)){
   const stage=Math.min(n,chain.step);
   if(stage>(a.stage||0)){
    let whole=0,earned=0;
    for(let j=0;j<n;j++){whole+=beats[j][1];if(j<stage)earned+=beats[j][1]}
    const cap=path==="seal"?.80:path==="return"?.84:path==="echo"?.82:path==="cross"?.86:.88;
    a.opening=Math.max(a.opening,Math.min(cap,earned/whole,beats.filter(([d])=>d<=60).reduce((s,b)=>s+b[1],0)/whole-.04)*cost-a.prepaid);
    a.stage=stage;
   }
  }
 }
 relayOpening(r,e,key,m,a,t,h,cost);
 // A relay cross-cut pays from the present seal only. Powder can expose the first spark.
 if(key==="197,200"&&r.singleShadow&&r.bladeRelay&&r.bladeTarget===e&&a.markAt==null){
  // Remember the footwork of interrupted seals, never their stored damage.
  a.markAt=t;
  const interrupted=r.sealOpen;
  r.stumbles=Math.max(0,Math.min(3,(r.stumbles||0)+(interrupted?2:-1)));
  r.sealOpen=true;
 }
 if(key==="197,200"&&r.singleShadow&&r.bladeRelay&&r.bladeTarget===e&&!a.round&&a.stage>=3)
  a.opening=Math.max(a.opening,0.94*cost-a.prepaid);
 if(focused&&key==="86,226"&&a.round&&t>=a.resumeAt&&t-a.impact>=61&&a.state.x>=1)
  a.opening=Math.max(a.opening,.47*cost-a.prepaid);
 // The return blade crosses the new mark before it comes back.
 // Fund this pass from fresh hits; subtract the prepayment at frame 77.
 if(key==="197,200"&&r.singleShadow&&r.bladeRelay&&r.bladeTarget===e&&a.round===1){
  const phase=t-a.until+cd;
  const gather=t-phase-a.markAt;
  const draw=r.stumbles?(gather>=228?26:gather>=205?36:49):gather>=240?26:gather>=228?32:46;
  if(phase>=draw&&phase<77)a.opening=Math.max(a.opening,cost*Math.min(r.stumbles?(gather>=255?.27:gather>=228?.23:.16):gather>=240?.23:gather>=228?.19:.125,.055*(1+Math.floor((phase-draw)/6)))-a.prepaid);
 }
 // Off-hand sparks light the next cross after the first blade clears.
 if(focused&&key==="66,250/dual/1"&&a.round&&t-a.impact>=61&&t>=a.resumeAt&&a.state.x>0)
  a.opening=Math.max(a.opening,.36*cost-a.prepaid);
 // R13. Track actual skill contacts, never synthesise a cast from a periodic tick.
 if(!h.resonancePulse&&!h.fourClone&&!h.survivorEquipmentProc&&a.noteFrame!==t){
  const i=m[2].indexOf(h.src);
  if(returnArts.has(key)){
   const old=r.lastQuarry;
   if(!old||old.target!==e||old.key!==key){
    a.handoff=!!old&&old.key===key&&old.slot===r.second&&!runeLive(old.target)&&t-old.at<=360;
    r.lastQuarry={target:e,key,slot:r.second};
   }
   r.lastQuarry.at=t;
   if(a.handoff){
    const changed=a.note!=null&&a.note!==i;
    a.passes=(a.passes||0)+1;
    a.turns=(a.turns||0)+(changed?1:0);
   }
  }else if(fieldArts.has(key)){
   if(g.enemies?.some(o=>o!==e&&runeLive(o))){
    a.mesh=true;
    a.stakes=(a.stakes||0)+1;
    a.cells=(a.cells||0)|(1<<i);
    const cross=(a.cells&(a.cells-1))!==0;
    let share=0;
    switch(key){
     case "171": if(a.stakes>=3&&!a.round)share=.46;break;
     case "86,226": if(cross||a.stakes>=3)share=.66;break;
     case "61,250/Katar/1": if(i===1||i===2)share=.61;break;
     case "243,244":
      if(!a.round&&a.stakes>=2)share=cross?.68:.54;
      if(a.round&&t<a.resumeAt){
       const phase=t-a.until+cd;
       const pin=phase>=126?.14:phase>=62?.07:0;
       if(pin)a.opening=Math.max(a.opening,cost*pin-a.prepaid);
      }
      break;
    }
    if(share&&(!a.round||t>=a.resumeAt))a.opening=Math.max(a.opening,cost*share-a.prepaid);
   }
  }else if(duetArts.has(key)&&!h.runeEcho&&!h.runeLink){
   if(a.note!==undefined&&a.note!==i){
    a.answer=[a.note,i];
   }
  }
  if(returnArts.has(key)||fieldArts.has(key)||duetArts.has(key)&&!h.runeEcho&&!h.runeLink){a.noteFrame=t;a.note=i}
 }
 lead28(g,e,h,key,m,a,t,cost);
 if(key==="104,266"&&a.alone28&&!a.round&&a.first28!=null)a.until=Math.max(a.until,a.first28+242);
 if(key==="162,164"&&a.alone28&&a.round>=3)a.opening=Math.min(a.opening,Math.max(0,.63*cost-a.prepaid));
 // Leave a full response to the cantor rather than overlapping the next verse with the solo.
 if(key==="49,205"&&a.alone28&&a.round>=3)a.opening=Math.min(a.opening,Math.max(0,.56*cost-a.prepaid));
 const advance=overlap?0:Math.min(held,a.opening);

 if(a.handoff&&advance>0)a.lastPass=t;
 a.opening-=advance;a.prepaid+=advance;
 const stored=held-advance;a.bank+=stored;a.at=t;
 a.groups.set(h.src,(a.groups.get(h.src)||0)+stored);
 // One return per interrupted sequence. A blade in flight cannot be reassigned.
 if(a.handoff&&!a.inFlight&&a.returned!==(a.round||0)&&a.bank>1){
  let flight;
  switch(key){
   case "4,229": if(a.passes>=2)flight=[a.note===1?64:78,.21,"死侍回召"];break;
   case "197,200": if(a.turns||a.passes>=3)flight=[63,.09,"踏影返刃"];break;
   case "196,326": flight=[a.turns?64:72,.23,"風魔回旋"];break;
   case "158,160": if(a.turns||a.passes>=3)flight=[a.note===2?61:74,.22,"鹿角回枝"];break;
   case "9": flight=[69,.24,"飛盾回撞"];break;
   case "136,137": if(!a.round&&a.passes>=2)flight=[a.note===0?88:102,.12,"收羽穿刺"];break;
   case "30,241": flight=[a.note===1?82:66,.19,"獵鷹折返"];break;
  }
  if(flight){
   const [lag,share,part]=flight,cycle=a.round||0;
   a.inFlight=true;
   runeLater(g,r,lag/60,function back(){
    a.inFlight=false;
    if(g.runes!==r||a.other!==r.second||w.get(e)!==a||!runeLive(e)||moveStyle(g)!==key)return;
    const now=Math.round(g.time*60);
    if(!g.survivorCanHit(e)||e.hiddenUntil>g.time||r.lastQuarry?.target!==e)return;
    const ready=Math.max((a.lastPass??-999)+61,(a.impact??-999)+61,a.resumeAt||0);
    if(ready>now){
     a.inFlight=true;
     runeLater(g,r,(ready-now)/60,back);return;
    }
    if((a.round||0)!==cycle&&now<a.until-cd+60)return;
    if(key==="136,137"&&a.round)return;
    const amount=Math.min(a.bank,cost*share,.93*cost-a.prepaid);
    if(amount<1)return;
    const fraction=amount/a.bank;
    a.returned=a.round||0;a.prepaid+=amount;a.opening=Math.max(0,a.opening-amount);
    /*flightDebit*/
    a.bank-=amount;
    for(const [src,amt]of a.groups){
     a.groups.set(src,amt*(1-fraction));
     if(amt*fraction>=1)g.damageEnemy(e,amt*fraction,{src,part,element:"neutral",final:true,runeEcho:true,survivorSecondary:true,resonancePulse:true,styleFinish:true});
    }
    a.lastPass=now;
   });
  }
 }
 if(!h.resonancePulse&&styleReady(m,a.state,t,h.src))a.primed=t;
 if(key==="89,90"&&a.alone28&&a.round>=6&&a.round<=12&&a.state.x>=3&&a.bank>=cost*.42&&!h.resonancePulse&&t>=a.until)a.primed=t;
 if(key==="11,237"&&a.alone28&&a.crossReady18&&!h.resonancePulse&&a.state.x>=2&&a.bank>=cost&&t>=a.until)a.primed=t;

 const pack=key==="134,143";
 if(pack&&!h.resonancePulse&&h.src==="ro_at_frenzy_fang"&&a.fangAt!==t){
  a.fangAt=t;a.fangs=(a.fangs||0)+1;
 }
 const chaseReady=t>a.until+cd||!pack||a.rush<3||!a.rush||a.fangs>=5;
 // Once the three hammer contacts or the two hands are armed, do not
 // require another cast just to open a fully charged finisher.
 const primed=a.primed!=null&&t-a.primed<=(key==="201"?80:key==="64,66/dual/0"?120:0)&&a.primed>=a.until-cd;
 const armed=focused&&primed&&((key==="201"&&t-a.focusAt>=360&&a.round%3===1)||(key==="64,66/dual/0"&&a.round>=4))&&a.state.x>0;
 // Let a cooled claw use the last live brand. Paired sparks can meet on a delayed cross.
 const lit=focused&&a.round>=2&&a.bank>=cost&&(
   key==="66,250/Dagger/1"&&a.chilled&&a.round>=4&&a.bank>=cost*1.7&&t-a.scorch>cd+65&&a.state.x>=6||
   key==="66,250/dual/1"&&t>=a.until+12&&Math.min(a.state.x,a.state.y)>=3);
 const chamber18=key==="89,90"&&a.alone28&&a.round>=6&&a.round<=14&&a.state.x>=3&&a.bank>=cost*.42;
 if(chaseReady&&(armed||lit||!h.resonancePulse&&a.primed===t)&&t>=a.until&&a.bank+a.prepaid>=cost*(chamber18?.42:.95)){
  if(pack){
   a.rush=a.rush>=3?0:t<=a.until+9?(a.rush||0)+1:1;
   a.fangs=0;
  }
  const contact=a.state;const paidEarly=a.prepaid;const spend=Math.min(cost-a.prepaid,a.bank),portion=spend/a.bank,total=m[4].reduce((s,v)=>s+v[1],0);
  const parts=[];
  for(const [src,amt]of a.groups){
   parts.push([src,amt*portion/total]);
   if(portion>=1)a.groups.delete(src);else a.groups.set(src,amt*(1-portion));
  }
  a.bank-=spend;a.round=(a.round||0)+1;a.stage=0;a.chain=null;a.prepaid=0;a.opening=0;a.until=t+cd;a.state=styleStart();
  if(focused&&key==="96,99"&&a.round%4===0&&a.bank>=cost)a.until+=32;
  if(focused&&key==="66,250/Dagger/1"){
   a.embers=t-a.scorch<=cd+20?(a.embers||0)+1:0;
   a.chilled=t-a.scorch>cd+90;
   a.scorch=t;
   // A deeply stocked claw must finish its last ember before relighting.
   if(a.bank>=cost*2&&a.embers<3)a.until+=12;
  }


  // Keep the late pulses separate. Pay early contacts out of the leading strikes first.
  let schedule=m[4];
  if(focused&&key==="66,250/Dagger/1")schedule=[[6,6],[22,2.95],[76,1],[100,1],[124,1.05]];
  if(focused&&key==="64,66/Dagger/0"&&a.round>=4)schedule=[[2,1],[8,1],[14,1],[20,6.96],[64,.04]];
  if(focused&&key==="66,250/dual/1")schedule=[[3,1],[7,1],[a.round>=4?12:18,4],[22,3.92],[a.round>=4?72:104,2.08]];
  if(focused&&key==="64,66/dual/0"&&a.round>=5)schedule=[[1,1],[3,2],[5,1],[7,2],[9,1],[11,2]];
  const stagger=(key!=="165,168"||a.round>=2)&&["2,232", "45,176", "134,143", "165,168", "30,241"].includes(key);
  if(stagger||path&&paidEarly>cost*.015){
   const main=schedule.filter(([tick])=>tick<=60).reduce((sum,v)=>sum+v[1],0);
   const tail=total-main;
   if(tail>0&&main>0){
    const reserve=stagger?Math.min(.96,tail/total*(spend+paidEarly)/spend+(paidEarly?.055:.012)):Math.min(.82,tail/total*(spend+paidEarly)/spend+.045);
    schedule=schedule.map(([tick,v])=>[tick,v*total*(tick<=60?(1-reserve)/main:reserve/tail)]);
   }
  }
  // The marked target retains its own balance. Only the uncommitted surplus can feed a pursuit.
  {
  // The marked target retains its own balance. Only the uncommitted surplus can feed a pursuit.
  const pursuit=counterStyle[key];
  if(pursuit&&(key!=="64,66/Dagger/0"||a.round%3===0)){
   const [delay,share,part]=pursuit,round=a.round;
   runeLater(g,r,delay/60,()=>{
    if(r!==g.runes||a.other!==r.second||w.get(e)!==a||a.round!==round||moveStyle(g)!==key||!runeLive(e)||!g.survivorCanHit(e)||e.hiddenUntil>g.time)return;
    const now=Math.round(g.time*60);
    // Alternate deep claw marks with recovery on a sustained single enemy.
    if(focused&&part==="爪痕追刃"&&(a.bank>=cost*1.5&&(round%9!==0||a.bank>=cost*2)))return;
    const rest=part==="符陣餘響";
    if(rest&&now-a.at<180)return;
    const wolf=part==="獠牙回撕";
    if(wolf&&a.rush>1)return;
    const light=wolf&&a.bank<cost;
    // Three uncovered claw strikes unlock one extra bite. Rushes do not build marks.
    if(light)a.tracks=Math.min(3,(a.tracks||0)+1);
    if(wolf&&!light){
     if((a.tracks||0)<3||a.bank<cost*(1+share))return;
     a.tracks=0;
    }
    const amount=light?Math.min(.12*cost-a.prepaid,a.bank):Math.min(cost*share,a.bank-(rest?0:cost-a.prepaid));
    if(amount<1)return;
    if(light){a.prepaid+=amount;a.opening=Math.max(0,a.opening-amount)}
    const fraction=amount/a.bank;
    /*debit*/
    a.bank-=amount;
    for(const [src,amt]of a.groups){
     a.groups.set(src,amt*(1-fraction));
     if(amt*fraction>=1)g.damageEnemy(e,amt*fraction,{src,part,element:"neutral",final:true,runeEcho:true,survivorSecondary:true,resonancePulse:true,styleFinish:true});
    }
    a.impact=now;r.lastStyleImpact={target:e,frame:now};
   });
  }
  }
  const hasBeat=r.actionBeat?.target===e&&r.actionBeat.followUntil>g.time;
  const pursuit=key==="197,200"&&r.bladeRelay&&r.bladeTarget===e&&r.singleShadow&&a.round>1
   ?[107,followStyle[key][1],followStyle[key][2]]:hasBeat&&key==="2,232"?[99,.60,"龍息回燃"]:hasBeat&&key==="45,176"?[94,.35,"烙印反拍"]:hasBeat&&key==="209,212"?[96,.48,"引信追爆"]:followStyle[key];
  if(pursuit&&!(key==="64,66/Dagger/0"&&a.round%3===0)&&(!["斧震反衝","爪痕餘燼"].includes(pursuit[2])||a.round>=2)){
   const [delay,share,part]=pursuit,round=a.round;
   runeLater(g,r,delay/60,()=>{
    if(r!==g.runes||a.other!==r.second||w.get(e)!==a||a.round!==round||moveStyle(g)!==key||!runeLive(e)||!g.survivorCanHit(e)||e.hiddenUntil>g.time)return;
    const now=Math.round(g.time*60);
    // The third axe shock grounds the recoil.
    if(focused&&part==="斧震反衝"&&(round%3===0||a.bank>=cost*6))return;
    if(part==="爪痕餘燼"&&(a.embers===3||focused&&a.embers>=1&&(round%2===0||a.embers>=2)))return;
    const idle=part==="陣眼續符"&&now-a.at>60;
    if(part==="陣眼續符"&&!idle)return;
    const backstep=part==="鏡影回斬"||part==="影爪返刃";
    const amount=backstep?Math.min(a.bank,cost*share-a.prepaid):Math.min(cost*share,a.bank-(idle?0:cost-a.prepaid));
    if(amount<1)return;
    if(idle)a.sealEnd=now+60;
    if(backstep){
     a.prepaid+=amount;a.opening=Math.max(0,a.opening-amount);
    }
    const fraction=amount/a.bank;
    /*debit*/
    a.bank-=amount;
    for(const [src,amt]of a.groups){
     a.groups.set(src,amt*(1-fraction));
     if(amt*fraction>=1)g.damageEnemy(e,amt*fraction,{src,part,element:"neutral",final:true,runeEcho:true,survivorSecondary:true,resonancePulse:true,styleFinish:true});
    }
    a.impact=now;r.lastStyleImpact={target:e,frame:now};
   });
  }
  if(key==="197,200"){
   // A prepaid cross-cut already landed. Leave one full afterbeat
   // in the returning blade, independent of the size of the remaining bank.
   const newSeal=r.singleShadow&&r.bladeRelay&&r.bladeTarget===e;
   const opening=newSeal&&a.round===1;
   if(opening)r.sealOpen=false;
   const late=opening?.08:r.singleShadow?(r.firstEntry===e?Math.max(1/33,Math.min(.48,cost/(49*spend))):newSeal?1/34:3/128):1/64;
   // Recover in two paired cuts. Keep the return and its last beat
   // together when the previous seal pushes the next sequence back.
   const shift=newSeal&&!opening&&!(a.impact!=null&&t-a.impact>=60)?30:0;
   schedule=[...schedule.map(([d,v],i)=>[opening?11+2*i:d+shift,v*(1-late)]),[62+shift,total*late]];
  }
  if(branchRule[key]!==undefined&&["69,254","4,232","96,99"].includes(key)){
   const fraction=key==="4,232"?1/180:key==="96,99"?(r.resonance?.get(e)?.tempo?1/14:1/40):1/120;
   schedule=[...schedule.map(([d,v])=>[d,v*(1-fraction)]),[schedule[0][0]+61,total*fraction]];
  }
  if(hasBeat&&key==="209,212"){
   const shifted=schedule[1][1]/50;
   schedule=schedule.map(([d,v],j)=>[d,v+(j===1?-shifted:j===3?shifted:0)]);
  }
  if(focused&&(key==="96,99"||key==="201"&&t-a.focusAt>=360||key==="64,66/dual/0"&&a.round>=5)){
   const share=key==="201"?.01:key==="96,99"?.016:.008;
   schedule=[...schedule.map(([d,v])=>[d,v*(1-share)]),[schedule[0][0]+61,total*share]];
  }
  if(focused&&key==="86,226"){
   // Dust scatters a second spark after the forward blast, before the fuse ends.
   // Debit the current bank and include this spark in the next prepayment.
   const round=a.round;
   runeLater(g,r,73/60,()=>{
    if(g.runes!==r||r.second!==a.other||w.get(e)!==a||round!==a.round||moveStyle(g)!==key||!runeLive(e)||!g.survivorCanHit(e)||e.hiddenUntil>g.time)return;
    if(a.bank>=cost*.65&&(a.bank<cost*1.5||a.round<4))return;
    const spark=Math.min(a.bank,cost*.245-a.prepaid);
    if(spark<1)return;
    const frac=spark/a.bank;
    a.bank-=spark;a.prepaid+=spark;a.opening=Math.max(0,a.opening-spark);
    for(const [src,v] of a.groups){
     a.groups.set(src,v*(1-frac));
     if(v*frac>=1)g.damageEnemy(e,v*frac,{src,part:"粉塵散火",element:"neutral",final:true,runeEcho:true,survivorSecondary:true,resonancePulse:true,styleFinish:true});
    }
    a.impact=Math.round(g.time*60);r.lastStyleImpact={target:e,frame:a.impact};
   });
   schedule=schedule.map(([d,v],j)=>[d,v+(j===1?-.14:j===2?.14:0)]);
  }
  if(focused&&a.round>=3&&(key==="209,212"||key==="207,213")){
   // Let the last flicker keep part of the brand or the first oil burst.
   const tail=schedule.length-1;
   const flicker=total*(key==="209,212"?.008:.009);
   schedule=schedule.map(([d,v],j)=>[d,v+(j===tail?flicker:j===1?-flicker:0)]);
  }
  if(key==="113,155"&&a.sealEnd>t+schedule[0][0]){
   const delay=a.sealEnd-t-schedule[0][0];
   schedule=schedule.map(([d,v])=>[d+delay,v]);
  }
  // Allocate the existing spend. A burning tick is independent of the next cast.
  const score=impactScores[key];
  // A comet or noon strike can land as a single blow only on an intact charge.
  // The drawn part of a partial brand still uses its original recovery curve.
  const brokenCharge=paidEarly>0&&(key==="252,255"||key==="103,263");
  const breathing=key==="2,232"&&paidEarly>0;
  const flash=key==="209,212"&&paidEarly>cost*.12;
  let readyToExtend=true;
  switch(key){
   case "71,256": readyToExtend=a.round>3;break; // 追獵先用快射，第四袋才分排齊射
   case "19,21": readyToExtend=a.round>1;break; // 起手保留速發七魂，第二輪拉開星位
   case "89,90": readyToExtend=a.round>2;break; // 兩匣點射後展開完整六發
   case "196,326": readyToExtend=a.round>2;break; // 前兩輪定軸，第三輪展開大迴旋
   case "118,190": readyToExtend=a.round>3;break; // 雷火三組短砲裝填後連砲
   case "116,323": readyToExtend=a.round>2;break; // 首兩次拉線保持短距，第三次開始散射
   case "44,48": readyToExtend=a.round>3;break; // 先用三組短拍，副歌改為等距重拍
   case "158,160": readyToExtend=a.round>2;break; // 兩輪滋養後，玄鹿才長出側枝
   case "11,237": readyToExtend=a.round>2;break; // 先刻縱橫兩痕，接續分成兩輪三刀
   case "9": readyToExtend=a.round>2;break; // 先近接撞盾，第三次起遠擲折返
   case "49,205": readyToExtend=a.round>3;break; // 三句短詠後進入輪唱
   case "37,38": readyToExtend=a.round>1;break; // 第一輪用快拍，接續才用完整兩段四拍
   case "39,40": readyToExtend=a.round>2;break; // 戰波啟動兩次後使用切分拍
   case "136,137": readyToExtend=a.round>1;break; // 首次直接收羽，後續才延伸逆風段
   case "96,99": readyToExtend=a.round>4;break; // 首輪完整四次結冰與破冰用短拳，換氣後才轉逐拳加速
   case "99,177": readyToExtend=a.round>2;break; // 起手先結晶兩次，再分開傳導
   case "111,112": readyToExtend=a.round>3;break; // 前三巡召回神符，第四巡黃龍收束
   case "3,232": readyToExtend=a.round>3;break; // 首三槍維持快速穿透，連續破甲後每節兩擊
   case "129,156": readyToExtend=a.round>1;break; // 先鉗制，接續展開左右撲擊
   case "69,254": readyToExtend=a.round>2;break; // 短刀兩次開口後才反手連刺
   case "117,119": readyToExtend=a.round>2;break; // 前兩輪留影，後續閃步穿影接激流
   case "61,250/Katar/0": readyToExtend=a.round>2;break; // 兩輪剪殺後才合併交叉斬
   case "64,66/Dagger/0": readyToExtend=a.round>3;break; // 以爪痕追刃完成首次三輪疊痕，後續才由末刃集中收刀
   case "64,66/dual/0": readyToExtend=a.round>2;break; // 前兩對連段先定左右手，後續交錯三對短刃
   case "29,245": readyToExtend=a.round>2;break; // 近距先快射兩箭，後續拉滿弓弦
   case "72,253": readyToExtend=a.round>2;break; // 起手和第一次補燃維持短焰，第三輪轉為延燒
   case "252,255": readyToExtend=a.round>2;break; // 前兩道墓火依舊散落，之後以整顆彗星落地
   case "103,263": readyToExtend=a.round>1;break; // 日出後集中正午段
   case "104,266": readyToExtend=a.round>2;break; // 先以兩輪短步定星，後續逐星踏落
   case "171": readyToExtend=a.round>3;break; // 前三枚短引信點火，之後以彈跳串爆
   case "125,126": readyToExtend=a.round>2;break; // 前兩輪快速換印，後續五遁輪流出招
   case "10,236": readyToExtend=a.round>1;break; // 第一片雨幕先落，接續聖雨交錯
   case "162,164": readyToExtend=a.round>3;break; // 地網接通三處再向第四處傳導
   case "209,212": readyToExtend=a.round>1;break; // 首記先爆燃，烙印再續火
   case "54,214": readyToExtend=a.round>1;break; // 淨化後下一輪用重拳收印
   case "165,168": readyToExtend=a.round>1;break; // 突進首斧保持震地，下一輪集中落斧
   case "83": readyToExtend=a.round>2;break; // 首兩瓶鋪酸，之後進入四階反應
   case "66,250/Dagger/1": readyToExtend=a.round>2;break; // 點燃與補燃後，餘燼分成三組四跳
   case "243,244": readyToExtend=a.round>2;break; // 首兩組用短引信，地雷成串再逐枚爆破
  }
  if(readyToExtend&&["72,253", "71,256", "252,255", "69,254", "19,21", "103,263", "171", "89,90", "3,232", "196,326", "118,190", "44,48", "158,160", "129,156", "9", "10,236", "49,205", "37,38", "138,146", "136,137", "96,99", "99,177", "111,112", "54,214", "165,168", "83", "61,250/Katar/0", "64,66/Dagger/0", "64,66/dual/0", "66,250/Dagger/1", "29,245", "243,244"].includes(key)&&g.enemies?.some(x=>x!==e&&runeLive(x)))readyToExtend=false;
  if(score&&readyToExtend&&!brokenCharge&&!breathing&&!flash){
   const [,notes,sum]=score;
   schedule=notes.map(([frame,weight])=>[frame,total*weight/sum]);
   // Only contacts from the same enemy take part. No additional casts, damage or marks.
   const links=r.resonance?.get(e);
   switch(key){
   case "69,254": // 匕首先開口，第二下刺擊緊跟
    if(contact.last===1)schedule[1][0]=6;
    break;
   case "15,21": // 花開把第二場星雨展成花瓣
    if(contact.last===2){schedule[4][0]=60;schedule[6][0]=92}
    break;
   case "19,21": // 彗星補星後第四星提早落下
    if(contact.last===1)schedule[3][0]=30;
    break;
   case "103,263": // 天陽直接把日照推向正午
    if(contact.last===2)schedule[3][0]=33;
    break;
   case "104,266": // 七星齊備時，第五腳提前接上
    if(links?.constellation>=t)schedule[4][0]=42;
    break;
   case "171": // 第一顆彈跳與第三顆錯開，第二枚隨彈跳間距而變
    if(a.round%2===0)schedule[1][0]=34;
    break;
   case "89,90": // 獨一槍彈重置前兩發間距
    if(contact.last===0)schedule[1][0]=11;
    break;
   case "3,232": // 橫揮提早拔槍，三節鑽進維持原序
    if(contact.last===1)schedule[6][0]=64;
    break;
   case "125,126": // 雷遁先放電，火遁留後印
    if(contact.last===1)schedule[1][0]=13;else if(contact.last===0)schedule[3][0]=56;
    break;
   case "196,326": // 風魔飛舞提早反轉
    if(contact.last===1)schedule[2][0]=37;
    break;
   case "117,119": // 激流從第二道影跡切入
    if(contact.last===1)schedule[3][0]=23;
    break;
   case "116,323": // 構築收線，千本前半段密集散出
    if(contact.last===1)for(let j=1;j<=4;j++)schedule[j][0]-=5;
    break;
   case "44,48": // 玫瑰箭矢補一拍，重拍保留
    if(contact.last===1)schedule[1][0]=23;
    break;
   case "158,160": // 葉風讓兩道側枝同時展開
    if(contact.last===1)schedule[2][0]=22;
    break;
   case "11,237": // 十字斬補橫痕，第二輪提前交錯
    if(contact.last===1)schedule[3][0]=36;
    break;
   case "49,205": // 謳歌接赦令時縮短副句
    if(contact.last===1)schedule[1][0]=25;
    break;
   case "39,40": // 金屬狂怒切入戰波時，移動中間兩拍
    if(contact.last===1){schedule[2][0]=23;schedule[3][0]=31}
    break;
   case "138,146": // 冰爆讓左右冰碑同步碎裂
    if(contact.last===1)schedule[2][0]=27;
    break;
   case "99,177": // 雷鳴先導通第一枚冰晶
    if(contact.last===1)schedule[1][0]=18;
    break;
   case "111,112": // 依最後神符改變巡行先後，黃龍仍居末
    if(contact.last<4)schedule[contact.last][0]+=5;
    break;
   case "209,212": // 第一烙印先熱，聖油後燃
    if(contact.last===3)schedule[2][0]=14;
    break;
   case "54,214": // 破天擊提早收印
    if(contact.last===2)schedule[2][0]=37;
    break;
   case "85,227": // 藤蔓成網後前兩刺提前
    if(contact.last===1){schedule[4][0]=27;schedule[5][0]=42}
    break;
   case "64,66/Dagger/0": // 影爪咬合時由末刃提早收刀
    if(contact.last===1)schedule[3][0]=17;
    break;
   case "61,250/Katar/1": // 火山印記延長第二道灼傷間距
    if(contact.last===2)schedule[3][0]=74;
    break;
   case "64,66/dual/0": // A clean off-hand parry brings the middle pair together.
    if(links?.paired>=t){schedule[2][0]=22;schedule[3][0]=31}
    break;
   case "96,99": // Punch the ice first. Unfrozen targets need a longer wind-up.
    if(!contact.y)schedule[1][0]=19;
    break;
   case "4,232": // The backswing closes the second turn.
    if(contact.y){schedule[5][0]=39;schedule[6][0]=45;schedule[7][0]=51}
    break;
   case "129,156":
    if(contact.y){schedule[1][0]=9;schedule[2][0]=16}
    break;
   case "66,250/Dagger/1": // Cold brands smoulder. Rapid ignitions run the middle ember earlier.
    if(a.embers>=2)for(let j=6;j<10;j++)schedule[j][0]-=3;
    break;
   case "83": // An elemental switch starts the next acid reaction early.
    if(contact.x>=48&&contact.last>0)for(const j of [3,6,9])schedule[j][0]-=6;
    break;
   case "10,236":
    if(contact.last===1)for(const j of [2,3,6,7])schedule[j][0]-=7;
    break;
   case "165,168": // Rush into the slam, or wind up the axe from a standstill.
    if(contact.mark>=t)schedule[0][0]=4;
    break;
   case "29,245":
    if(contact.y)schedule[2][0]=30;
    break;
   case "9":
    if(links?.catchAt>=t)schedule[1][0]=66;
    break;
   case "136,137":
    if(contact.y)schedule[3][0]=37;
    break;
   case "118,190":
    if(links?.duet>=t){schedule[1][0]=15;schedule[2][0]=35}
    break;
   case "37,38":
    if(contact.last===1)for(let j=4;j<7;j++)schedule[j][0]-=4;
    break;
   case "243,244": // The freezing trigger changes the fuse on the second rock.
    if(contact.y)schedule[1][0]=27;
    break;
   case "162,164": // Adjacent meshes discharge in opposite order.
    if(g.enemies?.some(other=>other!==e&&runeLive(other))){schedule[1][0]=23;schedule[3][0]=87}
    break;
   }
  }
  a.resumeAt=t+schedule[schedule.length-1][0]+61;
  // R13. Only partition the units already withdrawn. Keep the original recovery clock.
  if(a.mesh){
   const linked=!!(a.cells&(a.cells-1));
   a.stakes=0;a.cells=0;
   let waves;
   switch(key){
    case "16,216": if(!paidEarly)waves=linked?[[6,2],[30,3],[69,2],[94,3]]:[[6,1],[42,1],[88,1]];break;
    case "171": if(!paidEarly)waves=[[12,3],[43,1],[76,3],[109,1],[140,2]];break;
    case "27,164": if(!paidEarly)waves=[[11,4],[21,1],[75,4],[89,1]];break;
    case "162,164": if(!paidEarly)waves=[[7,2],[29,2],[50,2],[70,2],[92,2],[111,2]];break;
    case "99,177": if(!paidEarly)waves=[[6,3],[29,2],[68,3],[91,2]];break;
    case "113,155": if(!paidEarly)waves=[[1,1],[16,1],[31,1],[46,1],[76,4]];break;
    case "86,226": waves=[[13,2],[35,1],[74,2],[96,1]];break;
    case "61,250/Katar/1": waves=[[4,2],[13,2],[65,2],[74,2],[126,2],[135,2]];break;
    case "243,244": waves=linked?[[18,1],[32,1],[79,1],[93,1],[140,1],[154,1]]:[[18,1],[79,1],[140,1]];break;
   }
   if(waves){
    const weight=waves.reduce((v,b)=>v+b[1],0);
    schedule=waves.map(([d,v])=>[d,v*total/weight]);
   }
  }else if(duetArts.has(key)&&a.note!==undefined&&a.round>1&&!g.enemies?.some(o=>o!==e&&runeLive(o))){
   const [from,to]=a.answer||[a.note,a.note];
   let j,offset,portion;
   switch(key){
    case "71,256": j=2;offset=to===1?-6:3;portion=.5;break;
    case "19,21": j=3;offset=to===2?5:-4;portion=.75;break;
    case "125,126": j=1;offset=from<to?4:-4;portion=.5;break;
    case "118,190": j=1;offset=to===0?-4:4;portion=.66;break;
    case "44,48": j=1;offset=to===1?-8:8;portion=.5;break;
    case "45,176": j=1;offset=to===0?4:7;portion=.6;break;
    case "49,205": j=1;offset=to===1?9:-9;portion=.75;break;
    case "37,38": j=3;offset=to===0?4:-3;portion=.5;break;
    case "39,40": j=2;offset=to===1?5:-5;portion=.5;break;
    case "111,112": j=1+to%3;offset=to===4?6:-5;portion=.5;break;
    case "207,213": j=1;offset=to===2?8:-6;portion=.66;break;
    case "81,166": j=2;offset=to===2?-8:2;portion=.5;break;
    case "66,250/dual/1": j=2;offset=to===0?3:-3;portion=.75;break;
   }
   if(!a.answer&&a.round%2===0&&key!=="45,176")offset=-offset;
   if(["118,190","44,48","37,38","111,112"].includes(key)&&(a.relay||a.round<4))j=0;
   if(j&&schedule[j+1]){
    const [d,v]=schedule[j],beat=Math.max(schedule[j-1][0]+1,Math.min(schedule[j+1][0]-1,d+offset));
    schedule=schedule.map((b,i)=>i===j?[d,v*(1-portion)]:b);
    schedule.push([beat,v*portion]);schedule.sort((x,y)=>x[0]-y[0]);
   }
   a.answer=null;
  }
  // The finishing left/right pair follows a fully prepared cross-cut. No extra hit or extra charge.
  if(key==="64,66/dual/0"&&a.alone28&&a.round>=2&&!a.scissors28&&paidEarly>=cost*.67&&paidEarly+spend>=cost*.99){
   a.scissors28=true;
   schedule=[1,4,8,11,15,18].map(d=>[d,total/6]);
  }
  recover28(g,e,a,key,contact);
  cadence28(g,e,a,key,contact,r);
  if(a.alone28&&key==="104,266"&&a.round>=3&&a.round<=8)a.until-=contact.last===1?23:18;
  if(a.alone28&&key==="96,99"&&a.round>=4){
   if(a.round<=7)a.until+=contact.last===1?13:21;
   // Ice splinters land after the punch, with the existing spend.
   schedule=schedule.flatMap(([d,w])=>[[d,w*.94],[d+66,w*.06]]);
  }

  if(a.alone28&&a.round<=9){


   if(key==="111,112"&&a.round<=3)a.until+=contact.last===0?15:11;
  }
  if(key==="89,90"&&a.alone28&&a.round>=7&&a.round<=13){
   a.until=Math.max(t+119,a.until-(paidEarly+spend<cost*.92?40:30));
  }
  if(key==="197,200"&&a.alone28&&a.round===1&&a.first28!=null){a.slowMirror18=t-a.first28>=6*cd;a.lateReturn18=t-a.first28>=6*cd+30;}
  // Fan the rim of the solar wave into a trailing burn. Retain the same total cost and per-source weights.
  if(key==="103,263"&&!a.alone28&&g.enemies.some(o=>o!==e&&runeLive(o))){
   schedule=schedule.flatMap(([d,w])=>[[d,w*.74],[d+64,w*.26]]);
  }
  if(key==="11,237"&&a.alone28){
   if(a.round===2&&t-a.cut18>cd*1.7)a.crossReady18=6;
   if(a.crossReady18&&a.round>=3&&a.crest27&&a.bank>=cost*.55){
    a.until=Math.min(a.until,t+76);
    schedule=[2,15,28,41,54,67].map(d=>[d,total/6]);
    --a.crossReady18;
   }
   a.cut18=t;
  }
  if(key==="69,254"&&a.alone28&&a.round>=8&&a.round<=11&&contact.last===0)a.until-=14;
  if(a.alone28&&a.first28!=null&&a.round<=6){
   switch(key){
    case "117,119": if(a.round<=4)a.until+=contact.last===1?12:18;break;
    case "134,143": if(a.round<=3)a.until+=contact.last===1?19:13;break;
    case "209,212": if(a.round<=3)a.until+=a.branded===t?9:14;break;
    case "83": if(a.round<=4)a.until+=a.round%2?16:8;break;
    case "64,66/dual/0": if(a.round>=3&&a.round<=5)a.until+=contact.last===1?16:12;break;
    case "66,250/Dagger/1": if(a.round<=4)a.until+=a.embers?21:16;break;
   }
  }
  if(a.alone28&&a.first28!=null&&a.round<=3){
   // Let an accelerated knife sequence finish the return stroke. A late contact needs no further wait.
   if(key==="69,254")a.until=Math.max(a.until,a.first28+[0,336,518,700][a.round]);
   // A fast wolf pack must complete the first bite before launching the next claw.
   if(key==="134,143"&&a.round===1)a.until=Math.max(a.until,a.first28+449);
  }
  // An uninterrupted, fully funded technique can converge once. Move its own
  // later beats into the attack, preserving the full cost and recovery.
  const crest=crest27[key];
  if(crest&&!a.crest27&&t>=810&&t<=3000&&spend>=cost*.975&&!g.enemies?.some(o=>o!==e&&runeLive(o))&&!a.change27){
   a.crest27=true;
   const [share,pattern]=crest;
   const sum=pattern.reduce((s,v)=>s+v[1],0);
   schedule=pattern.map(([delay,v])=>[delay,total*share*v/sum]);
   schedule.push([pattern[pattern.length-1][0]+61,total*(1-share)]);
  }
  for(const [delay,num]of schedule)runeLater(g,r,(delay-.01)/60,()=>{
   if(!runeLive(e)||r!==g.runes||a.other!==r.second||w.get(e)!==a||moveStyle(g)!==key||!g.survivorCanHit(e)||e.hiddenUntil>g.time)return;
   r.lastStyleImpact={target:e,frame:Math.round(g.time*60)};a.impact=r.lastStyleImpact.frame;
   for(const [src,unit]of parts)if(unit*num>=1&&runeLive(e))g.damageEnemy(e,unit*num,{src,part:m[0],element:"neutral",final:true,runeEcho:true,survivorSecondary:true,resonancePulse:true,styleFinish:true});
  });
 }
 return value*f+advance;
}

function resonanceKey(g){
 const a=runeStates(g);
 if(!a.length)return "";
 const key=a.map(r=>r.id).sort((x,y)=>x-y).join(",");
 if(!a.some(r=>[61,64,66,68,250,375].includes(r.id)))return key;
 const ctx=g.stats.ext.renewalLoadout;
 // Dagger pairs share their existing timing across ignition settings.
 const variant=key==="64,66"?0:key==="66,250"?1:g.loadout?.survivorSupportRanks?.ro_shc_venomignition?1:0;
 return key+"/"+(ctx.dualWield?"dual":ctx.weaponType)+"/"+variant;
}
function resonanceOwner(g,h){
 if(h.final||h.runeEcho||h.runeLink||h.survivorEquipmentProc||h.survivorFireExtra||h.survivorSecondary||h.fourClone||h.src===g.basicAttack)return;
 const owner=runeStates(g).find(r=>r.ids.has(h.src));
 // Shadow Torrent can close this combo, but only the opening flash charges it.
 if(owner?.id===119&&runeBy(g,117))return;
 return owner;
}
// Custom core resonance. All durations are in 60 Hz combat ticks.
// Entries are [history length, cycle length, active ticks]. No target or DPS lookup.
const resonanceProfiles=Object.freeze({"10,236": [49, 300, 10], "103,263": [124, 105, 11], "104,266": [32, 60, 21], "11,237": [214, 85, 8], "111,112": [88, 300, 4], "113,155": [38, 75, 25], "116,323": [64, 75, 8], "117,119": [144, 65, 25], "118,190": [58, 150, 11], "125,126": [72, 135, 8], "129,156": [241, 165, 12], "136,137": [144, 120, 31], "138,146": [49, 180, 44], "139,281": [152, 135, 17], "15,21": [23, 210, 12], "151,152": [46, 165, 40], "158,160": [52, 180, 13], "16,216": [31, 105, 9], "162,164": [148, 210, 5], "165,168": [53, 90, 26], "171": [108, 165, 39], "19,21": [52, 210, 8], "196,326": [331, 85, 3], "2,232": [286, 85, 12], "201": [100, 60, 26], "207,213": [108, 105, 36], "209,212": [112, 105, 36], "252,255": [40, 90, 16], "264,268": [55, 90, 49], "27,164": [232, 105, 11], "3,232": [64, 150, 24], "30,241": [16, 600, 4], "37,38": [30, 120, 1], "39,40": [42, 165, 22], "4,229": [57, 150, 31], "4,232": [156, 60, 9], "44,48": [3, 135, 3], "45,176": [148, 85, 8], "49,205": [18, 600, 9], "54,214": [120, 85, 29], "55,207": [40, 135, 30], "61,250/Katar/1": [11, 75, 17], "64,66/Dagger/0": [17, 90, 36], "64,66/dual/0": [51, 180, 7], "66,250/Dagger/1": [132, 85, 19], "66,250/dual/1": [58, 105, 13], "69,254": [52, 90, 34], "71,256": [45, 90, 7], "72,253": [88, 240, 10], "81,166": [96, 180, 14], "83": [57, 165, 24], "85,227": [68, 180, 31], "86,226": [39, 105, 15], "89,90": [28, 105, 7], "9": [132, 120, 24], "96,99": [58, 60, 13], "99,177": [15, 210, 58]});
function resonanceProfile(g){
 if(!g.runes?.resonanceEnabled)return;
 const slots=runeStates(g);
 if(!slots.length||slots.some(r=>r.mode!==slots[0].mode))return;
 const key=resonanceKey(g);
 return resonanceProfiles[key];
}
const pickupRange={"2,232": ["DK_DRAGONIC_BREATH", 96], "45,176": ["TR_METALIC_FURY", 64], "209,212": ["IQ_FIRST_BRAND", 124], "69,254": ["ABC_DEFT_STAB", 24], "4,232": ["DK_STORMSLASH", 0], "96,99": ["HN_MEGA_SONIC_BLOW", 16]};
const beatDuration={"64,66/dual/0": 160, "139,281": 175, "136,137": 177, "162,164": 190, "9": 144, "11,237": 176, "117,119": 156, "103,263": 180, "66,250/Dagger/1": 185, "27,164": 196, "196,326": 220, "2,232": 300, "45,176": 260, "209,212": 335, "69,254": 150, "4,232": 155, "96,99": 150};
const repeatRhythm={"64,66/dual/0": [13, 65], "139,281": [17, 60], "136,137": [12, 58], "162,164": [19, 55], "9": [6, 56], "11,237": [18, 42], "117,119": [14, 40], "103,263": [12, 68], "66,250/Dagger/1": [22, 45], "27,164": [11, 46], "196,326": [16, 39], "2,232": [9, 12], "45,176": [6, 9], "209,212": [6, 36], "69,254": [8, 39], "4,232": [36, 30], "96,99": [6, 25]};
function resonanceRecord(g,e,h,value){
 if(!(value>0)||!Number.isFinite(value)||!runeLive(e)||!resonanceOwner(g,h))return;
 const spec=resonanceProfile(g);
 if(!spec)return;
 const owner=g.runes,table=owner.resonance??=new WeakMap(),frame=Math.round(60*g.time);
 let a=table.get(e);
 if(!a||a.spec!==spec||a.other!==owner.second){
  let start=frame;
  // Keep the actor's cycle only on an immediate replacement. Never carry target damage.
  const k=owner.styleOn&&moveStyle(g);
  if(k&&["69,254","64,66/dual/0","207,213","117,119","96,99","16,216","103,263","104,266","171","89,90","4,232","9","49,205","136,137","111,112","209,212","54,214","30,241","2,232", "196,326", "45,176", "129,156", "11,237", "27,164", "162,164", "139,281", "66,250/Dagger/1"].includes(k)){
   const beat=owner.actionBeat;
   if(beat&&beat.key===k&&beat.other===owner.second&&!runeLive(beat.target)&&frame-beat.last<=360)
    start=beat.start;
   const rhythm=repeatRhythm[k];
   if(rhythm&&beat&&beat.key===k&&beat.other===owner.second&&!runeLive(beat.target)&&frame-beat.last<=360)
    start=frame-spec[0]+rhythm[0];
   owner.actionBeat={key:k,other:owner.second,target:e,last:frame,start,followUntil:rhythm&&start===frame-spec[0]+rhythm[0]?g.time+beatDuration[k]/60:0};
  }
  const tempo=repeatRhythm[k]&&start===frame-spec[0]+repeatRhythm[k][0]?repeatRhythm[k]:null;
  a={tempo,spec,other:owner.second,start,queue:[],bank:new Map(),running:false,first:0,cut:0};
  const bridge=transitions27[k]?.[4];
  if(bridge&&hand27(g,owner,k,e,frame)){
   a.handover27=true;a.start=frame-spec[0]+bridge[0];a.hop27=bridge;
  }
  table.set(e,a);
  if(k&&!openContact(g,e,owner,a,k,frame,h.src))leadWave(g,e,owner,a,k,frame);
 }
 if(owner.actionBeat?.target===e)owner.actionBeat.last=frame;
 if(owner.styleOn&&moveStyle(g))stylePulse(g,a,h.src,frame);a.queue.push({frame,src:h.src,value});
 if(!a.running)resonanceSchedule(g,e,owner,a,frame);
}
function resonanceSchedule(g,e,owner,a,frame){
 const [life,cycle,width]=a.spec;
 const d=frame-a.start-life;
 let wait=d<0?-d:d%cycle+1<width?1:cycle-d%cycle;
 if(owner.styleOn&&moveStyle(g)&&(a.constellation||a.duet||a.thaw||a.paired||a.draw||a.catchAt||a.verse||a.origin!=null)){
  if(d<0){a.origin=frame-d;wait=-d}
  else{
   const phase=a.origin==null?d%cycle:(frame-a.origin)%cycle;
   if(phase+1<width)wait=1;
   else{wait=styleLength(a,frame)-phase;a.origin=frame+wait}
  }
 }
 if(a.tempo&&d>=0&&d<beatDuration[moveStyle(g)]){
  const phase=d%a.tempo[1];
  wait=phase+1<width?1:a.tempo[1]-phase;
 }
 // Recall only the second wind orbit. Skip its original slot, and keep
 // the third orbit on the original clock. The window width is unchanged.
 if(owner.id===16&&owner.second?.id===216&&owner.styleOn&&moveStyle(g)==="16,216"){
  const seal=owner.styleCache?.get(e);
  if(d===width-1&&seal?.other===owner.second&&seal.field24?.wind!=null&&adjacent24(g,e,"16,216"))a.recall26=48;
  if(a.recall26&&d>=width-1&&d<cycle*2){
   const offset=d-a.recall26;
   wait=offset<0?-offset:offset<width-1?1:cycle*2-d;
  }
 }
 if(a.hop27&&d>=0&&d<480){
  const phase=d%a.hop27[1];
  wait=phase+1<width?1:a.hop27[1]-phase;
 }
 a.running=true;
 runeLater(g,owner,(wait-.01)/60,()=>resonanceEmit(g,e,owner,a));
}
function resonanceEmit(g,e,owner,a){
 a.running=false;
 if(!runeLive(e)||owner!==g.runes||owner.second!==a.other||owner.resonance.get(e)!==a||resonanceProfile(g)!==a.spec)return;
 const t=Math.round(g.time*60),seal=owner.styleCache?.get(e);
 const wick=seal?.wick;
 let linger=0;
 if(wick&&t-seal.firstBrand>=540){
  while(wick.length&&t-wick[0]>=1200)wick.shift();
  const flame=seal.key==="209,212",span=Math.min(t-seal.firstBrand,1200);
  // Purification is five contacts; the first brand is a single seal.
  const brands=wick.length*1200/span/(flame?1:5);
  const diff=(flame?72:76)-brands;
  linger=Math.round(Math.max(flame?-82:-42,Math.min(flame?195:90,diff*(diff>0?(flame?11:5):(flame?4:1.7)))));
 }
 const min=t-a.spec[0]-linger-(owner.styleOn&&owner.styleCache?.get(e)?.primed>=t-360?(styleHistory[moveStyle(g)]||0):0),q=a.queue;
 while(a.cut<q.length&&q[a.cut].frame<t){
  const h=q[a.cut++];a.bank.set(h.src,(a.bank.get(h.src)??0)+h.value);
 }
 while(a.first<a.cut&&q[a.first].frame<min){
  const h=q[a.first++];a.bank.set(h.src,a.bank.get(h.src)-h.value);
 }
 if(a.first>128||a.first===q.length){q.splice(0,a.first);a.cut-=a.first;a.first=0}
 if(!q.length){a.bank.clear();return}
 if(g.survivorCanHit(e)&&!(e.hiddenUntil>g.time)){
  for(const [src,gross]of a.bank){
   const value=gross-(a.early?.get(t)?.get(src)||0);
   if(value<1||!runeLive(e)||g.player.dead)continue;
   g.damageEnemy(e,value,{src,part:"核心共鳴",element:"neutral",final:true,runeEcho:true,survivorSecondary:true,resonancePulse:true});
  }
 }
 if(runeLive(e))resonanceSchedule(g,e,owner,a,t);
}

function fourMark(g,e,w){
 const r=shadowPair(g);
 if(!r||g.runeLink||g.fourClone||w.survivorEquipmentProcRank||w.survivorShadowProc||w.survivorExtraTarget||!runeLive(e))return;
 const tool=g.weapons.find(x=>x.id==="ro_ss_kagegissen");
 if(!tool)return;
 let a=r.mirror;
 if(a&&a.e!==e&&a.tool===tool&&mirrorActive(g,r,a)&&moveStyle(g)==="197,200"){
  if(mirrorReady(g,a))return;
  if(!mirrorReady(g,{e,tool}))return;
  a.fades=null;a.pause=null;a.recover=null;
  if(a.waiting){a.waiting=null;a.returning=null;a.slots=undefined;a.swung=undefined}
  a.e=e;
 }
 if(!a||a.e!==e||a.tool!==tool||!mirrorActive(g,r,a)){
  // A replacement enemy needs its own landed seal. Carry no hit or charge.
  // A pulse can retire the old seal before the new enemy receives its mark.
  // Keep only identity and timing. Never reuse its queue, damage, or charges.
  const previous=a&&!runeLive(a.e)?a:!a&&g.runes.bladeRelay&&g.runes.bladeTarget===e?r.retiredSeal:null;
  const relay=!!(previous&&previous.tool===tool&&previous.owner===runeBy(g,197)&&g.time-previous.last<=5&&g.runes.singleShadow&&shadowStyle(g));
  r.retiredSeal=null;
  a=r.mirror={relay,originX:e.x,originY:e.y,owner:runeBy(g,197),e,tool,queue:[],sum:0,count:0,running:false,cost:5,life:moveStyle(g)==="197,200"?42:28,capacity:moveStyle(g)==="197,200"?48:38,period:0.06666666666666667};
 }
 a.last=g.time;
 if(a.relay){a.originX=e.x;a.originY=e.y}
 if(moveStyle(g)==="197,200"){
  // Shorten the rapid seal sequence on the opening enemy only.
  const first=g.runes.firstEntry===e&&!a.relay;
  a.cost=first?(a.queue.length<20?6:5):(a.queue.length<16?3:5);
 }
 a.count=Math.min(a.cost,a.count+1);
 if(a.count<a.cost||!mirrorReady(g,a))return;
 const skill=survivorRenewal[tool.id],level=survivorBaseSkillRank(g,tool);
 if(!skill||!level)return;
 a.count=0;
 const view=a.view??=new Proxy(g,{get(target,key,recv){
  if(key==="fourClone")return true;
  if(key==="damageEnemy")return (enemy,n,h,...rest)=>target.damageEnemy(enemy,n,{...h,fourClone:true,mirrorSeed:a},...rest);
  return Reflect.get(target,key,recv)
 }});
 upperStrike(view,tool,skill,level,[e],{x:e.x,y:e.y},1,e);
}
function runeCoreDamage(g,h,value){
 if(!(value>0)||h.runeLink||h.survivorEquipmentProc||h.survivorFireExtra)return value;
 const states=runeStates(g);
 const r=h.runeOwner??states.find(x=>x.ids.has(h.src));
 if(!r||!states.includes(r))return value;
 const rate=runeCoreRate(r.id,r.p)*(liftRate(g,r,h));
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
 const value=Math.max(1,runeVitalDamage(g,e,p,raw*(liftDistance(g,n,scale))));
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
 case 29:if(upperStacks(g,"bolt")>=3){const v=liftArrow(g);hit(v,.08);hit(v,.16)}break;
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
