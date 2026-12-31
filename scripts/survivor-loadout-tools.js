// These are read-only descriptions of a saved set, never inputs to combat.
// Use the town panel at save time. Replaying its stats later against the live
// wallet would mix in different shadow equipment, stones, pets and levels.
function svCaptureBuild(c){
 const stats=K5(c),ctx=stats.ext?.renewalLoadout;
 const values={};
 const add=(label,n)=>{
  if(Number.isFinite(n))values[label]=Math.round(n*100)/100;
  else if(typeof n==="string"&&n)values[label]=n;
 };
 add("Base Lv.",c.level);add("Job Lv.",c.jobLevel);
 for(const key of ["str","agi","vit","int","dex","luk"])add(key.toUpperCase(),stats[key]);
 for(const key of ["POW","STA","WIS","SPL","CON","CRT"])add(key,ctx?.traitValues?.[key]);
 for(const [name,n] of survivorStatusRows(stats))add(name,n);
 function ranks(custom){
  const load=yg(c,undefined,custom);
  return {attacks:{...load.survivorAttackRanks},supports:{...load.survivorSupportRanks}};
 }
 return {values,normal:ranks(false),custom:ranks(true)};
}
function svSkillName(id){
 return id==="basic"?"普攻":we[id]?.name||survivorRenewal[id]?.name||id;
}
function svIsAid(id){
 return id!=="basic"&&!!we[id]&&(survivorAutomaticSupport(id)||survivorEntrySupports.has(id));
}
// Skill casts share one map. Replace only the chosen side, including explicit
// clears. The on/off switch controls both kinds of cards and has its own choice.
function svCopyAreas(profiles,from,fields,isAid=svIsAid){
 if(!["normal","custom"].includes(from))throw Error("請選擇來源區域");
 const menu=["attack","support","cards","chest","auto"];
 if(!fields.length||fields.some(k=>!menu.includes(k)))throw Error("請勾選要複製的項目");
 const out=structuredClone(profiles),src=out[from],dst=out[from==="normal"?"custom":"normal"];
 const use=k=>fields.includes(k);
 const copy=(a,b,keys)=>{for(const key of keys)b[key]=structuredClone(a[key])};
 if(use("cards"))copy(src,dst,["priorities","aspectPriorities","skillRules"]);
 if(use("chest"))copy(src,dst,["chestPriorities","chestRules"]);
 if(use("auto"))dst.autoCards=src.autoCards;
 if(use("attack")||use("support")){
  const a=src.skills,b=dst.skills;
  if(!a||!b)throw Error("缺少角色技能資料，請重新選取角色。");
  if(use("attack"))copy(a,b,["attackDisabled"]);
  if(use("support"))copy(a,b,["supportDisabled","supportPriorities","climaxLevel","ancillaEnabled"]);
  const chosen=id=>use(isAid(id)?"support":"attack");
  const part=(map,wanted)=>Object.entries(map).filter(([id])=>chosen(id)===wanted);
  b.castRules=structuredClone(Object.fromEntries([...part(b.castRules,false),...part(a.castRules,true)]));
 }
 return out;
}
function svCheckBuild(c,custom){
 const load=yg(c,undefined,custom),weapon=load.weapon?.wtype,shield=load.shield;
 const known=survivorKnownRanks(c,id=>survivorAttackCard(id)||svIsAid(id));
 const profiles=survivorUi.cardProfiles(c,svCardClassId(c)),profile=profiles[custom?"custom":"normal"];
 const disabled=new Set([...profile.skills.attackDisabled,...profile.skills.supportDisabled]);
 if(!profile.skills.ancillaEnabled)disabled.add("ro_ab_ancilla");
 const active={...load.survivorAttackRanks,...load.survivorSupportRanks};
 const issues=[],add=(topic,text)=>issues.push([topic,text]);
 const wrong=new Set();
 const main=survivorMainHandId(c);
 for(const id of Object.keys(known)){
  if(disabled.has(id)||active[id]||survivorSkillGearFits(we[id],weapon,shield,main))continue;
  wrong.add(id);
  add("裝備",svSkillName(id)+(we[id].needsShield&&!shield?"需要盾牌。":"與目前武器不符。"));
 }
 const ranks=survivorConfiguredSupportRanks(c,weapon,shield);
 const ids=[...new Set([...profile.skills.supportPriorities,...Object.keys(ranks)])];
 const selected=Object.fromEntries(ids.filter(id=>ranks[id]&&!disabled.has(id)).map(id=>[id,ranks[id]]));
 const {blocked}=survivorResolveSongs(selected);
 for(const [id,other] of Object.entries(blocked))
  add("增益互斥",svSkillName(other)+" 順位較前，"+svSkillName(id)+" 不會生效。");
 for(const id of new Set([...Object.keys(profile.skills.castRules),...Object.keys(profile.skillRules).filter(id=>profile.skillRules[id]?.star&&!profile.skillRules[id]?.banned)])){
  if(!survivorRenewal[id]||active[id]||wrong.has(id)||blocked[id])continue;
  add("技能",svSkillName(id)+" 已設定施放或星標，但"+(disabled.has(id)?"未攜帶。":"本次配置無法使用。"));
 }
 if(!Object.keys(load.survivorAttackRanks??{}).length&&Object.keys(known).some(survivorAttackCard))
  add("攻擊","沒有可攜帶的主動攻擊技能。若使用普攻流可略過。");
 if(profile.autoCards&&Object.keys(Rs).length&&Object.keys(Rs).every(id=>profile.chestRules[id]?.banned))
  add("寶箱","所有寶箱物品都已放逐。");
 if(!custom)return issues;
 const raw=Pt().customRunes?.[c.id];
 if(!raw)return issues;
 const plan=runeJobPlan(raw,c);
 if(!runeSlots.some(k=>plan[k]))return issues;
 if(!c.newPayonEnabled||c.level<285){
  add("符文","需開啟自創且達 Base Lv.285 才會生效。");return issues;
 }
 const original=runePlanOwner(raw,c)===runeJobKey(c)?raw:raw.byJob?.[runeJobKey(c)];
 if(runeSlots.some(key=>original?.[key]?.pair&&original[key].pair.length>plan.holes[key]))
  add("符文","目前孔數少於原設定，超出的輔助不會生效。");
 // Match runeBuild's automatic Abyss Square exception without creating a game.
 const abyss=load.survivorPassiveRanks?.ro_abc_from_the_abyss||active.ro_abc_from_the_abyss;
 const view={loadout:load,stats:{ext:{upper:{abyss}}}};
 const first=runeRow(c,plan.one);
 for(const [key,slot] of [["one","攻擊一"],["two","攻擊二"]]){
  const entry=plan[key];if(!entry)continue;
  const row=runeRow(c,entry);
  if(!row){add(slot,"核心與職業或輔助組合不符。");continue}
  if(key==="two"&&runeOverlap(first,row)){add(slot,"兩顆核心的觸發技能重疊，第二顆不會生效。");continue}
  const state=runeBuild(view,c,entry,"customDummy");
  if(!state){add(slot,row.skill+" 核心未生效，請檢查學習等級、攜帶與裝備。");continue}
  if(entry.pair.includes("觸")&&(!state.links.length||state.links.length!==runeTriggerIds(entry).length))
   add(slot,row.skill+" 的輪放技能未設定或已不可用。");
 }
 if(plan.defense&&!runeDefenseValid(plan.defense))add("防禦符文","核心或輔助組合無效。");
 if(plan.aura)try{runeAuraConfig(plan.aura)}catch(e){add("光環",e.message)}
 return issues;
}
function svDiffGear(g,back,showRefine){
 if(!g)return "未裝備";
 const title=(showRefine&&g.refine?"+"+g.refine+" ":"")+(showRefine&&g.grade?"["+g.grade+"] ":"")+(back?shadowBook[g.id]?.name??g.id:kt(g.id));
 if(back)return [title,...(g.lines??[])].filter(Boolean).join("\n");
 const item={itemId:g.id,smithAffixes:g.smithAffixes,enchantments:g.enchants};
 const names=(list,fn)=>list?.map((id,i)=>id?fn(item,i)?.name??String(id):"空槽").join("、");
 return [title,g.cards?.map(id=>id?jt(id):"空槽").join("、"),names(g.smithAffixes,smithAffixEntry),names(g.enchants,enchantEntry)].filter(Boolean).join("\n");
}
function svDiffCards(group,a,b,add){
 const aspects={dmg:"傷害",count:"數量",targets:"目標數",area:"範圍",reach:"距離",cd:"攻速或共通延遲",cast:"詠唱",duration:"持續時間",speed:"速度"};
 const order=ids=>ids?.map(id=>aspects[id]||id).join(" → ")||"預設";
 add(group,"自動選卡與寶箱",a.autoCards?"開啟":"關閉",b.autoCards?"開啟":"關閉");
 add(group,"強化順位",order(a.aspectPriorities),order(b.aspectPriorities));
 for(const [title,key,priority] of [["技能卡","skillRules","priorities"],["寶箱","chestRules","chestPriorities"]]){
  function line(p,id){
   const n=p[priority]?.indexOf(id),r=p[key]?.[id];
   const caps=Object.entries(r?.aspectCaps??{}).sort().map(([k,v])=>(aspects[k]||k)+(v?"上限 "+v:"放逐"));
   return [n>=0?"順位 "+(n+1):"",r?.banned?"放逐":r?.star?"星標":"",r?.cap?"上限 "+r.cap:"",
    r?.aspects?.length?order(r.aspects):"",...caps].filter(Boolean).join(" · ")||"預設";
  }
  const rows=p=>[...(p[priority]??[]),...Object.keys(p[key]??{})];
  for(const id of new Set([...rows(a),...rows(b)])){
   const left=line(a,id),right=line(b,id);
   if(left===right)continue;
   const name=key==="skillRules"?svSkillName(id):Rs[id]?d(Rs[id].name):id;
   add(group,title+" · "+name,left,right);
  }
 }
}
function svDiffSkills(a,b,add){
 const list=ids=>ids?.map(svSkillName).join(" → ")||"預設";
 const number=n=>n||"自動";
 for(const [area,label] of [["normal","普通"],["custom","自創"]]){
  const group=label+"技能";
  const pa=a.cardProfiles?.[area],pb=b.cardProfiles?.[area];
  const left=pa?.skills,right=pb?.skills;
  const x=a.build?.[area],y=b.build?.[area];
  if(x&&y){
   for(const [kind,title] of [["attacks","攻擊"],["supports","輔助"]]){
    for(const id of new Set([...Object.keys(x[kind]),...Object.keys(y[kind])])){
     const rank=r=>r[kind][id]?"Lv."+r[kind][id]:"未攜帶";
     add(group,title+" · "+svSkillName(id),rank(x),rank(y));
    }
   }
  }
  if(pa&&pb)svDiffCards(label+"選卡與寶箱",pa,pb,add);
  if(!left||!right)continue;
  for(const [field,title] of [["attackDisabled","停用攻擊"],["supportDisabled","停用輔助"],["supportPriorities","輔助順位"]])
   add(group,title,list(left[field]),list(right[field]));
  add(group,"魔力巔峰",left.climaxLevel||"最高",right.climaxLevel||"最高");
  add(group,"安希拉",left.ancillaEnabled?"啟用":"停用",right.ancillaEnabled?"啟用":"停用");
  for(const id of new Set([...Object.keys(left.castRules),...Object.keys(right.castRules)])){
   const show=rule=>rule?"優先 "+number(rule.priority)+" · 間隔 "+(rule.interval?rule.interval+" 秒":"自動"):"自動";
   add(group,svSkillName(id)+" 施放",show(left.castRules[id]),show(right.castRules[id]));
  }
 }
}
function svBuildDiff(a,b){
 const groups=new Map();
 const add=(group,label,left,right)=>{
  if(left===right)return;
  if(!groups.has(group))groups.set(group,[]);
  groups.get(group).push({label,left:left??"—",right:right??"—"});
 };
 add("角色","職業",a.label||a.job,b.label||b.job);
 if(a.build?.values&&b.build?.values){
  const x=a.build.values,y=b.build.values;
  for(const key of new Set([...Object.keys(x),...Object.keys(y)]))add("能力值",key,x[key],y[key]);
 }
 for(const [kind,title,slots] of [
  ["gear","裝備",{head_top:"頭上",head_mid:"頭中",head_low:"頭下",armor:"鎧甲",garment:"披肩",shoes:"鞋子",weapon:"武器",shield:"副手",acc1:"飾品一",acc2:"飾品二"}],
  ["shadow","影子裝備",{weapon:"手套",shield:"神盾",armor:"鎧甲",shoes:"戰靴",acc1:"耳環",acc2:"墜子"}]
 ]){
  for(const [key,slot] of Object.entries(slots)){
   const x=a[kind]?.[key],y=b[kind]?.[key];
   if(!x&&!y)continue;
   const showRefine=!x||!y||x.refine!=null&&y.refine!=null;
   const l=svDiffGear(x,kind==="shadow",showRefine),r=svDiffGear(y,kind==="shadow",showRefine);
   if(l===r&&x?.uid!==y?.uid)add(title,slot,l,r+"（另一件）");
   else add(title,slot,l,r);
  }
 }
 const stones=survivorExportStones(a.stones),other=survivorExportStones(b.stones);
 stones.forEach(({slot,name},i)=>add("時裝附魔石",slot,name||"未裝備",other[i]?.name||"未裝備"));
 svDiffSkills(a,b,add);
 if(a.runes&&b.runes){
  const second=survivorRuneRows(b.runes);
  const show=x=>[x.name,x.details].filter(s=>s&&s!=="—").join("\n");
  survivorRuneRows(a.runes).forEach((x,i)=>add("符文與光環",x.slot,show(x),show(second[i])));
 }
 return groups;
}

function svToolsWindow(title){
 const ui=svWindow(title),{panel,el}=ui;
 panel.classList.add("sv-tools");
 el(panel,"style",`
 .sv-tools{margin:auto}
 .sv-tools nav:empty{display:none}
 .sv-tools nav select{color:#163c82;background:white;box-sizing:border-box;border:1px solid #9bb4dd;border-radius:7px;font:inherit;min-width:0;max-width:100%;height:39px;padding:0 5px}
 .sv-tools nav :is(label,select){flex:1;min-width:0}
 .sv-tools nav label{display:grid;gap:2px}
 .sv-tools main{overscroll-behavior:contain;padding-top:10px}
 .sv-tools main h3{font-size:16px;margin:0 0 8px;color:#174780}
 .sv-tools main article{padding:10px}
 .sv-tools .sv-pair{display:grid;grid-template-columns:minmax(82px,1fr) repeat(2,minmax(0,1.65fr));gap:6px;padding:8px 0;font-size:14px;border-top:1px solid #dce5f4;white-space:pre-line}
 .sv-tools .sv-pair>span{padding:2px 5px;background:#f1f5fb;border-radius:5px}
 .sv-tools .sv-pair>span:last-child{background:#e8f6f4;color:#11585a}
 .sv-tools .sv-pair small{font-size:12px;color:#3b6581}
 .sv-tools .sv-pair:first-of-type{border:0}
 .sv-tools .sv-pair strong{font-weight:600}
 .sv-tools .sv-warning{background:#fff6df;color:#82410f;border-color:#eac783}
 .sv-tools nav strong{color:#204f91}
 .sv-tools nav strong[data-custom=true]{color:#624098}
 .sv-tools .sv-choice{display:flex;align-items:center;gap:10px;padding:8px 4px;cursor:pointer;border-bottom:1px solid #e1e9f5;line-height:1.45;min-height:40px}
 .sv-tools .sv-choice input[type=checkbox]{width:20px;min-width:20px;height:20px;flex:none;accent-color:#245eaa}
 .sv-tools .sv-choice:has(input:checked){background:#ebf5ff}
 .sv-tools footer{justify-content:space-between;overflow-wrap:anywhere}
 .sv-tools footer span{flex:1;min-width:120px}
 .sv-tools footer button{min-height:40px}
 .sv-tools .sv-direction{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:18px}
 @media(max-width:540px){
  .sv-tools .sv-pair{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
  .sv-tools .sv-pair strong{grid-column:1/-1}
  .sv-tools main{padding:6px 8px}
  .sv-tools footer,.sv-tools nav{padding:8px 10px}
  .sv-tools header strong{font-size:16px}
 }
 @media(max-height:520px){
  .sv-tools[open]{overflow:auto;display:block}
  .sv-tools main{overflow:visible}
 }`);
 return ui;
}
function svCompareSets(c,index){
 const w=Pt(),sets=w.capsuleState?.gearSets?.[c.id]??[];
 if(!sets[index])throw Error("套組已變動，請重新開啟。");
 // Save to a private in-memory list only. In particular, do not call svApplySet,
 // which transfers sockets and may require stock the player no longer has.
 const scratch={...w,capsuleState:{...w.capsuleState,gearSets:{}}};
 svSaveSet(scratch,c,"目前配置",0);
 const list=[scratch.capsuleState.gearSets[c.id][0],...sets];
 const {panel,nav,body,el,say}=svToolsWindow("比較套組");
 panel.style.width="min(920px,96vw)";
 function picker(label,i){
  const node=el(nav,"label",label),select=el(node,"select");
  select.setAttribute("aria-label",label);
  list.forEach((p,n)=>select.add(new Option((n?n+" · ":"")+p.name,n)));
  select.selectedIndex=i;select.onchange=render;
  return select;
 }
 const l=picker("基準",0),r=picker("比較對象",index+1);
 function render(){
  const a=list[l.selectedIndex],b=list[r.selectedIndex];
  body.replaceChildren();
  if(a===b){say("請選擇兩份不同的配置。");return}
  const missing=[];
  if(!a.build||!b.build)missing.push("能力值及實際攜帶技能");
  if([a,b].some(p=>[...Object.values(p.gear??{}),...Object.values(p.shadow??{})].some(g=>g&&g.refine==null)))missing.push("精煉與階級");
  if(!a.cardProfiles||!b.cardProfiles)missing.push("選卡與寶箱");
  if(!a.cardProfiles?.normal?.skills||!b.cardProfiles?.normal?.skills)missing.push("技能設定");
  if(!a.runes||!b.runes)missing.push("符文與光環");
  if(missing.length)el(body,"article","舊套組未記錄"+missing.join("、")+"。載入後重新儲存即可補上。","sv-warning");
  const groups=svBuildDiff(a,b);
  let count=0;
  for(const [name,rows] of groups){
   const card=el(body,"article");el(card,"h3",name+" · "+rows.length);
   for(const {label,left,right} of rows){
    const row=el(card,"div","","sv-pair");el(row,"strong",label);
    el(row,"span",left);
    const after=el(row,"span",right);
    if(Number.isFinite(left)&&Number.isFinite(right)){
     const delta=Math.round((right-left)*100)/100;
     el(after,"small","差額 "+(delta>0?"+":"")+delta);
    }
    count++;
   }
  }
  if(!count)el(body,"article","已記錄的項目沒有差異。");
  say("共 "+count+" 項差異。左側為基準，右側為比較對象。能力值取自儲存時的城鎮面板，含當時等級與裝備。");
 }
 render();
}
function svCopyPanel(c,initial,done){
 const {panel,nav,body,el,act}=svToolsWindow("跨區複製");
 const footer=panel.querySelector("footer"),note=el(footer,"span");
 const legacy=svCardClassId(c),profiles=survivorUi.cardProfiles(c,legacy);
 let from=initial?"custom":"normal";
 const direction=el(nav,"div","","sv-direction");
 const other=()=>from==="normal"?"custom":"normal";
 const area=k=>k==="normal"?"普通":"自創";
 function refresh(){
  direction.replaceChildren();
  for(const key of [from,other()]){
   if(key!==from)el(direction,"span","→");
   el(direction,"strong",area(key)).dataset.custom=String(key==="custom");
  }
  apply.textContent="覆蓋"+area(other())+"設定";
  apply.disabled=!selected().length;
  note.textContent=selected().length?"將覆蓋 "+area(other())+" 的 "+selected().length+" 項設定。":"請選擇要複製的項目。";
 }
 act(nav,"反向",()=>{from=other();refresh()});
 const card=el(body,"article");el(card,"h3",Ju(c)+" · 選擇複製內容");
 const options=[
  ["attack","攻擊攜帶與施放","包含普攻、技能施放優先與最短間隔"],
  ["support","輔助技能","包含攜帶、順位、間隔、魔力巔峰與安希拉"],
  ["cards","技能選卡","順位、星標、放逐、等級與強化上限"],
  ["chest","寶箱","物品順位、星標、放逐與等級上限"],
  ["auto","自動選卡與寶箱開關","同時控制兩種選卡"]
 ];
 const checks=options.map(([key,title,help])=>{
  const label=el(card,"label","","sv-choice"),input=el(label,"input");
  input.type="checkbox";input.value=key;input.onchange=refresh;
  const text=el(label,"span");el(text,"b",title);el(text,"small",help);return input;
 });
 el(body,"article","只覆蓋勾選項目，來源保持不變。技能選卡、寶箱和自動開關由同職業所有角色共用。技能攜帶與施放只會修改本角色，下次入場生效。","sv-warning");
 const selected=()=>checks.filter(x=>x.checked).map(x=>x.value);
 const apply=el(footer,"button","","ro-btn primary");
 apply.type="button";
 apply.onclick=()=>{
  try{
   const fields=selected(),target=other();
   const names=options.filter(([k])=>fields.includes(k)).map(([,label])=>label);
   if(!confirm(area(from)+" → "+area(target)+"\n確定覆蓋"+area(target)+"的「"+names.join("、")+"」？"+
    (fields.some(k=>["cards","chest","auto"].includes(k))?"\n選卡、寶箱與開關會影響同職業的其他角色。":"")))return;
   const live=survivorSkillOptionsContext().character;
   if(!live||live.id!==c.id||svCardClassId(live)!==legacy||
      JSON.stringify(survivorUi.cardProfiles(live,legacy))!==JSON.stringify(profiles))
    throw Error("角色或設定已變動，請重新開啟複製視窗。");
   const next=svCopyAreas(profiles,from,fields);
   if(survivorUi.applyCardProfiles(live,legacy,next)===false)throw Error("儲存失敗，請檢查可用空間。");
   panel.close();done(target==="custom",fields);
  }catch(err){note.textContent=err.message;footer.dataset.error=""}
 };
 refresh();
}
function svAuditPanel(c,custom){
 const {body,el,say}=svToolsWindow("檢查配置 · "+(custom?"自創":"普通"));
 try{
  const issues=svCheckBuild(c,custom);
  if(!issues.length)el(body,"article","目前未發現裝備與技能不符或增益互斥"+(custom?"，也未發現符文衝突":"")+"。");
  for(const [topic,text] of issues){
   const row=el(body,"article");el(row,"b",topic);el(row,"div",text);
  }
  say(Ju(c)+" · "+issues.length+" 項提醒。依目前裝備與下次進場設定檢查，不會自動改動。");
 }catch(error){say("檢查未完成，請重新選取角色。"+error.message,true)}
}
function svLoadoutActions(character,custom,done){
 let bar=document.getElementById("sv-loadout-actions");
 if(!bar){
  bar=document.createElement("div");bar.id="sv-loadout-actions";
  bar.style.cssText="display:flex;align-items:center;gap:6px;flex-wrap:wrap";
  for(const label of ["跨區複製","檢查配置"]){
   const button=document.createElement("button");
   button.className="ro-btn small";button.type="button";button.textContent=label;
   button.style.cssText="min-height:36px;flex:1;min-width:98px;font-size:14px";
   bar.append(button);
  }
  document.getElementById("solo-card-area").after(bar);
 }
 const [copy,check]=bar.children;
 copy.disabled=check.disabled=!character;
 copy.onclick=()=>svCopyPanel(character,custom,done);
 check.onclick=()=>svAuditPanel(character,custom);
}
