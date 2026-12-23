function petPanel(c,save,redraw){
 const grid=Se("cp-pets"),detail=Se("cp-pet-detail"),owned=Ln().pets,bag=Pt().capsuleState?.pet??{},qty=bag.essence??0;
 const have=petIds.filter(id=>owned[id]),eggs=petFirst.filter(id=>bag.eggs?.[id]&&!owned[id]);
 Se("cp-pet-count").textContent=have.length+" / "+petIds.length;
 const view=grid.dataset,filter=view.filter??(eggs.length?"egg":have.length?"mine":"all");
 const filters={mine:"持有寵物 "+have.length,egg:"待孵化 "+eggs.length,evo:"進化",mat:"精髓",all:"圖鑑"};
 const ids=({mine:have,egg:eggs,evo:petRecipes,all:petIds,mat:[]})[filter];
 const selected=ids.includes(view.pick)?view.pick:ids.includes(c.pet)?c.pet:ids[0];
 const buttons=Object.entries(filters).map(([k,v])=>'<button class="ro-btn small" data-view="'+k+'" aria-pressed="'+(filter===k)+'">'+v+'</button>').join("");
 const jump=(tab,id)=>{view.filter=tab;view.pick=id??"";petPanel(c,save,redraw)};
 const tip="在 MVP 轉蛋機的「寵物」頁抽蛋及精髓。寵物全帳號共用，每位角色可帶一隻。";
 grid.innerHTML='<div class="pt-tabs">'+buttons+'</div><div class="pt-list"></div>';
 const list=grid.lastElementChild;
 grid.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>jump(b.dataset.view));
 if(filter==="mat"){
  list.textContent="強烈靈魂精髓 × "+qty;
 }else{
  for(const id of ids){
   const row=petBook[id],b=document.createElement("button");
   b.className="pt-choice";b.setAttribute("aria-pressed",String(selected===id));
   const art=Tt(row.sprite,1);
   if(art){const img=document.createElement("img");img.src=art;img.alt="";b.append(img)}
   b.append(row.name);
   const sub=document.createElement("small");sub.textContent=owned[id]?(id===c.pet?"出戰中":petLevels[petTier(owned[id].intimacy)]):bag.eggs?.[id]?"待孵化":row.mvp?"MVP":row.parent?"進化型":"未取得";b.append(sub);
   b.onclick=()=>{const top=list.scrollTop;jump(filter,id);grid.lastElementChild.scrollTop=top};
   list.append(b);
  }
  if(!ids.length)list.textContent=filter==="egg"?"尚無待孵化的蛋":"尚未持有寵物";
 }
 detail.innerHTML="";
 const put=(text,tag="p")=>{const el=document.createElement(tag);el.textContent=text;detail.append(el);return el};
 const action=(text,fn,disabled=false)=>{const b=put(text,"button");b.className="ro-btn small primary";b.disabled=disabled;b.onclick=()=>{try{fn()}catch(err){put(err.message).setAttribute("role","alert")}}};
 if(!selected){
  put(filter==="mat"?"精髓":"寵物蛋","strong");put(tip);
  put("進化時保留原寵物。每次抽中強烈靈魂精髓獲得 1 個。一般進化 5 個、再進化 10 個、MVP 20 個。");
  action("查看進化條件",()=>jump("evo"));return;
 }
 const id=selected,r=petBook[id],pet=owned[id];
 put(r.name+(pet?"":bag.eggs?.[id]?"寵物蛋":""),"strong");
 if(r.limited)put("台服暫時絕版 · 單人模式收錄");
 if(r.source.includes("ntome"))put("圖鑑資料 · 台服公告待補");
 const unlock=()=>{capsuleSave(petUnlock(Pt(),Ln().pets,id));jump("mine",id)};
 if(pet){
  put(petLevels[petTier(pet.intimacy)]+" · 親密度 "+pet.intimacy+" / 1000");
  const bar=put("","progress");bar.max=1000;bar.value=pet.intimacy;
  put("目前效果 · "+petText(id,pet.intimacy));
  action(c.pet===id?"收回":"出戰",()=>{c.pet=c.pet===id?undefined:id;save();redraw()});
  for(const target of petRecipes.filter(k=>petBook[k].parent===id))action("進化 → "+petBook[target].name,()=>jump("evo",target));
 }else if(bag.eggs?.[id])action("孵化",unlock);
 else if(!petCost(id))put(tip);
 const cost=petCost(id);
 if(cost){
  const bond=owned[r.parent]?.intimacy??0;
  if(r.parent)put("前置 · "+petBook[r.parent].name+"（"+bond+" / 910）");
  else put("限定 MVP · 精髓兌換，無需前置");
  put("強烈靈魂精髓　"+qty+" / "+cost).className=qty>=cost?"pt-ok":"pt-need";
  if(!pet)action(r.parent?"進化":"兌換",()=>{
   if(window.confirm("消耗 "+cost+" 個強烈靈魂精髓取得"+r.name+"？保留原寵物。"))unlock()
  },qty<cost||!!r.parent&&bond<910);
  else put("已取得");
 }
 put("親密度與能力","strong");
 for(const [n,label] of [[0,"陌生"],[250,"普通"],[750,"有點親密"],[910,"非常親密"]])put(label+" · "+n+"　"+petText(id,n));
 put("出戰每 5 秒 +1，結算時累加。不需餵食，進化保留原寵物。");
}
function petMachine(panel,refresh){
 const page=panel.querySelector('[data-page="pets"]'),wallet=Pt(),p=wallet.capsuleState?.pet??{},owned=Ln().pets;
 const available=petFirst.filter(k=>!owned[k]&&!p.eggs?.[k]);
 const total=available.length;
 page.innerHTML='<div class="mc-info"><strong>寵物轉蛋</strong><p>'+(total?"一階寵物蛋 1% · 精髓 10%":"一階已集滿 · 精髓 11%")+' · 副獎 89%</p><small>每抽 1 顆，無頭獎或碎片，不影響自選保底。已持有和待孵化的種類不重複，集滿後蛋改為精髓。請在「角色 → 寵物」孵化、進化。</small><div class="pt-draw"></div><p role="status" class="pt-results"></p><details open><summary>一階寵物蛋 · 剩餘 '+total+' 種</summary><div class="pt-pool"></div></details><details><summary>進化材料 · 強烈靈魂精髓</summary><div class="pt-pool"></div></details><details><summary>原副獎與機率</summary><div class="pt-pool"></div></details></div>';
 const [first,mats,other]=page.querySelectorAll(".pt-pool");
 const line=(parent,t)=>{const el=document.createElement("span");el.textContent=t;parent.append(el);return el};
 for(const id of petFirst){
  const row=petBook[id],el=line(first,row.name+(available.includes(id)?" · "+Number((1/total).toFixed(4))+"%":" · 已收集"));
  el.title=petText(id,910);if(!available.includes(id))el.className="pt-ok";
 }
 line(mats,"強烈靈魂精髓 × 1 · 持有 "+(p.essence??0)+" 個");
 line(mats,"一般進化 5 個 · 再進化 10 個 · MVP 20 個");
 for(const [k,v] of petSidePool(capsuleTable))line(other,petSideName(k)+" · "+Number((100*v).toFixed(4))+"%");
 const out=page.querySelector(".pt-results");
 for(const cost of [1,10,50,150]){
  const b=document.createElement("button");b.textContent="抽 "+cost+" 次";b.disabled=(wallet.mvpCapsules??0)<cost;
  b.onclick=()=>{
   try{
    const {next,results}=petDraw(Pt(),Ln().pets,cost,capsuleTable);
    capsuleSave(next);
    const summary=new Map();
    for(const item of results){
     const name=item.egg?petBook[item.egg].name+"寵物蛋":item.essence?"強烈靈魂精髓":petSideName(item.side);
     summary.set(name,(summary.get(name)??0)+1);
    }
    refresh();petMachine(panel,refresh);
    page.querySelector(".pt-results").textContent="本次獲得　"+Array.from(summary,([k,n])=>k+" × "+n).join("　");
    page.scrollTop=0;
   }catch(err){out.textContent=err.message}
  };
  page.querySelector(".pt-draw").append(b);
 }
}
