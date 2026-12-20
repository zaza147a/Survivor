// Injected inside WU, sharing the native inventory list, selection and close handlers.
let protect=true,goal=20,limit=100;
const offer=(item,rank,guard=protect)=>{
 const def=Ae[item.itemId],type=au(def);
 if(!type)return null;
 return survivorSmithQuote(type==="weapon"?"Weapon":"Armor",
   survivorSmithLevel(def),
   rank,guard,base=>oreRefineRate(t,base));
};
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
 const q=offer(item,current),ore=pb(def),stock=Pt().materials[ore]??0;
 const risk=q.percent===100?"本次必定成功":q.guarded?"失敗保留裝備、卡片與精煉等級":
   "失敗時有 "+Math.round(q.breaking*100)+"% 機率損毀，卡片與寶石一同消失"+(q.downgrade?"，未損毀則降低 "+q.downgrade+" 級":"");
 box.insertAdjacentHTML("beforeend",'<div class="ref-ore sel"><img src="'+Ee(ore)+'"><span class="cand-info"><b>'+Ns(kt(ore))+' × '+q.quantity+'</b><small>持有 '+stock+(stock<q.quantity?' · 材料不足':'')+'</small></span><span class="pct">'+q.percent+'%</span></div>'+
 '<div class="smith-plan"><label><input id="smith-protect" type="checkbox" '+(protect?'checked':'')+'> +4 起保護精煉（不爆不降）</label>'+
 '<small>衝 +5 用 2 份，每升一級多 1 份。必定成功只用 1 份。保護不增加成功率。</small>'+
 '<div class="'+(q.percent===100||q.guarded?'ref-safe':'ref-warn')+'">'+risk+'</div>'+
 '<div class="smith-batch"><label>目標 <select id="smith-target"></select></label><label>最多 <input type="number" id="smith-limit" min="1" max="100" step="1" value="'+limit+'"> 次</label>'+
 '<button class="ro-btn" id="smith-auto">自動精煉</button></div><small>每批最多 100 次，達標或材料不足即停止。</small></div>');
 const target=xo("smith-target"),count=xo("smith-limit"),auto=xo("smith-auto");
 for(let j=current+1;j<=20;j++)target.add(new Option('+'+j,j,false,j===goal));
 target.onchange=()=>{goal=Number(target.value)};
 xo("smith-protect").onchange=event=>{protect=event.target.checked;f()};
 go.textContent="精煉至 +"+q.target;go.disabled=stock<q.quantity;
 count.oninput=()=>{auto.disabled=go.disabled||!count.value||!count.validity.valid;if(!auto.disabled)limit=count.valueAsNumber};
 count.oninput();
 go.onclick=()=>request(item,current,current+1,1);
 auto.onclick=()=>request(item,current,goal,limit);
};
// Use the smith's existing list, selection, confirmation and wallet refresh.
let smithMode="refine",mineDesign;
const smithTabs=xo("smith-tabs");
function smithCandidates(){
 const worn=Zm();
 return t.inventory.filter(item=>{
   if(worn.has(item.uid)||(!Lo(t,item)&&smithMode!=="mine"))return false;
   const plan=capsulePlan(item,null,smithMode==="grade");
   return plan&&(smithMode==="grade"?plan.grade:smithMode==="mine"?plan.design:plan.target&&!plan.design);
 });
}
function smithUpgradeDetail(){
 const box=xo("smith-detail"),go=xo("smith-go"),item=r(s);
 const grading=smithMode==="grade",mining=smithMode==="mine",title=grading?"評級":mining?"礦山改造":"LT／邊界改造";
 const choices=mining&&item?mineRecipes(item):[];
 const plan=item&&capsulePlan(item,choices.find(t=>t.plan===mineDesign)?.plan,grading);
 const wallet=Pt(),stock=mining?(wallet.raidMaterials?.[plan?.design]??0):grading?(wallet.zeny??0):(wallet.capsuleState?.bag?.[1001256]??0);
 const balance=plan?.frontier?"精煉 +"+(item.refine??0):mining?(plan?.target?.material??"增幅設計圖")+" × "+stock:grading?stock.toLocaleString()+" Zeny":"伊美樂心臟能量碎片 × "+stock;
 const note=plan?.frontier?"精煉 +10 起免材料，保留精煉、階級、卡片、詞條與保護。改造後不可交易。":plan?.target?.id===510106?"保留精煉、詞條與保護，已插卡片退回卡冊。":mining?"消耗對應設計圖 1 張，保留精煉、卡片、詞條與保護。":grading?"限可評級的五級武器與二級防具。每次提升一階，保留精煉。":"邊界改造需 +10 侵蝕武器，免材料。LT 每件消耗 1 顆碎片。保留精煉、卡片、詞條與保護狀態。";

 go.disabled=true;go.onclick=null;go.textContent=title;
 const ladder=grading?'<div class="ref-ladder grade-steps">'+capsuleGrades.slice(1).map((rank,j)=>{
   const done=j<capsuleGrades.indexOf(item?.equipmentGrade??"");
   return '<span class="'+(done?'done':rank===plan?.grade?'next':'')+'">'+rank+' 階<b>'+capsuleCosts[j]/10000+' 萬</b></span>';
 }).join("")+'</div>':"";
 if(!plan||grading!==!!plan.grade||mining!==!!plan.design){
   box.innerHTML=n+'<div class="empty-note">請選擇要'+title+'的裝備</div>'+ladder+
    '<div class="smith-plan"><b>持有 '+balance+'</b><small>請先卸下裝備。'+note+'</small></div>';
   return;
 }
 const cost=plan.cost??1,ok=plan.frontier?item.refine>=10:Number.isSafeInteger(stock)&&stock>=cost;
 const change=grading?(item.equipmentGrade??"無")+"階 → "+plan.grade+" 階":plan.target.name+" · "+plan.target.slot+" · Lv."+plan.target.level;
 const target=plan.target?.id??item.itemId;
 const warning=target===510106?"此武器無卡槽，已插卡片將退回卡冊。":plan.grade==="D"&&item.itemId===460133?"本階只有 SP 效果，目前無可用加成。":"";
 go.textContent=grading?"升至 "+plan.grade+" 階":title;
 box.innerHTML='<div class="eq-item"><img class="big" src="'+Ee(item.itemId)+'"><div class="eq-info"><b>'+Ns(ea(item))+'</b>'+u(item)+
   '<div class="base-stats">'+Ns(change)+'</div></div></div>'+n+ladder+
   '<div class="ref-ore sel smith-cost">'+(mining||plan.frontier?"":grading?'<span class="smith-coin" aria-hidden="true">Z</span>':'<img src="assets/capsule/1001256.png">')+
   '<span class="cand-info"><b>'+(plan.frontier?"精煉 +10 · 免材料":mining?plan.target.material+" × 1":grading?cost.toLocaleString()+' Zeny':'伊美樂心臟能量碎片 × 1')+'</b><small>持有 '+balance+
   (ok?'':' · 不足')+'</small></span><span class="pct">100%</span></div>'+
   '<div class="smith-plan"><small>'+note+'</small>'+(warning?'<div class="ref-warn">'+warning+'</div>':'')+
   '<details><summary>查看'+title+'後的裝備效果</summary><ul>'+survivorCapsuleDescription(target)+
   (grading&&frontierById[target]?.upper?frontierGradeText({...item,equipmentGrade:plan.grade}):'')+'</ul></details></div>';
 if(choices.length>1){
   const select=document.createElement("select");
   select.setAttribute("aria-label","改造目標");
   for(const x of choices)select.add(new Option(x.name+" · 持有 "+(wallet.raidMaterials?.[x.plan]??0)+" 張",x.plan,false,x.plan===plan.design));
   select.onchange=()=>{mineDesign=Number(select.value);smithUpgradeDetail()};
   select.style.cssText="width:100%;max-width:100%;padding:5px";
   box.prepend(select);
 }
 go.disabled=!ok;
 const uid=item.uid,snapshot=JSON.stringify(item),mode=smithMode;
 go.onclick=()=>ga(title,Ns(ea(item))+"<br>"+Ns(plan.label)+"<br>"+warning,"確認"+title,()=>{
   if(!i||mode!==smithMode||s!==uid)return;
   try{
     const current=Pt(),source=current.inventory.find(x=>x.uid===uid);
     if(!source||(!mining&&!Lo(t,source))||snapshot!==JSON.stringify(source))throw Error("裝備已變更，請重新選擇");
     capsuleSave(capsuleUpgrade(current,uid,Zm(),grading?"grade":plan.design));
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
   smithMode=tab.dataset.mode;
   for(const el of smithTabs.querySelectorAll("button")){
     el.classList.toggle("active",el===tab);el.setAttribute("aria-pressed",String(el===tab));
   }
   t=st(a);L$="all";n="";protect=true;goal=20;
   s=smithMode==="refine"?j$.get(a):null;
   g();
 };
}

const g=()=>{
 if(!i)return;
 if(s&&!h().some(item=>item.uid===s))s=null;
 m();
 if(smithMode==="refine")f();else smithUpgradeDetail();
};
function request(item,start,target,max){
 const guard=protect,uid=item.uid;
 const run=()=>{
  if(!i||smithMode!=="refine"||s!==uid)return;
  t=st(a);
  const selected=r(uid);
  if(!selected||!h().includes(selected)||selected.itemId!==item.itemId||(selected.refine??0)!==start)return g();
  const wallet=Pt();
  const result=runSmithBatch({current:start,target,limit:max,materials:wallet.materials,
    quote:rank=>offer(selected,rank,guard),ore:pb(Ae[selected.itemId])});
  if(!result)return;
  if(result.tries){
   if(result.destroyed){selected.cards=selected.cards.map(()=>null);J5(t,uid)}
   else selected.refine=result.refine;
   Yo({...wallet,inventory:t.inventory,cards:t.cards});
   if(result.destroyed)sd(Tn().map(row=>row.id===a?t:row));
   H.ui(result.refine>start?"bs_refinesuccess":"bs_refinefailed",.6);
  }
  const why={broken:"裝備已損毀",target:"達成目標",stock:"材料不足",limit:"已完成指定次數",invalid:"無法精煉"};
  n='<div role="status" class="ref-result '+(result.destroyed?'fail':'ok')+'">'+why[result.reason]+' · '+result.tries+' 次，成功 '+result.wins+' 次'+
    (result.destroyed?'':' · +'+start+' → +'+result.refine)+'<br>'+Object.entries(result.spent).map(([id,num])=>Ns(kt(Number(id)))+' × '+num).join('、')+'</div>';
  t=st(a);g();
 };
 if(max===1&&offer(item,start).percent===100)return run();
 const warning=guard?"已啟用 +4 起不爆不降，材料不足會停止。":"未啟用保護，失敗可能降級或永久損毀裝備、卡片及寶石。";
 ga(max===1?"精煉一次":"自動精煉",Ns(ea(item))+" → +"+target+"，最多 "+max+" 次。<br>"+warning,"確認精煉",run);
}
