// Warehouse and per-character loadouts share the account save. Snapshots contain no sellable copies.
function svRefs(w,ids){
 const refs=[];
 for(const groups of Object.values(w.capsuleState?.gearSets??{}))
  for(const preset of groups)if([...Object.values(preset.gear),...Object.values(preset.shadow)].some(x=>ids.has(x.uid)))refs.push(preset);
 return refs;
}
function svDetach(w,ids,ask){
 const refs=svRefs(w,ids);
 if(!refs.length)return true;
 if(!ask("這會解除以下套組，其他套組會保留。\n"+refs.map(p=>p.name).join("、")+"\n確定解除並繼續？"))return false;
 for(const [id,list] of Object.entries(w.capsuleState.gearSets))w.capsuleState.gearSets[id]=list.filter(p=>!refs.includes(p));
 return true;
}
function svCardClassId(c){
 return typeof Oc==="function"?Oc(c).id:c.job;
}
function svSaveSet(w,c,name,index){
 const state=w.capsuleState??={},groups=state.gearSets??={},list=groups[c.id]??=[];
 if(!name.trim()||name.length>24||!Number.isInteger(index)||index<0||index>list.length||index>=10)throw Error("請輸入套組名稱，每個角色最多 10 組");
 const preset={name:name.trim(),label:upperNames[c.upperJob]??(c.advanced?advancedNames[c.job]:c.job==='super_novice'?'超級初學者':La(_e(c.job),c.look.gender)),job:progressionJob(c),advanced:!!c.advanced,route:c.rebirthJob,upper:c.upperJob,gear:{},shadow:{},stones:structuredClone(costumeState(w,c).stones??{})};
 // Keep old sets readable. The comparison snapshot is optional and never
 // overrides live stats, refinement, or ability ranks when this set is applied.
 if(typeof svCaptureBuild==="function"){
  try{preset.build=svCaptureBuild(c)}catch(error){console.warn("套組能力值紀錄失敗",error)}
 }
 preset.runes=runeSnapshot(runeJobPlan(w.customRunes?.[c.id],c));
 if(typeof survivorUi!=="undefined"&&survivorUi?.cardProfiles)
  preset.cardProfiles=survivorUi.cardProfiles(c,svCardClassId(c));
 for(const [slot,uid] of Object.entries(c.equipped)){
  if(!uid)continue;
  const item=w.inventory.find(i=>i.uid===uid);
  if(!item)throw Error("裝備已變動");
  preset.gear[slot]=structuredClone({uid,id:item.itemId,refine:item.refine??0,grade:item.equipmentGrade,cards:item.cards??[],smithAffixes:item.smithAffixes??null,enchants:item.enchantments??null});
 }
 for(const [slot,item] of Object.entries(shadowGear(w,c)))preset.shadow[slot]=structuredClone({uid:item.uid,id:item.id,refine:item.r??0,lines:item.lines??null});
 list[index]=preset;
}
function svApplySet(wallet,character,index,roster=[]){
 const w=structuredClone(wallet),c=structuredClone(character),state=w.capsuleState,p=state?.gearSets?.[c.id]?.[index];
 if(!p)throw Error("找不到這個套組");
 const same=p.job===progressionJob(c)&&p.advanced===!!c.advanced&&(!p.advanced||c.rebirthJob===p.route);
 const next=same?c:switchJob(c,p.job,p.advanced,p.route);
 if(!next||(p.upper??null)!==(next.upperJob??null))throw Error("此職業尚未解鎖或已進階，請重新儲存套組");
 if(!same)next.talents={};
 next.inventory=w.inventory;next.cards=w.cards;next.equipped={};
 const changes=[],missing=[];
 for(const [slot,g] of Object.entries(p.gear)){
  const item=w.inventory.find(x=>x.uid===g.uid);
  if(item&&item.itemId===g.id&&(item.cards??[]).length===g.cards.length)next.equipped[slot]=g.uid;
 }
 survivorCleanEquipment(next);
 for(const [slot,g] of Object.entries(p.gear)){
  if(next.equipped[slot]!==g.uid){missing.push(kt(g.id));continue}
  const item=w.inventory.find(x=>x.uid===g.uid);
  if(Object.hasOwn(g,"smithAffixes")){
   if(g.smithAffixes)item.smithAffixes=structuredClone(g.smithAffixes);
   else delete item.smithAffixes;
  }
  if(JSON.stringify(item.enchantments??null)!==JSON.stringify(g.enchants)){
   if(g.enchants){item.enchantments=structuredClone(g.enchants);if(!enchantCompatible(item,item.itemId))throw Error("附魔與裝備不符");}else delete item.enchantments;
   delete item.enchantFailures;
  }
  for(let j=0;j<g.cards.length;j++)if(item.cards[j]!==g.cards[j]){
   Xu(next,g.uid,j);if(g.cards[j])changes.push([g.uid,j,g.cards[j]]);
  }
 }
 // Cards remain real inventory. Never remove a socket already reserved by the target set.
 const reserved=new Set(Object.values(next.equipped));
 for(const hero of roster)if(hero.id!==character.id)for(const uid of Object.values(hero.equipped??{}))reserved.add(uid);
 const donors=w.inventory.filter(item=>!reserved.has(item.uid)&&Lo(next,item)&&item.cards?.length);
 for(const [uid,j,id] of changes){
  if(!(w.cards[id]>0)){
   const from=donors.find(item=>item.cards.includes(id));
   if(from)Xu(next,from.uid,from.cards.indexOf(id));
  }
  if(!(w.cards[id]>0)){missing.push(jt(id));continue}
  const error=vb(next,uid,j,id);if(error)throw Error(error);
 }
 const route=shadowRoute(next),routes=(state.shadowWorn??={})[c.id]??={},out={};
 for(const [slot,g] of Object.entries(p.shadow)){
  const item=state.shadowItems?.[g.uid];
  if(!item||item.id!==g.id||item.owner!==c.id||shadowBook[item.id]?.slot!==slot||!shadowAllowed(next,item.id)){missing.push(shadowBook[g.id]?.name??String(g.id));continue}
  if(g.lines)item.lines=structuredClone(g.lines);else delete item.lines;
  out[slot]=g.uid;
 }
 routes[route]=out;
 const entry=((state.wardrobe??={})[c.id]??={})[route]??={};
 entry.stones=structuredClone(p.stones);
 const raw=w.customRunes?.[c.id];
 let shortened=false;
 if(p.runes&&(raw||runeSlots.some(slot=>p.runes[slot])||p.runes.threshold!==3)){
  const plan=runeRestore(p.runes,raw?.holes);
  shortened=runeSlots.some(slot=>plan[slot]?.pair!==p.runes[slot]?.pair);
  (w.customRunes??={})[c.id]=runeRemember(raw,next,plan,c);
 }else if(!same&&raw&&!raw.jobKey)raw.jobKey=runePlanOwner(raw,c);
 return {w,next,missing,shortened};
}
function svStorageRows(w,c,roster,withdraw){
 const b=withdraw?w.capsuleState?.warehouse??{}:w,rows=[],state=b.capsuleState??{};
 const busy=new Set(roster.flatMap(hero=>Object.values(hero.equipped)));
 const worn=new Set(Object.values(state.shadowWorn??{}).flatMap(routes=>Object.values(routes).flatMap(Object.values)));
 for(const i of b.inventory??[])if(Lo(c,i)&&Ae[i.itemId]&&!busy.has(i.uid))rows.push({key:"g"+i.uid,item:i,count:1});
 for(const i of shadowStock(b,withdraw?{}:c))if(!worn.has(i.uid))rows.push({key:i.uid?"i"+i.uid:"s"+i.id+"-"+i.r,shadow:i,count:i.count});
 for(const [source,bag] of Object.entries({materials:b.materials,raidMaterials:b.raidMaterials,bag:state.bag})){
  for(const [id,count] of Object.entries(bag??{})){
   const view=Number(Object.keys(shadowBallView).find(k=>shadowBallView[k]===id)??id);
   if(!Number.isSafeInteger(count)||count<=0||!Number.isSafeInteger(view)||shadowBook[id]||
     (source!=="materials"&&!shadowMaterialName(view)))continue;
   rows.push({key:source+":"+id,source,id,view,count});
  }
 }
 return rows;
}
function svMoveStorage(wallet,c,roster,withdraw,key,count,ask){
 const w=structuredClone(wallet),store=(w.capsuleState??={}).warehouse??={inventory:[],capsuleState:{}};
 const [src,dst]=withdraw?[store,w]:[w,store];
 const row=svStorageRows(w,c,roster,withdraw).find(x=>x.key===key);
 if(!row||!Number.isSafeInteger(count)||count<1||count>row.count)throw Error("庫存已變更或數量不正確");
 const uid=row.item?.uid??row.shadow?.uid;
 if(!withdraw&&uid&&!svDetach(w,new Set([uid]),ask))return null;
 if(row.item){
  if(dst.inventory.some(i=>i.uid===uid))throw Error("重複的裝備編號");
  src.inventory.splice(src.inventory.indexOf(row.item),1);dst.inventory.push(row.item);
 }else if(row.shadow){
  if(uid){
   const items=dst.capsuleState.shadowItems??={};
   if(items[uid])throw Error("重複的影裝編號");
   const item=src.capsuleState.shadowItems[uid];delete src.capsuleState.shadowItems[uid];
   if(withdraw)item.owner=c.id;else delete item.owner;
   items[uid]=item;
  }else{shadowMove(src,row.shadow,-count);shadowMove(dst,row.shadow,count)}
 }else{
  const stock=b=>row.source==="bag"?(b.capsuleState.bag??={}):(b[row.source]??={});
  const a=stock(src),b=stock(dst);
  const total=(b[row.id]??0)+count;
  if(!Number.isSafeInteger(total))throw Error("數量已超過上限");
  a[row.id]-=count;if(!a[row.id])delete a[row.id];b[row.id]=total;
 }
 return w;
}
function svBagOrder(gear,a,b){
 const slots=["weapon","head","headMid","headLow","armor","shield","garment","shoes","accessory"];
 const rank=x=>slots.indexOf(gear[x.itemId].slot);
 return rank(a)-rank(b)||a.itemId-b.itemId||(b.refine??0)-(a.refine??0)||(b.quality??0)-(a.quality??0);
}
function svWindow(title){
 const panel=document.createElement("dialog");panel.className="sv-vault";
 panel.innerHTML='<style>.sv-vault{box-sizing:border-box;width:min(720px,96vw);padding:0;border:2px solid #829fda;border-radius:15px;color:#213866;background:#f6f9ff;max-height:90dvh;overflow:hidden;font:15px/1.6 system-ui}.sv-vault::backdrop{background:#12254680}.sv-vault[open]{display:flex;flex-direction:column}.sv-vault header,.sv-vault footer,.sv-vault nav,.sv-vault .sv-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 14px}.sv-vault header{justify-content:space-between;background:linear-gradient(#8baeea,#3355a0);color:white}.sv-vault header strong{font-size:17px}.sv-vault input{padding:8px;border-radius:8px;border:1px solid #abc0eb;width:100px;min-width:0;color:#193564;font:inherit}.sv-vault input:not([type=number]){flex:1;min-width:120px}.sv-vault main{padding:0 12px;overflow:auto;min-height:100px;scrollbar-gutter:stable}.sv-vault article{background:white;border:1px solid #ccdbf8;border-radius:12px;padding:12px;margin:0 0 10px;overflow-wrap:anywhere}.sv-vault small{display:block;color:#50698e;font-size:13px}.sv-vault footer{padding:11px 16px;color:#415c89;background:#eef4ff;border-top:1px solid #cfdef5}.sv-vault footer[data-error]{color:#a32919}.sv-vault .sv-actions{padding:8px 0 0}.sv-vault .sv-stock{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.sv-vault .sv-stock>div:first-child{flex:1 1 190px}.sv-vault .sv-stock img{width:28px;height:28px;object-fit:contain;vertical-align:middle;margin-right:6px}.sv-vault .sv-stock input{width:68px}.sv-vault details{margin-top:8px}.sv-vault summary{cursor:pointer;color:#245899}.sv-vault details>div{padding:7px 0;border-top:1px solid #e2ebfa}.sv-vault .ro-btn{min-height:34px}.sv-vault .inv-chip{font-size:14px;min-height:30px}.sv-vault article b{color:#163c82}</style><header><strong></strong><button class="ro-btn small">關閉</button></header><nav></nav><main></main><footer role="status"></footer>';
 const $=k=>panel.querySelector(k),note=$("footer"),nav=$("nav"),body=$("main");
 $("strong").textContent=title;$("button").onclick=()=>panel.close();panel.onclose=()=>panel.remove();
 function say(s,error=false){note.textContent=s;note.toggleAttribute("data-error",error)}
 function act(node,label,run,cls="ro-btn small"){
  const b=document.createElement("button");b.type="button";b.className=cls;b.textContent=label;
  b.onclick=()=>{try{run()}catch(e){say(e.message,true)}};node.append(b);return b;
 }
 function el(root,tag,text="",cls=""){const n=document.createElement(tag);n.textContent=text;n.className=cls;root.append(n);return n}
 document.body.append(panel);panel.showModal();return {panel,nav,body,say,el,act};
}
function svWarehouse(id){
 const {nav,body,say,el,act}=svWindow("卡普拉 · 帳號倉庫");
 let withdraw=false,filter="all";
 const modes=el(nav,"div"),search=el(nav,"input"),tabs=el(nav,"div");
 search.type="search";search.placeholder="搜尋名稱或編號";
 tabs.style.cssText="display:flex;gap:6px;flex-wrap:wrap;width:100%";
 function draw(){
  const c=st(id);if(!c)throw Error("找不到角色");
  const wallet=Pt(),rows=svStorageRows(wallet,c,Tn(),withdraw);
  modes.replaceChildren();body.replaceChildren();tabs.replaceChildren();
  for(const mode of [false,true])act(modes,mode?"領出":"存入",()=>{withdraw=mode;draw()},mode===withdraw?"ro-btn primary":"ro-btn");
  for(const group of [...k0,{id:"shadow",name:"影子裝備"},{id:"mats",name:"材料"}])
   act(tabs,d(group.name),()=>{filter=group.id;draw()},"inv-chip"+(filter===group.id?" active":""));
  const q=search.value.trim().toLowerCase();
  for(const row of rows){
   const {item,shadow,view,count,key}=row,kind=item?k0.find(g=>g.slots?.includes(Ae[item.itemId].slot))?.id:shadow?"shadow":"mats";
   if(filter!=="all"&&kind!==filter)continue;
   const label=item?ea(item):shadow?shadowLabel(shadow):shadowMaterialName(view)||kt(view);
   if(!(label+" "+(item?.itemId??shadow?.id??view)).toLowerCase().includes(q))continue;
   const card=el(body,"article","","sv-stock"),box=el(card,"div"),icon=el(box,"span");
   if(item)el(icon,"img").src=Ee(item.itemId);else icon.innerHTML=shadow?shadowItemIcon(shadow.id):shadowMaterialIcon(view);
   el(box,"b",label+(count>1?" × "+count.toLocaleString():""));
   const info=[...(item?.cards??[]).filter(Boolean).map(v=>kt(v)),...(shadow?.lines??[]).filter(Boolean)];
   const uid=item?.uid||shadow?.uid;
   if(uid)info.push(...svRefs(wallet,new Set([uid])).map(p=>"套組「"+p.name+"」"));
   if(info.length)el(box,"small",info.join(" · "));
   const amount=count>1?el(card,"input"):null;
   if(amount){amount.type="number";amount.min=1;amount.max=count;amount.value=1;amount.setAttribute("aria-label",label+" 數量");act(card,"全部",()=>amount.value=count)}
   act(card,withdraw?"領出":"存入",()=>{
    const n=amount?amount.valueAsNumber:1;
    const current=Pt(),fresh=svStorageRows(current,c,Tn(),withdraw).find(x=>x.key===key);
    if(JSON.stringify(fresh)!==JSON.stringify(row)){draw();throw Error("庫存已變動，請重新選擇")}
    const next=svMoveStorage(current,c,Tn(),withdraw,key,n,msg=>confirm(msg));
    if(!next)return;
    if(item&&!withdraw)GI(item.uid);
    capsuleSave(next);draw();say((withdraw?"已領出 ":"已存入 ")+label+" × "+n);
   },"ro-btn primary small");
  }
  if(!body.childElementCount)el(body,"article",withdraw?"沒有符合的庫存":"沒有符合的可存物品");
 }
 search.oninput=draw;draw();say("帳號共用。穿戴中請先卸下，裝備連同卡片及附魔一起移動。");
}
function svSetNotice(name){
 document.querySelector(".sv-set-notice")?.remove();
 const notice=document.createElement("div");
 notice.className="sv-set-notice";notice.setAttribute("role","status");
 notice.textContent="已切換套組「"+name+"」";
 document.body.append(notice);
 setTimeout(()=>notice.remove(),2200);
}
function svSetPanel(id,refresh){
 const {panel,nav,body,say,el,act}=svWindow("我的套組");
 const count=el(nav,"b"),name=el(nav,"input");name.placeholder="新套組名稱";name.maxLength=24;
 name.setAttribute("aria-label","新套組名稱");
 name.onkeydown=e=>{
  if(e.isComposing||e.keyCode===229||e.key!=="Enter")return;
  e.preventDefault();e.stopPropagation();
  if(!e.repeat&&name.value.trim())add.click();
 };
 function current(){const c=st(id);if(!c||W)throw Error("請回城後再操作");return c}
 const add=act(nav,"儲存目前配置",()=>{const c=current(),w=Pt(),list=w.capsuleState?.gearSets?.[id]??[];svSaveSet(w,c,name.value,list.length);capsuleSave(w);name.value="";draw();say("已儲存目前配置")},"ro-btn primary");
 function draw(){
  const list=Pt().capsuleState?.gearSets?.[id]??[];count.textContent=list.length+" / 10";add.disabled=list.length>=10;
  body.replaceChildren();
  if(!list.length)el(body,"article","穿好裝備後輸入名稱，即可儲存第一組配置。");
  list.forEach((p,i)=>{
   const card=el(body,"article"),title=el(card,"b",p.name);
   el(card,"small",p.label||p.job);
   const actions=el(card,"div","","sv-actions");
   act(actions,"查看配置",()=>svPreviewSet(p));
   act(actions,"比較",()=>svCompareSets(current(),i));
   function update(action){
    const c=current(),w=Pt(),sets=w.capsuleState?.gearSets?.[id];
    if(JSON.stringify(sets?.[i])!==JSON.stringify(p)){draw();throw Error("套組已變動，請重新選擇")}
    if(!action(w,c,sets))return;
    capsuleSave(w);draw();say("套組已更新");
   }
   act(actions,"切換",()=>update((w,c)=>{
    const {w:after,next,missing,shortened}=svApplySet(w,c,i,Tn());
    const before=ds.getItem(xa(Ir)),chars=ds.getItem(xa(Cw));
    try{
     capsuleSave(after);
     if(JSON.stringify(Pt().customRunes?.[id])!==JSON.stringify(after.customRunes?.[id]))throw Error("符文與光環儲存失敗");
     const roster=Tn().map(x=>x.id===id?next:x);sd(roster);
     if(ds.getItem(xa(Cw))!==JSON.stringify(roster.map(({inventory,cards,...row})=>row)))throw Error("角色存檔失敗");
     // Apply both profiles to the restored job only after both account writes succeeded.
     if(p.cardProfiles){
      if(typeof survivorUi==="undefined"||!survivorUi?.applyCardProfiles)throw Error("無法套用選卡、寶箱與技能設定");
      survivorUi.applyCardProfiles(next,svCardClassId(next),p.cardProfiles);
     }
    }catch(error){if(before!=null)ds.setItem(xa(Ir),before);if(chars!=null)ds.setItem(xa(Cw),chars);Qm=null;throw error}
    panel.close();refresh(shadowRoute(c)!==shadowRoute(next));
    const notices=[];
    if(missing.length)notices.push("以下裝備或卡片不足，對應位置留空。\n"+missing.join("、"));
    if(shortened)notices.push("目前孔數較少，已卸下超出的輔助。請確認符文與光環配置。");
    if(notices.length)alert("已切換套組。\n"+notices.join("\n"));
    else svSetNotice(p.name);
   }),"ro-btn primary small");
   act(actions,"改名",()=>update((w,c,sets)=>{const value=prompt("套組名稱",p.name)?.trim();if(!value)return;if(value.length>24)throw Error("最多 24 個字");sets[i].name=value;return true}));
   act(actions,"覆蓋",()=>update((w,c)=>{if(!confirm("用目前配置覆蓋「"+p.name+"」？"))return;svSaveSet(w,c,p.name,i);return true}));
   act(actions,"解除",()=>update((w,c,sets)=>{if(!confirm("解除「"+p.name+"」？裝備仍會保留。"))return;sets.splice(i,1);return true}));
  });
 }
 draw();say("普通與自創各自記錄自動選卡、寶箱、技能攜帶、施放順序與輔助設定。切換時免費還原附魔與附魔石，卡片從卡冊交換，符文與光環依目前孔數還原。");
}

function svReleaseItem(uid){
 const w=Pt(),ids=new Set([uid]);
 if(!svRefs(w,ids).length)return true;
 if(!svDetach(w,ids,msg=>confirm(msg)))return false;
 capsuleSave(w);return true;
}

function svSkillProfileSummary(skills){
 if(!skills)return "技能設定沿用該職業記憶。";
 const casts=Object.values(skills.castRules??{});
 const priority=casts.filter(r=>r?.priority>0).length,interval=casts.filter(r=>r?.interval>0).length;
 const rows=[
  "未攜帶　攻擊 "+(skills.attackDisabled?.length??0)+" 招 · 輔助 "+(skills.supportDisabled?.length??0)+" 招",
  priority||interval?"施放優先 "+priority+" 招 · 最短間隔 "+interval+" 招":"施放優先與間隔　自動",
  "輔助順序　"+(skills.supportPriorities?.length?"自訂":"預設")
 ];
 if(skills.climaxLevel)rows.push("魔力巔峰 Lv."+skills.climaxLevel);
 if(skills.ancillaEnabled)rows.push("安希拉已啟用");
 return rows.join("\n");
}
function svPreviewSet(p){
 const {panel,nav,body,say,el}=svWindow("查看配置 · "+p.name);
 const w=Pt();
 panel.style.width="min(1020px,96vw)";
 el(nav,"b",p.label||p.job);
 el(panel,"style",`
 .sv-preview{--ink:#2357a0;--bg:#eaf2ff}
 .sv-preview h3{color:var(--ink);font-size:16px;margin:0 0 8px}
 .sv-preview section{display:grid;grid-template-columns:70px 1.4fr 1fr 1fr;gap:12px;align-items:center;padding:9px;border-top:1px solid #e3ebf6;font-size:14px}
 .sv-preview section:first-of-type{background:var(--bg);color:var(--ink);border:none;font-weight:bold}
 .sv-preview section>b{color:var(--ink)}
 .sv-preview section strong{display:flex;align-items:center;gap:9px}
 .sv-preview img{width:34px;height:40px;object-fit:contain;flex:none}
 .sv-preview.back{--ink:#146759;--bg:#e6f7f1}
 .sv-preview.back section{grid-template-columns:70px 1fr 1fr}
 .sv-preview.stones{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;--ink:#72519a}
 .sv-preview.stones h3{grid-column:1/-1}
 .sv-preview.stones div{padding:10px;background:#f6f1ff;border-radius:8px}
 .sv-preview.runes{--ink:#874719;--bg:#fff1dc}
 .sv-preview.runes section{grid-template-columns:70px 1fr 1.5fr;white-space:pre-line}
 .sv-preview .sv-profiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:8px}
 .sv-profiles>div{border-radius:8px;padding:8px 12px;background:var(--bg);font-size:14px}
 .sv-profiles>div+div{background:#f5efff}
 .sv-profiles strong{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px}
 .sv-profiles span{border-radius:12px;background:#e1e6ef;color:#48546a;font-size:13px;padding:1px 9px}
 .sv-profiles .enabled{background:#d0f1df;color:#125b40}
 .sv-profile-skills{border-top:1px solid #36548330;padding-top:6px;margin-top:6px;white-space:pre-line}
 @media(max-width:700px){
 .sv-preview section:first-of-type{display:none}
 .sv-preview section,.sv-preview.back section,.sv-preview.runes section{grid-template-columns:58px 1fr;gap:4px 8px}
 .sv-preview section span{grid-column:2}
 .sv-preview section span:before{content:attr(data-label)"　";color:var(--ink);font-weight:bold}
 .sv-preview section span:empty{display:none}
 }`);
 function group(title,slots,gear,back){
  const a=el(body,"article","","sv-preview"+(back?" back":""));
  el(a,"h3",title);
  const header=el(a,"section");
  for(const h of back?["部位","影子裝備","影子附魔"]:["部位","裝備","附魔","卡片"])el(header,"div",h);
  for(const [key,label] of Object.entries(slots)){
   const g=gear[key],row=el(a,"section");
   el(row,"b",label);
   if(!g){el(row,"small","—");continue}
   const item=back?w.capsuleState?.shadowItems?.[g.uid]:w.inventory.find(x=>x.uid===g.uid);
   const cell=el(row,"strong");
   if(back)cell.innerHTML=shadowItemIcon(g.id);
   else {const img=el(cell,"img");img.alt="";img.src=survivorGearDetailImage(g.id)}
   const refine=back?item?.r:item?.refine;
   el(cell,"div",(item?"":"[缺裝] ")+(refine?"+"+refine+" ":"")+(item?.equipmentGrade?"["+item.equipmentGrade+"] ":"")+(back?shadowBook[g.id]?.name??g.id:kt(g.id)));
   function lines(name,list){
    const col=el(row,"span");col.dataset.label=name;
    for(const value of list.filter(Boolean))el(col,"div",value);
   }
   if(!back&&g.smithAffixes)lines("詞綴",g.smithAffixes.map((_,j)=>smithAffixEntry({itemId:g.id,smithAffixes:g.smithAffixes},j)?.name));
   lines("附魔",back?g.lines??[]:(g.enchants??[]).map((v,j)=>v&&enchantEntry({itemId:g.id,enchantments:g.enchants},j)?.name));
   if(!back)lines("卡片",g.cards.map(id=>id?jt(id):"空槽"));
  }
 }
 const cards=el(body,"article","","sv-preview");
 el(cards,"h3","自動選卡、寶箱與技能設定");
 if(p.cardProfiles){
  const grid=el(cards,"div","","sv-profiles");
  for(const [key,label] of [["normal","普通"],["custom","自創"]]){
   const profile=p.cardProfiles[key],box=el(grid,"div"),title=el(box,"strong",label);
   if(!profile){el(box,"small","沿用該職業設定");continue}
   el(title,"span",profile.autoCards?"自動選卡已開啟":"自動選卡已關閉",profile.autoCards?"enabled":"");
   for(const [kind,rules] of [["技能卡",profile.skillRules],["寶箱",profile.chestRules]]){
    const rows=Object.values(rules??{});
    const stars=rows.filter(r=>r?.star&&!r.banned).length,bans=rows.filter(r=>r?.banned).length;
    el(box,"div",kind+"　星標 "+stars+" · 放逐 "+bans);
   }
   el(box,"div",svSkillProfileSummary(profile.skills),"sv-profile-skills");
  }
 }else el(cards,"small","此套組未記錄選卡、寶箱與技能設定，切換時沿用該職業記憶。");
 group("一般裝備",{head_top:"頭上",head_mid:"頭中",head_low:"頭下",armor:"鎧甲",garment:"披肩",shoes:"鞋子",weapon:"武器",shield:"副手",acc1:"飾品一",acc2:"飾品二"},p.gear,false);
 group("影子裝備",{weapon:"手套",shield:"神盾",armor:"鎧甲",shoes:"戰靴",acc1:"耳環",acc2:"墜子"},p.shadow,true);
 const stones=el(body,"article","","sv-preview stones");
 el(stones,"h3","時裝附魔石");
 for(const {slot,name} of survivorExportStones(p.stones)){
  const box=el(stones,"div");el(box,"small",slot);el(box,"b",name||"—");
 }
 const runes=el(body,"article","","sv-preview runes");
 el(runes,"h3","自創符文與光環");
 if(p.runes){
  const header=el(runes,"section");
  for(const title of ["欄位","技能核心／光環","輔助與設定"])el(header,"div",title);
  for(const {slot,name,details} of survivorRuneRows(p.runes)){
   const row=el(runes,"section");
   el(row,"b",slot);el(row,"div",name);el(row,"span",details);
  }
  el(runes,"small","切換時依角色目前孔數套用。");
 }else el(runes,"small","此套組未記錄符文與光環，切換時沿用該職業設定。");
 say("附魔與卡片顯示儲存時的配置，精煉與評級依裝備現況顯示。");
}
