function survivorDetailRows(stats){
  const ext=stats.ext??{},ctx=ext.renewalLoadout??{},r=ctx.damageRates??{},a=ctx.affinityRates??{},pen=ctx.defensePenetration??{};
  const sw=ctx.skillWeapons??{},cast=ctx.castHeal??{},util=ctx.raceUtility??{},bonus=ctx.bonuses??{};
  const pages=[[],[],[]];
  // Keep the full labels for the flat report. Classify attack rows at their
  // source so the layout never has to guess from a translated skill name.
  const put=(page,label,n,unit="%",school="physical",group="base",caption=label,total=false)=>{
    const value=Math.round(n*100)/100;
    if(!Number.isFinite(value)||(!value&&!total))return;
    const row=[label,value,unit];
    if(page===0)row.push({school,group,caption,total});
    pages[page].push(row);
  };
  const labels={all:"全部",normal:"一般",boss:"首領",small:"小型",medium:"中型",large:"大型",
    neutral:"無",water:"水",earth:"地",fire:"火",wind:"風",poison:"毒",holy:"聖",dark:"闇",shadow:"闇",ghost:"念",undead:"不死",
    formless:"無形",brute:"動物",plant:"植物",insect:"昆蟲",fish:"魚貝",demon:"惡魔",demihuman:"人形",angel:"天使",dragon:"龍",kobold:"犬妖",goblin:"哥布靈",orc:"獸人"};
  function group(page,title,table,unit="%",school="physical",section=title){
    if(!table)return;
    const all=table.all??0;
    put(page,title+" · 全部",all,unit,school,section,"全部");
    for(const [key,n] of Object.entries(table)){
      if(key==="all"||!n)continue;
      const name=labels[key.toLowerCase().replaceAll("_","")]??key;
      put(page,title+" · "+name+(all?"（合計）":""),n+all,unit,school,section,name,!!all);
    }
  }
  put(0,"裝備 ATK",ctx.equipAtk,"");put(0,"其他 MATK",ctx.otherMatk,"","magic");
  put(0,"單手劍熟練 ATK",ext.renewalDerived?.geneticSwordAtk,"");
  const rune=ext.runePower??0;
  put(0,"ATK 加成",(r.atkRate??0)+(ext.highAtkRate??0));put(0,"MATK 加成",r.matkRate,"%","magic");
  const rangeBonus=rune+survivorNoboruRangeBonus(ext);
  put(0,"物理技能倍率加值",survivorPhysicalRatioBonus(ext)," 個百分點");
  put(0,"命中物理傷害",(r.hitDamage??0)+(ext.runHitDamage??0));
  put(0,"暴擊傷害",(r.criticalDamage??0)+rune+(ext.runCritical??0)+100*(ext.songCritDamage??0));
  put(0,"必中率",ctx.capsulePerfectHit);
  put(0,"RES 穿透",capsulePierce(ctx,false,ext),"%","physical","base");
  put(0,"MRES 穿透",capsulePierce(ctx,true),"%","magic","base");
  for(const [name,prefix,school] of [["物理","damage","physical"],["魔法","magicDamage","magic"]]){
    group(0,name+"對屬性",a[prefix+"Element"],"%",school,"目標屬性");
    group(0,name+"對種族",a[prefix+"Race"],"%",school,"目標種族");
    const size=a[prefix+"Size"];
    group(0,name+"對體型",prefix==="damage"&&rune?{...size,all:(size?.all??0)+rune}:size,"%",school,"目標體型");
    group(0,name+"對階級",a[prefix+"Class"],"%",school,"目標階級");
  }
  put(0,"近距離物理傷害",(r.meleeDamage??0)+rangeBonus,"%","physical","攻擊距離","近距離");
  put(0,"遠距離物理傷害",(r.rangedDamage??0)+rangeBonus+upperRangedBonus(ext),"%","physical","攻擊距離","遠距離");
  const magicElements={...a.magicAttackElement};
  for(const element of ["fire","water","wind","holy"]){
    const bonus=survivorElementMagicBonus(stats,element);
    if(bonus)magicElements[element]=(magicElements[element]??0)+bonus;
  }
  group(0,"屬性魔法傷害",magicElements,"%","magic","魔法自身屬性");
  group(0,"物理對群組",a.damageRaceGroup);group(0,"物理對魔物編號",a.damageMonsterId);
  group(0,"對種族 CRI",util.critical,"");
  for(const [key,name] of [["def","DEF"],["mdef","MDEF"]]){
    const school=key==="def"?"physical":"magic";
    group(0,"無視 "+name+" 種族",pen[key+"Race"],"%",school);
    group(0,"無視 "+name+" 階級",pen[key+"Class"],"%",school);
  }
  for(const [hand,ignore] of [[ctx.dualWield?"右手":"","rightDefenseIgnore"],["左手","leftDefenseIgnore"]]){
    for(const kind of ["Race","Class"])for(const [key,on] of Object.entries(ctx[ignore]?.["ignoreDef"+kind]??{}))
      if(on)put(0,hand+"完全無視防禦 · "+(labels[key]??key),100,"%","physical",hand+"完全無視防禦",labels[key]??key);
  }
  const items=[...(ctx.equipmentIds??[]).map(id=>survivorOriginalEquipment[id]),...(ctx.resolvedCards??[])];
  const keys=new Set([...Object.keys(sw.skills??{}),...Object.keys(sw.cooldowns??{}),...Object.keys(sw.skillFixedMs??{}),...Object.keys(sw.skillFixedRate??{}),...Object.keys(sw.skillVariableMs??{}),...Object.keys(ctx.cardSpecial?.cast??{})]);
  for(const item of items)for(const m of (item?.Script??"").matchAll(/bSkillAtk\s*,\s*"([A-Z0-9_]+)"/g))keys.add(m[1]);
  if(ctx.katarMastery===10)keys.add("ASC_METEORASSAULT");
  for(const key of keys){
    const skill=Object.values(survivorRenewal).find(x=>x.key===key),name=skill?.name??key;
    // upperSummon deals damage on behalf of these two self buffs.
    const school=(skill?.magic||key==="ABC_FROM_THE_ABYSS")?"magic":
      (survivorWeaponAttackKeys.has(key)||key==="DK_SERVANTWEAPON")?"physical":"other";
    put(0,name+" 傷害",100*(renewalEquipmentSkillDamageRate(items,key,ctx.katarMastery)-1)+(sw.skills?.[key]??0),"%",school,"技能傷害",name);
    put(2,name+" 變動詠唱減免",100*(ctx.cardSpecial?.cast?.[key]??0));
    put(2,name+" 固定詠唱減免",sw.skillFixedRate?.[key]??0);
    put(2,name+" 固定詠唱減免（秒數）",(sw.skillFixedMs?.[key]??0)/1000," 秒");
    put(2,name+" 變動詠唱減免（秒數）",(sw.skillVariableMs?.[key]??0)/1000," 秒");
    put(2,name+" 冷卻減免",-(sw.cooldowns?.[key]??0)/1000," 秒");
  }
  for(const [key,name] of [["meleeResistance","近距離抗性"],["rangedResistance","遠距離抗性"],["hardDefRate","裝備 DEF"],["softDefRate","素質 DEF"],["hardMdefRate","裝備 MDEF"],["softMdefRate","素質 MDEF"]])put(1,name,r[key]);
  put(1,"護甲減傷",100*Math.min(.4,ext.runArmor??0));
  group(1,"攻擊屬性抗性",a.resistElement);group(1,"敵人屬性抗性",a.resistTargetElement);
  group(1,"敵人屬性物理抗性",a.physicalResistTargetElement);group(1,"敵人屬性魔法抗性",a.magicResistTargetElement);
  group(1,"階級物理抗性",a.physicalResistClass);group(1,"物理攻擊屬性抗性",a.physicalResistElement);
  group(1,"種族抗性",a.resistRace);group(1,"階級抗性",a.resistClass);
  group(1,"體型抗性",a.resistSize);group(1,"額外魔法體型抗性",a.magicResistSize);group(1,"額外物理體型抗性",a.physicalResistSize);
  put(2,"變動詠唱速度",100*(stats.castHaste??0));
  put(2,"卡片變動詠唱減免",100*(ext.cardCast??0));
  put(2,"魔法變動詠唱減免",100*(1-Math.max(0,1-(ext.songCast??0))*Math.max(0,1-(ext.priestCast??0))));
  put(2,"素質變動詠唱減免",100*(1-renewalVariableCastFactor(stats)));
  put(2,"裝備變動詠唱減免",100*(1-(util.variableCastRate??1)));
  put(2,"固定詠唱減免（秒數）",cast.fixedMs/1000," 秒");put(2,"固定詠唱減免",100*(1-(cast.fixedCastRate??1)));
  put(2,"共通延遲減免（不含單招）",100*survivorDelayRate({stats},{mod:()=>({})}));
  put(2,"裝備 ASPD",bonus.aspdFlat,"");put(2,"裝備攻速加成",bonus.aspdRate);
  put(2,"受到治癒量加成",cast.receivedHeal);put(2,"治癒術恢復量",cast.healOnly);
  put(2,"治癒量加成",100*((cast.healRate??1)-1));
  put(2,"擊倒回復 HP",ctx.cardSpecial?.killHp,"");
  put(2,"一般物品掉寶",100*(ext.runDrop??0));put(2,"神器掉寶",100*(ext.artifactDrop??0));
  put(2,"裝備與卡片掉寶",ext.dropPoints);group(2,"種族經驗",util.exp);
  return pages;
}
function survivorAttackDetails(rows){
  const schools={
    physical:{name:"物理攻擊",icon:'<path d="M5 19l4-4M4 14l6 6M7 13L17 3l4-1-1 4-10 10M3 19l2 2"/>'},
    magic:{name:"魔法攻擊",icon:'<path d="M10 4c1 6 2 7 8 9-6 1-7 2-8 8-2-6-3-7-8-8 5-2 6-3 8-9ZM18 2v6m-3-3h6m-2 12v4m-2-2h4"/>'},
    other:{name:"其他技能傷害"}
  };
  for(const row of rows){
    const {school,group}=row[3];
    const groups=schools[school].groups??=new Map();
    if(!groups.has(group))groups.set(group,[]);
    groups.get(group).push(row);
  }
  let html='<div class="sv-values sv-attack">';
  if(rows.some(row=>row[3].total))html+='<small>同組有「全部」時，各項數值已包含這筆加成。</small>';
  if(rows.some(row=>/^無視 M?DEF /.test(row[3].group)))html+='<small>無視 DEF、MDEF 顯示加總值，對同一目標各自最高生效 100%。</small>';
  for(const [school,{name,icon,groups}] of Object.entries(schools)){
    if(!groups)continue;
    html+='<section class="sv-school sv-'+school+'" aria-label="'+name+'"><strong class="sv-school-name">'+
      (icon?'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+icon+'</svg>':'')+name+'</strong>';
    for(const [group,entries] of groups){
      const wide=group==="base"||group==="技能傷害";
      html+='<div class="sv-bonuses'+(wide?' sv-wide':'')+'">';
      if(group!=="base"&&school!=="other")html+='<strong>'+d(group)+'</strong>';
      html+='<dl>';
      for(const [label,n,unit,{caption}] of entries){
        html+='<div title="'+d(label)+'"><dt>'+d(caption)+'</dt><dd><b class="'+(n<0?"negative":"")+'">'+(n>0?"+":"")+n+unit+'</b></dd></div>';
      }
      html+='</dl></div>';
    }
    html+='</section>';
  }
  return html+'</div>';
}
function survivorDetailPanel(anchor,stats){
  if(!anchor?.parentElement||!anchor.before)return;
  let panel=anchor.previousElementSibling;
  if(!panel?.classList.contains("sv-detail")){
    panel=document.createElement("section");panel.className="sv-detail";anchor.before(panel);
  }
  const state=document.documentElement.dataset;
  function render(){
    const open=state.svExpanded==="1",index=Number(state.svCategory)||0;
    const tab=(name,active,value)=>'<button type="button" data-view="'+value+'" aria-pressed="'+active+'">'+name+'</button>';
    let html='<div class="sv-controls">'+tab("精簡面板",!open,"simple")+tab("詳細面板",open,"detail")+'</div>';
    if(open){
      const rows=survivorDetailRows(stats)[index];
      html+='<div class="sv-controls">'+["攻擊","防禦","其他"].map((k,i)=>tab(k,i===index,i)).join("")+'</div>';
      html+=index===0&&rows.length?survivorAttackDetails(rows):
        '<div class="sv-values">'+(rows.map(([label,n,unit])=>'<div><span>'+d(label)+'</span><b class="'+(n<0?"negative":"")+'">'+(n>0?"+":"")+n+unit+'</b></div>').join("")||'<span>目前沒有此類加成</span>')+'</div>';
    }
    panel.innerHTML=html;
  }
  panel.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||!e.target.matches("button[data-view]"))return;
    const tabs=[...e.target.parentElement.children],i=tabs.indexOf(e.target);
    const next={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
    if(next===undefined)return;
    e.preventDefault();e.stopPropagation();tabs[next].click();
  };
  panel.onclick=e=>{
    const key=e.target.dataset.view;
    if(key===undefined)return;
    if(key==="detail"||key==="simple")state.svExpanded=key==="detail"?"1":"0";
    else state.svCategory=key;
    render();
    panel.querySelector('[data-view="'+key+'"]')?.focus({preventScroll:true});
  };
  render();
}
