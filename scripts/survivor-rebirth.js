// These helpers run inside the solo bundle, with the same save and equipment checks as job changes.
function survivorFreeStats(c,stats=c.stats){
  return _r(c.level,stats)+(advancedActive(c)?100:0);
}
function survivorCanRaise(c,stats,key){
  return stats[key]<ul && survivorFreeStats(c,stats)>=lw(stats[key]);
}
function survivorRebirthNpc(id){
  const c=st(id);
  if(!c)return;
  const title="轉生使者",close={label:"離開"};
  const paths=availableRebirths(c),emperor=c.job==="star_gladiator";
  const route=target=>target==="star_emperor"?"拳聖 → 拳皇":advancedNames[secondParents[target]]+" → "+advancedNames[target];
  const panel='<div class="rebirth-progress">'+[["Base",c.level,99],["Job",c.jobLevel,50]].map(([name,value,needed])=>
    '<div><b>'+name+' '+value+' / '+needed+'</b><progress max="'+needed+'" value="'+value+'"></progress></div>').join("")+'</div>';
  const unlocked=Object.keys(routeRecords(c)).map(id=>advancedNames[id]);
  if(c.jobProgress?.star_emperor)unlocked.push("拳皇");
  const status=panel+'<p>目前職業　'+Ju(c)+'</p><p>已開放　'+(unlocked.join("、")||"尚無")+'</p>';
  if(!paths.length)return qe(title,status+'<p>目前沒有可新增的路線。可在角色技能樹切換已開放職業，或切換至其他達標的普通職業。各路線可分別進階。</p><p>開放劍士、盜賊、弓箭手及其騎士、十字軍、刺客、流氓、獵人路線。拳聖可直接進階拳皇。</p>',[close]);
  const info=emperor?'<p>拳皇從 Job 1 開始，最高 Job 70。保留 Base、素質與拳聖技能，不消耗轉生資格，不額外增加素質點。</p>':
    '<p>保留 Base、普通職業進度與背包。進階一轉從 Job 1 開始，Job 50 可選進階二轉，最高 Job 70。</p><p>每條路線可各轉生一次，進度分開。使用轉生職業時增加 100 點素質點，不疊加。</p>';
  if(!canRebirth(c))return qe(title,status+'<p>達到 Base 99 和目前職業 Job 50 即可進階。</p>'+paths.map(route).join('<br>')+info,[close]);
  const confirm=target=>qe(title,status+'<h3>'+route(target)+'</h3>'+info+'<p>可從技能樹切換已開放的職業。</p>',[
    {label:"返回",run:()=>survivorRebirthNpc(id)},
    {label:emperor?"確認進階":"確認轉生",primary:true,run:()=>{
      const fresh=st(id);
      if(!fresh||fresh.job!==c.job)return survivorRebirthNpc(id);
      const next=rebirth(fresh,target);
      if(!next)return survivorRebirthNpc(id);
      survivorCleanEquipment(next);
      // Only the roster changes. Never rewrite the shared wallet from an old dialog.
      io(next);
      const saved=st(id);
      if(emperor?!saved?.emperor:!advancedActive(saved)||saved.rebirthJob!==target)return qe(title,"儲存失敗，請檢查瀏覽器儲存空間。",[close]);
      coffeeUseJob(saved.job);
      ce?.setNpcAlert("rebirth",false);
      void tc(id);
      if(emperor)return qe("進階完成","拳皇 · Job 1　已繼承跆拳少年與拳聖技能。",[close]);
      qe("轉生完成","<h3>"+Ju(saved)+" · Job 1</h3><p>保留 Base "+saved.level+"，可額外分配 100 點素質點。Job 50 後到角色技能樹轉為"+advancedNames[target]+"。</p>",[close]);
    }}
  ]);
  qe(title,status+info+"<p>請選擇進階路線</p>",[close,...paths.map(target=>({label:emperor?"拳皇":advancedNames[target],primary:true,run:()=>confirm(target)}))]);
}

// The ordinary and high jobs share their base sprite and equipment restrictions.
// Separate trees prevent normal jobs from purchasing advanced skills.
function survivorHighTree(c){
  const base=survivorSkillTree,route=c.rebirthJob,extra=survivorHighData.jobs[route];
  if(c.emperor||(!c.advanced&&c.jobProgress?.star_emperor))
    return {...base,jobs:{...base.jobs,star_emperor:{inherits:["taekwon","star_gladiator"],skills:survivorHighData.jobs.star_emperor}}};
  if(!advancedActive(c)||!extra)return base;
  const row=base.jobs[route];
  return {...base,jobs:{...base.jobs,[route]:{...row,skills:[...row.skills,...extra]}}};
}
const survivorHighRatios={
  LK_SPIRALPIERCE:r=>150+50*r,LK_HEADCRUSH:r=>100+40*r,LK_JOINTBEAT:r=>50+10*r,
  SN_SHARPSHOOTING:r=>300+300*r,SN_FALCONASSAULT:r=>150+70*r,
  ASC_BREAKER:r=>150*r,ASC_METEORASSAULT:r=>200+120*r,
  PA_PRESSURE:r=>500+150*r,PA_SHIELDCHAIN:r=>200+200*r
};
const survivorHighText={
  LK_AURABLADE:r=>"物理命中追加 "+20*r+" 點傷害。",
  LK_PARRYING:r=>"雙手劍限定。以 "+(20+3*r)+"% 機率格擋普通物理攻擊。",
  LK_CONCENTRATION:r=>"命中增加 "+10*r+"，物理傷害提高 "+5*r+"%，防禦降低 "+5*r+"%。",
  LK_TENSIONRELAX:()=>"停止移動時提高自然回復。",
  LK_BERSERK:()=>"狂怒狀態下提高物理傷害及攻速，防禦降至 0。",
  LK_SPIRALPIERCE:()=>"使用劍或長矛連續攻擊五次。",LK_HEADCRUSH:()=>"攻擊敵人，有機率造成出血。",
  LK_JOINTBEAT:()=>"長矛限定。命中後有機率降低敵人移動速度。",
  SN_SIGHT:r=>"全素質 +5，暴擊率增加 "+r+"%，物理傷害提高 "+2*r+"%。",
  SN_WINDWALK:r=>"移速提升 "+2*r+"%，增加迴避。",
  SN_SHARPSHOOTING:()=>"弓限定。對目標附近造成可暴擊的遠程傷害。",
  SN_FALCONASSAULT:()=>"以獵鷹突擊為基礎，集中攻擊單一目標。",
  ASC_KATAR:r=>"裝備拳刃時，物理傷害提高 "+(10+2*r)+"%。",
  ASC_EDP:r=>"單人模式免消耗毒藥瓶，物理傷害提升 "+(50+30*r)+"%。",
  ASC_CDP:()=>"單人模式自動備妥毒藥瓶，解鎖致命塗毒。",
  ASC_BREAKER:()=>"依 STR 與 INT 額外提高倍率，可暴擊。",
  ASC_METEORASSAULT:()=>"範圍攻擊周圍敵人，有機率使敵人暈眩。",
  PA_PRESSURE:()=>"以聖屬性魔法攻擊目標。",PA_SHIELDCHAIN:()=>"盾牌限定。連續五次盾擊。",
  PA_SACRIFICE:r=>"接下來五次普攻消耗最大 HP 的 9%，追加消耗量的 "+(90+10*r)+"% 傷害。HP 不足時不發動。",
  PA_GOSPEL:r=>"單人聖音提升自身所有素質 "+r+"。",
  ST_CHASEWALK:r=>"潛行提升移動速度，增加 STR "+(1<<(r-1))+"。",
  ST_REJECTSWORD:r=>"以 "+15*r+"% 機率減半受到的近戰普攻傷害，反擊敵人，最多三次。",
  ST_PRESERVE:()=>"單人模式保護目前選定的抄襲技能，切換職業後仍保留選擇。",
  ST_FULLSTRIP:r=>"削弱附近一名普通敵人，使其攻擊降低 "+5*r+"%。"
};
function survivorRegisterHigh(){
  const restrictions={LK_PARRYING:["양손검"],LK_SPIRALPIERCE:["검","양손검","창","양손창"],LK_JOINTBEAT:["창","양손창"],SN_SHARPSHOOTING:["활"],ASC_KATAR:["카타르"]};
  for(const row of Object.values(survivorHighData.jobs).flat()){
    const {id,key,name,max}=row,ratio=survivorHighRatios[key];
    const kind=ratio?"attack":key==="ASC_KATAR"?"highKatar":["ASC_CDP","ST_PRESERVE","SJ_DOCUMENT","SJ_PURIFY"].includes(key)?"highUtility":"highSupport";
    const skill=survivorRenewal[id]={...row,advanced:true,kind,rank:max,magic:key==="PA_PRESSURE",
      ratio:ratio&&Array.from({length:max},(_,i)=>ratio(i+1)),hits:["LK_SPIRALPIERCE","PA_SHIELDCHAIN"].includes(key)?5:1};
    if(key==="SJ_BOOKOFCREATINGSTAR"){skill.area=2;skill.interval=500}
    if(key==="SJ_PROMINENCEKICK")skill.hits=2;
    if(ratio&&!skill.magic&&key!=="SN_FALCONASSAULT")survivorWeaponAttackKeys.add(key);
    const icon=key.toLowerCase();
    we[id]={...we.bash,id,name,icon:re.icons.has(icon)?icon:we.bash.icon,rank:max,maxLevel:max,
      weapons:restrictions[key],needsShield:key==="PA_SHIELDCHAIN",tags:[survivorRenewalValue(skill.range,1)>=4?"ranged":"melee",skill.area?"aoe":"single",skill.magic?"magic":"physical"]};
  }
}
function survivorHighSupport(game,weapon,skill,rank,aim){
  const key=skill.key;
  if(key.startsWith("SJ_"))return survivorEmperorSupport(game,weapon,skill,rank);
  if(key==="ST_FULLSTRIP"){
    const e=aim?.e;
    if(!e||e.dead||survivorEnemyStatusImmune(e))return false;
    e.weak=Math.max(e.weakUntil>game.time?e.weak:0,.05*rank);
    e.weakUntil=game.time+survivorRenewalValue(skill.duration,rank)/1000;
    return true;
  }
  if(key==="PA_SACRIFICE"){game.highSacrifice={left:5,rank};return true}
  if(key==="ST_REJECTSWORD")game.highReject=3;
  const duration=survivorRenewalValue(skill.duration,rank)/1000;
  survivorSetRenewalBuff(game,weapon.id,duration,s=>{
    const x=s.ext;
    if(key==="LK_AURABLADE")x.highAura=20*rank;
    if(key==="LK_PARRYING")x.highParry=.2+.03*rank;
    if(key==="LK_CONCENTRATION"){x.highHit=10*rank;x.highDefense=1-.05*rank;x.highPhysical=(x.highPhysical??1)*(1+.05*rank)}
    if(key==="LK_TENSIONRELAX")s.regenStill+=2*Math.max(1,s.regen);
    if(key==="LK_BERSERK"){x.highPhysical=(x.highPhysical??1)*(2);x.highDefense=0;x.renewalAdrenaline=Math.max(x.renewalAdrenaline??0,.3)}
    if(key==="SN_WINDWALK"){s.speedMult*=1+.02*rank;x.highFlee=Math.ceil(rank/2)}
    if(key==="SN_SIGHT"){s.critChance+=.01*rank;x.highPhysical=(x.highPhysical??1)*(1+.02*rank)}
    if(key==="SN_SIGHT"||key==="PA_GOSPEL")for(const stat of ["str","agi","vit","int","dex","luk"])s[stat]+=key==="SN_SIGHT"?5:rank;
    if(key==="ASC_EDP")x.highPhysical=(x.highPhysical??1)*(1.5+.3*rank);
    if(key==="ST_CHASEWALK"){s.str+=1<<(rank-1);s.speedMult*=1+.05*rank}
    if(key==="ST_REJECTSWORD")x.highRejectRate=.15*rank;
  });
  return true;
}
