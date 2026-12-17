// Visual keys must never become equipment, job-progress or save identifiers.
const survivorHighBodies = {
  knight:"lord_knight", crusader:"paladin", hunter:"sniper",
  assassin:"assassin_cross", rogue:"stalker", alchemist:"creator"
};
function survivorBody(c){
  if(c.upperJob)return c.upperJob;
  if(c.emperor)return "star_emperor";
  if(advancedActive(c))return survivorHighBodies[c.job];
}
function survivorVisualOptions(key,skill){
  if(skill.effects.length)return skill.effects;
  if(skill.passive)return [];
  // Explicit shared cues for active skills without a dedicated STR in the GRF.
  const shared={wh_hawk_m:"str_wh_hawkboomerang_2",abc_strip_shadow:"str_devil",
    abc_hit_and_sliding:"str_abc_unlucky_rush_1",ske_star_burst:"str_ske_star_cannon_0"};
  return [{id:shared[key]??(skill.target==="Self"?"str_concentration":"str_dkhit")}];
}

function survivorMountArtPreview(){
  if(!re.manifest.advancedJobs)return;
  const jobs={};
  for(const [base,body] of Object.entries(survivorHighBodies)){
    const rows=survivorHighData.jobs[base];
    jobs[body]={label:advancedNames[base],skills:Object.fromEntries(rows.map(row=>[
      row.key.toLowerCase(),{name:row.name,passive:["ASC_KATAR","ASC_CDP","ST_PRESERVE"].includes(row.key),
        target:row.target,effects:[],icon:we[row.id].icon}
    ]))};
  }
  Object.assign(jobs,re.manifest.advancedJobs);
  const get=survivorPreviewElement, art=get("art"), job=get("body"), sex=get("sex");
  const skill=get("visual"), part=get("part"), launch=get("play-art");
  const status=get("art-status");
  for(const [label,ids] of [["進階二轉",Object.values(survivorHighBodies)],
    ["三轉與拳皇",["rune_knight","royal_guard","ranger","guillotine_cross","shadow_chaser","genetic","star_emperor"]],
    ["四轉與天帝",["dragon_knight","imperial_guard","windhawk","shadow_cross","abyss_chaser","biolo","sky_emperor"]]]){
    const section=document.createElement("optgroup");
    section.label=label;
    for(const id of ids)section.append(new Option(jobs[id].label,id));
    job.append(section);
  }
  job.value="dragon_knight";
  const current=()=>jobs[job.value].skills[skill.value];
  function refresh(){
    const row=current(), options=survivorVisualOptions(skill.value,row);
    part.replaceChildren(...options.map(({source},i)=>new Option(
      source?(options.length===1?"專屬特效":"分段 "+(i+1)+" · "+source.split("/").pop().slice(0,-4)):"共用特效",i)));
    if(!options.length)part.append(new Option("被動技能",""));
    part.disabled=options.length<2;
    get("art-icon").src=re.icons.get(row.icon??skill.value);
    status.textContent=row.passive?"被動技能沒有施放動作，可檢視職業外觀。":
      row.effects.length?"在試玩場檢視特效分段，不計傷害。":"未找到專屬動畫，使用共用特效。";
  }
  function populate(){
    skill.replaceChildren(...Object.entries(jobs[job.value].skills).map(([id,row])=>
      new Option(row.name+(row.passive?"（被動）":""),id)));
    skill.value=Object.keys(jobs[job.value].skills).find(k=>jobs[job.value].skills[k].effects.length)??skill.value;
    refresh();
  }
  job.onchange=populate;
  skill.onchange=refresh;
  get("toggle-art").onclick=()=>{
    art.hidden=!art.hidden;
    get("regular").hidden=!art.hidden;
    get("toggle-art").textContent=art.hidden?"進階外觀與特效":"返回技能試玩";
    if(!art.hidden)refresh();
  };
  populate();
  launch.onclick=async()=>{
    if(survivorPreview)return;
    launch.disabled=true;
    status.textContent="載入角色與特效中…";
    const row=current(), fx=survivorVisualOptions(skill.value,row)[Number(part.value)]?.id;
    const visual={body:job.value,sex:sex.value,fx,self:row.target==="Self",key:skill.value,
      label:jobs[job.value].label+" · "+row.name};
    try{
      await survivorStartPreview("swordsman",[],()=>{get("panel").hidden=false;refresh()},visual);
      get("panel").hidden=true;
    }catch(error){
      console.error(error);
      status.textContent="載入失敗，請重試。";
    }finally{launch.disabled=false}
  };
}

function survivorShowArt(game,visual){
  if(!visual.fx||!game.fxRoom())return;
  const target=visual.self?game.player:game.enemies.find(e=>e.coffeeDummy&&!e.dead);
  if(!target)return;
  const play=(x,y,scale)=>{
    if(!game.fxRoom())return;
    const effect=xt(visual.fx,x,y,scale);
    if(effect)game.addFx(effect);
  };
  if(visual.self)game.player.cast();
  else game.player.attack();
  const {x,y}=target;
  if(visual.key==="abc_hit_and_sliding"){
    const start=game.player;
    for(const t of [.25,.5,.75,1])game.schedule(t*.24,()=>play(x+(start.x-x)*(1-t),y+(start.y-y)*(1-t),.35+t*.36));
  }else if(visual.key==="ske_star_burst"){
    for(const [i,dx] of [-28,28,0].entries())game.schedule(i*.12,()=>play(x+dx,y,i===2?.9:.5));
  }else play(x,y,.8);
}
