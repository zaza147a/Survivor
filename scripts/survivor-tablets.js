// Account-wide tablet progress. Fragment unlocks are shared by all sets.
function tabletChance(set,state){
 const {level=0,miss=0}=state||{};
 if(level>=15)return null;
 const [p,f]=tabletBook.groups[set.t];
 const lo=p[14]/100,hi=15+(p[0]-8000)*15/7000;
 const base=lo+(hi-lo)*(p[level]-p[14])/(p[0]-p[14]);
 const step=base*f[level]/p[level];
 return {rate:Math.min(100,base+step*miss),step};
}
function tabletCount(set,state){
 return set.keys.filter(key=>state?.lit?.[key]).length;
}
function tabletItem(name){
 const {id,card,sources}=tabletBook.items[name];
 return {bag:card?"cards":"raidMaterials",key:card||id,source:card?"卡冊 · "+card:Object.values(sources).join("、")+" · 基礎 5%"};
}
function tabletChange(wallet,set,op,key,random=Math.random){
 const w={...wallet,capsuleState:{...wallet.capsuleState}};
 const t=w.capsuleState.tablets=structuredClone(w.capsuleState.tablets??{lit:{},sets:{}});
 const s=t.sets[set.id]??={level:0,miss:0};
 function consume(rows){
  for(const [name,n] of rows){
   const {bag,key}=tabletItem(name);
   if(!(w[bag]?.[key]>=n))throw Error(name+" 不足");
   if(w[bag]===wallet[bag])w[bag]={...w[bag]};
   if(!(w[bag][key]-=n))delete w[bag][key];
  }
 }
 let msg="";
 if(op==="light"&&set.keys.includes(key)&&!t.lit[key]){
  consume(tabletBook.frag[key]);t.lit[key]=true;msg="已點亮 "+key;
 }else if(op==="unlock"&&!s.active&&tabletCount(set,t)>=2){
  consume(set.cost);s.active=true;msg="已啟用，裝備後生效";
 }else if(op==="equip"&&s.active){
  t.current=t.current===set.id?null:set.id;msg=t.current?"全帳號已裝備 "+set.name:"已卸下";
 }else if(op==="upgrade"&&s.active&&s.level<15){
  if(!(w.mvpCapsules>=1))throw Error("MVP 轉蛋不足");
  w.mvpCapsules--;
  if(random()*100<tabletChance(set,s).rate){s.level++;s.miss=0;msg="強化成功 +"+s.level}
  else{s.miss++;msg="強化失敗，保留等級，下次機率已提高"}
 }else throw Error("請重新確認石碑狀態");
 return {w,msg};
}
function tabletApply(t,fx){
 const set=tabletBook.sets.find(s=>s.id===t?.current),state=t?.sets?.[set?.id];
 if(!state?.active||!set)return;
 const n=tabletCount(set,t),r=state.level,a=Math.floor(r/3),b=Math.floor(r/5);
 if(n<2)return;
 function add(group,key,value){
  const obj=group.includes(".")?(fx.affinity[group.split(".")[1]]??={}):(fx[group]??={});
  obj[key]=(obj[key]??0)+value;
 }
 const pair=(kind,key,v)=>{add("."+kind,key,v);add(".magic"+kind[0].toUpperCase()+kind.slice(1),key,v)};
 const range=v=>{add("rates","meleeDamage",v);add("rates","rangedDamage",v)};
 const magic=(keys,v)=>keys.split(" ").forEach(k=>add(".magicAttackElement",k,v));
 switch(set.name){
 case "秘密設施組":pair("damageElement","poison",2*a);if(n>=3)add("flat","aspdRate",4);break;
 case "秘密組":add("rates","criticalDamage",3+2*b+(n>=3?8:0));break;
 case "魔力中毒組":add("extra","matk",15+3*a);magic("all",n>=4?5:n>=3?1:0);break;
 case "庭園管理組":
  pair("damageRace","plant",b+(n>=4?2:0));pair("damageRace","insect",b+(n>=4?3:0));
  if(n>=6)add(".resistTargetElement","all",3);break;
 case "溫室管理組":
  pair("damageRace","formless",b+(n>=3?2:0));pair("damageRace","demihuman",b+(n>=3?3:0));
  if(n>=5){add("rates","atkRate",7);add("rates","matkRate",7)}break;
 case "故障原因組":add(".damageSize","large",a);add("rates","rangedDamage",n>=4?7:n>=3?2:0);break;
 case "翅膀組":
  for(const k of ["atk","matk"])add("extra",k,3*a+(n>=5?60:n>=4?15:0));
  add("extra","hpRate",b+(n>=5?4:n>=4?1:0));break;
 case "最強組":pair("damageRace","demihuman",a+(n>=4?2:0));break;
 case "半神組":pair("damageClass","boss",10+(n>=3?15+3*a:0));break;
 case "終極青翅巨鳥組":
  for(const k of ["res","mres"])add("special",k,55+5*a);
  for(const k of ["WIS","STA"])add("traits",k,2*a);break;
 case "融合體組":add("special","smatk",15);add(".resistElement","all",-15+3*a);magic("poison dark",4);break;
 case "聖地清掃":case "天使冰蛞蝓":
  add("extra","hpRate",2+b+(n>=3?5+a:0));
  for(const k of ["CON",set.name==="聖地清掃"?"POW":"SPL"])add("traits",k,3+(n>=3?5+a:0));break;
 case "掠食者":add("special","patk",20);add(".resistElement","all",-15+2*a);range(4*a);break;
 case "集團":range(6+a+(n>=4?4:0));if(n>=4)add("special","patk",20);
  if(n>=6){add("flat","critical",15);add("rates","criticalDamage",35+5*a)}break;
 case "冰凍的角":add("special","smatk",20+4*a);if(n>=5)magic("poison earth wind water",25+3*a);break;
 case "侵蝕":add(".damageClass","boss",20+r);add(".damageClass","normal",5+r);break;
 case "火":add(".magicDamageClass","boss",5+a+(n>=3?15:0));add(".magicDamageClass","normal",5+a);break;
 case "捕食者":magic("fire ghost holy neutral",5);fx.tabletKillHeal=35*r;break;
 }
}

// Index once. Drop rolls are independent for each missing material.
const tabletDrops={},tabletNotes={},tabletSkills=new Map(Object.values(survivorUpperData).map(s=>[s.id,s]));
for(const [name,item] of Object.entries(tabletBook.items)){
 if(!item.id)continue;
 survivorRaidMaterials[item.id]=name;
 tabletNotes[item.id]="符文石碑 · "+tabletItem(name).source;
 for(const mob of Object.keys(item.sources))(tabletDrops[mob]??=[]).push(item.id);
}
function tabletLoot(game,id,rng){
 const list=tabletDrops[id];
 if(!list)return;
 const ext=game.stats?.ext;
 const bonus=Math.min(2,Math.max(0,ext?.runDrop??0)+Math.max(0,ext?.artifactDrop??0));
 const rate=.05*capsuleDropFactor(game.capsuleBuffs)*(1+bonus);
 for(const key of list)if(rng()<rate)(game.raidDrops??=[]).push(key);
}
function tabletHeal(game,hit){
 const amount=game.stats?.ext?.renewalLoadout?.tabletKillHeal;
 if(!amount||hit.final)return;
 const skill=tabletSkills.get(hit.src)??survivorRenewal[hit.src];
 if(skill?.target==="Attack"&&(hit.survivorAttackKind==="magic"||skill.magic))game.healPlayer(amount);
}
// Use the same map roster and final-boss choices as the expedition picker.
function tabletRoutes(){
 const byItem=new Map(),cards=new Set(Object.values(tabletBook.items).map(i=>i.card).filter(Boolean));
 const loot=new Map();
 function index(stage,map){
  const finals=map.raid?map.mvps:sourceMapFinalCandidates(map).map(r=>r.id);
  for(const key of new Set([...map.monsters.map(r=>r.id),...finals])){
   const mob=survivorMonsterMapping[key],cacheKey=mob+":"+(survivorAreas[map.id]?.bioCard||map.id==="shadow_only"?map.id:"");
   if(!loot.has(cacheKey))loot.set(cacheKey,[...(tabletDrops[mob]??[]),...survivorDropPreview(key,map.id).cards.filter(id=>cards.has(id))]);
   for(const item of loot.get(cacheKey)){
    if(!byItem.has(item))byItem.set(item,[]);
    const routes=byItem.get(item);
    if(routes.some(r=>r.map===map))continue;
    routes.push({stage,map,monster:d(Xe[key].name),finalId:map.raid?finals.at(-1):finals.includes(key)?key:null});
   }
  }
 }
 We.forEach((region,stage)=>{
  if(region.season||!region.map||region.storyOnly)return;
  for(const map of survivorReadyMaps(region.id)){
   index(stage,map);
   for(const raid of survivorRaids)if(raid.sourceId===map.id)
    index(stage,{...map,raid,name:raid.name,bosses:[],mvps:raid.bosses});
  }
 });
 return byItem;
}
function tabletOpen(id,depart=K1){
 const routes=tabletRoutes(),currentHero=()=>st(id);
 const {panel,nav,body,el,act,say}=svWindow("符文石碑 · 帳號共用");
 panel.classList.add("tb-panel");
 el(panel,"style",`
 .sv-vault.tb-panel{width:min(1040px,96vw);height:min(800px,93dvh);font-size:15px;line-height:1.55}
 .tb-panel *{box-sizing:border-box}
 .tb-panel nav{display:grid;grid-template-columns:auto 1fr auto auto;background:#eef4ff;border-bottom:1px solid #cadbf6;gap:12px}
 .tb-panel nav input[type=search]{width:100%;background:white}
 .tb-panel select{font:inherit;color:#214886;border:1px solid #b6ceed;border-radius:8px;padding:8px;background:white;min-width:0}
 .tb-panel nav label{display:flex;align-items:center;gap:5px;white-space:nowrap;cursor:pointer}
 .sv-vault.tb-panel nav input[type=checkbox]{width:17px;min-width:17px;flex:none;accent-color:#235caa;margin:0}
 .tb-panel main{display:grid;grid-template-columns:minmax(215px,27%) minmax(0,1fr);min-height:0;flex:1;overflow:hidden;padding:0;scrollbar-gutter:auto}
 .tb-panel aside,.tb-panel section{overflow:auto;min-width:0;min-height:0;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#a9bde1 transparent}
 .tb-panel aside{border-right:1px solid #cedbf0;background:white;padding:6px}
 .tb-panel aside button{display:block;text-align:left;width:100%;border:1px solid transparent;border-bottom-color:#e1eafa;background:white;color:#173c7a;font:inherit;padding:10px 14px;border-radius:8px;cursor:pointer}
 .tb-panel aside button:hover{background:#f0f6ff}
 .tb-panel aside button[aria-pressed=true]{background:#e4efff;border-color:#90b4ea;box-shadow:inset 4px 0 #366bc4}
 .tb-panel section{padding:16px;background:#f1f6fe}
 .tb-panel section article{padding:16px;margin-bottom:12px}
 .tb-panel small{display:block;color:#52698d;font-size:13px;margin-top:3px}
 .tb-panel .tb-line{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap}
 .tb-panel .tb-good{color:#096b50}.tb-panel .tb-short{color:#a63d15}
 .tb-panel .tb-effect{display:grid;grid-template-columns:auto 1fr;align-items:start;gap:10px;padding:10px 0;border-top:1px solid #e0e9f9}
 .tb-panel .tb-effect span,.tb-panel .tb-count,.tb-panel nav b{border-radius:7px;background:#e9f1ff;color:#37568a;white-space:nowrap;padding:3px 9px;font-size:13px;font-weight:bold}
 .tb-panel .tb-effect.tb-good span,.tb-panel .tb-count.tb-good{background:#daf6eb;color:#07634a}
 .tb-panel .tb-count.tb-short{background:#fff0e0;color:#a63d15}
 .tb-panel .tb-title{font-size:21px}
 .tb-panel .tb-progress{display:flex;gap:5px;margin:10px 0 14px}
 .tb-panel .tb-progress i{height:6px;flex:1;background:#dae6f8;border-radius:6px}
 .tb-panel .tb-progress .lit{background:#269979}
 .tb-panel details{border:1px solid #d9e5fa;border-radius:9px;overflow:hidden}
 .tb-panel summary{padding:10px 12px;font-weight:bold;background:#f4f8ff}
 .tb-panel summary span{float:right;font-size:13px}
 .tb-panel .tb-cost{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;padding:11px 10px;border-top:1px solid #e1e8f6}
 .tb-panel .tb-cost small{line-height:1.45}
 .tb-panel .tb-route{grid-column:1/-1;display:flex;gap:8px;align-items:center}
 .tb-panel .tb-route select,.tb-panel .tb-route small{min-width:0;flex:1;overflow-wrap:anywhere}
 .tb-panel .tb-route button{flex:none;padding:5px 13px}
 .tb-panel .tb-action{display:flex;justify-content:center;padding:10px;background:#f6f9ff}
 .tb-panel .tb-action button{width:100%;max-width:360px}
 .tb-panel .tb-switch{display:none}
 .tb-panel .tb-up{background:#fff8e6;border-color:#f4d28d}.tb-panel .tb-up strong{color:#834412}
 .tb-panel .tb-up small{color:#7e562a}
 @media(max-width:700px){
 .sv-vault.tb-panel nav{grid-template-columns:auto minmax(0,1fr);padding:8px 10px;gap:7px;font-size:14px}
 .tb-panel nav b{justify-self:end;max-width:100%;overflow:hidden;text-overflow:ellipsis}
 .tb-panel main{grid-template-columns:100%;grid-template-rows:auto minmax(0,1fr)}.tb-panel aside{display:none}
 .tb-panel .tb-switch{display:block;margin:8px 10px 0;font-weight:bold;border-color:#88a6db}
 .tb-panel section{padding:9px}.tb-panel section article{padding:11px}.tb-panel .tb-cost{padding:9px 7px}
 .tb-panel .tb-title{font-size:18px}.tb-panel .tb-effect{font-size:14px;gap:7px}
 .tb-panel footer{font-size:13px;padding:8px 12px}
 }
 @media(max-height:500px){.sv-vault.tb-panel{overflow:auto}.tb-panel main{min-height:60dvh}}
 `);
 const chapter=el(nav,"select"),q=el(nav,"input"),label=el(nav,"label"),ready=el(label,"input");
 for(const ch of ["全部章節",...new Set(tabletBook.sets.map(s=>s.chapter))])el(chapter,"option",ch);
 chapter.setAttribute("aria-label","章節");q.type="search";q.placeholder="搜尋套組、效果、碎片、材料或魔物";q.setAttribute("aria-label",q.placeholder);
 ready.type="checkbox";label.append(" 只看可操作");
 const current=el(nav,"b"),list=el(body,"aside"),switcher=el(body,"select","","tb-switch"),detail=el(body,"section");
 let selected=Pt().capsuleState?.tablets?.current;
 switcher.setAttribute("aria-label","選擇石碑套組");
 switcher.onchange=()=>{selected=switcher.value;draw(true)};
 const pct=v=>Number(v.toFixed(3))+"%";
 function draw(reset=false){
  const wallet=Pt(),t=wallet.capsuleState?.tablets??{},tickets=wallet.mvpCapsules??0;
  const count=name=>{const {bag,key}=tabletItem(name);return wallet[bag]?.[key]??0};
  const enough=cost=>cost.every(([k,n])=>count(k)>=n);
  current.textContent="裝備中 · "+(tabletBook.sets.find(s=>s.id===t.current)?.name??"無");
  const term=q.value.trim().toLowerCase();
  const rows=tabletBook.sets.filter(s=>{
   if(chapter.selectedIndex&&s.chapter!==chapter.value)return false;
   const st=t.sets?.[s.id],keys=s.keys.filter(k=>!t.lit?.[k]);
   if(ready.checked&&!keys.some(k=>enough(tabletBook.frag[k]))&&!(st?.active?st.level<15&&tickets:tabletCount(s,t)>=2&&enough(s.cost)))return false;
   return !term||[s.name,s.chapter,s.desc,...s.keys,...[...s.cost,...s.keys.flatMap(k=>tabletBook.frag[k])].flatMap(([k])=>[k,tabletItem(k).source])].join(" ").toLowerCase().includes(term);
  });
  const scroll=reset?0:detail.scrollTop,open=[...detail.querySelectorAll("details[open]")].map(x=>x.dataset.key);
  list.replaceChildren();switcher.replaceChildren();switcher.disabled=!rows.length;detail.replaceChildren();
  if(!rows.length){el(detail,"p","沒有符合的套組，請調整篩選條件。");return}
  const set=rows.find(s=>s.id===selected)??rows[0];selected=set.id;
  for(const s of rows){
   const st=t.sets?.[s.id],btn=act(list,"",()=>{selected=s.id;draw(true)},"");
   btn.setAttribute("aria-pressed",String(s===set));
   el(btn,"b",(t.current===s.id?"◆ ":"")+s.name+" +"+(st?.level??0));
   el(btn,"small",s.chapter+" · "+tabletCount(s,t)+"/"+s.keys.length+" 碎片"+(st?.active?" · 已啟用":""));
   const option=el(switcher,"option",s.chapter+" · "+s.name+" +"+(st?.level??0)+"　"+tabletCount(s,t)+"/"+s.keys.length+" 片");
   option.value=s.id;option.selected=s===set;
  }
  const chosen=list.querySelector('[aria-pressed=true]');
  if(chosen)chosen.scrollIntoView({block:"nearest",inline:"nearest"});
  function run(op,key){
   const {w,msg}=tabletChange(Pt(),set,op,key);
   capsuleSave(w);draw();say(msg);tc(id);
  }
  function cost(parent,rows){
   for(const [name,n] of rows){
    const line=el(parent,"div","","tb-cost"),have=count(name);
    const info=el(line,"div");el(info,"b",name);el(info,"small",tabletItem(name).source);
    el(line,"strong",have.toLocaleString("en-US")+" / "+n.toLocaleString("en-US"),"tb-count "+(have>=n?"tb-good":"tb-short"));
    if(have>=n)continue;
    const choices=routes.get(tabletItem(name).key);
    if(!choices?.length)continue;
    const field=el(line,"div","","tb-route");
    const label=r=>r.map.name+" · "+r.monster;
    let pick;
    if(choices.length>1){
     pick=el(field,"select");pick.setAttribute("aria-label",name+"掉落地圖");
     for(const r of choices)el(pick,"option",label(r));
    }else el(field,"small",label(choices[0]));
    const go=act(field,"出發",()=>{
     const {stage,map,finalId}=choices[pick?.selectedIndex??0],hero=currentHero();
     if(!hero||!Ym(hero,stage).unlocked||!Ym(hero,stage).storyOk)throw Error("地圖尚未開放");
     panel.close();
     survivorDeparturePool={stage:We[stage].id,maps:[map],finalId};
     depart(hero,We[stage].id);
    },"ro-btn primary");
    go.setAttribute("aria-label",name+" · 出發");
   }
  }
  const st=t.sets?.[set.id],n=tabletCount(set,t),head=el(detail,"article"),line=el(head,"div","","tb-line");
  el(line,"b",set.name+" +"+(st?.level??0),"tb-title");
  if(st?.active)act(line,t.current===set.id?"卸下":"裝備",()=>run("equip"),"ro-btn primary");
  el(head,"small","已點亮 "+n+" / "+set.keys.length+" · 至少兩片可啟用 · 全帳號限裝一組");
  const progress=el(head,"div","","tb-progress");
  set.keys.forEach((k,i)=>el(progress,"i","",i<n?"lit":""));
  for(const m of set.desc.matchAll(/\[(\d+)\]([^\[]+)/g)){
   const effect=el(head,"div","","tb-effect"+(n>=+m[1]?" tb-good":""));
   el(effect,"span",m[1]+" 片");el(effect,"div",m[2].trim());
  }
  if(set.desc.includes("SP"))el(head,"small","單人版未開放 SP，相關效果不生效。","tb-short");
  if(st?.active){
   const chance=tabletChance(set,st);
   if(chance){
    const up=el(detail,"article","","tb-up"),row=el(up,"div","","tb-line");
    el(row,"strong","升至 +"+(st.level+1)+" · "+pct(chance.rate));
    act(row,"強化 · MVP 轉蛋 × 1",()=>run("upgrade"),"ro-btn primary").disabled=tickets<1;
    el(up,"small","持有 "+tickets+" 顆 · 已失敗 "+st.miss+" 次 · 每次失敗 +"+pct(chance.step)+"，不降級");
   }else el(head,"b","已達最高強化 +15");
  }
  const pieces=el(detail,"article");el(pieces,"b","點亮碎片 · 共用進度");
  for(const k of set.keys){
   const rows=tabletBook.frag[k],lit=t.lit?.[k],d=el(pieces,"details");d.dataset.key=k;
   const match=term&&[k,...rows.flatMap(([x])=>[x,tabletItem(x).source])].join(" ").toLowerCase().includes(term);
   d.open=!!(match||(!reset&&open.includes(k)));
   const title=el(d,"summary",k,lit?"tb-good":"");
   el(title,"span",lit?"已點亮":enough(rows)?"可點亮":rows.filter(([x,num])=>count(x)>=num).length+"/"+rows.length+" 項備齊");
   cost(d,rows);
   if(!lit)act(el(d,"div","","tb-action"),"消耗上列材料並點亮",()=>run("light",k)).disabled=!enough(rows);
  }
  if(!st?.active){
   const card=el(detail,"article");el(card,"b","啟用套組 · 持有 / 需求");cost(card,set.cost);
   act(el(card,"div","","tb-action"),n<2?"請先點亮兩片":"消耗上列材料並啟用",()=>run("unlock"),"ro-btn primary").disabled=n<2||!enough(set.cost);
  }
  detail.scrollTop=scroll;
 }
 chapter.onchange=q.oninput=ready.onchange=()=>draw(true);
 draw(true);say("點開碎片查看材料與來源。已開放卡片從卡冊扣除。");
}
