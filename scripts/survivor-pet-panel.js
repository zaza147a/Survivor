function petPanel(c,save,redraw){
 const grid=Se("cp-pets"),owned=Ln().pets,bag=Pt().capsuleState?.pet??{},qty=bag.essence??0;
 const legacy=Object.keys(owned).filter(id=>Object.hasOwn($n,id)&&!Object.hasOwn(petBook,id));
 const info=id=>petBook[id]??{name:Aa(id),sprite:Wo(id),legacy:true};
 const current=petIds.filter(id=>owned[id]),have=[...current,...legacy],eggs=petFirst.filter(id=>bag.eggs?.[id]&&!owned[id]);
 const view=grid.dataset,filter=view.filter??(have.length?"mine":eggs.length?"egg":"all");
 const ids=({mine:have,egg:eggs,all:petIds})[filter];
 const selected=ids.includes(view.pick)?view.pick:c.pet;
 const jump=(tab,id)=>{view.filter=tab;view.pick=id??"";petPanel(c,save,redraw)};
 const node=(tag,cls,text)=>{
  const e=document.createElement(tag);e.className=cls;
  if(text!=null)e.textContent=text;return e;
 };
 const button=(label,fn,cls="")=>{
  const b=node("button",cls,label);b.type="button";b.onclick=fn;return b;
 };
 const art=id=>{
  const img=node("img","");img.alt="";const src=Tt(info(id).sprite,1);if(src)img.src=src;return img;
 };
 const costOK=id=>qty>=petCost(id);
 const ready=id=>!petBook[id].parent||owned[petBook[id].parent]?.intimacy>=910;
 const eligible=id=>ready(id)&&costOK(id)&&!owned[id];
 function openDialog(dialog){
  dialog.onclose=()=>dialog.remove();
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.onclick=e=>{
   const box=dialog.getBoundingClientRect();
   if(e.target===dialog&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))dialog.close();
  };
  document.body.append(dialog);dialog.showModal();
 }
 function closeButton(dialog){
  const close=button("×",()=>dialog.close());close.setAttribute("aria-label","關閉");
  return close;
 }
 function unlock(id,...dialogs){
  capsuleSave(petUnlock(Pt(),Ln().pets,id));
  for(const dialog of dialogs)dialog.close();
  jump("mine",id);
  grid.querySelector('[data-pet="'+id+'"]')?.click();
 }
 function evolve(parent,options,initial){
  const dialog=node("dialog","pt-dialog");
  dialog.setAttribute("aria-labelledby","pt-title");
  const head=node("header",""),title=node("strong","",initial&&!petBook[initial].parent?"兌換寵物":"選擇進化目標");
  title.id="pt-title";
  head.append(title,closeButton(dialog));
  const list=node("div","pt-routes"),preview=node("div","pt-preview"),footer=node("footer","");
  const cancel=button("取消",()=>dialog.close()),confirm=button("",commit,"pt-primary");
  const alert=node("div","pt-need");alert.setAttribute("role","alert");
  footer.append(cancel,confirm);
  dialog.append(head,list,preview,alert,footer);
  const choices=new Map();
  let target;
  function select(id){
   target=id;
   for(const [key,b] of choices)b.setAttribute("aria-pressed",String(key===id));
   const r=petBook[id],from=r.parent,cost=petCost(id);
   const parent=from?info(from).name:"直接兌換";
   const bond=from?(owned[from]?"親密度 "+owned[from].intimacy+"　需求 910":"尚未持有 "+parent):"不需前置寵物";
   preview.replaceChildren(node("strong","",from?parent+" → "+r.name:r.name),
    node("div",ready(id)?"pt-ok":"pt-need",bond),
    node("div",costOK(id)?"pt-ok":"pt-need","強烈靈魂精髓 "+qty+"　需求 "+cost),
    node("div","pt-bonus","非常親密時 · "+petText(id,910)),
    node("small","",from?"保留原寵物，新寵物親密度從 250 開始。":"取得後親密度從 250 開始。"));
   alert.textContent="";
   confirm.disabled=!eligible(id);
   confirm.textContent=owned[id]?"已持有":!ready(id)?"前置條件未達":!costOK(id)?"精髓不足":(from?"確認進化":"確認兌換")+" · "+cost+" 精髓";
  }
  function commit(){
   if(confirm.disabled||!dialog.open)return;
   confirm.disabled=true;
   try{unlock(target,dialog,parent)}catch(err){alert.textContent=err.message}
  }
  for(const id of options){
   const r=petBook[id],b=button("",()=>select(id),"pt-route");
   b.dataset.route=id;
   const copy=node("span","");
   copy.append(node("b","",r.name),node("small","",(r.parent?info(r.parent).name:"直接兌換")+" · "+petCost(id)+" 精髓"));
   b.append(art(id),copy,node("small",eligible(id)?"pt-ok":"",owned[id]?"已持有":eligible(id)?(r.parent?"可進化":"可兌換"):!ready(id)?"未達條件":"缺精髓"));
   list.append(b);choices.set(id,b);
  }
  select(initial??options.find(eligible)??options.find(id=>!owned[id])??options[0]);
  openDialog(dialog);choices.get(target).focus();
  choices.get(target).scrollIntoView({block:"nearest"});
 }
 grid.classList.remove("item-grid");
 grid.replaceChildren();
 Se("cp-pet-count").textContent=current.length+" / "+petIds.length+(legacy.length?" · 舊版 "+legacy.length:"");
 const tabs=node("div","pt-tabs"),list=node("div","pt-list");
 grid.append(tabs,list);
 for(const [k,v] of Object.entries({mine:"持有 "+have.length,egg:"待孵化 "+eggs.length,all:"圖鑑"})){
  const b=button(v,()=>jump(k));b.dataset.view=k;b.setAttribute("aria-pressed",String(filter===k));tabs.append(b);
 }
 const material=node("span","pt-material","精髓 × "+qty);material.title="強烈靈魂精髓";tabs.append(material);
 const tip="到 MVP 轉蛋機的「寵物」頁選擇寵物蛋。寵物全帳號共用，每位角色可帶一隻。";
 for(const id of ids){
  const row=info(id),b=button("",()=>showPet(id),"pt-choice");
  b.dataset.pet=id;b.setAttribute("aria-haspopup","dialog");
  const active=owned[id]&&id===c.pet;
  if(active)b.classList.add("pt-equipped");
  b.append(art(id),node("b","",row.name),node("small",active?"pt-active":"",owned[id]?(active?"出戰中":petLevels[petTier(owned[id].intimacy)]):bag.eggs?.[id]?"待孵化":row.mvp?"MVP":row.parent?"進化型":"未取得"));
  list.append(b);
  if(view.pick&&selected===id)list.scrollTop=Math.max(0,b.offsetTop-list.offsetTop-4);
 }
 if(!ids.length){
  list.append(node("p","pt-empty",(filter==="egg"?"尚無待孵化的蛋。":"尚未持有寵物。")+tip));
 }
 function showPet(id){
  const dialog=node("dialog","pt-dialog pt-profile"),detail=node("section","pt-info");
  dialog.setAttribute("aria-label",info(id).name+"詳細資料");
  const r=info(id),pet=owned[id],header=node("header","pt-head"),copy=node("div","");
  copy.append(node("strong","",r.name),node("small","",pet?petLevels[petTier(pet.intimacy)]+(c.pet===id?" · 出戰中":""):bag.eggs?.[id]?"待孵化":r.mvp?"MVP 寵物":r.parent?"進化型":"未取得"));
  header.append(art(id),copy,closeButton(dialog));dialog.append(header,detail);
  const actions=node("footer","pt-actions");
  if(pet){
   const bar=node("progress","");bar.max=1000;bar.value=pet.intimacy;bar.setAttribute("aria-label","親密度");
   detail.append(node("div","pt-bond","親密度　"+pet.intimacy+" / 1000"),bar);
   actions.append(button(c.pet===id?"收回":"出戰",()=>{
    const top=list.scrollTop;
    c.pet=c.pet===id?undefined:id;save();dialog.close();redraw();
    grid.lastElementChild.scrollTop=top;
   },"pt-primary"));
   const paths=petRecipes.filter(k=>petBook[k].parent===id);
   if(paths.length)actions.append(button("進化",()=>evolve(dialog,paths)));
  }else if(bag.eggs?.[id]){
   actions.append(button("孵化",()=>{try{unlock(id,dialog)}catch(err){detail.append(node("p","pt-need",err.message))}},"pt-primary"));
  }else if(petCost(id)){
   const paths=r.parent?petRecipes.filter(k=>petBook[k].parent===r.parent):[id];
   detail.append(node("div","pt-bond",(r.parent?"前置 · "+info(r.parent).name:"直接兌換")+"　精髓 × "+petCost(id)));
   actions.append(button(r.parent?"進化":"兌換",()=>evolve(dialog,paths,id),"pt-primary"));
  }else detail.append(node("p","",tip));
  if(actions.childElementCount)dialog.append(actions);
  if(r.legacy)detail.append(node("p","","舊版收藏 · 無額外能力"));
  else{
   detail.append(node("h3","","親密度與能力"));
   for(const [n,label] of [[0,"陌生"],[250,"普通"],[750,"有點親密"],[910,"非常親密"]]){
    const active=pet&&petStage(id,pet.intimacy)===petStage(id,n);
    const line=node("div","pt-tier"+(active?" pt-now":""));
    line.append(node("b","",label+" "+n),node("span","",petText(id,n)));detail.append(line);
   }
   detail.append(node("small","pt-hint","出戰每 5 秒增加 1 點，結算時累加。進化需親密度 910，保留原寵物。"));
   if(r.limited)detail.append(node("small","pt-hint","台服暫時絕版 · 單人模式收錄"));
   if(r.source?.includes("ntome"))detail.append(node("small","pt-hint","圖鑑資料 · 台服公告待補"));
  }
  openDialog(dialog);
 }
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
