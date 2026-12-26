// kRO official skill guide (per-level rates), ROCalc 2.1.5 (X56NSZHB), skill version 10. Numeric IDs are independent of local labels.
// The form is a preference, never a source of skill ranks. A reset immediately drops the form.
const drForms={human:["人形"],ice:["冰之真理","ro_dr_truth_of_ice"],wind:["風之真理","ro_dr_truth_of_wind"],
 earth:["地之真理","ro_dr_truth_of_earth"],wolf:["狼形","ro_dr_werewolf"],raptor:["鷹形","ro_dr_wereraptor"]};
function drForm(c){
 const f=c.druidForm,required=Object.hasOwn(drForms,f)&&drForms[f][1];
 return c.job==="druid"&&required&&c.roSkills?.[required]>0?f:"human";
}
function drFits(c,s){
 if(!s?.druid)return true;
 if(c.job!=="druid")return false;
 const f=drForm(c);
 if([6538,6541,6544].includes(s.druid))return drForms[f][1]===s.id;
 return s.form==="any"||s.form===f||s.form==="human"&&f!=="wolf"&&f!=="raptor";
}
function drAppearance(c){
 if(c.job!=="druid")return;
 const f=drForm(c),human=c.upperJob??"druid";
 return human+(f==="wolf"?"_werewolf":f==="raptor"?"_wereraptor":"");
}
function drPanel(root,c,save){
 const panel=document.createElement("div");
 panel.className="dr-forms";panel.setAttribute("role","group");panel.setAttribute("aria-label","德魯伊型態");
 for(const [key,[title,id]] of Object.entries(drForms)){
  const b=document.createElement("button");
  b.type="button";b.className="ro-btn";b.textContent=title;
  b.setAttribute("aria-pressed",String(drForm(c)===key));
  b.disabled=!!id&&!(c.roSkills?.[id]>0);
  b.title=b.disabled?"需先學習「"+survivorRenewal[id].name+"」":title+" · 進場維持";
  b.onclick=()=>{if(!b.disabled&&key!==drForm(c))save({...c,druidForm:key})};
  panel.append(b);
 }
 const note=document.createElement("small");
 note.textContent="進場後維持所選型態。灰色選項需先學習，重置後恢復人形。"+
   (c.upperJob==="alitea"?" Alitea 251 級起的基礎 HP 依主站公式推算。":"");
 panel.append(note);root.append(panel);
}
const drHold={
 6572:"未使用 SP，僅保留學習前置",6574:"大地萌芽滿層後由地系技能自動觸發",
 6591:"需要隊友，目前未開放",6593:"僅由冰河巨碑觸發，不能單獨施放"
};
const drNames={wolf:"狼形",raptor:"鷹形",human:"人形",any:"全型態"};
const drModes={6538:"ice",6541:"wind",6544:"earth"};
const drLimited=[6553,6559,6573];
// Names correspond to the supplied effect sheets. Shared cues are reused only
// for skills without a dedicated animation. Automatic children have their own cue.
const drAtlasNames={
 6524:"werewolf",6526:"nomercy_claw",6527:"cruel_bite",6528:"hunger_target",
 6531:"wereraptor",6533:"shooting_feather_attack",6534:"flicking_tonado",6535:"low_flight_horizon",
 6538:"truth_of_ice_bottom",6539:"ice_totem",6540:"ice_cloud",6541:"truth_of_wind_bottom",
 6542:"cutting_wind",6543:"wind_bomb_main",6544:"truth_of_earth_bottom",6545:"earth_flower",
 6546:"around_flower",6547:"nature_shield",6550:"double_slash",6551:"claw_wave",6553:"iron_howling",
 6556:"sharpen_hail_shot",6557:"typhoon_wing_7x7",6559:"wild_veil",6561:"ice_pillar_start",
 6563:"thundering_rod_full",6565:"thundering_orb_y",6567:"thundering_call_y_5x5",
 6570:"earth_stamp",6571:"ground_grow_full",6574:"ground_bloom",
 6578:"primal_claw",6579:"feral_claw",6580:"alpha_claw",6581:"savage_lunge",
 6582:"frenzy_fang",6586:"pinion_shot",6588:"quill_spear_3x7",6590:"tempest_flap",
 6591:"aero_sync_main",6592:"glacier_monolith_start",6593:"glacier_nova",
 6594:"glacier_shard",6596:"chilling_blast",6597:"roaring_piercer_g",6599:"thundering_attack_y",
 6601:"furios_storm_a",6603:"terra_harvest_yellow",6604:"solid_stomp"
};
const drSharedFx={
 6529:"iron_howling",6549:"dr_hit_werewolf",6552:"double_slash",6555:"dr_hit_wereraptor",
 6558:"shooting_feather_attack",6562:"ice_hit",6569:"earth_stamp",6573:"nature_shield",
 6595:"ice_pillar_start",6602:"earth_stamp"
};
const drHitFx={6542:"str_drfx_cutting_wind_hit",6543:"str_drfx_wind_bomb_tornado",6539:"str_drfx_ice_hit",
 6526:"str_drfx_dr_hit_werewolf",6533:"str_drfx_dr_hit_wereraptor"};
function drEntryVisual(s){return [6524,6531,6538,6541,6544].includes(s?.druid)}
function drEffect(s){
 const id=s.druid,stem=drAtlasNames[id]??drSharedFx[id];
 if(stem)return "str_drfx_"+stem;
 return id===6605?"str_hn_ground_gravitation_0":"str_concentration";
}
function drExtraFx(s){
 if(s.druid===6561)return ["str_drfx_ice_pillar_loop"];
 if([6594,6595,6596].includes(s.druid))return ["str_drfx_glacier_nova"];
 if(s.growth)return s.druid===6604?["str_drfx_ground_grow_full"]:["str_drfx_ground_grow_full","str_drfx_ground_bloom"];
 return [];
}
function drImpact(g,pt,id){
 if(g.fxLayer&&g.fxRoom?.()&&re.strs.get(id)?.data.ready)survivorUpperImpact(g,pt,id);
}
// kRO checks the designated cell and its adjacent cells, not the whole 12-cell wave.
function drTerraClear(g,target){
 const b=g.bounds;
 for(let dy=-32;dy<=32;dy+=32)for(let dx=-32;dx<=32;dx+=32){
  const x=target.x+dx,y=target.y+dy;
  if(b&&(x<b.x0||y<b.y0||x>b.x1||y>b.y1)||g.walk?.walkable&&!g.walk.walkable(x,y))return false;
 }
 return true;
}
function drApproach(g,s,target){
 if(s.druid===6602)return drTerraClear(g,target);
 if(![6527,6535,6578,6581].includes(s.druid))return true;
 const landing=survivorDashLanding(g,target,s.range*32);
 if(!landing)return false;
 Object.assign(g.player,landing);
 return true;
}
// Stop at the last reachable cell, including on maps with holes and narrow walls.
function drShift(g,actor,from,distance){
 const dx=actor.x-from.x,dy=actor.y-from.y,len=Math.hypot(dx,dy);
 if(!len)return;
 const b=g.bounds,w=g.walk;
 for(let remaining=Math.abs(distance);remaining>0;remaining-=32){
  const d=Math.sign(distance)*remaining;
  const x=actor.x+dx*d/len,y=actor.y+dy*d/len;
  if(b&&(x<b.x0||y<b.y0||x>b.x1||y>b.y1))continue;
  if(w?.lineClear&&!w.lineClear(actor.x,actor.y,x,y)||w?.walkable&&!w.walkable(x,y))continue;
  if(actor===g.player&&!survivorSkillLandingSafe(g,x,y))continue;
  actor.x=x;actor.y=y;return;
 }
}
function drOnHit(g,s,r,e){
 const n=s.druid;
 if(n!==6557&&n!==6605||e.survivorDummyHits!=null||!survivorSageOrdinaryTarget(g,e)||survivorEnemyStatusImmune(e))return;
 const p=g.player;
 if(n===6557)drShift(g,e,p,32*(r>=8?4:r>=5?3:2));
 else{
  drShift(g,e,p,Math.min(0,32-Math.hypot(e.x-p.x,e.y-p.y)));
  // Root only, never block the victim's attacks or casts.
  e.survivorAnkleUntil=Math.max(e.survivorAnkleUntil??0,g.time+1);
 }
}
// Re-evaluate caster position per hit. Overlapping mist never stacks.
function drIceSkillBonus(g,key){
 if(!g.drPillars?.size||!["DR_ICE_TOTEM","DR_ICE_CLOUD","KR_ICE_PILLAR","KR_ICE_SPLASH"].includes(key))return 0;
 for(const {x,y,radius} of g.drPillars)
  if(Math.max(Math.abs(g.player.x-x),Math.abs(g.player.y-y))<=radius)return 15;
 return 0;
}
function drIceMist(g,w,s,r,aim){
 const center={x:aim.x,y:aim.y},radius=(r<5?3:4)*32;
 const mist={...s,hits:1,base:[400,50],fog:true};
 const field={...center,radius};
 (g.drPillars??=new Set()).add(field);
 for(let i=1;i<=7;i++)g.schedule(i,()=>{
  if(!g.player.dead){
   drImpact(g,center,"str_drfx_ice_pillar_loop");
   const live=drTargets(g,mist,center,radius).filter(e=>!e.dead&&!e.removed&&!(e.hiddenUntil>g.time));
   if(live.length)upperStrike(g,w,mist,r,live,center,radius,live[0]);
  }
  if(i===7)g.drPillars.delete(field);
 });
}
function drSetup(rows){
 for(const s of Object.values(rows)){
  const n=s.druid;
  if(drHold[n])upperPrerequisites[s.key]=drHold[n];
  else if(s.base)upperAttack[s.key]=s.base;
  else {
   upperBuff[s.key]={};
   // Transformations and truths are controlled by the form picker, ordinary buffs use support settings.
   if([6525,6529,6532,6536,6547,6576,6577,6583,6585,6607].includes(n))s.target="Self";
  }
  if(s.crit)s.critical=true;
 }
}
// Only the equipped form contributes. Combat and the per-rank tooltips share the size curve.
function drInstinctBonuses(wolf,raptor){
 const rank=wolf||raptor,half=Math.ceil(rank/2);
 return {small:wolf?rank:half,medium:Math.min(8,2*half-1),large:raptor?rank:half};
}
function drDescription(s,r){
 const n=s.druid;
 const tag=drNames[s.form]+" · ";
 if(drHold[n])return tag+drHold[n];
 if(n===6554||n===6560){
  const {small,medium,large}=drInstinctBonuses(n===6554?r:0,n===6560?r:0);
  return tag+"被動 · 對小型敵人的物理傷害 +"+small+"%，中型 +"+medium+"%，大型 +"+large+"%。";
 }
 if(s.base){
  const val=([base,step])=>base+step*r;
  const motion=n===6534?"。後退 "+(r<=5?3:5)+" 格":n===6557?"。命中擊退 "+(r>=8?4:r>=5?3:2)+" 格":
   n===6605?"。最多命中 "+(5+r)+" 名敵人，命中後拉近並定身 1 秒":
   n===6561?"。原地每秒冰霧 "+(400+r*50)+"%，共 7 次，範圍 "+(r<5?"7×7":"9×9")+"。自身位於冰霧內時，冰圖騰、冰雲、冰柱與冰霜飛濺的技能傷害 +15%":"";
  const stacks=s.growth?"。成長 +"+s.growth+" 層，維持 10 秒"+(n===6604?"。不觸發綻放，回復 "+r+"% 最大 HP，10 秒內受到物理傷害 −"+3*r+"%、地屬性魔法傷害 +15%":"。已有 12 層時觸發綻放並清空"):
    (s.charge||n===6599)?"。充電 +"+(n===6599?r+1:s.charge)+" 層，維持 10 秒，已有 6 層時消耗全部並過充電":"";
  const boostName=s.magic?"過充電":s.form==="raptor"?"鷹之狂怒":n>=6578?"狂亂至少 1 層":"狼之狂怒";
  const boosted=s.boost?"，"+boostName+"時每段 "+val(s.boost)+"%"+(s.magic?" × "+(s.hits+(n===6567?0:1))+" 段":""):
   n===6542||n===6543?"，風之真理時增至 "+(s.hits+2)+" 段":"";
  const stat=s.magic?(n>=6592?"SPL":"INT"):s.ranged?"CON":"POW";
  const scale=n>=6578||s.magic?"。"+(s.magic&&![6596,6601,6604,6605].includes(n)?"對應真理下":"")+"加 "+stat+" × "+(n===6581?10:n===6540?3:5)+" 後按 Base Lv ÷ 100 換算":"";
  const area=n===6590?2*s.area[r-1]+1:0;
  const extra=n===6582?"。狂亂 1／2／3 層為 3／5／7 段":n>=6586&&n<=6590?"。蒼穹霸主時傷害 +30%"+(n===6590?"，變為 3 段。範圍 "+area+"×"+area:""):n===6528?"。吸收傷害的 "+Math.ceil(r/2)+"% 回復 HP":n===6595?"。須位於冰河巨碑範圍內":n===6592?"。巨碑維持 "+s.fieldSeconds[r-1]+" 秒，範圍內施放冰河攻擊觸發 15000% 新星":"";
  return tag+(s.magic?s.element==="Water"?"水屬性魔法":s.element==="Wind"?"風屬性魔法":s.element==="Earth"?"地屬性魔法":"無屬性魔法":s.ranged?"遠距離物理":"近距離物理")+" · 每段 "+val(s.base)+"% × "+s.hits+" 段"+boosted+scale+extra+motion+stacks+(s.note?"。"+s.note:"")+"。";
 }
 return tag+({
  6524:"局外選擇狼形，最大 HP +10%",6525:"近距離物理傷害 +"+2*r+"%。無情利爪、殘暴撕咬、飢餓、凶狠斬擊、雙重斬擊、爪波、迴旋碎斬改用各技能所列的狼之狂怒倍率",
  6529:"STR、LUK +"+2*r+"，HIT +"+10*r,6530:"攻擊後延遲 −"+r+"%",
  6531:"局外選擇鷹形，移動速度 +25%",6532:"遠距離物理傷害 +"+2*r+"%。羽毛射擊、彈指旋風、低空飛行、銳羽疾風、銳羽冰雹、颱風之翼、漫天飛羽改用各技能所列的鷹之狂怒倍率",
  6536:"AGI、DEX +"+2*r+"，FLEE +"+10*r,6537:"HIT +"+5*r,
  6538:"局外選擇冰之真理，水屬性魔法傷害 +10%",6541:"局外選擇風之真理，風屬性魔法傷害 +10%。切割之風由 2 段增至 4 段，風爆彈由 4 段增至 6 段",6544:"局外選擇地之真理，地屬性魔法傷害 +10%",
  6547:"DEF +"+10*r+"，INT、VIT、MDEF +"+r,6548:"MATK +"+(20+5*r),
  6553:"減傷 "+(20+5*r)+"%，持續 "+s.duration?.[r-1]/1000+" 秒",
  6559:"減傷 "+[0,10,14,18,24,30][r]+"%，移速 +50%，持續 "+s.duration?.[r-1]/1000+" 秒",
  6571:"最大 HP +"+2*r+"%。成長滿 12 層後再施放可觸發的地系攻擊，自動綻放 11×11 格，每段 "+(4000+2000*r)+"% × 3，回復 "+3*r+"% 最大 HP",
  6573:"HP 低於 70% 時化為世界樹 2 秒，減傷 "+Math.min(99,50+10*r)+"%，回復最大 HP 的 "+r*5+"%",
  6575:"P.ATK、CRI +"+2*r,6576:"狼形攻擊技能有 "+(10+10*r)+"% 機率累積狂亂，最多 3 層",
  6577:"維持狂亂 3 層。原始之爪、野性之爪、狼王之爪、狂野突襲及狂亂獠牙可暴擊，狂亂獠牙增至 7 段",6583:"遠距離物理傷害 +"+6*r+"%，CRI +"+3*r,
  6585:"飛羽射擊、羽翎長矛與風暴振翅的傷害 +30%，且可暴擊。羽翎長矛範圍由 3×7 擴大為 5×7，風暴振翅由 1 段增至 3 段",6606:"S.MATK +"+4*r,
  6607:"水、風、地屬性魔法傷害 +"+30*r+"%，受到這三種屬性的傷害 +30%"
 })[n]+"。";
}
function drApply(stats,s,r){
 const x=stats.ext.upper??={},n=s.druid;
 const dr=x.druid??={};
 dr[n]=r;
 if(n===6524||n===6571)survivorModifyHp(stats,hp=>Math.floor(hp*(n===6524?110:100+2*r)/100));
 if(n===6531)stats.speedMult*=1.25;
 if(n===6529){stats.str+=2*r;stats.luk+=2*r}
 if(n===6536){stats.agi+=2*r;stats.dex+=2*r}
 if(n===6547){stats.int+=r;stats.vit+=r}
 if(n===6559)stats.speedMult*=1.5;
}
function drDerived(stats,d,load,dr){
 const val=k=>dr[k]??0;
 d.hit+=10*val(6529)+5*val(6537);
 d.flee+=10*val(6536);
 d.hardDef+=10*val(6547);d.hardMdef+=val(6547);
 const crit=10*(2*val(6575)+3*val(6583));
 d.criticalTenths+=crit;stats.ext.additionalCri=(stats.ext.additionalCri??0)+crit;
 load.traits.patk+=2*val(6575);load.traits.smatk+=4*val(6606);
 const rates=load.damageRates={...load.damageRates};
 const gale=dr[6586]?15:0;
 rates.meleeDamage=(rates.meleeDamage??0)+2*val(6525)+gale;
 rates.rangedDamage=(rates.rangedDamage??0)+2*val(6532)+6*val(6583)+gale;
 const aff=load.affinityRates={...load.affinityRates};
 if(dr[6554]||dr[6560]){
   const size=aff.damageSize={...aff.damageSize};
   for(const [name,bonus]of Object.entries(drInstinctBonuses(dr[6554],dr[6560])))size[name]=(size[name]??0)+bonus;
 }
 if(gale||dr[6607]||dr[6538]||dr[6541]||dr[6544]){
  const magic=aff.magicAttackElement={...aff.magicAttackElement};
  if(gale)magic.all=(magic.all??0)+gale;
  for(const [el,id]of [["water",6538],["wind",6541],["earth",6544]])magic[el]=(magic[el]??0)+30*val(6607)+(dr[id]?10:0);
 }
}
function drMadness(g){return g.stats.ext.upper?.druid?.[6577]?3:g.drMadness??0}
function drStacks(g,key){return g[key]?.until>g.time?g[key].count:0}
function drProfile(g,s,r){
 const n=s.druid,dr=g.stats.ext.upper?.druid??{},stats=g.stats,traits=stats.ext.renewalLoadout?.traitValues??{};
 const level=upperLevel(g),mad=drMadness(g),apex=!!dr[6585];
 const truth={Water:6538,Earth:6544,Wind:6541}[s.element];
 const enhanced=s.form==="wolf"?(n>=6578?mad>0:dr[6525]):s.form==="raptor"?dr[6532]:s.magic&&s.boost&&drStacks(g,"drCharge")===6;
 const [base,step]=enhanced&&s.boost?s.boost:s.base;
 let percent=base+r*step,hits=s.hits;
 if(s.magic){
  if(dr[truth]||[6596,6601,6604,6605].includes(n))
   percent=(percent+(n>=6592?traits.SPL??0:stats.int)*(n===6540||s.fog?3:5))*level/100;
  if((n===6542||n===6543)&&dr[6541])hits+=2;
  if(enhanced&&n!==6567)hits++;
 }else if(n>=6578){
  const stat=s.ranged?traits.CON:traits.POW;
  percent=(percent+(stat??0)*(n===6581?10:5))*level/100;
  if(n===6582)hits=[2,3,5,7][mad];
  if(s.ranged&&apex){percent*=1.3;if(n===6590)hits=3}
 }
 return {ratio:percent/100,hits,ranged:s.ranged};
}
function drDefend(dr,value,element){
 if(dr[6553])value*=(80-5*dr[6553])/100;
 if(dr[6559])value*=(100-[0,10,14,18,24,30][dr[6559]])/100;
 if(dr[6573])value*=Math.max(1,50-10*dr[6573])/100;
 if(dr[6607]&&["earth","water","wind"].includes(element))value*=1.3;
 return value;
}
function drReady(g,s){
 const dr=g.stats.ext.upper?.druid??{};
 if(s.druid===6595&&!drAtMonolith(g))return false;
 if(s.druid===6573&&!survivorNeedsHealing(g))return false;
 if(drLimited.includes(s.druid)&&dr[s.druid])return false;
 if(s.form==="wolf"&&!dr[6524]||s.form==="raptor"&&!dr[6531])return false;
 return s.form!=="human"||!(dr[6524]||dr[6531]);
}
function drAtMonolith(g){
 const v=g.drMonolith;
 return v&&v.until>g.time&&Math.max(Math.abs(g.player.x-v.x),Math.abs(g.player.y-v.y))<=7*32;
}
function drAfterCast(g,w,s,r,aim){
 const n=s.druid,dr=g.stats.ext.upper?.druid??{};
 if(n===6573){
  g.healPlayer(Math.floor(g.stats.maxHp*.05*r));
  const sheets=g.player.sprite?.sheets;
  if(sheets?.body.actions.tree){
    sheets.drTree=true;
    g.schedule(2,()=>{delete sheets.drTree});
  }
 }
 if(!s.base)return;
 if(n===6534&&aim?.e)drShift(g,g.player,aim.e,r<=5?96:160);
 if(n===6586){
  const count=drStacks(g,"drGaleCharge");
  if(count===5){
   g.drGaleCharge=null;
   survivorSetRenewalBuff(g,s.id,5,stats=>drApply(stats,s,r));
  }else g.drGaleCharge={count:count+1,until:g.time+10};
 }
 if(s.form==="wolf"&&dr[6576]&&!dr[6577]&&ge()<(10+10*dr[6576])/100)g.drMadness=Math.min(3,(g.drMadness??0)+1);
 const charge=n===6599?r+1:s.charge;
 if(charge){
  const count=drStacks(g,"drCharge");
  if(count===6)g.drCharge=null;
  else g.drCharge={count:Math.min(6,count+charge),until:g.time+10};
 }
 if(n===6604){
  g.drStomp={rank:r,until:g.time+10};
  g.healPlayer(Math.floor(g.stats.maxHp*r/100));
 }
 if(s.growth&&dr[6571]){
  const count=drStacks(g,"drGrowth"),rank=dr[6571];
  if(count===12&&n!==6604){
   g.drGrowth=null;
   g.healPlayer(Math.floor(g.stats.maxHp*3*rank/100));
   const bloom={...survivorRenewal.ro_kr_ground_bloom,target:"Self",magic:true,element:"Earth",ranged:true,hits:3,base:[4000,2000]};
   const targets=drTargets(g,bloom,g.player,160).filter(e=>!e.dead&&!e.removed);
   drImpact(g,g.player,drEffect(bloom));
   if(targets.length)upperStrike(g,{...w,id:bloom.id,mod:()=>w.mod(g)},bloom,rank,targets,g.player,160,targets[0]);
  }else{
   const next=Math.min(12,count+s.growth);
   g.drGrowth={count:next,until:g.time+10};
   if(count<12&&next===12)drImpact(g,g.player,"str_drfx_ground_grow_full");
  }
 }
 if(n===6592&&aim?.e){
  g.drMonolith={x:aim.e.x,y:aim.e.y,until:g.time+s.fieldSeconds[r-1]};
  // The Sky set triggers once on placement, never on a field tick.
  if(g.stats.ext.renewalLoadout?.capsuleProcs?.sky===590116&&drAtMonolith(g)){
   const stomp=survivorRenewal.ro_at_glacier_stomp,rank=5;
   const proc={id:stomp.id,mod:shadowBasicMod},radius=stomp.area*32*survivorAreaScale(g,proc);
   const targets=drTargets(g,stomp,g.player,radius,rank).filter(e=>!e.dead&&!e.removed&&!(e.hiddenUntil>g.time));
   drImpact(g,g.player,drEffect(stomp));
   if(targets.length)upperStrike(g,proc,stomp,rank,targets,g.player,radius,targets[0]);
   drAfterCast(g,proc,stomp,rank,aim);
  }
 }
 if([6594,6595,6596].includes(n)&&drAtMonolith(g)){
  const pos=g.drMonolith,targets=drTargets(g,{target:"Ground"},pos,4*32).filter(e=>!e.dead&&!e.removed);
  if(!targets.length)return;
  const nova={...survivorRenewal.ro_at_glacier_nova,magic:true,element:"Water",ranged:true,hits:1,base:[15000,0]};
  drImpact(g,pos,drEffect(nova));
  upperStrike(g,{...w,id:nova.id,mod:()=>w.mod(g)},nova,1,targets,pos,128,targets[0]);
 }
}
function drTargets(g,s,target,radius,r=1){
 const p=g.player;
 if(s.line){
  const width=s.druid===6588&&g.stats.ext.upper?.druid?.[6585]?5:s.line[0],dx=target.x-p.x,dy=target.y-p.y,dist=Math.hypot(dx,dy)||1;
  const origin=s.druid===6602?p:target;
  const targets=g.enemiesInRadius(origin.x,origin.y,radius+width*16).filter(e=>{
   const x=e.x-origin.x,y=e.y-origin.y,along=(x*dx+y*dy)/dist;
   return Math.abs(x*dy-y*dx)/dist<=width*16&&(origin===p?along>=0&&along<=radius:Math.abs(along)<=radius/2);
  });
  if(s.druid===6602)targets.sort((a,b)=>(a.x-b.x)*dx+(a.y-b.y)*dy);
  return targets;
 }
 const center=s.target==="Self"?p:target;
 const area=g.enemiesInRadius(center.x,center.y,radius*Math.SQRT2).filter(e=>{
  const x=Math.abs(e.x-center.x),y=Math.abs(e.y-center.y);
  return (s.diamond?x+y:Math.max(x,y))<=radius;
 });
 if(s.druid!==6605)return area;
 const dist=e=>(e.x-p.x)**2+(e.y-p.y)**2;
 return area.filter(e=>!e.dead&&!e.removed&&!(e.hiddenUntil>g.time)).sort((a,b)=>dist(a)-dist(b)).slice(0,5+r);
}
