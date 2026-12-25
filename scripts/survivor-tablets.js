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
function tabletOpen(id){
 const {panel,nav,body,el,act,say}=svWindow("符文石碑 · 帳號共用");
 panel.classList.add("tb-panel");
 el(panel,"style",`
 .sv-vault.tb-panel{width:min(1000px,96vw);height:min(790px,92dvh)}
 .tb-panel nav{background:#edf4ff}.tb-panel nav input[type=search]{flex:1 1 200px;width:auto}
 .tb-panel select{font:inherit;color:#214886;border:1px solid #b6ceed;border-radius:8px;padding:7px}
 .tb-panel nav label{white-space:nowrap}.tb-panel nav input[type=checkbox]{width:auto}
 .tb-panel main{display:grid;grid-template-columns:minmax(220px,30%) 1fr;min-height:0;flex:1;overflow:hidden;padding:0;gap:0}
 .tb-panel aside,.tb-panel section{overflow:auto;padding:12px;min-width:0;overscroll-behavior:contain}
 .tb-panel aside{border-right:1px solid #cedbf0;background:white}
 .tb-panel aside button{display:block;text-align:left;width:100%;border:1px solid transparent;border-bottom-color:#dde7f6;background:white;color:#173c7a;font:inherit;padding:10px;border-radius:8px;cursor:pointer}
 .tb-panel aside button[aria-pressed=true]{background:#e4efff;border-color:#90b4ea;box-shadow:inset 4px 0 #366bc4}
 .tb-panel small{display:block;color:#526e97;font-size:13px}
 .tb-panel .tb-line{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0}
 .tb-panel .tb-good{color:#097350}.tb-panel .tb-short{color:#aa4117}
 .tb-panel .tb-effect{border-left:3px solid #95b0da;padding:5px 10px;margin:7px 0;background:#f0f5ff}
 .tb-panel .tb-effect.tb-good{border-color:#2ba079;background:#edfaf5}
 .tb-panel .tb-title{font-weight:bold;font-size:19px}.tb-panel summary{padding:7px 0;font-weight:bold}
 @media(max-width:650px){.tb-panel main{grid-template-columns:100%;grid-template-rows:auto 1fr}.tb-panel aside{display:flex;gap:6px;padding:6px;overflow-x:auto}.tb-panel aside button{flex:0 0 auto;width:auto;padding:6px 10px}.tb-panel section{padding:8px}.sv-vault.tb-panel nav{padding:6px 10px}.tb-panel nav input[type=search]{flex-basis:140px}}
 `);
 const chapter=el(nav,"select"),q=el(nav,"input"),label=el(nav,"label"),ready=el(label,"input");
 for(const ch of ["全部章節",...new Set(tabletBook.sets.map(s=>s.chapter))])el(chapter,"option",ch);
 chapter.setAttribute("aria-label","章節");q.type="search";q.placeholder="搜尋套組、效果、碎片、材料或魔物";q.setAttribute("aria-label",q.placeholder);
 ready.type="checkbox";label.append(" 只看可操作");
 const current=el(nav,"b"),list=el(body,"aside"),detail=el(body,"section");
 let selected=Pt().capsuleState?.tablets?.current;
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
  list.replaceChildren();detail.replaceChildren();
  if(!rows.length){el(detail,"p","沒有符合的套組，請調整篩選條件。");return}
  const set=rows.find(s=>s.id===selected)??rows[0];selected=set.id;
  for(const s of rows){
   const st=t.sets?.[s.id],btn=act(list,"",()=>{selected=s.id;draw(true)},"");
   btn.setAttribute("aria-pressed",String(s===set));
   el(btn,"b",(t.current===s.id?"◆ ":"")+s.name+" +"+(st?.level??0));
   el(btn,"small",s.chapter+" · "+tabletCount(s,t)+"/"+s.keys.length+" 碎片"+(st?.active?" · 已啟用":""));
   if(s===set&&reset)btn.scrollIntoView({block:"nearest",inline:"nearest"});
  }
  function run(op,key){
   const {w,msg}=tabletChange(Pt(),set,op,key);
   capsuleSave(w);draw();say(msg);tc(id);
  }
  function cost(parent,rows){
   for(const [name,n] of rows){
    const line=el(parent,"div","","tb-line"),have=count(name);
    const info=el(line,"div");el(info,"b",name);el(info,"small",tabletItem(name).source);
    el(line,"strong",have+" / "+n,have>=n?"tb-good":"tb-short");
   }
  }
  const st=t.sets?.[set.id],n=tabletCount(set,t),head=el(detail,"article"),line=el(head,"div","","tb-line");
  el(line,"b",set.name+" +"+(st?.level??0),"tb-title");
  if(st?.active)act(line,t.current===set.id?"卸下":"裝備",()=>run("equip"),"ro-btn primary");
  el(head,"small","已點亮 "+n+" / "+set.keys.length+" · 至少兩片可啟用 · 全帳號限裝一組");
  for(const m of set.desc.matchAll(/\[(\d+)\]([^\[]+)/g))el(head,"div",m[1]+" 片 · "+m[2].trim(),"tb-effect"+(n>=+m[1]?" tb-good":""));
  if(set.desc.includes("SP"))el(head,"small","單人版未開放 SP，相關效果不生效。","tb-short");
  if(st?.active){
   const chance=tabletChance(set,st);
   if(chance){
    const row=el(head,"div","","tb-line");
    el(row,"strong","升至 +"+(st.level+1)+" · "+pct(chance.rate));
    act(row,"強化 · MVP 轉蛋 × 1",()=>run("upgrade"),"ro-btn primary").disabled=tickets<1;
    el(head,"small","持有 "+tickets+" 顆 · 已失敗 "+st.miss+" 次 · 每次失敗 +"+pct(chance.step)+"，不降級");
   }else el(head,"b","已達最高強化 +15");
  }
  const pieces=el(detail,"article");el(pieces,"b","點亮碎片 · 共用進度");
  for(const k of set.keys){
   const rows=tabletBook.frag[k],lit=t.lit?.[k],d=el(pieces,"details");d.dataset.key=k;
   const match=term&&[k,...rows.flatMap(([x])=>[x,tabletItem(x).source])].join(" ").toLowerCase().includes(term);
   d.open=!!(match||(!reset&&open.includes(k)));
   el(d,"summary",k+" · "+(lit?"已點亮":enough(rows)?"可點亮":rows.filter(([x,num])=>count(x)>=num).length+"/"+rows.length+" 項備齊"),lit?"tb-good":"");
   cost(d,rows);
   if(!lit)act(d,"消耗上列材料並點亮",()=>run("light",k)).disabled=!enough(rows);
  }
  if(!st?.active){
   const card=el(detail,"article");el(card,"b","啟用套組 · 持有 / 需求");cost(card,set.cost);
   act(card,n<2?"請先點亮兩片":"消耗上列材料並啟用",()=>run("unlock"),"ro-btn primary").disabled=n<2||!enough(set.cost);
  }
  detail.scrollTop=scroll;
 }
 chapter.onchange=q.oninput=ready.onchange=()=>draw(true);
 draw(true);say("點開碎片查看材料與來源。已開放卡片從卡冊扣除。");
}
