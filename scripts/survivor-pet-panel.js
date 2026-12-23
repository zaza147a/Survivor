function petPanel(c,save,redraw){
 const grid=Se("cp-pets"),detail=Se("cp-pet-detail"),owned=Ln().pets,bag=Pt().capsuleState?.pet??{},qty=bag.essence??0;
 const legacy=Object.keys(owned).filter(id=>Object.hasOwn($n,id)&&!Object.hasOwn(petBook,id));
 const info=id=>petBook[id]??{name:Aa(id),sprite:Wo(id),legacy:true};
 const current=petIds.filter(id=>owned[id]),have=[...current,...legacy],eggs=petFirst.filter(id=>bag.eggs?.[id]&&!owned[id]);
 Se("cp-pet-count").textContent=current.length+" / "+petIds.length+(legacy.length?" · 舊版 "+legacy.length:"");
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
   const row=info(id),b=document.createElement("button");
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
 const id=selected,r=info(id),pet=owned[id];
 put(r.name+(pet?"":bag.eggs?.[id]?"寵物蛋":""),"strong");
 if(r.limited)put("台服暫時絕版 · 單人模式收錄");
 if(r.source?.includes("ntome"))put("圖鑑資料 · 台服公告待補");
 const unlock=()=>{capsuleSave(petUnlock(Pt(),Ln().pets,id));jump("mine",id)};
 if(pet){
  put(petLevels[petTier(pet.intimacy)]+" · 親密度 "+pet.intimacy+" / 1000");
  const bar=put("","progress");bar.max=1000;bar.value=pet.intimacy;
  put(r.legacy?"舊版收藏 · 無額外能力":"目前效果 · "+petText(id,pet.intimacy));
  action(c.pet===id?"收回":"出戰",()=>{c.pet=c.pet===id?undefined:id;save();redraw()});
  if(r.legacy)return;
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
function petMachine(panel,refresh,node,row,message=""){
 const page=panel.querySelector('[data-page="pets"]'),wallet=Pt(),p=wallet.capsuleState?.pet??{},owned=Ln().pets;
 const available=petAvailable(owned,p),full=!available.length;
 let selected=available.includes(p.target)?p.target:null,filter=full?"全部":"可選";
 page.innerHTML='<div class="mc-catalog"><input type="search" aria-label="搜尋寵物頭獎" placeholder="搜尋寵物名稱或能力" autocomplete="off"><div data-filters></div><div data-list></div></div><div class="mc-prize"><button data-back>‹ 返回寵物清單</button><div data-detail></div><div data-effects tabindex="0"></div><div class="mc-dock"><div data-picked></div><small></small><div data-actions></div><div role="status"></div></div></div>';
 const el=q=>page.querySelector(q),list=el("[data-list]"),search=el("input"),status=el("[role=status]");
 const art=id=>{
  const icon=node("span","","mc-icon"),img=node("img");
  img.alt="";
  const src=Tt(petBook[id].sprite,1);
  if(src){img.src=src;icon.append(img)}
  return icon;
 };
 const entries=petFirst.map(id=>{
  const pet=petBook[id],can=available.includes(id);
  const b=row("button",art(id),pet.name,pet.limited?"暫時絕版 · 一階":"一階寵物蛋",can?"›":owned[id]?"已持有":"待孵化");
  b.dataset.petPrize=id;b.disabled=!can;
  b.onclick=()=>{
   selected=id;status.textContent="";
   panel.classList.add("mc-view");
   show();el(".mc-prize").scrollTop=0;
   if(el("[data-back]").offsetWidth)el("[data-back]").focus({preventScroll:true});
  };
  list.append(b);
  return {b,id,can,terms:[pet.name,...pet.stages.map(s=>s.text)].join(" ").toLowerCase()};
 });
 const empty=node("div","找不到符合的寵物","mc-empty");list.append(empty);
 function searchPets(){
  const q=search.value.toLowerCase().trim();
  for(const b of el("[data-filters]").children)b.setAttribute("aria-pressed",String(b.dataset.filter===filter));
  for(const e of entries)e.b.hidden=!e.terms.includes(q)||(filter==="可選"&&!e.can)||(filter==="已收集"&&e.can);
  empty.hidden=entries.some(e=>!e.b.hidden);list.scrollTop=0;
 }
 for(const [key,n] of [["可選",available.length],["已收集",petFirst.length-available.length],["全部",petFirst.length]]){
  const b=node("button",key+" "+n);b.dataset.filter=key;
  b.onclick=()=>{filter=key;searchPets()};el("[data-filters]").append(b);
 }
 search.oninput=searchPets;
 el("[data-back]").onclick=()=>panel.classList.remove("mc-view");
 if(full){
  const b=node("button","抽取材料與副獎");b.onclick=()=>panel.classList.add("mc-view");
  el("[data-filters]").append(b);
 }
 function show(){
  for(const {b,id,can} of entries)if(can){
   b.setAttribute("aria-pressed",String(id===selected));b.lastElementChild.textContent=id===selected?"✓ 已選":"›";
  }
  const detail=el("[data-detail]"),fx=el("[data-effects]"),actions=el("[data-actions]");
  detail.replaceChildren();fx.replaceChildren();actions.replaceChildren();fx.scrollTop=0;
  const pet=petBook[selected];
  if(pet){
   detail.append(art(selected),node("strong",pet.name+"寵物蛋"));
   fx.append(node("b","親密度與能力"));
   for(const [n,label] of [[0,"陌生"],[250,"普通"],[750,"有點親密"],[910,"非常親密"]])fx.append(node("div",label+" · "+petText(selected,n)));
   for(const id of petRecipes.filter(k=>petBook[k].parent===selected))fx.append(node("div","進化 → "+petBook[id].name+" · 精髓 × "+petCost(id)));
  }else detail.append(node("strong",full?"一階寵物已集滿":"請選擇一階寵物頭獎"));
  fx.append(node("p","強烈靈魂精髓 × 1 · 持有 "+(p.essence??0)+" 個"),node("small","在「角色 → 寵物」孵化及進化。已持有或待孵化的蛋不會重複取得。"));
  const odds=node("details"),pool=node("div","","pt-pool");
  odds.append(node("summary","副獎與機率"),pool);
  for(const [k,v] of petSidePool(capsuleTable,full))pool.append(node("span",petSideName(k)+" · "+Number((100*v).toFixed(4))+"%"));
  fx.append(odds);
  el("[data-picked]").textContent=full?"精髓 10% · 副獎 90%":"頭獎 1% · 精髓 10% · 副獎 89%";
  el(".mc-dock small").textContent=full?"每抽 1 顆，集滿後不再累計保底。":"每抽 1 顆 · 第 100 抽必得，換寵保留進度。中獎即停並重置，只扣實抽數。";
  for(const count of [1,10,50,100]){
   const b=node("button",count+" 抽");
   b.disabled=(!selected&&!full)||(wallet.mvpCapsules??0)<Math.min(count,full?count:100-(p.misses??0));
   b.onclick=()=>{
    try{
     const {next,results}=petDraw(Pt(),Ln().pets,selected,count,capsuleTable);
     capsuleSave(next);
     const totals=new Map();
     for(const item of results){
      const name=item.egg?(item.pity?"保底":"頭獎")+" · "+petBook[item.egg].name+"寵物蛋":item.essence?"強烈靈魂精髓":petSideName(item.side);
      totals.set(name,(totals.get(name)??0)+1);
     }

     petMachine(panel,refresh,node,row,"實抽 "+results.length+" 次　"+Array.from(totals,([k,n])=>k+" × "+n).join("、"));
    }catch(err){status.textContent=err.message}
   };
   actions.append(b);
  }
 }
 panel.classList.toggle("mc-view",!!selected||full||!!message);
 status.textContent=message;searchPets();show();refresh();
}
