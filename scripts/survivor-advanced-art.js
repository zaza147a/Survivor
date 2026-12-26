// Visual keys must never become equipment, job-progress or save identifiers.
const survivorHighBodies = {
  sage:"professor",blacksmith:"whitesmith",bard:"clown",knight:"lord_knight", crusader:"paladin", hunter:"sniper",
  assassin:"assassin_cross", rogue:"stalker", alchemist:"creator", priest:"high_priest", monk:"champion", wizard:"high_wizard"
};
function survivorBody(c){
  if(c.upperJob)return c.upperJob;
  if(c.job==="super_novice")return c.job;
  if(c.job==="dancer"&&advancedActive(c))return "gypsy";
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
    if(re.manifest.advancedJobs[body])continue;
    // Expanded skill catalogs use the route key. Clown shares only CG skills with Gypsy.
    const source={professor:"sage",whitesmith:"blacksmith",clown:"gypsy"}[body];
    if(source){
      const skills=Object.entries(re.manifest.advancedJobs[source].skills)
        .filter(([key])=>body!=="clown"||key.startsWith("cg_"));
      jobs[body]={label:advancedNames[base],skills:Object.fromEntries(skills)};
      continue;
    }
    const rows=survivorHighData.jobs[base];
    jobs[body]={label:advancedNames[base],skills:Object.fromEntries(rows.map(row=>[
      row.key.toLowerCase(),{name:row.name,passive:["ASC_KATAR","ASC_CDP","ST_PRESERVE"].includes(row.key),
        target:row.target,effects:[],icon:we[row.id].icon}
    ]))};
  }
  Object.assign(jobs,re.manifest.advancedJobs);
  for(const id of ["druid","karnos","alitea"]){
    const skills={};
    for(const row of Object.values(survivorUpperData)){
      if(!row.druid||row.owner!==id)continue;
      const icon=row.key.toLowerCase();
      skills[icon]={name:row.name,target:row.target,effects:row.target||row.triggerOnly?[{id:drEffect(row)}]:[],icon,passive:!row.target&&!row.triggerOnly,form:row.form};
    }
    jobs[id]={label:upperNames[id],skills};
  }
  // The two performers share TR skills, but have distinct bodies and labels.
  const songs={...jobs.trouvere.skills};
  for(const row of Object.values(survivorUpperData)){
    if(row.owner!=="trouvere"||!row.key.startsWith("TR_"))continue;
    const key=row.key.toLowerCase();
    songs[key]??={name:row.name,target:row.target,effects:[],icon:we[row.id].icon};
  }
  for(const id of ["trouvere","troubadour"])jobs[id]={label:upperNames[id],skills:songs};
  const get=survivorPreviewElement, art=get("art"), job=get("body"), sex=get("sex");
  const skill=get("visual"), part=get("part"), launch=get("play-art");
  const status=get("art-status");
  for(const [label,ids] of [["德魯伊",["druid"]],["進階二轉",Object.values(survivorHighBodies)],
    ["三轉與拳皇",Object.values(upperRoutes).map(pair=>pair[0])],
    ["四轉與天帝",Object.values(upperRoutes).map(pair=>pair[1])]]){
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
    const visual={body:job.value+(row.form==="wolf"?"_werewolf":row.form==="raptor"?"_wereraptor":""),sex:sex.value,fx,self:row.target==="Self",key:skill.value,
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

// Appearance only. Bard and dancer share a body key selected by character sex.
function survivorCostumes(gender){
  const normal=id=>[id,id==="super_novice"?"超級初學者":La(_e(id),gender)];
  const upper=tier=>Object.values(upperRoutes).filter(pair=>re.manifest.characters.bodies[pair[tier]]?.[gender]).map(route=>[route[tier],upperNames[route[tier]]]);
  return [
    ["一轉與擴充",firstJobs.map(normal)],
    ["二轉",Object.keys(secondParents).filter(id=>id!==(gender==="f"?"bard":"dancer")).map(normal)],
    ["進階二轉",Object.entries({...survivorHighBodies,...(gender==="f"?{dancer:"gypsy"}:{})}).filter(([job])=>job!=="bard"||gender==="m").map(([job,id])=>[id,advancedNames[job]])],
    ["三轉與拳皇",upper(0)],
    ["三轉第二套",upper(0).filter(([id])=>re.manifest.characters.bodies[id+"_alt"]?.[gender])
      .map(([id,name])=>[id+"_alt",name+"（第二套）"])],
    ["四轉與天帝",upper(1)]
  ];
}
function survivorCostumeBody(a){
  const id=a.look?.costume;
  if(!id||typeof id!=="string")return;
  const gender=a.look.gender;
  if(survivorCostumes(gender).some(([,rows])=>rows.some(([key])=>key===id))&&ZE(id,gender))return id;
}
function survivorDyeLabel(rows,cloth,change){
 const grid=ss("st-clothcolors"),parent=grid.parentElement;
 const label=document.getElementById("st-dye-label")??document.createElement("strong");
 label.id="st-dye-label";
 if(!label.parentElement){
  for(const child of [...parent.childNodes])if(child.nodeType===3)child.remove();
  grid.before(label);
 }
 const pick=document.createElement("select");
 pick.className="ro-btn small";pick.setAttribute("aria-label","選擇職業染色");
 rows.forEach((id,n)=>pick.add(new Option((n+1)+" / "+rows.length+" · "+(id===0?"原色":id>=101?"職業染色 "+(id-100):"通用染色 "+id),id)));
 pick.value=String(cloth);pick.onchange=()=>change(Number(pick.value));pick.onkeydown=e=>e.stopPropagation();
 function step(delta){
  const b=document.createElement("button");b.type="button";b.className="ro-btn small";b.textContent=delta<0?"◀":"▶";
  b.onclick=()=>change(rows[(rows.indexOf(cloth)+rows.length+delta)%rows.length]);return b;
 }
 label.replaceChildren("職業染色",step(-1),pick,step(1));
}
function survivorStylistSelect(look,onchange){
  const anchor=ss("st-hair-prev").closest(".field");
  document.getElementById("st-costume-field")?.remove();
  const field=document.createElement("label"),select=document.createElement("select");
  field.className="field";field.id="st-costume-field";
  field.textContent="職業幻化（僅改變外觀）";
  select.id="st-costume";select.className="ro-btn small";select.style.width="100%";
  select.add(new Option("還原目前職業外觀",""));
  for(const [name,rows] of survivorCostumes(look.gender)){
    const opt=document.createElement("optgroup");opt.label=name;
    for(const [id,label] of rows)if(ZE(id,look.gender))opt.append(new Option(label,id));
    if(opt.children.length)select.append(opt);
  }
  field.append(select);anchor.before(field);
  select.onchange=()=>onchange(select.value);
  select.onkeydown=e=>e.stopPropagation();
  return select;
}

function survivorHairChoice(ids,current,set){
  const slot=ss("st-hair");
  let select=slot.querySelector("select");
  if(!select||select.dataset.keys!==ids.join(",")){
    select=document.createElement("select");
    select.setAttribute("aria-label","選擇髮型");
    select.className="ro-btn small";select.dataset.keys=ids.join(",");
    ids.forEach((id,n)=>select.add(new Option((n+1)+" / "+ids.length,id)));
    select.onkeydown=e=>e.stopPropagation();
    slot.replaceChildren(select);
  }
  select.value=String(current);
  select.onchange=()=>set(Number(select.value));
}
