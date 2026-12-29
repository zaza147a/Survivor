// These helpers run inside the solo bundle, with the same save and equipment checks as job changes.
function survivorFreeStats(c,stats=c.stats){
  return _r(c.level,stats)+(advancedActive(c)?52:0);
}
function survivorStatCap(c){return c.upperJob||c.emperor?130:99}
function survivorCanRaise(c,stats,key){
  const cap=survivorStatCap(c);
  return stats[key]<cap && da.every(({id})=>stats[id]<=cap) && survivorFreeStats(c,stats)>=lw(stats[key]);
}
// Only promote the active first job. A high first job is bound to its own route.
function survivorPromotionChoices(c){
  if(!firstJobs.includes(c.job))return [];
  return advancedActive(c)?[c.rebirthJob]:Object.keys(secondParents).filter(job=>secondParents[job]===c.job&&
    (c.jobProgress?.[job]||!(job==="bard"&&c.look.gender==="f"||job==="dancer"&&c.look.gender==="m")));
}
function survivorAngelReady(c){
  if(canRebirth(c)||upperPromotion(c)?.ready)return true;
  const progress=saveCurrentJob(c);
  return survivorPromotionChoices(c).some(job=>!progress[job]&&canSwitchJob(job,progress,c.advanced,c.look.gender));
}
function survivorJobAngel(id){
  const c=st(id);
  if(!c)return;
  const title="轉職天使",back={label:"返回",run:()=>survivorJobAngel(id)};
  const targets=survivorPromotionChoices(c);
  const progress=saveCurrentJob(c);
  const name=target=>upperNames[progress[target]?.upperJob]??(c.advanced?advancedNames[target]:La(_e(target),c.look.gender));
  const status='<p>目前職業　<b>'+Ju(c)+'</b>　Base '+c.level+' ／ Job '+c.jobLevel+'</p>';
  const promote=target=>{
    const known=!!progress[target];
    qe(title,status+'<h3>'+Ju(c)+' → '+name(target)+'</h3><p>保留 Base、背包與原職業進度。'+
      (known?'恢復先前的 Job '+progress[target].level+' 與配點。':'從 Job 1 開始，繼承一轉技能。')+'</p>',
      [back,{label:"確認轉職",primary:true,run:()=>{
        const fresh=st(id);
        if(!fresh||fresh.job!==c.job||!!fresh.advanced!==!!c.advanced||
          fresh.rebirthJob!==c.rebirthJob||!survivorPromotionChoices(fresh).includes(target))return survivorJobAngel(id);
        const latest=saveCurrentJob(fresh);
        if(!!latest[target]!==known||!canSwitchJob(target,latest,fresh.advanced,fresh.look.gender))return survivorJobAngel(id);
        const next=switchJob(fresh,target,!!fresh.advanced,fresh.rebirthJob);
        if(!next)return survivorJobAngel(id);
        next.talents={};
        survivorCleanEquipment(next);
        if(!latest[target]?.equipment)rC(next);
        // io tracks the inventory revision by roster object identity. Preserve it
        // so the new starter weapon and the equipped UID are persisted together.
        io(Object.assign(fresh,next));
        const saved=st(id);
        if(saved?.job!==target||!!saved.advanced!==!!next.advanced||saved.rebirthJob!==next.rebirthJob)
          return qe(title,"儲存失敗，請檢查瀏覽器儲存空間。",[back]);
        coffeeUseJob(saved.job);
        ce?.setNpcAlert("rebirth",survivorAngelReady(saved));
        void tc(id);
        qe("轉職完成",Ju(saved)+" · Job "+saved.jobLevel,[{label:"離開"}]);
      }}]);
  };
  const buttons=[{label:"離開"}];
  const paths=availableRebirths(c);
  let text=status;
  const offer=upperPromotion(c);
  if(offer){
    const {base,job,target,ready}=offer;
    text+='<p><b>'+upperNames[target]+'</b>　Base '+base+'、Job '+job+(ready?'，已達成。':'。')+'</p>';
    if(ready)buttons.push({label:"轉為"+upperNames[target],primary:true,run:()=>qe(title,status+
      '<p>轉為'+upperNames[target]+'後保留 Base 和原有技能，Job 從 1 開始。'+
      '新職業技能可於職業頁分配，各階分開計點。</p>',[back,{label:"確認轉職",primary:true,run:()=>{
        const fresh=st(id);
        if(!fresh||fresh.jobLevel!==c.jobLevel)return survivorJobAngel(id);
        const next=promoteUpper(fresh,target);
        if(!next)return survivorJobAngel(id);
        io(Object.assign(fresh,next));
        const saved=st(id);
        if(saved?.upperJob!==target)return qe(title,"儲存失敗，請檢查瀏覽器儲存空間。",[back]);
        coffeeUseJob(saved.job);
        ce?.setNpcAlert("rebirth",survivorAngelReady(saved));
        void tc(id);
        qe("轉職完成",Ju(saved)+" · Job 1",[{label:"離開"}]);
      }}])});
  }
  if(targets.length){
    const need=c.advanced?50:40;
    text+='<p><b>'+(c.advanced?'進階二轉':'二轉')+'</b>　'+targets.map(name).join(' ／ ')+
      '<br>目前職業 Job '+need+(c.jobLevel<need?'，還差 '+(need-c.jobLevel)+' 級。':'，已達成。')+'</p>';
    for(const target of targets)if(canSwitchJob(target,progress,c.advanced,c.look.gender))
      buttons.push({label:(progress[target]?"切換為":"轉為")+name(target),primary:true,run:()=>promote(target)});
  }
  if(paths.length){
    const label=c.job==="star_gladiator"?"進階拳皇":"轉生";
    text+='<p><b>'+label+'</b>　Base 99、目前職業 Job 50'+(canRebirth(c)?'，已達成。':'。')+'</p>';
    buttons.push({label,run:()=>survivorRebirthNpc(id)});
  }else if(!targets.length&&!offer){
    text+='<p>目前職業沒有其他已開放的進階路線。可在角色技能樹切換職業。</p>';
  }
  qe(title,text,buttons);
}
function survivorRebirthNpc(id){
  const c=st(id);
  if(!c)return;
  const title="轉職天使",close={label:"返回",run:()=>survivorJobAngel(id)};
  const paths=availableRebirths(c),emperor=c.job==="star_gladiator";
  const route=target=>target==="star_emperor"?"拳聖 → 拳皇":advancedNames[secondParents[target]]+" → "+advancedNames[target];
  const panel='<div class="rebirth-progress">'+[["Base",c.level,99],["Job",c.jobLevel,50]].map(([name,value,needed])=>
    '<div><b>'+name+' '+value+' / '+needed+'</b><progress max="'+needed+'" value="'+value+'"></progress></div>').join("")+'</div>';
  const unlocked=Object.keys(routeRecords(c)).map(id=>advancedNames[id]);
  if(c.jobProgress?.star_emperor)unlocked.push("拳皇");
  const status=panel+'<p>目前職業　'+Ju(c)+'</p><p>已開放　'+(unlocked.join("、")||"尚無")+'</p>';
  if(!paths.length)return survivorJobAngel(id);
  const info=emperor?'<p>拳皇從 Job 1 開始，最高 Job 70。保留 Base、素質與拳聖技能，不消耗轉生資格，不額外增加素質點。</p>':
    '<p>保留 Base、普通職業進度與背包。進階一轉從 Job 1 開始，Job 50 可選進階二轉，最高 Job 70。</p><p>每條路線可各轉生一次，進度分開。使用轉生職業時增加 52 點素質點，不疊加。</p>';
  if(!canRebirth(c))return qe(title,status+'<p>達到 Base 99 和目前職業 Job 50 即可進階。</p>'+paths.map(route).join('<br>')+info,[close]);
  const confirm=target=>qe(title,status+'<h3>'+route(target)+'</h3>'+info+'<p>可從技能樹切換已開放的職業。</p>',[
    {label:"返回",run:()=>survivorRebirthNpc(id)},
    {label:emperor?"確認進階":"確認轉生",primary:true,run:()=>{
      const fresh=st(id);
      if(!fresh||fresh.job!==c.job||!!fresh.advanced!==!!c.advanced||!!fresh.emperor!==!!c.emperor)return survivorJobAngel(id);
      const next=rebirth(fresh,target);
      if(!next)return survivorRebirthNpc(id);
      survivorCleanEquipment(next);
      // Only the roster changes. Never rewrite the shared wallet from an old dialog.
      io(next);
      const saved=st(id);
      if(emperor?!saved?.emperor:!advancedActive(saved)||saved.rebirthJob!==target)return qe(title,"儲存失敗，請檢查瀏覽器儲存空間。",[close]);
      coffeeUseJob(saved.job);
      ce?.setNpcAlert("rebirth",survivorAngelReady(saved));
      void tc(id);
      if(emperor)return qe("進階完成","拳皇 · Job 1　已繼承跆拳少年與拳聖技能。",[{label:"離開"}]);
      qe("轉生完成","<h3>"+Ju(saved)+" · Job 1</h3><p>保留 Base "+saved.level+"，可額外分配 52 點素質點。Job 50 後找轉職天使轉為"+advancedNames[target]+"。</p>",[{label:"離開"}]);
    }}
  ]);
  qe(title,status+info+"<p>請選擇進階路線</p>",[close,...paths.map(target=>({label:emperor?"拳皇":advancedNames[target],primary:true,run:()=>confirm(target)}))]);
}

// The ordinary and high jobs share their base sprite and equipment restrictions.
// Separate trees prevent normal jobs from purchasing advanced skills.
function survivorHighTree(c){return upperSkillTree(survivorPreviousTree(c),c,survivorUpperData)}
function survivorPreviousTree(c){
  const base=survivorSkillTree,route=c.rebirthJob,extra=survivorHighData.jobs[route];
  if(c.emperor||(!c.advanced&&c.jobProgress?.star_emperor))
    return {...base,jobs:{...base.jobs,star_emperor:{inherits:["taekwon","star_gladiator"],skills:survivorHighData.jobs.star_emperor}}};
  if(!advancedActive(c)||!extra)return base;
  if(route==="wizard"){
    const [recovery,estimate]=survivorHighData.wizardPrereqs;
    const extend=(job,rows)=>({...base.jobs[job],skills:[...base.jobs[job].skills,...rows]});
    return {...base,jobs:{...base.jobs,mage:extend("mage",[recovery]),wizard:extend("wizard",[estimate,...extra])}};
  }
  if(route==="monk"){
    const [water,absorb]=survivorHighData.prerequisites;
    const extend=(job,rows)=>({...base.jobs[job],skills:[...base.jobs[job].skills,...rows]});
    return {...base,jobs:{...base.jobs,acolyte:extend("acolyte",[water]),monk:extend("monk",[absorb,...extra])}};
  }
  const row=base.jobs[route];
  return {...base,jobs:{...base.jobs,[route]:{...row,skills:[...row.skills,...extra]}}};
}
const survivorHighRatios={
 HW_MAGICCRASHER:()=>100,HW_GRAVITATION:r=>100*r,HW_NAPALMVULCAN:r=>70*r,
 CH_PALMSTRIKE:r=>200+100*r,CH_TIGERFIST:r=>500+150*r,CH_CHAINCRUSH:r=>200*r,
  CR_ACIDDEMONSTRATION:r=>200*r,
  LK_SPIRALPIERCE:r=>150+50*r,LK_HEADCRUSH:r=>100+40*r,LK_JOINTBEAT:r=>50+10*r,
  SN_SHARPSHOOTING:r=>300+300*r,SN_FALCONASSAULT:r=>150+70*r,
  ASC_BREAKER:r=>150*r,ASC_METEORASSAULT:r=>200+120*r,
  PA_PRESSURE:r=>500+150*r,PA_SHIELDCHAIN:r=>300+200*r
};
const survivorHighText={
 HW_MAGICCRASHER:()=>"遠距物理，將 MATK 加入武器攻擊，套用武器屬性與目標 DEF。",HW_MAGICPOWER:r=>"素質與武器 MATK +"+5*r+"%，不增幅其他裝備的固定 MATK。",HW_GRAVITATION:r=>"重力原野，無屬性魔法",HW_NAPALMVULCAN:r=>"念屬性魔法",
 CH_PALMSTRIKE:()=>"另加 STR%，未開放擊退",CH_TIGERFIST:()=>"可直接施放，不消耗氣彈",
 CH_CHAINCRUSH:()=>"可直接施放，不消耗氣彈",
 PA_GOSPEL:r=>"持續 60 秒，十字範圍每 10 秒有 "+(50+5*r)+"% 機率對各敵人造成隨機傷害或負面效果。每 10 秒消耗 30 HP。單人場無隊友效果。",
  CR_ACIDDEMONSTRATION:r=>"倍率另加 INT × 2 與目標 VIT × 10，再乘 Base 等級 ÷ 100。未開放瓶子消耗與裝備破壞。",
  LK_AURABLADE:r=>"物理命中追加 Base Lv × "+[0,4,5,6,8,10][r]+" 點傷害。",
  LK_PARRYING:r=>"雙手劍限定。以 "+(20+3*r)+"% 機率格擋物理武器攻擊。",
  LK_CONCENTRATION:r=>"命中增加 "+10*r+"，ATK 提高 "+(5+2*r)+"%，防禦降低 "+(5+2*r)+"%。霸體效果未開放。",
  LK_TENSIONRELAX:()=>"停止移動時提高自然回復。",
  LK_BERSERK:()=>"最大 HP +200%，物理普攻 +200%，提高攻速與移速，迴避減半，雙防歸零。每 10 秒消耗 5% 最大 HP。生效期間只能普攻，無法施放攻擊或輔助技能。道具封鎖、治療限制及結束後懲罰未開放。",
  LK_SPIRALPIERCE:()=>"使用劍或長矛連續攻擊五次。",LK_HEADCRUSH:()=>"攻擊敵人，有機率造成出血。",
  LK_JOINTBEAT:()=>"長矛限定。命中後有機率降低敵人移動速度。",
  SN_SIGHT:r=>"全素質 +5，命中 +"+3*r+"%，暴擊率增加 "+r+"%，普攻傷害 +"+2*r+"%，物理技能倍率增加 "+2*r+" 個百分點。",
  SN_WINDWALK:r=>"移動延遲降低 "+2*r+"%，與加速術取較高效果，迴避 +"+Math.ceil(r/2)+"。",
  SN_SHARPSHOOTING:()=>"弓限定。對目標附近造成遠距離物理傷害。",
  SN_FALCONASSAULT:()=>"以獵鷹突擊為基礎，集中攻擊單一目標。",
  ASC_KATAR:r=>"裝備拳刃時，物理傷害提高 "+(10+2*r)+"%。",
  ASC_EDP:r=>"武器與裝備 ATK ×"+((250+30*r)/100)+"，武器另附 25% 毒屬性，與怒爆附加互斥。普攻有 "+(2+Math.ceil(r/2))+"% 機率造成劇毒。免耗毒藥瓶。",
  ASC_BREAKER:()=>"依 STR 與 INT 額外提高倍率。",
  ASC_METEORASSAULT:()=>"範圍攻擊周圍敵人，有機率使敵人暈眩。",
  PA_PRESSURE:()=>"以聖屬性魔法攻擊目標。",PA_SHIELDCHAIN:()=>"盾牌限定。連續五次盾擊，盾牌重量與精煉值會提高傷害。",
  PA_SACRIFICE:r=>"接下來五次普攻各消耗實際最大 HP 的 9%。追加傷害以排除本局升級和寶箱加成後的最大 HP 取 9%，再乘以 "+(90+10*r)+"%。HP 不足時不發動。",
  ST_REJECTSWORD:r=>"以 "+15*r+"% 機率減半受到的魔物物理武器傷害，反擊敵人，最多三次。",
};
const survivorHighPrerequisites={
 AL_TELEPORT:"未開放地圖瞬移",AL_WARP:"未開放傳送之陣",MC_INCCARRY:"單人模式無負重限制",
 MG_SRECOVERY:"未開放 SP 回復",WZ_ESTIMATION:"可於戰鬥中手動查詢附近魔物情報",HW_SOULDRAIN:"未開放 SP 回復與上限",HW_GANBANTEIN:"未開放清除地面魔法",
 AL_HOLYWATER:"未開放製作聖水",MO_ABSORBSPIRITS:"未開放吸取氣彈與 SP 回復",
 CH_SOULCOLLECT:"採滿氣彈計算，不消耗氣彈",
  CR_SLIMPITCHER:"未開放纖細藥水投擲",CR_FULLPROTECTION:"未開放裝備破壞與化學保護",
  AM_PHARMACY:"未開放製藥",AM_CP_WEAPON:"未開放武器保護",AM_CP_SHIELD:"未開放盾牌保護",
  AM_CP_ARMOR:"未開放鎧甲保護",AM_CP_HELM:"未開放頭盔保護",
 ASC_CDP:"製作毒藥瓶，目前免耗材料",
 ST_CHASEWALK:"潛行與解除後的效果未開放",
 ST_PRESERVE:"抄襲由技能樹選配，無覆寫機制",
 ST_FULLSTRIP:"不開放卸除裝備",
 SJ_DOCUMENT:"目前不需重置指定地圖與仇敵",
 SJ_PURIFY:"目前沒有視野懲罰",
 ...Object.fromEntries(["SJ_STAREMPEROR","SJ_GRAVITYCONTROL","SJ_NOVAEXPLOSING","SJ_BOOKOFDIMENSION","SJ_BOOKOFCREATINGSTAR"].map(k=>[k,"限攻城及 PvP，不能對魔物使用"]))
};
function survivorRejectSword(game,enemy,amount,weapon,roll=ge){
 const id="ro_st_rejectsword";
 if(!weapon||!(amount>0)||!enemy||enemy.dead||!(game.highReject>0)||
    !(game.survivorRenewalBuffs?.get(id)?.until>game.time)||!(roll()<game.stats.ext.highRejectRate))return amount;
 const half=Math.floor(amount/2);
 if(--game.highReject===0){
  game.survivorRenewalBuffs.delete(id);
  game.buffs?.delete?.("ro_"+id);
  game.recomputeStats();
 }
 game.damageEnemy(enemy,half,{src:id,part:"反擊",final:true});
 return half;
}
function survivorRegisterHigh(){
  survivorRegisterUpper();
  const restrictions={LK_PARRYING:["양손검"],LK_SPIRALPIERCE:["검","양손검","창","양손창"],LK_JOINTBEAT:["창","양손창"],SN_SHARPSHOOTING:["활"],ASC_KATAR:["카타르"]};
  for(const row of Object.values(survivorHighData.jobs).flat().concat(survivorHighData.prerequisites,survivorHighData.wizardPrereqs)){
    const {id,key,name,max}=row,ratio=survivorHighPrerequisites[key]?null:survivorHighRatios[key];
    const kind=ratio?"attack":key==="ASC_KATAR"?"highKatar":survivorHighPrerequisites[key]?"highUtility":"highSupport";
    const skill=survivorRenewal[id]={...row,advanced:true,control:false,kind,rank:max,magic:row.magic||key==="PA_PRESSURE",
      ratio:ratio&&Array.from({length:max},(_,i)=>ratio(i+1)),hits:({LK_SPIRALPIERCE:5,PA_SHIELDCHAIN:5,PA_PRESSURE:-3,SJ_SOLARBURST:-3})[key]??row.hits??1};
    if(ratio&&!skill.magic&&key!=="SN_FALCONASSAULT")survivorWeaponAttackKeys.add(key);
    const icon=key.toLowerCase();
    we[id]={...we.bash,id,name,icon:re.icons.has(icon)?icon:we.bash.icon,rank:max,maxLevel:max,
      weapons:restrictions[key],needsShield:key==="PA_SHIELDCHAIN",tags:[survivorRenewalValue(skill.range,1)>=4?"ranged":"melee",skill.area?"aoe":"single",skill.magic?"magic":"physical"]};
  }
}
function survivorHighSupport(game,weapon,skill,rank,aim){
  const key=skill.key;
  if(skill.kind==="highUtility")return false;
  if(key.startsWith("SJ_"))return survivorEmperorSupport(game,weapon,skill,rank);

  if(key==="PA_GOSPEL")return capsuleGospel(game,weapon.id,rank);
  if(key==="PA_SACRIFICE"){game.highSacrifice={left:5,rank};return true}
  if(key==="ST_REJECTSWORD")game.highReject=3;
  const duration=survivorRenewalValue(skill.duration,rank)/1000;
  survivorSetRenewalBuff(game,weapon.id,duration,s=>{
    const x=s.ext;
    if(key==="LK_AURABLADE")x.highAura=[0,4,5,6,8,10][rank];
    if(key==="LK_PARRYING")x.highParry=.2+.03*rank;
    if(key==="LK_CONCENTRATION"){x.highHit=10*rank;x.highDefense=1-(5+2*rank)/100;x.highAtkRate=5+2*rank}
    if(key==="LK_TENSIONRELAX")s.regenStill+=2*Math.max(1,s.regen);
    if(key==="LK_BERSERK"){survivorModifyHp(s,hp=>hp*3);s.speedMult*=100/75;x.renewalBerserk=true}
    if(key==="SN_WINDWALK"){x.windWalk=2*rank;x.highFlee=Math.ceil(rank/2)}
    if(key==="SN_SIGHT"){x.sight=rank;s.critChance+=.01*rank}
    if(key==="SN_SIGHT")for(const stat of ["str","agi","vit","int","dex","luk"])s[stat]+=5;
    if(key==="HW_MAGICPOWER"){x.magicPower=rank;s.matk*=1+.05*rank}
    if(key==="ASC_EDP")x.edpRank=rank;
    if(key==="ST_REJECTSWORD")x.highRejectRate=.15*rank;
  });
  if(key==="LK_BERSERK"){
    game.hp=game.stats.maxHp;
    const entry=game.survivorRenewalBuffs.get(weapon.id);
    const drain=()=>{
      if(game.survivorRenewalBuffs.get(weapon.id)!==entry||game.player.dead)return;
      game.hp=Math.max(1,game.hp-Math.floor(game.stats.maxHp*.05));
      game.schedule(10,drain);
    };
    game.schedule(10,drain);
  }
  return true;
}

function survivorTraitPanel(c,save,loadout){
  const {budget,free,values}=traitAllocation(c);
  const total=loadout.traitValues;
  const prev=document.getElementById("cp-traits");
  if(!budget){prev?.remove();return}
  const panel=prev??document.createElement("section");
  panel.id="cp-traits";
  panel.className="status-box";
  panel.style.margin="10px 0";
  const title=document.createElement("div");
  title.className="box-title";
  title.textContent=Ju(c)+" · 特性素質　剩餘 "+free+" / "+budget;
  const grid=document.createElement("div");
  grid.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,225px),1fr));gap:8px;margin:8px 0";
  const labels={POW:"威力 · 每點 ATK +5，每 3 點 P.ATK +1",STA:"體力 · 每點 RES +1，每 3 點另加 5",WIS:"智慧 · 每點 MRES +1，每 3 點另加 5",SPL:"咒語 · 每點 MATK +5，每 3 點 S.MATK +1",CON:"集中 · 每點 HIT、FLEE +2，每 5 點 P.ATK、S.MATK 各 +1",CRT:"創意 · 每點 H.Plus +1，每 3 點 C.RATE +1"};
  for(const key of traitKeys){
    const row=document.createElement("div");
    row.style.cssText="padding:8px;border:1px solid #c5d5f5;border-radius:10px;background:#f7f9ff";
    const name=document.createElement("strong");
    row.dataset.trait=key;
    row.style.cssText+=";display:flex;flex-direction:column;min-width:0;font-variant-numeric:tabular-nums";
    const base=values[key],bonus=total[key]-base,job=loadout.jobBonus?.[key.toLowerCase()]??0;
    const signed=n=>n<0?String(n):"+"+n;
    name.style.cssText="display:flex;align-items:center;gap:6px;flex-wrap:wrap;color:#17376e;font-size:15px";
    name.innerHTML='<span>'+key+'</span><span class="trait-value" style="font-size:18px">'+base+' <span style="color:#225bcc">'+signed(bonus)+'</span></span><small style="margin-left:auto;border-radius:8px;padding:2px 6px;background:#e2ecff;color:#214e9b">合計 '+total[key]+'</small>';
    const detail=document.createElement("small");
    detail.style.cssText="color:#345588;margin-top:4px";
    detail.textContent="配點 "+base+"/120 · 職業 "+signed(job)+" · 裝備與卡片 "+signed(bonus-job);
    const note=document.createElement("small");
    note.style.cssText="display:block;color:#475e8c;margin:4px 0";
    note.textContent=labels[key];
    const buttons=document.createElement("div");
    buttons.style.cssText="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;margin-top:auto";
    row.append(name,detail,note,buttons);
    for(const delta of [-10,-1,1,10,120]){
      const button=document.createElement("button");
      button.type="button";button.className="ro-btn small";button.style.cssText="padding:4px 0;min-width:0";
      button.textContent=delta===120?"最大":delta>0?"+"+delta:String(delta);
      button.setAttribute("aria-label",key+" "+button.textContent);
      button.disabled=!adjustTrait(c,key,delta);
      button.onclick=()=>{const next=adjustTrait(c,key,delta);if(next)save(next)};
      buttons.append(button);
    }
    grid.append(row);
  }
  panel.replaceChildren(title,grid);
  if(!prev)Se("cp-stats").before(panel);
}
