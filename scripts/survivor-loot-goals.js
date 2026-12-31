// These preferences refer to the shared inventory. Only the selected route
// goes through the existing picker. No direct calls to start an expedition.
const survivorLootGoals=(()=>{
 const prefs=()=>survivorUi.preferences;
 const list=field=>prefs()[field]??[];
 function toggle(field,key){
   const before=list(field);
   return survivorUi.update({[field]:before.includes(key)?before.filter(x=>x!==key):[key,...before]});
 }
 const mapKey=(id,raid)=>(raid?"raid:":"map:")+id;
 function visit(source){
   if(!source?.sourceId||source.customRaid||typeof survivorUi?.update!=="function")return;
   const key=mapKey(source.sourceId,source.raid),counts=prefs().mapVisits??{};
   const n=Math.min(Number.MAX_SAFE_INTEGER,(counts[key]??0)+1);
   survivorUi.update({mapVisits:{...counts,[key]:n},recentMaps:[key,...list("recentMaps").filter(k=>k!==key)].slice(0,12)});
 }
 function routes(all,raids,areas){
   const result=[],byId=new Map();
   for(const m of all){
     if(byId.has(m.id))continue;
     byId.set(m.id,m);
     const area=areas[m.id];
     const group=!area?.hard?"all":area.bioCard?"bio":area.reduction===99?"hard99":"hard";
     result.push({key:mapKey(m.id),id:m.id,group,name:m.name,map:m});
   }
   for(const raid of raids){
     const m=byId.get(raid.sourceId);
     if(m&&!raid.custom)result.push({key:mapKey(m.id,true),id:m.id,group:"raid",name:raid.name,map:m,raid});
   }
   return result;
 }
 // Cache only static tables, not a wallet, character or a picker closure.
 let ready,drops;
 function maps(){
   return ready??=routes(We.flatMap(s=>s.season?[]:survivorReadyMaps(s.id)),survivorRaids,survivorAreas);
 }
 function sources(rows,preview,finals){
   const index=new Map();
   for(const route of rows){
     const {map,raid}=route;
     const bosses=raid?raid.bosses:finals(map).map(row=>row.id);
     const ids=new Set([...(raid?.bossOnly?[]:map.monsters.map(row=>row.id)),...bosses]);
     for(const mob of ids){
       const pool=preview(mob,raid?undefined:route.id);
       for(const [kind,group] of [["e",pool.equipment],["c",pool.cards]]){
         for(const id of group){
           const tag=kind+id;
           if(!index.has(tag))index.set(tag,[]);
           index.get(tag).push({route,mob,finalId:!raid&&bosses.includes(mob)?mob:null});
         }
       }
     }
   }
   return index;
 }
 function catalog(){
   if(drops)return drops;
   const index=sources(maps(),survivorDropPreview,sourceMapFinalCandidates);
   const rows=[];
   for(const [card,book] of [[false,Ae],[true,Zt]]){
     for(const id of Object.keys(book).map(Number)){
       if(!Number.isSafeInteger(id)||id<=0||!book[id])continue;
       const tag=(card?"c":"e")+id,locations=index.get(tag)??[];
       const name=(card?re.manifest.cards:re.manifest.items)[id]?.name??(card?jt(id):kt(id));
       const labels=locations.map(({route,mob})=>route.name+" "+(Xe[mob]?d(Xe[mob].name):String(mob)));
       rows.push({id,tag,card,name,locations,search:survivorSearchKey([id,name,...labels].join(" "))});
     }
   }
   rows.sort((a,b)=>Number(!a.locations.length)-Number(!b.locations.length)||a.id-b.id);
   return drops=rows;
 }
 function stock(wallet){
   const counts=new Map();
   function add(tag,col,n=1){
     const entry=counts.get(tag)??{bag:0,warehouse:0,socket:0};
     entry[col]+=n;
     counts.set(tag,entry);
   }
   for(const [col,src] of [["bag",wallet],["warehouse",wallet.capsuleState?.warehouse]]){
     if(!src)continue;
     for(const [id,n] of Object.entries(src.cards??{}))if(Number.isSafeInteger(n)&&n>0)add("c"+id,col,n);
     for(const item of src.inventory??[]){
       add("e"+item.itemId,col);
       for(const id of item.cards??[])if(id)add("c"+id,"socket");
     }
   }
   return counts;
 }
 function markLoot(rows,items){
   const goals=new Set(list("dropGoals"));
   if(!goals.size)return;
   let i=0;
   for(const {kind,id} of items.values()){
     const row=rows[i++],tag=(kind==="卡片"?"c":kind==="裝備"?"e":"")+id;
     if(!goals.has(tag))continue;
     const detail=row.querySelector("small");
     detail.textContent="追蹤中 · "+detail.textContent;
     row.style.boxShadow="inset 3px 0 #21837e";
   }
 }
 function button(label,action){
   const b=document.createElement("button");
   b.type="button";b.className="ro-btn small";b.textContent=label;b.onclick=action;
   return b;
 }
 const groupName={all:"一般",hard:"高難 90%",hard99:"高難 99%",bio:"次元進階",raid:"副本"};
 const guide=k=>k==="all"?"遠征隊長":k==="raid"?"副本引導員":"高難地圖引導員";
 function pane(title,tabs,initial,hint,placeholder,filter,display){
   const {panel,nav,body,el,act,say}=svWindow(title);
   panel.classList.add("sv-goals");
   el(panel,"style",`
   .sv-goals{margin:auto;min-width:0;max-width:calc(100vw - 12px);height:min(720px,92dvh)}
   .sv-goals main{flex:1;overscroll-behavior:contain;padding-top:3px}
   .sv-goals header strong{flex:1}
   .sv-goals nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
   .sv-goals nav .ro-btn{padding:4px;white-space:normal}
   .sv-goals nav input[type=search]{box-sizing:border-box;grid-column:1/-1;width:100%;font-size:16px}
   .sv-goals .ro-btn[aria-pressed=true]{background:#24589f;border-color:#184885;color:white}
   .sv-goals .sv-goal-line{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
   .sv-goals .sv-goal-line span{flex:1;min-width:min(175px,100%);overflow-wrap:anywhere}
   .sv-goals .sv-goal-line img{object-fit:contain;width:38px;height:38px}
   .sv-goals .sv-goal-actions{display:flex;gap:6px;flex-wrap:wrap}
   .sv-goals .sv-goal-actions button{flex:1;min-width:84px;padding:5px 8px}
   .sv-goals article{margin-bottom:7px;padding:10px}
   .sv-goals .sv-goal-line small{line-height:1.5}
   .sv-goals .sv-goal-line b{font-size:15px}
   .sv-goals summary{padding:3px 0}
   .sv-goals footer{font-size:13px;line-height:1.45;overflow-wrap:anywhere}
   @media(max-width:540px){
     .sv-goals header,.sv-goals footer,.sv-goals nav{padding:8px 9px}
     .sv-goals .ro-btn{font-size:14px;min-height:37px}
     .sv-goals .sv-goal-actions{width:100%}
     .sv-goals main{padding:2px 8px;scrollbar-gutter:auto}
     .sv-goals .sv-goal-line span{min-width:120px}
   }
   @media(max-height:430px){.sv-goals[open]{display:block;overflow:auto}.sv-goals main{overflow:visible}}
   `);
   const search=el(nav,"input");
   search.type="search";search.placeholder=placeholder;search.setAttribute("aria-label",placeholder);
   let tab=initial,limit=30;
   const buttons=tabs.map((name,i)=>act(nav,name,()=>{tab=i;render()}));
   const tally=el(nav,"small");tally.style.gridColumn="1/-1";
   function render(stay=false){
     const scroll=stay?body.scrollTop:0;
     if(!stay)limit=30;
     buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(tab===i)));
     const rows=filter(tab,survivorSearchKey(search.value));
     tally.textContent=tabs[tab]+" · "+rows.length+" 筆";
     body.replaceChildren();
     for(const row of rows.slice(0,limit))display(row,el(body,"article"),{panel,act,el,save});
     if(!rows.length)el(body,"article",search.value?"找不到符合的結果，請改用其他關鍵字。":"目前沒有紀錄，可在第一個分頁選擇項目。");
     if(rows.length>limit)act(body,"顯示更多（還有 "+(rows.length-limit)+" 筆）",()=>{limit+=30;render(true)});
     body.scrollTop=scroll;
     say(hint);
   }
   function save(field,key){
     if(!toggle(field,key))return say("儲存失敗，設定維持原狀。",true);
     render(true);
   }
   search.oninput=()=>render();
   render();
 }
 function loot(picker,initial){
   const items=catalog(),amounts=stock(Pt());
   pane("掉落追蹤與販售白名單",["裝備","卡片","追蹤中","白名單"],initial??(list("dropGoals").length?2:0),
     "追蹤只做標記。白名單會保護一般與特殊裝備，想出售時請先移出白名單。離線掛機沿用開始時的設定。",
     "搜物品、編號、地圖或魔物",(tab,q)=>{
       const active=new Set(list("dropGoals")),kept=new Set(list("sellKeep"));
       return items.filter(row=>(tab===0?!row.card:tab===1?row.card:tab===2?active.has(row.tag):!row.card&&kept.has(row.id))&&(!q||row.search.includes(q)));
     },(item,article,{el,act,save,panel})=>{
       const {name,id,tag,card,locations}=item;
       const line=el(article,"div","","sv-goal-line");
       const icon=el(line,"img");icon.alt="";icon.src=card?Ca(id):Ee(id);
       const head=el(line,"span");el(head,"b",name);
       const n=amounts.get(tag),bag=n?.bag??0,warehouse=n?.warehouse??0,socket=n?.socket??0;
       el(head,"small","#"+id+" · 持有 "+(bag+warehouse+socket)+(warehouse?"（倉庫 "+warehouse+"）":"")+(socket?"（已插 "+socket+"）":""));
       const ops=el(line,"div","","sv-goal-actions"),watch=list("dropGoals").includes(tag);
       act(ops,watch?"已追蹤":"追蹤",()=>save("dropGoals",tag)).setAttribute("aria-pressed",String(watch));
       if(!card){
         const keep=list("sellKeep").includes(id);
         act(ops,keep?"已保留":"加入白名單",()=>{
           if(!keep||confirm("確定將「"+name+"」移出白名單？\n後續可依自動販售設定賣出。"))save("sellKeep",id);
         }).setAttribute("aria-pressed",String(keep));
       }
       if(!locations.length){el(article,"small","目前開放的遠征與副本沒有此掉落。");return}
       const detail=el(article,"details");
       el(detail,"summary","掉落來源 · "+locations[0].route.name+(locations.length>1?" 等 "+locations.length+" 筆":""));
       detail.ontoggle=()=>{
         if(!detail.open||detail.children.length>1)return;
         for(const {route,mob,finalId} of locations){
           const row=el(detail,"div","","sv-goal-line");
           const head=el(row,"span",route.name+" · "+(Xe[mob]?d(Xe[mob].name):String(mob)));
           el(head,"small",groupName[route.group]+" · "+guide(route.group));
           if(picker?.allows(route))act(row,"選擇地圖",()=>{if(picker.jump(route,finalId))panel.close()});
         }
       };
     });
 }
 function favorites(picker){
   const pool=maps().filter(picker.allows);
   const items=field=>pool.filter(row=>list(field).includes(row.key));
   const start=items("favoriteMaps").length?1:items("recentMaps").length?2:0;
   pane("地圖收藏與最近挑戰",["全部","收藏","最近","常用"],start,
     "依目前引導員可選地圖顯示。只記錄手動入場，最近保留 12 張。選好後仍需按出發。",
     "搜尋地圖名稱或編號",(tab,q)=>{
       const visits=prefs().mapVisits??{},recent=list("recentMaps");
       const rows=tab===1?items("favoriteMaps"):tab===2?items("recentMaps").sort((a,b)=>recent.indexOf(a.key)-recent.indexOf(b.key)):
         tab===3?pool.filter(r=>visits[r.key]).sort((a,b)=>visits[b.key]-visits[a.key]):pool;
       return rows.filter(r=>!q||survivorSearchKey(r.name+" "+r.id).includes(q));
     },(route,article,{el,act,save,panel})=>{
       const line=el(article,"div","","sv-goal-line"),text=el(line,"span");
       el(text,"b",route.name);
       el(text,"small",groupName[route.group]+" · "+route.id+" · 入場 "+(prefs().mapVisits?.[route.key]??0)+" 次");
       const ops=el(line,"div","","sv-goal-actions"),active=list("favoriteMaps").includes(route.key);
       act(ops,active?"★ 已收藏":"☆ 收藏",()=>save("favoriteMaps",route.key)).setAttribute("aria-pressed",String(active));
       act(ops,"選擇地圖",()=>{if(picker.jump(route))panel.close()});
     });
 }
 function mountPicker(input,select,privateRaid,choose){
   document.getElementById("sv-map-links")?.remove();
   if(privateRaid)return;
   const bar=document.createElement("div");bar.id="sv-map-links";
   bar.style.cssText="display:grid;grid-template-columns:1fr 1fr;gap:5px;flex:none";
   const picker={
     allows(route){
       if(select.closest("label").style.display==="none"&&select.value==="raid")return !!route.raid;
       return [...select.options].some(opt=>opt.value===route.group);
     },
     jump(route,finalId){
       if(!picker.allows(route))return false;
       const index=[...select.options].findIndex(opt=>opt.value===route.group);
       const tabs=document.getElementById("stg-hard-tabs");
       if(tabs)tabs.children[index].click();else select.value=route.group;
       if(!choose(route,finalId))throw Error("找不到此地圖，請重新開啟選單。");
       return true;
     }
   };
   bar.append(button("收藏／最近",()=>favorites(picker)),button("掉落追蹤",()=>loot(picker)));
   for(const b of bar.children)b.style.cssText="min-width:0;min-height:34px;font-size:14px;padding:4px;white-space:normal";
   input.after(bar);
 }
 function mountFavorite(select,fields){
   const key=()=>mapKey(select.value,select.dataset.raid==="1");
   function refresh(){
     const active=list("favoriteMaps").includes(key());
     star.textContent=active?"★ 已收藏此地圖":"☆ 收藏此地圖";
     star.setAttribute("aria-pressed",String(active));
   }
   const star=button("",()=>{if(toggle("favoriteMaps",key()))refresh()});
   select.addEventListener("change",refresh);
   fields.insertBefore(star,fields.children[1]);refresh();
 }
 function mountSettings(){
   const anchor=document.getElementById("solo-play-options");
   if(!anchor||document.getElementById("sv-loot-settings"))return;
   const manage=button("掉落追蹤與販售白名單",()=>loot());
   manage.id="sv-loot-settings";manage.style.cssText="width:100%;flex:none;min-height:36px";
   anchor.before(manage);
 }
 return {mountPicker,mountSettings,mountFavorite,markLoot,visit,routes,sources,stock};
})();
