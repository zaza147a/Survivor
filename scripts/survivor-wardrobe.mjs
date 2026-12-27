// 678.pdf, pp. 1–6. A row is [slot, effect path, amount, required stones, rank id, step].
const costumeStones=new Map();
const costumeSlots={head_top:"頭上",head_mid:"頭中",head_low:"頭下",garment:"披肩",double:"雙重"};
const costumeHeads=["head_top","head_mid","head_low"];
function costumeStone(slot,name,text,effects){
 const key=name+"("+costumeSlots[slot]+")";
 costumeStones.set(key,{name:key,slot,text,effects});
 return key;
}
function costumeApply(stones={},fx,ranks={}){
 for(const [slot,key] of Object.entries(stones)){
   const row=costumeStones.get(key);
   if(row?.slot!==slot)continue;
   for(const [path,n,required=[],rank,step=1] of row.effects){
     if(!required.every(k=>stones[costumeStones.get(k)?.slot]===k))continue;
     const value=n*(rank?Math.floor((ranks[rank]??0)/step):1);
     if(!value)continue;
     const keys=path.split("."),last=keys.pop();
     const obj=keys.reduce((o,k)=>o[k]??={},fx);
     obj[last]=(obj[last]??0)+value;
   }
 }
}
function costumeBasics(){
 for(const [name,path,label,value,bonus] of [
   ["攻擊石","rates.atkRate","ATK%",1,2],["魔攻石","rates.matkRate","MATK%",1,2],
   ["改良石","extra.delay","技能後延遲減少%",1,2],["變詠石","extra.cast","變動詠唱減少%",3,6],
   ["暴擊石","rates.criticalDamage","暴擊傷害%",3,6],["廣域石","rates.rangedDamage","遠距物傷%",3,6],
   ["近戰石","rates.meleeDamage","近距物傷%",3,6],["魔法屬性石","affinity.magicAttackElement.all","全屬性魔傷%",3,6],
   ["命中物理石","rates.hitDamage","命中物傷%",3,6],["抗性石","flat.def","DEF",20,100]
 ]){
   const ids=costumeHeads.map(pos=>name+"("+costumeSlots[pos]+")");
   costumeHeads.forEach((slot,i)=>{
     const effects=[[path,value]],def=name==="抗性石";
     if(def)effects.push(["flat.mdef",4]);
     if(!i){
       effects.push([path,bonus,ids]);
       if(def)effects.push(["flat.mdef",25,ids],["special.res",5,ids],["special.mres",5,ids]);
     }
     costumeStone(slot,name,label+" +"+value+(def?"、MDEF +4":"")+"。頭上中下同款再加 "+bonus+(def?"、MDEF +25、RES／MRES +5":"")+
       (def?"。搭配抵抗抗性石再加 RES／MRES +10":""),effects);
   });
 }
 for(const [i,stat] of ["STR","INT","DEX","VIT","AGI","LUK"].entries()){
   const pair=[["INT","DEX"],["VIT","DEX"],["VIT","AGI"],["LUK","AGI"],["STR","LUK"],["INT","STR"]][i];
   const name=stat+"轉換石";
   pair.forEach((other,j)=>costumeStone(j?"head_low":"head_mid",name,stat+" +3、"+other+" -3，兩件抵銷扣值",
     [["stats."+stat.toLowerCase(),3],["stats."+other.toLowerCase(),-3],["stats."+other.toLowerCase(),3,[name+(j?"(頭中)":"(頭下)")]]]));
 }
 costumeStone("head_top","ASPD石","ASPD +1",[["flat.aspdFlat",1]]);
 for(let [name,base,desc,gem,addition,detail,combo,bonus] of [
   ["次等詠唱石",[["extra.fixed",300]],"固定詠唱 -0.3 秒","次等詠唱石",[["extra.fixed",100]],"固定詠唱 -0.1 秒",[["extra.fixed",300]],"固定詠唱再減 0.3 秒"],
   ["變動詠唱石",[["extra.cast",10]],"變動詠唱 -10%","變動詠唱石",[["extra.cast",5]],"變動詠唱 -5%",[["extra.fixed",500]],"固定詠唱 -0.5 秒"],
   ["魔咒攻擊石",[["special.smatk",3]],"S.MATK +3","魔力石",[["traits.SPL",5]],"SPL +5",[["special.smatk",5],["traits.SPL",3]],"S.MATK +5、SPL +3"],
   ["近戰威力攻擊石",[["special.patk",3]],"P.ATK +3","威力石",[["traits.POW",5]],"POW +5",[["special.patk",5],["traits.POW",3]],"P.ATK +5、POW +3"],
   ["廣域威力攻擊石",[["special.patk",3]],"P.ATK +3","集中攻擊石",[["traits.CON",5]],"CON +5",[["special.patk",5],["traits.CON",3]],"P.ATK +5、CON +3"],
   ["抵抗抗性石",[["flat.def",100],["flat.mdef",25],["special.res",20],["special.mres",20]],"DEF +100、MDEF +25、RES／MRES +20","耐力智慧石",[["traits.STA",5],["traits.WIS",5]],"STA／WIS +5",[["special.res",15],["special.mres",15]],"RES／MRES +15"]
 ]){
   if(name==="抵抗抗性石")for(const path of ["special.res","special.mres"])base.push([path,10,costumeHeads.map(k=>"抗性石("+costumeSlots[k]+")")]);
   const trio={"近戰威力攻擊石":["近戰石","special.patk","traits.POW"],"廣域威力攻擊石":["廣域石","special.patk","traits.CON"],"魔咒攻擊石":["魔法屬性石","special.smatk","traits.SPL"],"變動詠唱石":["變詠石","extra.cast"]}[name];
   if(trio){
     const ids=costumeHeads.map(k=>trio[0]+"("+costumeSlots[k]+")");
     base.push([trio[1],trio[2]?6:5,ids]);
     if(trio[2])base.push([trio[2],3,ids]);
     desc+="，搭配三件"+trio[0]+(trio[2]?"再加 "+trio[1].split(".")[1].toUpperCase()+" +6、"+trio[2].slice(7)+" +3":"再減變詠 5%");
   }
   const id=costumeStone("garment",name,desc+"。搭配"+gem+"再加 "+bonus,base);
   costumeStone("double",gem,detail+"。搭配"+name+"再加 "+bonus,[...addition,...combo.map(([k,v])=>[k,v,[id]])]);
 }
 for(const [name,path,label] of [["近戰石","rates.meleeDamage","近距物傷"],["廣域石","rates.rangedDamage","遠距物傷"],["魔法屬性石","affinity.magicAttackElement.all","全屬性魔傷"]]){
   costumeStone("double",name,label+" +4%，同款頭飾三件再加 6%",[[path,4],[path,6,costumeHeads.map(k=>name+"("+costumeSlots[k]+")")]]);
 }
 for(const pos of ["garment","double"]){
   costumeStone(pos,"ASPD石","ASPD +1",[["flat.aspdFlat",1]]);
   const double=pos==="double";
   costumeStone(pos,"命中物理石","命中物傷 +"+(double?10:20)+"%，"+(double?"":"同款頭飾三件另加 ")+"ATK +5%、誘導攻擊 +5%",[["rates.hitDamage",double?10:20],...["rates.atkRate","extra.perfectHit"].map(k=>[k,5,double?[]:costumeHeads.map(h=>"命中物理石("+costumeSlots[h]+")")])]);
 }
 costumeStone("double","改良石","技能後延遲 -5%",[["extra.delay",5]]);
 costumeStone("double","暴擊石","暴擊傷害 +10%、CRI +10",[["rates.criticalDamage",10],["flat.critical",10]]);
 costumeStone("garment","暴擊率石","暴擊傷害 +20%。搭配三件暴擊石再加 CRI +10",[["rates.criticalDamage",20],["flat.critical",10,costumeHeads.map(k=>"暴擊石("+costumeSlots[k]+")")]]);
}
costumeBasics();
for(const row of costumeJobs)costumeStone(...row);
function materialCost(id,need,stock){
 const box=document.createElement("div");
 box.className="material-cost"+(stock<need?" short":"");
 box.innerHTML=shadowMaterialIcon(id);
 const label=document.createElement("b"),count=document.createElement("span");
 label.textContent=shadowMaterialName(id)+" × "+need;
 count.textContent="持有 "+stock.toLocaleString()+(stock<need?" · 尚缺 "+(need-stock):"");
 box.append(label,count);
 return box;
}
function costumeState(w,c){
 return w.capsuleState?.wardrobe?.[c.id]?.[shadowRoute(c)]??{};
}
export function costumeChange(w,c,route,slot,key,stones,catalog){
 const state=w.capsuleState??={},routes=(state.wardrobe??={})[c.id]??={},entry=routes[route]??={};
 if(stones){
   const prev=entry.stones?.[slot];
   if((prev??null)===key)throw Error("未變更");
   if(key!==null){
     if(costumeStones.get(key)?.slot!==slot)throw Error("附魔石部位不符");
     const count=w.raidMaterials?.[1001253];
     if(!Number.isSafeInteger(count)||count<1)throw Error("能源石不足");
     w.raidMaterials[1001253]--;
   }
 }else if(key!==null&&!costumeFits(catalog[key],slot))throw Error("時裝部位不符");
 const data=stones?(entry.stones??={}):(entry.outfit??={});
 if(key===null)delete data[slot];else data[slot]=key;
}
function costumeFits(row,slot){
 return Array.isArray(row)&&(row[1]===slot||row[1]==="hat"&&slot.startsWith("head_"));
}
async function costumeIcon(el,row){
 if(!row?.[2])return;
 try{
   const bytes=await costumeBytes(row[2]);
   if(!el.isConnected)return;
   const img=new Image(28,28);
   img.onload=img.onerror=()=>URL.revokeObjectURL(img.src);
   img.src=URL.createObjectURL(new Blob([bytes],{type:"image/png"}));
   img.alt="";img.style.objectFit="contain";el.replaceChildren(img);
 }catch{el.textContent="◇"}
}
function costumeSlot(btn,c,key){
 const {outfit,stones}=costumeState(Pt(),c),id=outfit?.[key];
 const label=btn.lastElementChild.lastChild;
 const gem=stones?.[key]||key==="garment"&&stones?.double;
 label.textContent=(gem?"◆ ":"")+(id?"已穿戴":"時裝");
 if(id)costumeCatalog().then(rows=>{
   label.textContent=(gem?"◆ ":"")+(rows[id]?.[0]??"時裝");
   costumeIcon(btn.firstChild,rows[id]);
 }).catch(console.warn);
}
function costumeDialog(view,render,labels){
 if(!view.modal){
   const dialog=document.createElement("dialog"),avatar=Se("cp-avatar");
   const marker=document.createComment("character preview");
   avatar.before(marker);
   dialog.id="costume-dialog";
   dialog.setAttribute("aria-labelledby","costume-title");
   dialog.innerHTML='<header><strong id="costume-title">時裝</strong><button class="ro-btn" type="button" data-close>關閉</button></header>'+
     '<nav aria-label="時裝部位"></nav><section><aside><div class="costume-stage"></div><div class="costume-info"><div id="costume-current"></div><div id="costume-choice"></div></div></aside><div id="costume-list"></div></section>';
   const find=selector=>dialog.querySelector(selector);
   view.modal={dialog,cur:find("#costume-current"),cmp:find("#costume-choice"),list:find("#costume-list")};
   find(".costume-stage").append(avatar);
   for(const key of ["head_top","head_mid","head_low","garment"]){
     const b=document.createElement("button");
     b.type="button";b.className="ro-btn";b.dataset.part=key;b.textContent=labels[key];
     b.onclick=()=>{
       if(view.slot===key)return;
       Object.assign(view,{slot:key,page:0,query:"",tab:"look"});render();
     };
     find("nav").append(b);
   }
   find("[data-close]").onclick=()=>dialog.close();
   dialog.onkeydown=e=>e.stopPropagation();
   dialog.onclose=()=>{
     marker.replaceWith(avatar);dialog.remove();delete view.modal;
     Object.assign(view,{slot:view.returnSlot||"weapon",page:0,query:"",tab:"look"});render();
   };
   document.body.append(dialog);dialog.showModal();
 }
 for(const b of view.modal.dialog.querySelectorAll("[data-part]"))
   b.setAttribute("aria-pressed",String(b.dataset.part===view.slot));
 return view.modal;
}
async function costumePanel(c,view,render,preview,cur,cmp,list,title){
 const {slot,version,tab}=view,isStone=tab!=="look",pos=tab==="double"?"double":slot;
 const w=Pt(),{outfit={},stones={}}=costumeState(w,c),current=isStone?stones[pos]:outfit[pos];
 cur.replaceChildren();cmp.replaceChildren();list.replaceChildren();
 const heading=view.modal.dialog.querySelector("#costume-title");
 heading.textContent="時裝 · "+title;
 function button(el,label,run,disabled=false){
   const b=document.createElement("button");b.type="button";b.className="ro-btn";b.textContent=label;
   b.onclick=run;b.disabled=disabled;el.append(b);return b;
 }
 function save(key){
   if(view.version!==version)return;
   try{
     const next=Pt();
     if(JSON.stringify(costumeState(next,c))!==JSON.stringify(costumeState(w,c)))throw Error("裝備已變更，請重新選擇");
     costumeChange(next,c,shadowRoute(c),pos,key,isStone,rows);
     capsuleSave(next);
     if(!isStone&&typeof survivorParty!=="undefined")survivorParty?.refreshLook(c);
     preview();render();
   }catch(err){cmp.textContent=err.message}
 }
 const tabs=document.createElement("div");tabs.className="costume-tabs";cur.append(tabs);
 for(const [id,label] of [["look","外觀"],["stone","附魔石"],...(slot==="garment"?[["double","雙重石"]]:[])]){
   button(tabs,label,()=>{view.tab=id;view.query="";view.page=0;render()},tab===id).setAttribute("aria-pressed",String(tab===id));
 }
 const rows=isStone?null:await costumeCatalog();
 if(view.version!==version)return;
 const all=isStone?[...costumeStones].filter(([,s])=>s.slot===pos).map(([k,s])=>[k,[s.name]]):Object.entries(rows).filter(([,row])=>costumeFits(row,pos));
 const detail=document.createElement("div");detail.textContent=current?(isStone?costumeStones.get(current)?.name:rows[current]?.[0])??current:"尚未"+(isStone?"插入":"穿戴");
 cur.append(detail);
 if(current)button(detail,isStone?"卸下石頭":"卸下外觀",()=>save(null));
 const stock=w.raidMaterials?.[1001253]??0;
 if(isStone){
   cur.append(materialCost(1001253,1,stock));
   cmp.textContent=(costumeStones.get(current)?.text??"")+" 插入或替換消耗 1 顆，卸下不退。未穿時裝仍生效。僅列已支援效果。SP、未開放技能與未支援的觸發效果不生效。";
 }else cmp.textContent="點選試穿，按穿戴後儲存。未分類頭飾可放在頭上、中、下。";
 const bar=document.createElement("div"),grid=document.createElement("div"),search=document.createElement("input");
 bar.className="costume-tabs";grid.className="costume-grid";list.append(bar,grid);
 search.type="search";search.setAttribute("aria-label","搜尋時裝或附魔石");search.placeholder="搜尋名稱或編號";search.value=view.query??"";bar.append(search);
 const prev=button(bar,"‹",()=>{view.page--;show()}),status=document.createElement("span");bar.append(status);
 const next=button(bar,"›",()=>{view.page++;show()});
 function show(){
   const query=search.value.trim().toLowerCase().replaceAll("/","／");
   const matches=all.filter(([k,[name]])=>{
     // A shared stone can be searched by either class, including the 石II suffix.
     const alias=isStone?name.replace(/／[^／]+?石/,"石"):"";
     return (name+" "+k+" "+alias).toLowerCase().includes(query);
   });
   const pages=Math.max(1,Math.ceil(matches.length/24));
   view.page=Math.max(0,Math.min(view.page||0,pages-1));
   prev.disabled=view.page===0;next.disabled=view.page>=pages-1;status.textContent=(view.page+1)+"/"+pages;
   heading.textContent=title+" · "+(isStone?"附魔石":"免費時裝")+"（"+matches.length+"）";
   grid.replaceChildren();grid.scrollTop=0;
   if(!matches.length)grid.textContent="沒有符合的款式";
   for(const [key,row] of matches.slice(view.page*24,view.page*24+24)){
     const name=row[0]+(row[1]==="hat"?"（未分類）":"");
     const cell=button(grid,name,()=>{
       for(const other of grid.querySelectorAll("[aria-pressed]"))other.removeAttribute("aria-pressed");
       cell.setAttribute("aria-pressed","true");
       cmp.textContent=name+" · "+(isStone?costumeStones.get(key).text:"試穿中");
       if(!isStone){view.preview=true;preview({...outfit,[slot]:key})}
       if(isStone)cmp.append(materialCost(1001253,1,stock));
       button(cmp,isStone?(current?"替換":"插入"):"穿戴",()=>save(key),key===current||isStone&&stock<1);
       if(!isStone)button(cmp,"取消試穿",render);
     });
     if(key===current)cell.classList.add("worn");
     cell.title=name;cell.dataset.costume=key;
     if(!isStone){const icon=document.createElement("span");cell.prepend(icon);costumeIcon(icon,row)}
   }
 }
 search.oninput=()=>{view.query=search.value;view.page=0;show()};show();
}
