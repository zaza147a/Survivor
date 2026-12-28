function petPanel(c,save,redraw){
 const grid=Se("cp-pets"),owned=Ln().pets,bag=Pt().capsuleState?.pet??{},qty=bag.essence??0;
 const legacy=Object.keys(owned).filter(id=>Object.hasOwn($n,id)&&!Object.hasOwn(petBook,id));
 const info=id=>petBook[id]??{name:Aa(id),sprite:Wo(id),legacy:true};
 const current=petIds.filter(id=>owned[id]),have=[...current,...legacy],eggs=petFirst.filter(id=>bag.eggs?.[id]&&!owned[id]);
 const view=grid.dataset,filter=view.filter??(have.length?"mine":eggs.length?"egg":"all");
 const ids=({mine:have,egg:eggs,all:petIds,skins:[]})[filter];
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
 for(const [k,v] of Object.entries({mine:"持有 "+have.length,egg:"待孵化 "+eggs.length,all:"圖鑑",skins:"外觀"})){
  const b=button(v,()=>jump(k));b.dataset.view=k;b.setAttribute("aria-pressed",String(filter===k));tabs.append(b);
 }
 if(filter==="skins"){list.remove();survivorSkinPicker(grid,node,button,c);return}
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
   detail.append(node("small","pt-hint","線上與離線出戰每場每滿 5 秒增加 1 點，領取離線獎勵時入帳。進化需親密度 910，保留原寵物。"));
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

// Keep the selected skin's timing, dimensions and pivot on the follower only.
const survivorPetSources=new Map([
 ["raid_3426","eddga"],["raid_3427","osiris"],["raid_3428","phreeoni"],
 ["raid_3429","orc_hero"],["raid_3430","tao_gunka"],
 ["raid_3659","necromancer"],["raid_3000","necromancer"],
 ["raid_2996","twpet_xm_celine_kimi"],["raid_20621","pet_hd_raid_20620"],
 ["raid_2188","pet_hd_raid_2187"],["raid_2190","pet_hd_raid_2189"]
]);
function survivorPetSource(key){
 const hd="pet_hd_"+key;
 return survivorPetSources.get(key)??(re.sheetInfo(hd)?hd:key);
}
function survivorFitPetSkin(sprite,id){
 const key=id.slice(5);
 if(survivorPetSource(key)===key)return;
 // Draw translucent followers after opaque actors without writing depth through smoke or shadows.
 const translucent=["raid_3029","raid_2022","raid_20536","raid_2476"].includes(key);
 const original=re.sheetInfo(key),refresh=sprite.refresh;
 sprite.refresh=function(){
  refresh.call(this);
  const dirs=original.action(this.actionName).dirs;
  const frame=dirs[this.dir%dirs.length][this.lastFrame];
  this.width=frame.orig.width;
  this.height=frame.orig.height;
  this.anchor.copyFrom(frame.defaultAnchor);
 };
 const play=sprite.play;
 sprite.play=function(...args){
  play.apply(this,args);
  if(translucent)this.soft=true;
  this.act={...this.act,delay:original.action(this.actionName).delay};
 };
 sprite.play("idle",true,true);
}
function survivorSkinPool(){
 return petSkinCatalog(Xe,survivorMonsterCatalog,survivorMonsterMapping,key=>{
  const sheet=re.sheetInfo(key);
  return !!sheet?.action("idle")?.dirs?.[0]?.length&&!!sheet.action("walk")?.dirs?.[0]?.length;
 });
}
function survivorPetLook(){
 const state=Pt().capsuleState,key=state?.petLook;
 return key&&state.petSkins?.[key]===true&&re.sheetInfo(key)?key:null;
}
function survivorSkinPicker(grid,node,button,c){
 const pool=survivorSkinPool(),w=Pt(),skins=w.capsuleState?.petSkins??{};
 const bar=node("div","pt-tabs"),search=node("input",""),list=node("div","pt-list"),status=node("small","pt-hint","僅變更出戰寵物外觀，能力與親密度維持不變。");
 search.type="search";search.placeholder="搜尋已解鎖外觀";search.setAttribute("aria-label",search.placeholder);
 search.style.cssText="min-width:0;flex:1;padding:7px;border:1px solid #b5c7ec;border-radius:8px";
 function use(key){
  const wallet=Pt(),state={...wallet.capsuleState};
  if(key&&state.petSkins?.[key]!==true)return;
  if(key)state.petLook=key;else delete state.petLook;
  try{capsuleSave({...wallet,capsuleState:state})}catch(e){status.textContent=e.message;return}
  const city=ce,id=Zn(c),display=oo(id);
  if(city&&display)re.loadSheets([Wo(display)]).then(()=>{
   if(city===ce&&display===oo(Zn(c)))city.setPet(display);
  }).catch(()=>{status.textContent="已儲存外觀，圖片載入失敗，請重新選用。"});
  show();status.textContent="已選用 "+(key?d(pool.get(key).name):"原始外觀")+"，出戰寵物能力不變。";
 }
 const reset=button("恢復原貌",()=>use(null));
 let category=grid.dataset.skinCategory??(pool.get(survivorPetLook())?.mvp?"mvp":"normal");
 const filters=["normal","mvp"].map(key=>{
  const count=pool[key].filter(t=>skins[t.sprite]).length;
  const b=button((key==="mvp"?"MVP":"普通怪物")+" "+count,()=>{
   grid.dataset.skinCategory=category=key;search.value="";show();list.scrollTop=0;
  });b.dataset.kind=key;return b;
 });
 bar.append(...filters,search,reset);grid.append(bar,status,list);
 function show(){
  const selected=survivorPetLook();reset.disabled=!selected;
  list.replaceChildren();
  for(const b of filters){
   b.classList.toggle("pt-active",b.dataset.kind===category);
   b.setAttribute("aria-pressed",String(b.dataset.kind===category));
   b.style.background=b.dataset.kind===category?"#dbeaff":"";
  }
  for(const item of pool[category]){
   if(!skins[item.sprite]||!(d(item.name)+" "+item.sprite+(item.mvp?" MVP":"")).toLowerCase().includes(search.value.trim().toLowerCase()))continue;
   const b=button("",()=>use(item.sprite),"pt-choice"),img=node("img",""),on=selected===item.sprite;
   img.src=Tt(item.sprite,1);img.alt="";b.classList.toggle("pt-equipped",on);b.setAttribute("aria-pressed",String(on));
   b.append(img,node("b","",d(item.name)),node("small",on?"pt-active":"",(item.mvp?"MVP":"普通")+(on?" · 使用中":"")));list.append(b);
  }
  if(!list.children.length){const hint=node("small","pt-hint",search.value?"沒有符合的外觀":"到 MVP 轉蛋機的「寵物外觀」分頁抽取外觀。");hint.style.gridColumn="1/-1";list.append(hint)}
 }
 search.oninput=show;show();
}
function survivorSkinMachine(panel,refresh,node){
 const page=panel.querySelector('[data-page="skins"]'),pool=survivorSkinPool();
 page.replaceChildren();
 const top=node("div","","skin-info"),buttons=node("div","","skin-buttons"),result=node("div","","skin-result");
 const gallery=node("details","","skin-gallery");
 result.setAttribute("role","status");
 top.append(node("strong","寵物外觀轉蛋"),node("div","每抽 1 顆 · 隨機抽取 · 無保底"),node("div","普通外觀 4.5%　MVP 外觀 0.5%　副獎 95%"),node("small","外觀永久解鎖，可在寵物分頁切換。重複不補償，不影響其他轉蛋保底。"));
 const odds=node("details"),sides=capsuleTable.filter(([k])=>k!=="頭獎"),total=sides.reduce((n,[,v])=>n+v,0);
 odds.append(node("summary","一般轉蛋副獎機率"),node("div",sides.map(([k,v])=>petSideName(k)+" "+Number((95*v/total).toFixed(4))+"%").join("　")));
 const title=node("summary"),tools=node("div","","skin-buttons"),list=node("div","","skin-list"),input=node("input");
 input.type="search";input.placeholder="搜尋外觀";input.setAttribute("aria-label","搜尋轉蛋外觀");
 gallery.append(title,tools,list);page.append(top,buttons,result,odds,gallery);gallery.ontoggle=()=>{if(gallery.open)catalog()};
 let mvp=false,limit=24;
 function catalog(){
  const owned=Pt().capsuleState?.petSkins??{},rows=mvp?pool.mvp:pool.normal;
  title.textContent="外觀圖鑑 · 已取得 "+rows.filter(x=>owned[x.sprite]).length+" / "+rows.length;
  list.replaceChildren();
  if(!gallery.open)return;
  for(const b of tools.querySelectorAll("button"))b.setAttribute("aria-pressed",String((b.textContent==="MVP")===mvp));
  const matches=rows.filter(x=>(d(x.name)+" "+x.sprite).toLowerCase().includes(input.value.trim().toLowerCase()));
  for(const x of matches.slice(0,limit)){
   const card=node("div","","skin-tile"),img=node("img");img.alt="";img.src=Tt(x.sprite);
   card.append(img,node("span",d(x.name)),node("small",owned[x.sprite]?"已取得":"未取得"));list.append(card);
  }
  if(!matches.length)list.append(node("span","查無外觀"));
  if(matches.length>limit){const more=node("button","顯示更多");more.onclick=()=>{limit+=24;catalog()};list.append(more)}
 }
 for(const label of ["普通","MVP"]){
  const b=node("button",label);b.onclick=()=>{mvp=label==="MVP";limit=24;catalog()};tools.append(b);
 }
 tools.append(input);input.oninput=()=>{limit=24;catalog()};
 function update(){
  refresh();catalog();buttons.replaceChildren();
  for(const count of [1,10,50,100]){
   const b=node("button",count+" 抽");buttons.append(b);b.disabled=(Pt().mvpCapsules??0)<count;
   b.onclick=()=>{
    try{
     const {next,results}=petSkinDraw(Pt(),count,pool,capsuleTable);
     capsuleSave(next);
     const groups=new Map();result.replaceChildren(node("b","實抽 "+count+" 次 · 新解鎖 "+results.filter(r=>r.skin&&!r.duplicate).length+" 種"));
     const fresh=results.filter(row=>row.skin&&!row.duplicate);
     if(fresh.length){
      const box=node("div","","skin-unlocks");
      result.append(box);
      for(const {skin} of fresh){
       const tile=node("div","","skin-tile"),img=node("img");
       img.alt="";img.src=Tt(skin.sprite,1);
       tile.append(img,node("strong","新解鎖 · "+(skin.mvp?"MVP":"普通怪物")),node("b",d(skin.name)));
       box.append(tile);
      }
      mvp=fresh.some(row=>row.skin.mvp);input.value="";
     }
     for(const {skin,duplicate,side} of results){
      if(skin&&!duplicate)continue;
      if(skin)result.append(node("div",(skin.mvp?"MVP":"普通")+" · "+d(skin.name)+(duplicate?"（重複）":"（新解鎖）")));
      else groups.set(side,(groups.get(side)??0)+1);
     }
     result.append(node("small",[...groups].map(([k,n])=>petSideName(k)+" × "+n).join("　")));gallery.open=false;odds.open=false;update();
     page.scrollTop=0;result.scrollTop=0;
    }catch(e){result.textContent=e.message}
   };
  }
 }
 update();
}
