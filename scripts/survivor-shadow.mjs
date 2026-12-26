import shadowBook from "./survivor-shadow.json" with {type:"json"};
export const shadowPool=Object.keys(shadowBook).filter(id=>!shadowBook[id].ball).map(Number);
export function shadowDrop(rng){
  return rng()<.001?shadowPool[Math.floor(rng()*shadowPool.length)]:null;
}
export function shadowExchange(wallet,id){
  const ball=shadowBook[id]?.ball,bag=wallet.capsuleState?.bag;
  if(!ball||!Number.isSafeInteger(bag?.[ball])||bag[ball]<1)throw Error("號碼球不足");
  bag[ball]--;
  const stock=wallet.raidMaterials??={};
  stock[id]=(stock[id]??0)+1;
}
export function shadowAllowed(c,id){
  const o=shadowBook[id];
  const matches=job=>job===c.upperJob||job==="troubadour"&&c.upperJob==="trouvere"||job==="shinkiro"&&c.upperJob==="shiranui";
  return !!o&&c.level>=o.level&&(!o.job||matches(o.job))&&
    (o.ball!=="master"||Object.values(shadowBook).some(x=>x.job&&matches(x.job)));
}
export function shadowApply(c,items,fx){
  const worn={},extra=fx.extra;
  function add(path,v){
    const keys=path.split("."),key=keys.pop();
    let node=fx;
    for(const k of keys)node=node[k]??={};
    node[key]=(node[key]??0)+v;
  }
  const traits=v=>{for(const k of ["POW","STA","WIS","SPL","CON","CRT"])add("traits."+k,v)};
  const both=(k,v)=>{add("affinity.damage"+k,v);add("affinity.magicDamage"+k,v)};
  const pierce=(magic,v)=>add(magic?"extra.pen.mdefRace.all":"extra.pen.defRace.all",v);
  const ignore=v=>{pierce(true,v);pierce(false,v)};
  const powers=v=>{add("special.patk",v);add("special.smatk",v)};
  const resist=v=>{add("extra.shadowResPierce",v);add("extra.shadowMresPierce",v)};
  const phys=v=>{add("rates.meleeDamage",v);add("rates.rangedDamage",v)};
  for(const {id,r,lines} of items){
    if(!shadowAllowed(c,id)||!Number.isInteger(r)||r<0||r>10)continue;
    const o=shadowBook[id],b=o.base,u=Math.floor(r/2),w=Math.floor(r/3);
    if(worn[o.slot])continue;
    worn[o.slot]={...o,id,r};
    for(const [i,label] of (lines??[]).entries()){
      if(!label)continue;
      const entry=shadowOptions({id,r},i).find(x=>x.label===label);
      if(entry)for(const path of entry.paths)add(path,entry.n);
      else if(i===1&&o.group==="job4"){
        // Keep the precise value of already saved lines, including pre-update RES.
        const prior=shadowFour[1].find(([k,n])=>label===k+" +"+n);
        if(prior)add(prior[2],prior[1]);
      }
    }
    if(o.group==="universal"){
      if(o.magic){
        add("rates.matkRate",3);add("flat.flee",10);
        for(const el of o.elements)add("affinity.magicAttackElement."+el,2*w);
        if(r===10)add("special.smatk",3);
      }else if(o.crit){
        add("flat.critical",r===10?4:1);add("special.crate",r===10?2:1);add("rates.criticalDamage",2*w);
      }else{
        add("rates.atkRate",3);add("extra.atk",7);
        add(b===8100021?"rates.meleeDamage":"rates.rangedDamage",2*w);
        if(r===10)add("special.patk",3);
      }
    }else if(o.group==="job4"){
      add(o.magic?"extra.matk":"extra.atk",o.stat*u);
      if(o.crit)add("flat.critical",u);
      if(o.crateAt9&&r>=9)add("special.crate",o.crateAt9);
      for(const key of o.skills)add("extra.skills."+key,o.boost+w*o.step);
    }else if(o.group!=="job3")switch(b){
      case 1270049:case 24882:
        if(b===1270049){add("extra.hpRate",2*u);if(r>=7)traits(8)}
        else{add("extra.atk",15*u);add("extra.matk",15*u);if(r>=7)both("Race.all",10)}
        add("extra.fixed",100*w);
        if(r>=9)both("Class.boss",10);
        if(r===10)ignore(100);
        break;
      case 24792:case 24793:
        add("rates.atkRate",2);add("rates.matkRate",2);phys(u);add("affinity.magicAttackElement.all",u);
        if(r>=7)add("extra.hpRate",3);
        if(r>=9)powers(2);
        break;
      case 24339:case 24340:for(const k of ["str","agi","vit","int","dex","luk"])add("stats."+k,r);break;
      case 24386:case 24733:
        both("Size.all",w);add("affinity.resistSize.all",w);if(r===10)extra.noSizeFix=true;break;
      case 24763:
        add("extra.hpRate",u+(r>=9?5:0));if(r>=7)both("Size.all",5);break;
      case 24661:case 24665:
        pierce(b===24665,5+u);
        if(r===10)add(b===24665?"affinity.magicDamageRace.all":"affinity.damageRace.all",3);
        break;
      case 24675:add("rates.matkRate",3);add("affinity.magicAttackElement.all",u);if(r===10)add("extra.cast",3);break;
      case 24679:add("rates.atkRate",3);phys(u);if(r===10)add("extra.hpRate",3);break;
    }
  }
  const {armor,shoes,weapon,shield,acc1,acc2}=worn;
  if(weapon?.id===24882&&shield?.id===1270049){powers(15);resist(50)}
  let jobPairs=0;
  for(const [a,b,m] of [[armor,shoes,shield],[acc1,acc2,weapon]]){
    const master=m?.ball==="master";
    if(master)for(const x of [a,b])if(x?.group==="job3")traits(2);
    if(!a||!b||a.base!==b.base)continue;
    const total=a.r+b.r,magic=a.magic||[24665,24675].includes(a.base);
    if(a.group==="job3"){
      jobPairs++;
      if(master){powers(1);if(total+m.r>=27)ignore(50)}
    }else if(a.group==="universal"){
      const power=magic?"special.smatk":"special.patk";
      add(a.crit?"special.crate":power,2);
      if(total>=15){
        if(!magic)add(a.crit?"flat.critical":"extra.hpRate",3);
        add(magic?"affinity.magicDamageElement.all":"affinity.damageElement.all",5);
      }
      if(total>=18)pierce(magic,50);
      if(master){
        add(magic?"affinity.magicDamageSize.all":"affinity.damageSize.all",5);add(power,2);
        if(total+m.r>=27)add(magic?"extra.shadowMresPierce":"extra.shadowResPierce",10);
      }
    }else if(a.base===24763){
      traits(2);if(total>=18)add("extra.hpRate",-20);if(total>=20)add("extra.hpRate",25);
    }else{
      add(magic?"rates.matkRate":"rates.atkRate",2);
      if(a.group==="job4"){
        const power=magic?"special.smatk":"special.patk";
        add(power,2);
        if(total>=15)add(magic?"affinity.magicDamageSize.all":"affinity.damageSize.all",7);
        if(total>=18)pierce(magic,50);
        if(master){
          if(a.tripleCrit??a.crit){add("flat.critical",3);add("special.crate",1)}
          else{add(magic?"affinity.magicDamageElement.all":"affinity.damageElement.all",3);add(power,2)}
          if(total+m.r>=27){
            if(a.defOnly)pierce(magic,10);else add(magic?"extra.shadowMresPierce":"extra.shadowResPierce",10);
          }
        }
      }else if([24661,24665].includes(a.base)){if(total>=18)pierce(magic,100)}
      else if(total>=20)add(magic?"affinity.magicDamageSize.all":"affinity.damageElement.all",12);
    }
  }
  if(jobPairs===2&&(weapon?.ball==="master"&&shield?.ball==="master"))resist(20);
}

export function shadowStock(w,c){
  const active=new Set(Object.values(shadowGear(w,c)).map(x=>x.uid));
  const list=[];
  for(const id of Object.keys(shadowBook).map(Number)){
    for(let r=0;r<=10;r++){
      const count=r?w.capsuleState?.shadowStock?.[id+"-"+r]:w.raidMaterials?.[id];
      if(count>0)list.push({id,r,count});
    }
  }
  for(const item of Object.values(w.capsuleState?.shadowItems??{}))
    if(item.owner===c.id&&!active.has(item.uid))list.push({...item,count:1});
  return list.sort((a,b)=>a.id-b.id||b.r-a.r);
}
export function shadowMove(w,{id,r},delta){
  if(!shadowBook[id]||!Number.isInteger(r)||r<0||r>10)throw Error("影子裝備資料異常");
  const bag=r?((w.capsuleState??={}).shadowStock??={}):(w.raidMaterials??={}),key=r?id+"-"+r:id;
  const n=(bag[key]??0)+delta;
  if(!Number.isSafeInteger(n)||n<0)throw Error("庫存已變動，請重新選擇");
  if(n)bag[key]=n;else delete bag[key];
}
function shadowRoute(c){
  return c.advanced?"high:"+c.rebirthJob+":"+c.job:c.emperor&&c.job==="star_gladiator"?"star_emperor":c.job;
}
export function shadowGear(w,c){
  const state=w.capsuleState,gear={};
  for(const [slot,uid] of Object.entries(state?.shadowWorn?.[c.id]?.[shadowRoute(c)]??{})){
    const item=state.shadowItems?.[uid];
    if(item&&item.owner===c.id&&shadowBook[item.id]?.slot===slot)gear[slot]=item;
  }
  return gear;
}
export function shadowChange(w,c,slot,item){
  const state=w.capsuleState??={},items=state.shadowItems??={};
  const routes=(state.shadowWorn??={})[c.id]??={},gear=routes[shadowRoute(c)]??={};
  const old=gear[slot];
  if(item){
    if(!shadowAllowed(c,item.id)||shadowBook[item.id].slot!==slot)throw Error("不符合裝備限制");
    if(item.uid){
      const found=items[item.uid];
      if(!found||found.owner!==c.id||found.id!==item.id||found.r!==item.r)throw Error("裝備已變動");
      gear[slot]=item.uid;
    }else{
      shadowMove(w,item,-1);
      const uid=crypto.randomUUID();
      items[uid]={uid,id:item.id,r:item.r,owner:c.id};
      gear[slot]=uid;
    }
  }else delete gear[slot];
  if(old&&items[old]&&!items[old].lines&&!Object.values(state.gearSets??{}).some(list=>list.some(p=>Object.values(p.shadow).some(g=>g.uid===old)))&&!Object.values(routes).some(row=>row[slot]===old)){
    shadowMove(w,items[old],1);delete items[old];
  }
}
export function shadowHammer(w,c,item,high=false){
  const hammer=high?23926:23436,bag=w.capsuleState?.bag;
  if(!Number.isSafeInteger(bag?.[hammer])||bag[hammer]<1)throw Error("精煉鎚不足");
  if(!Number.isInteger(item.r)||item.r<0||item.r>=(high?9:10))throw Error("已達精煉上限");
  const r=high?9:item.r+1;
  if(item.uid){
    const stored=w.capsuleState.shadowItems?.[item.uid];
    if(!stored||stored.owner!==c.id||stored.id!==item.id||stored.r!==item.r||shadowGear(w,c)[shadowBook[item.id].slot]?.uid===item.uid)throw Error("裝備已變動");
    stored.r=r;
  }else{
    shadowMove(w,item,-1);
    shadowMove(w,{id:item.id,r},1);
  }
  bag[hammer]--;
}
function shadowLabel(x){return "+"+x.r+" "+shadowBook[x.id].name+(x.lines?.some(Boolean)?" ✦":"")}
function shadowWearDetail(item){
  const o=shadowBook[item.id];
  const lines=o.description.split(/。|；/).filter(Boolean).map(line=>{
    const text=line.trim();
    const match=text.match(/^(精煉(?:值)?(?:每)?\s*\+?\d+[^，、。]*?)(?:，|時，)/);
    return '<li>'+(match?'<b>'+match[1]+'</b> '+text.slice(match[0].length):text)+'</li>';
  });
  const note=/SP|魔力礦石|擊退|霸體/.test(o.description)?'<small>本模式未套用 SP、耗石、霸體及防擊退效果。</small>':'';
  return '<div class="shadow-name">'+shadowItemIcon(item.id)+'<div><b>+'+item.r+' '+o.name+'</b><small>Lv.'+o.level+'</small></div></div>'+
    '<section class="wear-effects"><h4>裝備效果</h4><ul>'+lines.join("")+'</ul>'+note+'</section>';
}
function shadowEnchantSummary(item,title){
  const box=document.createElement("section");
  box.className="shadow-enchants";
  const head=document.createElement("div");
  head.className="socket-summary";
  head.textContent=title;
  box.append(head);
  if(!item){box.append("尚未穿戴");return box}
  const indices=[0,1,2].filter(i=>shadowOptions(item,i).length||item.lines?.[i]);
  const count=document.createElement("small");
  count.textContent=indices.filter(i=>item.lines?.[i]).length+" / "+indices.length;
  head.append(count);
  if(!indices.length){box.append("此裝備無附魔槽");return box}
  for(const i of indices){
    const row=document.createElement("div"),num=document.createElement("span");
    num.textContent=String(i+1);
    row.className=item.lines?.[i]?"filled":"empty";
    row.append(num,item.lines?.[i]||"未附魔");
    box.append(row);
  }
  if(item.r<10)box.append("精煉至 +10 後可在忽克連附魔。");
  return box;
}
function shadowInfo(x){
  const slots=shadowEnchantSummary(x,"影裝附魔");
  return '<div class="gear-details">'+shadowWearDetail(x)+slots.outerHTML+'</div>';
}
function shadowPanel(c,view,render,preview){
  if(view.preview){preview();view.preview=false}
  view.version=(view.version??0)+1;
  for(const [id,back] of [["gear-front",false],["shadow-flip",true]]){
    const button=Se(id);
    button.setAttribute("aria-pressed",String(Boolean(view.back)===back));
    button.onclick=()=>{
      if(Boolean(view.back)===back)return;
      view.back=back;
      render();
    };
  }
  if(!view.back)return false;
  const labels={head_top:"頭上",head_mid:"頭中",head_low:"頭下",garment:"披肩",acc1:"耳環",acc2:"墜子",weapon:"手套",shield:"神盾",armor:"鎧甲",shoes:"戰靴"};
  const wallet=Pt(),gear=shadowGear(wallet,c),slot=view.slot;
  Se("cp-strip-all").classList.add("hidden");
  for(const [side,slots] of [["left",["head_top","head_mid","armor","garment","acc1"]],["right",["head_low","weapon","shield","shoes","acc2"]]]){
    const box=Se("cp-slots-"+side);box.replaceChildren();
    for(const key of slots){
      const x=gear[key],btn=document.createElement("button");
      const fashion=key.startsWith("head")||key==="garment";
      btn.className="equip-slot"+(key===slot?" sel":"");
      btn.innerHTML='<div class="ico">'+(x?shadowItemIcon(x.id):"◇")+'</div><div><span class="lbl">'+labels[key]+'</span>'+(x?"+"+x.r+" "+shadowBook[x.id].name.slice(2):fashion?"時裝":"未裝備")+'</div>';
      if(fashion)costumeSlot(btn,c,key);
      btn.onclick=()=>{if(fashion)view.returnSlot=slot;view.slot=key;view.page=0;view.query="";view.tab="look";render()};box.append(btn);
    }
  }
  const cur=Se("cp-eq-current"),cmp=Se("cp-eq-cmp"),list=Se("cp-eq-list");
  if(slot.startsWith("head")||slot==="garment"){
    const modal=costumeDialog(view,render,labels);
    costumePanel(c,view,render,preview,modal.cur,modal.cmp,modal.list,labels[slot]).catch(e=>{
      if(view.modal===modal&&view.slot===slot)modal.cmp.textContent=e.message;
    });
    return true;
  }
  const change=item=>{
    const next=Pt();
    try{shadowChange(next,c,slot,item);capsuleSave(next);render()}catch(e){cmp.textContent=e.message}
  };
  const current=document.createElement("div");
  current.className="shadow-current";
  current.innerHTML=gear[slot]?shadowWearDetail(gear[slot]):labels[slot]+" · 尚未穿戴";
  cur.replaceChildren(current);
  function action(el,label,item){
    const btn=document.createElement("button");btn.className="ro-btn";btn.textContent=label;
    btn.onclick=()=>change(item);el.prepend(btn);
  }
  if(gear[slot])action(current,"卸下",null);
  const heading=document.createElement("div");
  heading.className="box-title";heading.textContent="附魔";
  const equipped=shadowEnchantSummary(gear[slot],"已穿戴");
  cmp.replaceChildren(heading,equipped);
  const detail=document.createElement("div");
  detail.className="shadow-candidate";
  let selected=null;
  const stock=shadowStock(wallet,c).filter(x=>shadowBook[x.id].slot===slot);
  Se("cp-eq-list-title").textContent="影子"+labels[slot]+"（"+stock.length+"）";
  list.replaceChildren();
  for(const item of stock){
    const btn=document.createElement("button");btn.className="cand shadow-option";btn.setAttribute("aria-expanded","false");
    btn.innerHTML=shadowItemIcon(item.id)+shadowLabel(item)+(item.uid?" · 專屬":" × "+item.count);
    btn.onclick=()=>{
      selected?.setAttribute("aria-expanded","false");
      detail.remove();
      cmp.replaceChildren(heading,equipped);
      if(selected===btn){selected=null;return}
      selected=btn;
      btn.setAttribute("aria-expanded","true");
      detail.innerHTML=shadowWearDetail(item);
      if(shadowAllowed(c,item.id))action(detail,"穿戴",item);
      else detail.prepend("職業或等級不符　");
      btn.after(detail);
      cmp.append(shadowEnchantSummary(item,"候選裝備"));
      btn.scrollIntoView({block:"nearest"});
    };list.append(btn);
  }
  return true;
}

const shadowFour=[
  [["HP",500,"extra.hp"],["SP（本模式未開放）",100],["HP%",2,"extra.hpRate"],["SP%（本模式未開放）",2],
    ["ATK",15,"extra.atk"],["MATK",15,"extra.matk"],["ATK%",3,"rates.atkRate"],["MATK%",3,"rates.matkRate"],
    ["ASPD",1,"flat.aspdFlat"],["攻速%",5,"flat.aspdRate"],["HIT",15,"flat.hit"],["FLEE",15,"flat.flee"],
    ["DEF",25,"flat.def"],["MDEF",3,"flat.mdef"],["CRI",5,"flat.critical"],["暴擊傷害%",5,"rates.criticalDamage"],
    ["全屬性魔法傷害%",5,"affinity.magicAttackElement.all"],["遠距離物理傷害%",5,"rates.rangedDamage"],["近距離物理傷害%",5,"rates.meleeDamage"],
    ["治癒量%",5,"extra.heal"],["受到治癒量%",5,"extra.receivedHeal"],["變動詠唱減少%",3,"extra.cast"]],
  [["C.RATE",5,"special.crate"],["H.PLUS",10,"special.hplus"],...["POW","CON","WIS","SPL","CRT","STA"].map(k=>[k,5,"traits."+k]),
    ["P.ATK",2,"special.patk"],["S.MATK",2,"special.smatk"],["RES",15,"special.res"],["MRES",15,"special.mres"]]
];
// 聖潔石 102629、光芒石 104596、影子四轉與上位職業屬性咒語 105605。
// Solo: choose the maximum roll. Only the two stones grant a third line.
const shadowStoneThird=[
  ["對一般魔物魔法傷害%",10,"affinity.magicDamageClass.normal"],
  ["對首領魔物魔法傷害%",10,"affinity.magicDamageClass.boss"],
  ["對一般魔物物理傷害%",10,"affinity.damageClass.normal"],
  ["對首領魔物物理傷害%",10,"affinity.damageClass.boss"],
  ...shadowFour[1].slice(2,10).map(([k,,path])=>[k,5,path])
];
export function shadowOptions(item,index){
  const o=shadowBook[item.id],r=item.r;
  const stone=o?.ball==="clear"||o?.ball==="dawn";
  if(!o||![0,1,2].includes(index)||index===2&&!stone)return [];
  const master=o.ball==="master";
  // 101177、101260、101264、101308、101311、101564 共用兩欄滿值。
  const standard=o.group==="universal"||[24661,24665,24763,24679,24675].includes(o.base)||[24339,24340,24386,24733].includes(Number(item.id));
  if(stone||master||o.group==="job4"||standard){
    const options=(index===2?shadowStoneThird:shadowFour[index]).map(([label,value,path])=>{
      const n=index===1&&!standard?5:value;
      return {label:label+" +"+n,cost:(index+1)*5,paths:path?[path]:[],n};
    });
    if(!master)return options;
    // Keep the distinct master recipe alongside the class spell.
    const old=(index?["POW","STA","WIS","SPL","CON","CRT"]:["STR","AGI","VIT","INT","DEX","LUK"]).map(k=>({
      label:k+" +"+(index?3:5),n:index?3:5,cost:index?5:1,paths:[index?"traits."+k:"stats."+k.toLowerCase()]}));
    return [...old,...options];
  }
  if(o.group!=="job3")return [];
  if(!index){
    const basic=false,n=3;
    return (basic?["STR","AGI","VIT","INT","DEX","LUK"]:["POW","STA","WIS","SPL","CON","CRT"]).map(k=>({
      label:k+" +"+n,n,cost:index?5:1,paths:[basic?"stats."+k.toLowerCase():"traits."+k]}));
  }
  return [
    ["攻速靈魂 · 攻速%","flat.aspdRate"],["變詠靈魂 · 變動詠唱減少%","extra.cast"],["致命靈魂 · CRI","flat.critical"],
    ["專家靈魂 · 技能後延遲減少%","extra.delay"],["強健靈魂 · HP%","extra.hpRate"]
  ].map(([label,path],i)=>({label:label+" 每 +"+(i===4?3:2)+" 提升 1",cost:3,n:Math.floor(r/(i===4?3:2)),paths:[path]}))
    .concat(Object.entries(shadowBook[o.base].souls).map(([label,keys])=>({label:label+" 傷害 +2%，每 +2 再加 1%",cost:5,n:2+Math.floor(r/2),paths:keys.map(k=>"extra.skills."+k)})));
}
export function shadowEnchant(w,c,item,index,label){
  const current=shadowStock(w,c).find(x=>x.id===item.id&&x.r===item.r&&x.uid===item.uid);
  if(!current||JSON.stringify(current.lines)!==JSON.stringify(item.lines)||!shadowOptions(item,index).length)throw Error("請重新選擇裝備");
  if(current.r!==10)throw Error("影子裝備需精煉至 +10 才能附魔");
  const lines=[...(current.lines??[null,null])];
  if(label===null){
    if(!lines[index])throw Error("該槽未附魔");
  }else{
    if(lines[index]||Array.from({length:index},(_,i)=>!lines[i]).some(Boolean))throw Error("請依序附魔或先清除該槽");
    const choice=shadowOptions(item,index).find(x=>x.label===label);
    if(!choice?.paths.length)throw Error("無效的附魔");
    const n=w.raidMaterials?.[1001253];
    if(!Number.isSafeInteger(n)||n<choice.cost)throw Error("能源石不足");
    w.raidMaterials[1001253]-=choice.cost;
  }
  lines[index]=label;
  const items=(w.capsuleState??={}).shadowItems??={};
  if(!current.uid){
    shadowMove(w,current,-1);
    current.uid=crypto.randomUUID();
    items[current.uid]={uid:current.uid,id:item.id,r:item.r,owner:c.id};
  }
  items[current.uid].lines=lines;
  return current.uid;
}

function shadowInventory(grid,detail,character){
  const stock=shadowStock(Pt(),character);
  grid.replaceChildren();
  detail.textContent=stock.length?"選擇影子裝備查看效果。穿戴請至裝備背面。":"尚無可用的影子裝備。可至影子專屬地圖取得。";
  for(const item of stock){
    const button=document.createElement("button");
    button.type="button";
    button.className="item-cell";
    button.setAttribute("aria-label",shadowLabel(item)+" × "+item.count);
    button.dataset.shadowDetail="";button.shadowDetail=item;
    button.innerHTML=shadowItemIcon(item.id)+'<span class="qty">'+(item.r?"+"+item.r:item.count)+'</span>';
    button.onclick=()=>{
      grid.querySelector(".sel")?.classList.remove("sel");
      button.classList.add("sel");
      detail.innerHTML=shadowInfo(item)+"<p>持有 "+item.count+" 件 · "+(shadowAllowed(character,item.id)?"至裝備背面穿戴":"職業或等級不符")+"</p>";
    };
    grid.append(button);
  }
}

// Negative keys exist only in the inventory view. Old ball keys remain unchanged.
const shadowBallView={"-1":"clear","-2":"dawn","-3":"master"};
export function shadowMaterials(w){
  const view={...w.materials},bag=w.capsuleState?.bag??{};
  for(const [id,count] of Object.entries(w.raidMaterials??{}))
    if(survivorRaidMaterials[id]&&!shadowBook[id]&&count>0)view[id]=count;
  for(const id of Object.keys(capsuleMaterials))if(bag[id]>0)view[id]=bag[id];
  for(const [id,key] of Object.entries(shadowBallView))if(bag[key]>0)view[id]=bag[key];
  return view;
}
function shadowMaterialName(id){
  const key=shadowBallView[id];
  return key?capsuleBalls[key][0]+"號碼球":capsuleMaterials[id]??survivorRaidMaterials[id];
}
function shadowMaterialIcon(id){
  if(+id===980200)return '<img width="24" height="24" alt="" src="'+Ee(22847)+'">';
  if(typeof tabletNotes!=="undefined"&&tabletNotes[id])return '<img alt="" src="assets/shadow/980099.png">';
  if(shadowBallView[id])return capsuleBall(shadowBallView[id]).outerHTML;
  if(capsuleMaterials[id])return capsuleIcon(id).outerHTML;
  const name=survivorRaidMaterials[id];
  return '<img alt="" src="'+(name?"assets/shadow/"+(name.startsWith("增幅設計圖")?102018:id)+".png":Ee(id))+'">';
}
function shadowMaterialDetail(box,id,count){
  const name=shadowMaterialName(id);
  if(!name)return false;
  const info={980200:"極限連戰通關取得。向天津的渡橋使者開啟自動轉屬或縮短全技能獨立延遲。",980099:"深層・黑炎王座通關取得。黑炎防具與黑龍戒指每次附魔消耗 1 個。",23436:"忽克連 → 影子精煉。每把必定 +1，最高 +10。",23926:"忽克連 → 影子精煉。每把直升 +9，限 +8 以下。",1001253:"影子專屬地圖掉落。至忽克連 → 影子附魔，指定詞條。",1001256:"忽克連 → LT 改造。每次消耗 1 顆。"};
  const key=shadowBallView[id];
  const note=key?"MVP 轉蛋機 → 材料與兌換。每顆可換 "+Object.values(shadowBook).filter(o=>o.ball===key).map(o=>o.name).join(" 或 "):info[id]??(typeof tabletNotes!=="undefined"?tabletNotes[id]:null)??(name.startsWith("增幅設計圖")?"忽克連 → 礦山改造，選擇對應武器。":"副本材料");
  box.innerHTML='<div class="box-title">材料詳情</div><div class="eq-item">'+shadowMaterialIcon(id)+'<div class="eq-info"><b>'+name+'</b> × '+count.toLocaleString()+'<p>'+note+'</p></div></div>';
  return true;
}
export function shadowIconId(id){
  const o=shadowBook[id];
  const icons=o.group==="job4"||o.group==="universal"?{armor:24920,shoes:24921,acc1:24918,acc2:24919}:
    o.group==="job3"||o.ball==="master"?{armor:24800,shoes:24801,acc1:24802,acc2:24803,weapon:24792,shield:24793}:
    {armor:24663,shoes:24664,acc1:24661,acc2:24662,weapon:24386,shield:24733};
  return icons[o.slot];
}
function shadowItemIcon(id){
  return '<img width="24" height="24" style="image-rendering:pixelated;vertical-align:middle" alt="" src="assets/shadow/'+shadowIconId(id)+'.png">';
}
