// Injected inside WU, sharing the native inventory list, selection and close handlers.
let protect=true,goal=20,limit=100;
const offer=(item,rank,guard=protect)=>{
 const def=Ae[item.itemId],type=au(def);
 if(!type)return null;
 return survivorSmithQuote(type==="weapon"?"Weapon":"Armor",
   survivorSmithLevel(def),
   rank,guard,base=>oreRefineRate(t,base));
};
const smithOrePrice=ore=>survivorTradePrice(a,survivorNpcBasePrice(ore,"buy",hb[ore]),"buy");
const f=()=>{
 const box=xo("smith-detail"),go=xo("smith-go"),item=r(s);
 go.disabled=true;go.textContent="精煉一次";
 if(!item){box.innerHTML=n||'<div class="empty-note">請選擇要精煉的裝備</div>';return}
 const current=item.refine??0,def=Ae[item.itemId],stats=kn(item,current);
 const next=current<20?kn(item,current+1):null;
 goal=Math.min(20,Math.max(current+1,goal));
 const ladder=Array.from({length:20},(_,i)=>{
   const q=offer(item,i);
   return '<span class="'+(i<current?'done':i===current?'next':'')+(q.percent<100?' risk':'')+'">+'+q.target+'<b>'+q.percent+'%</b></span>';
 }).join("");
 box.innerHTML='<div class="eq-item"><img class="big" src="'+Ee(item.itemId)+'"><div class="eq-info"><b style="color:'+l(item)+'">'+Ns(ea(item))+'</b>'+u(item)+'<div class="muted">'+survivorGearLabel(survivorGearCode(def))+" · 全程使用 "+Ns(kt(pb(def)))+"</div>"+
   '<div class="base-stats">'+['atk','matk','def'].filter(k=>stats[k]||next?.[k]).map(k=>k.toUpperCase()+' '+stats[k]+(next?' → '+next[k]:'')).join(' · ')+'</div></div></div>'+
   '<div class="ref-ladder">'+ladder+'</div>'+n;
 if(current>=20){box.insertAdjacentHTML("beforeend",'<div class="ref-safe">已達精煉上限 +20</div>');return}
 const q=offer(item,current),ore=pb(def),wallet=Pt(),stock=wallet.materials[ore]??0,price=smithOrePrice(ore);
 const risk=q.percent===100?"本次必定成功":q.guarded?"失敗保留裝備、卡片與精煉等級":
   "失敗時有 "+Math.round(q.breaking*100)+"% 機率損毀，卡片與寶石一同消失"+(q.downgrade?"，未損毀則降低 "+q.downgrade+" 級":"");
 box.insertAdjacentHTML("beforeend",'<div class="ref-ore sel"><img src="'+Ee(ore)+'"><span class="cand-info"><b>'+Ns(kt(ore))+' × '+q.quantity+'</b><small>持有 '+stock+(stock<q.quantity?' · 材料不足':'')+'</small></span><span class="pct">'+q.percent+'%</span></div>'+
 '<div class="smith-plan"><label><input id="smith-protect" type="checkbox" '+(protect?'checked':'')+'> +4 起保護精煉（不爆不降）</label>'+
 '<small>衝 +5 用 2 份，每升一級多 1 份。必定成功只用 1 份。保護不增加成功率。</small>'+
 '<div class="'+(q.percent===100||q.guarded?'ref-safe':'ref-warn')+'">'+risk+'</div>'+
 '<div class="smith-batch"><label>目標 <select id="smith-target"></select></label><label>最多 <input type="number" id="smith-limit" min="1" max="100" step="1" value="'+limit+'"> 次</label>'+
 '<button class="ro-btn" id="smith-auto">自動精煉</button></div><small>自動精煉優先用庫存，缺額每個 '+price.toLocaleString()+' Zeny 自動補購。餘額不足即停止。</small></div>');
 const target=xo("smith-target"),count=xo("smith-limit"),auto=xo("smith-auto");
 for(let j=current+1;j<=20;j++)target.add(new Option('+'+j,j,false,j===goal));
 target.onchange=()=>{goal=Number(target.value)};
 xo("smith-protect").onchange=event=>{protect=event.target.checked;f()};
 go.textContent="精煉至 +"+q.target;go.disabled=stock<q.quantity;
 count.oninput=()=>{auto.disabled=(go.disabled&&(!(price>0)||zenyAvailable(wallet)<(q.quantity-stock)*price))||!count.value||!count.validity.valid;if(!auto.disabled)limit=count.valueAsNumber};
 count.oninput();
 go.onclick=()=>request(item,current,current+1,1);
 auto.onclick=()=>request(item,current,goal,limit,true);
};
// Use the smith's existing list, selection, confirmation and wallet refresh.
let smithMode="refine",upgradeChoice;
const smithTabs=xo("smith-tabs"),smithQuery=xo("smith-query"),smithQueries={};
smithQuery.value="";
function smithMatches(text){
 return smithQuery.value.trim().toLowerCase().split(/\s+/).every(word=>text.toLowerCase().includes(word));
}
smithQuery.oninput=()=>{
 if(!i)return;
 smithQueries[smithMode]=smithQuery.value;
 s=null;n="";g();xo("smith-list").scrollTop=0;
};
function smithCandidates(){
 const worn=Zm();
 return t.inventory.filter(item=>{
   if(worn.has(item.uid))return false;
   if(smithMode==="lt"&&mineRecipes(item).length)return true;
   if(!Lo(t,item))return false;
   if(smithMode==="enchant")return enchantSlots(item).length>0||smithAffixSlots(item).length>0;
   const plan=capsulePlan(item,null,smithMode==="grade");
   return plan&&(smithMode==="grade"?plan.grade:plan.target);
 });
}
function smithBowPreview(item,bow){
 const refine=item.refine??0,grade=item.equipmentGrade??"",id=bow.id;
 const inst={itemId:id,refine,equipmentGrade:grade};
 const {extra,flat,special,rates}=capsuleGearEffects({},[{inst}],{});
 const amount=(label,n,unit="")=>n?label+" "+(n>0?"+":"")+n+unit:"";
 const line=values=>values.filter(Boolean).join("、");
 const skills=Object.entries(extra.skills??{}).map(([key,value])=>amount(survivorUpperData[key].name+"傷害",value,"%"));
 for(const [key,ms] of Object.entries(extra.cooldowns??{}))skills.push(amount(survivorUpperData[key].name+"冷卻",ms/1000," 秒"));
 const stats=line([amount("ATK",extra.atk),amount("ATK",rates.atkRate,"%"),amount("P.ATK",special.patk),
  amount("CRI",flat.critical),amount("C.RATE",special.crate),amount("暴擊傷害",rates.criticalDamage,"%"),
  amount("遠距離物理傷害",rates.rangedDamage,"%"),amount("變動詠唱",-extra.cast,"%"),amount("共通後延遲",-extra.delay,"%")]);
 const set=!!bow.hat,slide=id===700121;
 const condition=set?"搭配風鷹邊界冠冕，雙 A 階、精煉合計 ≥ 24":slide?"精煉 +12":"精煉 +12 且 A 階";
 const proc=set?{frontierSet:{job:bow.upper,refine}}:{dimension:{id,refine:Math.max(12,refine)}};
 const temp={ext:{renewalLoadout:{capsuleProcs:proc}}};
 capsuleProcStats({time:0,capsuleUntil:{frontierSet:1,dimension:1}},temp,()=>({}));
 const buff=temp.ext.renewalLoadout;
 const bonus=line([amount("CRI",buff.capsuleCri),amount("C.RATE",buff.traits.crate),
  amount("遠距離物理傷害",buff.damageRates.rangedDamage,"%"),amount("暴擊傷害",buff.damageRates.criticalDamage,"%"),
  amount("狂暴射擊傷害",buff.skillWeapons?.skills?.ABC_FRENZY_SHOT,"%"),
  buff.dimensionPierce?"無視魔物物理 RES 15%":"",set?"毀滅風暴冷卻 -0.15 秒":""]);
 const locked=!set&&!extra.procs?.dimension;
 const heading=set?"套裝條件":locked?"尚未解鎖":"可觸發";
 return '<section class="smith-plan bow-preview" aria-live="polite">'+
  '<div style="display:flex;gap:8px;align-items:center"><img width="38" height="42" style="object-fit:contain" src="'+Ee(id)+'"><div><b>+'+refine+' '+Ns(bow.name)+' · '+(grade?grade+" 階":"未評級")+'</b><br><small>'+Ns(upperNames[bow.upper])+' · 基礎 ATK '+bow.atk+' · '+bow.sockets+' 卡槽</small></div></div>'+
  '<b style="color:#175abb">'+Ns(line(skills))+'</b><div>'+Ns(stats)+'</div>'+
  (set?'<div>搭配風鷹邊界冠冕另加漸進狙擊傷害 +25%、暴擊傷害 +15%</div>':'')+
  '<div style="border-top:1px solid #cad9f7;padding-top:6px"><b style="color:'+(locked||set?"#865213":"#086548")+'">'+heading+' · '+condition+'</b><br>'+
  (slide?"突擊滑行":"狂野疾行")+'後 30 秒內，'+Ns(bonus)+'</div>'+
  '<small>僅列武器效果，卡片與詞條另計。'+(locked?"觸發數值按達標後的精煉試算。":"")+'</small></section>';
}
function smithChance({chance,attempt,limit,level,maxLevel}){
 const progress=maxLevel>1?"第 "+level+"／"+maxLevel+" 級 · ":"";
 return progress+(limit===1?"成功率 100%":(attempt===limit?"本次必成":"成功率 "+chance+"%")+" · 第 "+attempt+"／"+limit+" 次");
}
let smithAffixUid;
function smithEnchantDetail(){
 const box=xo("smith-detail"),go=xo("smith-go"),item=r(s),wallet=Pt();
 go.disabled=true;go.onclick=null;go.textContent="附魔";
 box.innerHTML=(n||"")+"<b>"+(item?Ns(ea(item)):"請選擇已卸下的裝備")+"</b>"+
  '<div class="smith-plan"><small>依序開槽，自選附魔。每次消耗 1 個指定材料，失敗保留原等級。免費清除單槽，不退材料，重選從最低級開始。</small></div>';
 if(!item)return;
 const uid=item.uid,snapshot=JSON.stringify(item);
 const available=smithAffixSlots(item),regular=enchantSlots(item);
 if(enchantFamilyHint(item))box.querySelector(".smith-plan small").textContent=enchantFamilyHint(item)+" 每槽消耗 1 個材料，自選滿值。免費清除單槽，不退材料。";
 const affix=available.length>0&&(!regular.length||smithAffixUid===uid);
 if(available.length){
  const tabs=document.createElement("div");tabs.className="tabs";tabs.setAttribute("aria-label","裝備強化方式");
  for(const [mode,title] of [[false,"附魔"],[true,"詞綴"]]){
   const tab=document.createElement("button");tab.className="tab-btn"+(mode===affix?" active":"");
   tab.type="button";tab.textContent=title;tab.disabled=!mode&&!regular.length;
   tab.setAttribute("aria-pressed",String(mode===affix));
   tab.onclick=()=>{smithAffixUid=mode?uid:null;n="";smithEnchantDetail()};
   tabs.append(tab);
  }
  const plan=box.querySelector(".smith-plan");plan.before(tabs);
  if(affix){
   plan.querySelector("small").textContent="依序自選，每欄消耗 1 個材料，直接取得最大值。免費清除單欄，不退材料。與一般附魔分開保存、同時生效。"+([15367,450385].includes(Number(item.itemId))?" 第 2、3 欄的種族與屬性增傷須同為物理或同為魔法，共通效果不限。":"");
   go.textContent="詞綴";
  }
 }
 const slots=affix?available:regular,entry=affix?smithAffixEntry:enchantEntry;
 for(const [index] of slots.entries()){
  const current=entry(item,index),options=affix?(current?[]:smithAffixOptions(item,index)):enchantOptions(item,index);
  const locked=!current&&slots.slice(0,index).some((_,j)=>!entry(item,j));
  const row=document.createElement("section");
  row.className="enchant-slot";
  row.innerHTML="<b>第 "+(index+1)+" 槽 · "+(current?Ns(current.name):affix?"未設定詞綴":"未附魔")+"</b>"+
    (current&&!affix?"<small>"+Ns(enchantText(current))+"</small>":"");
  box.append(row);
  function requestChange(option){
   const id=option?.id??null,label=affix?(option?"設定詞綴":"清除詞綴"):!option?"清除附魔":current?"升級":"附魔";
   const summary=option?option.name+" · "+(affix?"自選滿值":enchantText(option)+" · "+smithChance(option))+" · 失敗保留原等級 · 消耗 "+survivorRaidMaterials[option.material]+" × 1":"清除 "+current.name+"，不退材料。其他槽保留。";
   ga(label,Ns(ea(item))+" · 第 "+(index+1)+" 槽<br>"+Ns(summary),"確認"+label,()=>{
    if(!i||smithMode!=="enchant"||s!==uid)return;
    try{
     const fresh=Pt(),source=fresh.inventory.find(x=>x.uid===uid);
     if(!source||!Lo(st(a),source)||snapshot!==JSON.stringify(source))throw Error("裝備已變更，請重新選擇");
     const next=(affix?smithAffixChange:enchantChange)(fresh,uid,Zm(),index,id);
     capsuleSave(next);
     const saved=Pt().inventory.find(x=>x.uid===uid);
     if(!saved||JSON.stringify(saved.smithAffixes)!==JSON.stringify(next.inventory.find(x=>x.uid===uid).smithAffixes)||JSON.stringify(saved.enchantFailures)!==JSON.stringify(next.inventory.find(x=>x.uid===uid).enchantFailures)||JSON.stringify(saved.enchantments)!==JSON.stringify(next.inventory.find(x=>x.uid===uid).enchantments))throw Error("請確認裝備儲存狀態");
     if(!affix&&option&&saved.enchantments?.[index]!==id)throw Error("升級失敗，消耗 "+survivorRaidMaterials[option.material]+" × 1，保留原等級。");
     n='<div role="status" class="ref-result ok">'+label+"成功 · "+Ns(option?.name??current.name)+"</div>";
     H.ui("bs_refinesuccess",.6);
    }catch(err){n='<div role="status" class="ref-result fail">'+Ns(err.message)+'</div>'}
    t=st(a);g();
   });
  }
  if(options.length){
   const select=document.createElement("select"),desc=document.createElement("small"),btn=document.createElement("button");
   select.setAttribute("aria-label","第 "+(index+1)+(affix?" 槽詞綴":" 槽附魔"));
   for(const opt of options){
    const el=document.createElement("option");el.disabled=!opt.effects.length;
    el.textContent=opt.name+(el.disabled?"（"+opt.note+"）":"");el.value=opt.id;select.append(el);
   }
   btn.className="ro-btn";btn.textContent=affix?"設定詞綴":current?"升級":"附魔";
   row.append(select,desc,btn);
   select.onchange=()=>{
    const chosen=options.find(o=>String(o.id)===select.value);
    if(!chosen){btn.disabled=true;return}
    const stock=wallet.raidMaterials?.[chosen.material]??0;
    desc.textContent=affix?"自選滿值":(current?"下一級 · ":"")+enchantText(chosen);
    desc.append(" · "+smithChance(chosen),materialCost(chosen.material,1,stock));
    if(locked)desc.append("請先完成前一槽");
    btn.disabled=locked||stock<1||!chosen.effects.length;
    btn.onclick=()=>requestChange(chosen);
   };
   select.onchange();
  }else if(current)row.insertAdjacentHTML("beforeend","<small>已達最高級</small>");
  if(current){
   const clear=document.createElement("button");clear.className="ro-btn";
   clear.textContent="免費清除這一槽";clear.onclick=()=>requestChange(null);row.append(clear);
  }
 }
}
function smithUpgradeDetail(){
 const box=xo("smith-detail"),go=xo("smith-go"),item=r(s);
 const grading=smithMode==="grade",mining=!grading&&!!item&&mineRecipes(item).length>0,title=grading?"評級":mining?"礦山改造":"改造";
 const recipes=item&&!mining&&!grading?frontierRecipes(item.itemId):[];
 const choices=mining&&item?mineRecipes(item):recipes;
 const selected=recipes.length?recipes.find(t=>t.id===upgradeChoice)?.id:choices.find(t=>t.plan===upgradeChoice)?.plan;
 const plan=item&&capsulePlan(item,selected,grading);
 const wallet=Pt(),stock=mining?(wallet.raidMaterials?.[plan?.design]??0):grading?zenyAvailable(wallet):(wallet.capsuleState?.bag?.[1001256]??0);
 const balance=plan?.frontier?"精煉 +"+(item.refine??0):mining?(plan?.target?.material??"增幅設計圖")+" × "+stock:grading?stock.toLocaleString()+" Zeny（含代幣）":"伊美樂心臟能量碎片 × "+stock;
 const blocked=!grading&&item&&conversionBlocked(item);
 const requirement=grading?"":!item?"可精煉裝備須達 +10 才可改造，不可精煉裝備免此限制。":!conversionRequiresRefine(item)?"此裝備不可精煉，免 +10 限制。":blocked?"需精煉至 +10 才可改造（目前 +"+(item.refine??0)+"）":"已達精煉 +10 改造門檻。";
 const hint=requirement?'<div class="'+(blocked?'ref-warn':'base-stats')+'"><b>'+requirement+'</b></div>':"";
 const note=plan?.frontier?"改造為特殊裝備，不保留品質及隨機詞條。精煉 +10 起免材料，保留精煉、階級、卡片與保護。改造後不可交易。":plan?.target?.id===510106?"保留精煉與保護，已插卡片退回卡冊。":mining?"消耗對應設計圖 1 張，保留精煉、卡片與保護。":grading?"僅列出精煉 +10 以上且可評級的五級武器與二級防具。每次提升一階，保留精煉。":"礦山改造消耗對應設計圖 1 張。邊界與異次元改造需 +10 侵蝕武器，免材料。LT 每件消耗 1 顆碎片，阿斯富力咖改造為世界之光需 10 顆。保留精煉、卡片、相容附魔與保護狀態。";

 go.disabled=true;go.onclick=null;go.textContent=title;
 const ladder=grading?'<div class="ref-ladder grade-steps">'+capsuleGrades.slice(1).map((rank,j)=>{
   const done=j<capsuleGrades.indexOf(item?.equipmentGrade??"");
   return '<span class="'+(done?'done':rank===plan?.grade?'next':'')+'">'+rank+' 階<b>'+capsuleCosts[j]/10000+' 萬</b></span>';
 }).join("")+'</div>':"";
 if(!plan||grading!==!!plan.grade||mining!==!!plan.design){
   box.innerHTML=n+'<div class="empty-note">請選擇要'+title+'的裝備</div>'+hint+ladder+
    '<div class="smith-plan"><b>持有 '+balance+'</b><small>請先卸下裝備。'+note+'</small></div>';
   return;
 }
 const cost=plan.cost??1,ok=plan.frontier?item.refine>=10:Number.isSafeInteger(stock)&&stock>=cost;
 const change=grading?(item.equipmentGrade??"無")+"階 → "+plan.grade+" 階":plan.target.name+" · "+plan.target.slot+" · Lv."+plan.target.level;
 const target=plan.target?.id??item.itemId;
 const warning=plan.frontier&&target&&item.cards?.slice(plan.target.sockets).some(Boolean)?"改造後卡槽較少，超出欄位的卡片會退回卡冊。":target===490467&&item.cards?.some(id=>capsuleCardSide(id))?"改造後為通用飾品，限定部位的卡片會退回卡冊。":target===510106?"此武器無卡槽，已插卡片將退回卡冊。":plan.grade==="D"&&item.itemId===460133?"本階只有 SP 效果，目前無可用加成。":"";
 go.textContent=grading?"升至 "+plan.grade+" 階":title;
 box.innerHTML='<div class="eq-item"><img class="big" src="'+Ee(item.itemId)+'"><div class="eq-info"><b>'+Ns(ea(item))+'</b>'+u(item)+
   '<div class="base-stats">'+Ns(change)+'</div></div></div>'+hint+n+ladder+
   '<div class="ref-ore sel smith-cost">'+(mining||plan.frontier?"":grading?'<span class="smith-coin" aria-hidden="true">Z</span>':'<img src="assets/capsule/1001256.png">')+
   '<span class="cand-info"><b>'+(plan.frontier?"精煉 +10 · 免材料":mining?plan.target.material+" × 1":grading?cost.toLocaleString()+' Zeny':'伊美樂心臟能量碎片 × '+cost)+'</b><small>持有 '+balance+
   (ok?'':' · 不足')+'</small></span><span class="pct">100%</span></div>'+
   '<div class="smith-plan"><small>'+note+'</small>'+(warning?'<div class="ref-warn">'+warning+'</div>':'')+
   '<details><summary>查看'+title+'後的裝備效果</summary><ul>'+survivorCapsuleDescription(target)+
   (grading&&frontierById[target]?.upper?frontierGradeText({...item,equipmentGrade:plan.grade}):'')+'</ul></details></div>';
 if(plan.frontier&&plan.target.subtype==="Bow")box.insertAdjacentHTML("afterbegin",smithBowPreview(item,plan.target));
 if(choices.length>1){
   const select=document.createElement("select");
   select.setAttribute("aria-label","改造目標");
   for(const x of choices){
     const label=plan.frontier?(x.dimension?"異次元":"邊界")+" · "+x.name+" · "+upperNames[x.upper]:x.name+" · 持有 "+(wallet.raidMaterials?.[x.plan]??0)+" 張";
     select.add(new Option(label,plan.frontier?x.id:x.plan,false,x.id===target));
   }
   select.onchange=()=>{upgradeChoice=Number(select.value);smithUpgradeDetail()};
   select.style.cssText="width:100%;max-width:100%;padding:5px";
   box.prepend(select);
 }
 go.disabled=!!blocked||!ok;
 const uid=item.uid,snapshot=JSON.stringify(item),mode=smithMode;
 go.onclick=()=>ga(title,Ns(ea(item))+"<br>"+Ns(plan.label)+"<br>"+warning,"確認"+title,()=>{
   if(!i||mode!==smithMode||s!==uid)return;
   try{
     const current=Pt(),source=current.inventory.find(x=>x.uid===uid);
     if(!source||(!mining&&!Lo(t,source))||snapshot!==JSON.stringify(source))throw Error("裝備已變更，請重新選擇");
     const upgraded=capsuleUpgrade(current,uid,Zm(),grading?"grade":plan.frontier?target:plan.design);
     if(!grading&&!svDetach(upgraded,new Set([uid]),msg=>confirm(msg)))return;
     capsuleSave(upgraded);
     const saved=Pt().inventory.find(x=>x.uid===uid);
     if(saved?.itemId!==target||(grading&&saved.equipmentGrade!==plan.grade))throw Error("請確認裝備儲存狀態");
     n='<div role="status" class="ref-result ok">'+title+'成功 · '+Ns(change)+'</div>';
     H.ui("bs_refinesuccess",.6);
   }catch(err){n='<div role="status" class="ref-result fail">'+Ns(err.message)+'</div>'}
   t=st(a);g();
 });
}
for(const tab of smithTabs.querySelectorAll("button")){
 const active=tab.dataset.mode===smithMode;
 tab.classList.toggle("active",active);tab.setAttribute("aria-pressed",String(active));
 tab.onclick=()=>{
   if(!i||smithMode===tab.dataset.mode)return;
   smithMode=tab.dataset.mode;smithQuery.value=smithQueries[smithMode]??"";
   for(const el of smithTabs.querySelectorAll("button")){
     el.classList.toggle("active",el===tab);el.setAttribute("aria-pressed",String(el===tab));
   }
   t=st(a);L$="all";n="";protect=true;goal=20;
   s=smithMode==="refine"?j$.get(a):null;
   g();
 };
}

function shadowEnchantPanel(box,item,w){
 const count=w.raidMaterials?.[1001253]??0;
 box.innerHTML='<b>影子附魔能源石 × '+count+'</b> · 依序自選，附魔必成。清除不退材料。<br>'+n;
 if(!item){box.append("只列出已卸下、精煉 +10 且可附魔的影子裝備。");return}
 const perform=(index,label)=>{
   if(!i||smithMode!=="shadowEnchant")return;
   try{
     const next=Pt();
     s=shadowEnchant(next,t,item,index,label);
     capsuleSave(next);n=label?"附魔成功":"已清除單條";
   }catch(err){n=Ns(err.message)}
   g();
 };
 for(const index of [0,1,2]){
   if(!shadowOptions(item,index).length)continue;
   const line=item.lines?.[index],row=document.createElement("div");
   row.className="enchant-slot";
   row.append(["第一條 · ","第二條 · ","第三條 · "][index]);
   const btn=document.createElement("button");
   btn.className="ro-btn";
   if(line){
     row.append(line);btn.textContent="免費清除";
     btn.onclick=()=>perform(index,null);
   }else{
     const select=document.createElement("select");
     select.className="ro-btn";select.style.maxWidth="100%";
     const options=shadowOptions(item,index);
     for(const o of options){
       const op=new Option(o.label+" · "+o.cost+" 顆",o.label);
       op.disabled=!o.paths.length;select.append(op);
     }
     select.disabled=Array.from({length:index},(_,i)=>!item.lines?.[i]).some(Boolean);
     const cost=document.createElement("div");
     select.onchange=()=>{
       const need=options[select.selectedIndex].cost;
       cost.replaceChildren(materialCost(1001253,need,count));
       btn.disabled=select.disabled||count<need;
     };
     select.onchange();row.append(select,cost);
     btn.textContent="指定附魔";btn.onclick=()=>perform(index,select.value);
   }
   row.append(btn);box.append(row);
 }
 box.insertAdjacentHTML("beforeend","<br>"+shadowInfo(item));
}
function shadowSmith(){
 const wallet=Pt(),items=shadowStock(wallet,t).filter(x=>smithMatches(shadowLabel(x)+" "+x.id+" "+(x.lines??[]).join(" "))).filter(x=>smithMode==="shadow"||x.r===10&&shadowOptions(x,0).length),list=xo("smith-list"),box=xo("smith-detail"),go=xo("smith-go");
 xo("smith-filters").textContent="影子裝備 · 請先卸下";
 list.replaceChildren();
 if(!items.length)list.textContent="沒有符合條件的影子裝備";
 for(const item of items){
   const btn=document.createElement("button"),key=item.uid??item.id+"-"+item.r;
   btn.className="cand"+(s===key?" sel":"");btn.innerHTML=shadowItemIcon(item.id)+shadowLabel(item)+(item.uid?" · 專屬":" × "+item.count);
   btn.onclick=()=>{s=key;n="";g()};list.append(btn);
 }
 const item=items.find(x=>s===(x.uid??x.id+"-"+x.r));
 go.disabled=true;go.textContent="精煉一次";
 if(smithMode==="shadowEnchant")return shadowEnchantPanel(box,item,wallet);
 box.innerHTML=n+"<br>"+(item?shadowInfo(item):"選擇影子裝備，普通鎚每把必定 +1，最高 +10。高級鎚直升 +9。");
 if(!item||item.r>=10)return;
 const stock=wallet.capsuleState?.bag?.[23436]??0;
 const high=wallet.capsuleState?.bag?.[23926]??0;
 const boost=document.createElement("button");
 boost.className="ro-btn";boost.textContent="高級鎚直升 +9（"+high+" 把）";
 boost.disabled=!high||item.r>=9;
 boost.onclick=()=>{
   if(!i||smithMode!=="shadow"||s!==(item.uid??item.id+"-"+item.r))return;
   if(!window.confirm(shadowLabel(item)+" 消耗高級影子精煉鎚 1 把直升 +9？"))return;
   try{
     const w=Pt();shadowHammer(w,t,item,true);capsuleSave(w);
     n="成功 · +9";s=item.uid??item.id+"-9";
   }catch(err){n=Ns(err.message)}
   g();
 };
 box.prepend(boost);
 go.disabled=!stock;
 go.textContent="普通鎚 +1（"+stock+" 把）";
 go.onclick=()=>{
   if(!i||smithMode!=="shadow"||s!==(item.uid??item.id+"-"+item.r))return;
   try{
     const w=Pt();
     shadowHammer(w,t,item);
     capsuleSave(w);
     n="成功 · +"+(item.r+1);
     s=item.uid??item.id+"-"+(item.r+1);
   }catch(err){n=Ns(err.message)}
   g();
 };
}
const g=()=>{
 if(!i)return;
 xo("smith-go").hidden=smithMode==="shadowEnchant";
 if(smithMode==="shadow"||smithMode==="shadowEnchant")return shadowSmith();
 if(s&&!h().some(item=>item.uid===s))s=null;
 m();
 if(smithMode==="refine")f();else if(smithMode==="enchant")smithEnchantDetail();else smithUpgradeDetail();
};
function request(item,start,target,max,auto=false){
 const price=auto?smithOrePrice(pb(Ae[item.itemId])):null;
 const guard=protect,uid=item.uid;
 const run=()=>{
  if(!i||smithMode!=="refine"||s!==uid)return;
  t=st(a);
  const selected=r(uid);
  if(!selected||!h().includes(selected)||selected.itemId!==item.itemId||(selected.refine??0)!==start)return g();
  const wallet=Pt();
  if(auto&&smithOrePrice(pb(Ae[selected.itemId]))!==price)return g();
  const result=runSmithBatch({unitPrice:price,zeny:zenyAvailable(wallet),current:start,target,limit:max,materials:wallet.materials,
    quote:rank=>offer(selected,rank,guard),ore:pb(Ae[selected.itemId])});
  if(!result)return;
  if(result.tries){
   if(!spendZeny(wallet,result.cost??0))return g();
   if(result.destroyed){selected.cards=selected.cards.map(()=>null);J5(t,uid)}
   else selected.refine=result.refine;
   Yo({...wallet,inventory:t.inventory,cards:t.cards});
   if(result.destroyed)sd(Tn().map(row=>row.id===a?t:row));
   H.ui(result.refine>start?"bs_refinesuccess":"bs_refinefailed",.6);
  }
  const why={broken:"裝備已損毀",target:"達成目標",stock:"材料不足",zeny:"Zeny 不足",limit:"已完成指定次數",invalid:"無法精煉"};
  const tone=result.destroyed||result.refine<start?"fail":result.refine>start?"ok":"steady";
  const outcome=result.destroyed?"":tone==="ok"?"精煉提升 · ":tone==="fail"?"精煉降級 · ":"等級不變 · ";
  n='<div role="status" class="ref-result '+tone+'">'+outcome+why[result.reason]+' · '+result.tries+' 次，成功 '+result.wins+' 次'+
    (result.destroyed?'':' · +'+start+' → +'+result.refine)+'<br>'+Object.entries(result.spent).map(([id,num])=>Ns(kt(Number(id)))+' × '+num).join('、')+
    (result.bought?'<br>自動補購 '+result.bought+' 個 · 花費 '+result.cost.toLocaleString()+' Zeny':'')+'</div>';
  t=st(a);g();
 };
 if(!auto&&max===1&&offer(item,start).percent===100)return run();
 const warning=guard?"已啟用 +4 起不爆不降。":"未啟用保護，失敗可能降級或永久損毀裝備、卡片及寶石。";
 ga(auto?"自動精煉":"精煉一次",Ns(ea(item))+" → +"+target+"，最多 "+max+" 次。<br>"+warning+
   (auto?"<br>庫存不足時自動購買 "+Ns(kt(pb(Ae[item.itemId])))+"，每個 "+price.toLocaleString()+" Zeny，只補當次缺額，餘額不足即停止。":""),"確認精煉",run);
}
