// Pure MVP skill scheduling. Time is simulation time in seconds.
// Survivor ground fields stop before the five-second boundary. Multi-hit
// projectiles and weather spells retain the full Renewal sequence.
export function mvpFieldPulses(durationMs,intervalMs){
  return Math.ceil(Math.min(durationMs,5000)/intervalMs);
}
export class RenewalMvpScheduler {
  constructor(rows, supported, {interval=1}={}) {
    this.rows=rows.filter(r=>!r.policy.startsWith("disabled")&&supported.has(r.key));
    this.interval=interval; this.next=0; this.ready=new Map();
  }
  recoverThrough(lastImpact){
    this.next=Math.max(this.next,lastImpact+3);
    return this.next;
  }
  choose(now, context, rng=Math.random) {
    if (!Number.isFinite(now)||now<this.next||context.blocked||!context.hasTarget) return null;
    this.next=now+this.interval;
    const available=this.rows.filter(r=>{
      // Filter before rolling so exhausted Heal cannot take another skill's turn.
      if (r.key==="AL_HEAL"&&r.target!=="friend"&&context.heal&&(context.heal.casts>=3||context.heal.readyAt>now)) return false;
      if ((this.ready.get(r.key)??0)>now||!context.inRange(r)) return false;
      // A mobile boss only idles beyond nine cells, outside its spell range.
      // Permit its always-on idle projectile while approaching the player.
      const approach=(context.state==="chase"||r.key==="HT_CLAYMORETRAP"&&context.state==="attack"&&context.contactOnly?.(r))&&r.state==="idle"&&r.condition==="always"&&
        ["NPC_COMBOATTACK","MG_FIREBALL","WZ_METEOR","MG_FROSTDIVER","AS_GRIMTOOTH","HT_CLAYMORETRAP","WZ_STORMGUST"].includes(r.key);
      // A chase cast with no range outside the normal attack radius
      // can only start at contact. Preserve the original roll and event.
      const contact=(r.extra||r.key==="SM_BASH")&&r.state==="chase"&&context.state==="attack"&&context.contactOnly?.(r);
      const counter=["ASC_BREAKER","MG_FROSTDIVER","WZ_METEOR"].includes(r.key)&&r.state==="idle"&&r.condition==="longrangeattacked"&&context.state==="chase";
      // Some tower bosses have a 12-cell attack but a 9-cell idle spell.
      // Accept these rows in range while still enforcing their original reactive gates.
      const raidRange=context.raid&&(r.state==="idle"&&["WZ_METEOR","NPC_EVILLAND","NPC_BLOODDRAIN","AM_DEMONSTRATION","NPC_UNDEADATTACK"].includes(r.key)||
        r.state==="chase"&&r.key==="NPC_POWERUP"&&context.state==="attack");
      if (!raidRange&&!contact&&!counter&&!approach&&r.state!==context.state&&r.state!=="any") return false;
      if (r.condition==="attackpcge") return Number(r.conditionValue)===2&&context.playerAttacked===true;
      if (r.condition==="always") return true;
      if (r.condition==="myhpltmaxrate") return context.hpRate<Number(r.conditionValue)/100;
      // Reactive conditions need real events; never treat them as always.
      return context.reactive?.(r)===true;
    });
    // One roll per skill even if the database has duplicate rows.
    const unique=new Map();
    for(const row of available) if(!unique.has(row.key)||unique.get(row.key).rate<row.rate) unique.set(row.key,row);
    const eligible=[...unique.values()].filter(r=>rng()<Math.max(0,Math.min(1,r.rate/10000)));
    if(!eligible.length)return null;
    const row=eligible[Math.min(eligible.length-1,Math.floor(rng()*eligible.length))];
    this.ready.set(row.key,now+row.delayMs/1000);
    // Skill selection only. Normal attacks keep their own recovery after the warning.
    const castSeconds=context.warningSeconds??(row.castMs??0)/1000;
    this.next=now+(row.templateMob===20891?8:0);
    this.recoverThrough(now+castSeconds);
    return row;
  }
}


// Pandas battle.cpp applies Fire Pillar's flat MATK before its Renewal skill ratio.
export function mvpFirePillarDamage(matk, level) {
  return Math.trunc((matk + 100 + 50 * level) * (40 + 20 * level) / 100);
}

// Pinned Renewal skill_db.yml: Lv11 Meteor uses its special hit/spread
// entries and the last defined duration (Lv10). Storm uses one hit per pulse.
export function mvpWeatherSpell(key, level) {
  if(key==="WZ_METEOR"){
    const pulses=Math.min(7,2+Math.floor(level/2));
    return {pulses,interval:1,hits:level===11?15:pulses,spread:level===11?14:3,rate:125};
  }
  return {pulses:10,interval:.45,hits:1,rate:70+50*level};
}

// Direct weapon attacks use the pinned Renewal skill ranges and ratios.
export function mvpDirectWeaponSkill(key, level) {
  if(key==="CR_SHIELDCHARGE")return {range:3,rate:100+20*level,element:"neutral"};
  if(key==="NPC_GROUNDATTACK"||key==="NPC_WATERATTACK")return {range:7,rate:100*level,element:key==="NPC_GROUNDATTACK"?"earth":"water"};
  if(key==="NPC_BLOODDRAIN")return {range:7,rate:100*level,element:"dark"};
  return null;
}


// All three Renewal bolts deal 100% MATK per hit, with one hit per skill level.
// Keep monster skill levels independent of the player's learning cap.
export function mvpBoltSkill(key, level) {
  const element = {MG_FIREBOLT:"fire",MG_COLDBOLT:"water",MG_LIGHTNINGBOLT:"wind"}[key];
  if (!element || !Number.isInteger(level) || level < 1) return null;
  return {range:9,rate:100,hits:level,element};
}

// Pinned Pandas battle.cpp, Renewal skillratio additions to the base 100%.
// Ratios only: targeting, hit-rate modifiers, area geometry and hit counts
// are separate runtime concerns. Do not clamp monster levels to player caps.
export function mvpAttackRatio(key, level, {outer=false}={}) {
  if (!Number.isInteger(level) || level < 1) return null;
  switch (key) {
    case "MC_MAMMONITE": return 100+50*level;
    case "SM_BASH": return 100+30*level;
    case "SM_MAGNUM": return 100+(outer?10:20)*level;
    case "MG_FIREBALL": {
      const ratio=140+20*level;
      return outer?Math.trunc(ratio*3/4):ratio;
    }
    case "MG_THUNDERSTORM": return 100;
    case "MG_FROSTDIVER": return 100+10*level;
    default: return null;
  }
}

// Fixed profiles for the actual source MVP ranks. Unsupported attacks stay gated.
const fixedMvpAttacks = Object.freeze({
  // Pandas skill_castend_damage_id passes flag 1 for monsters, without player distance.
  "SM_MAGNUM:25": {kind:"weapon",element:"fire",rate:600,hits:1,range:4,radius:128,selfArea:true},
  "SM_MAGNUM:7": {kind:"weapon",element:"fire",rate:240,hits:1,range:2,radius:64,selfArea:true},
  "SM_MAGNUM:9": {kind:"weapon",element:"fire",rate:280,hits:1,range:2,radius:64,selfArea:true},
  "MG_FIREBALL:5": {kind:"magic",element:"fire",rate:240,outerRate:180,hits:1,range:9,radius:64,innerRadius:32},
  "MG_FIREBALL:10": {kind:"magic",element:"fire",rate:340,outerRate:255,hits:1,range:9,radius:64,innerRadius:32},
  "MG_FIREBALL:9": {kind:"magic",element:"fire",rate:320,outerRate:240,hits:1,range:9,radius:64,innerRadius:32},
  "MG_THUNDERSTORM:9": {kind:"magic",element:"wind",rate:100,hits:9,range:9,radius:64,area:true},
  "MC_MAMMONITE:10": {kind:"weapon",element:"neutral",rate:600,hits:1,range:1,radius:40},
  "NPC_PULSESTRIKE:10": {kind:"weapon",element:"neutral",rate:1000,hits:1,range:7,radius:224,selfArea:true},
  "MC_MAMMONITE:22": {kind:"weapon",element:"neutral",rate:1200,hits:1,range:1,radius:40},
  "SM_BASH:10": {kind:"weapon",element:"neutral",rate:400,hits:1,range:1,radius:40},
  "MG_FIREBALL:43": {kind:"magic",element:"fire",rate:1000,outerRate:750,hits:1,range:9,radius:96,innerRadius:64},
  "MG_FROSTDIVER:40": {kind:"magic",element:"water",rate:500,hits:1,range:9,radius:32},

  "NPC_PULSESTRIKE:5": {kind:"weapon",element:"neutral",rate:500,hits:1,range:7,radius:224,selfArea:true},
  "NPC_PULSESTRIKE:2": {kind:"weapon",element:"neutral",rate:200,hits:1,range:7,radius:224,selfArea:true},
  "NPC_PULSESTRIKE:3": {kind:"weapon",element:"neutral",rate:300,hits:1,range:7,radius:224,selfArea:true},
  // Pinned hellsjudgement.cpp adds 100% per level after the first.
  "NPC_HELLJUDGEMENT:2": {kind:"weapon",element:"neutral",rate:200,hits:1,range:14,radius:448,selfArea:true},
  "NPC_HELLJUDGEMENT:4": {kind:"weapon",element:"neutral",rate:400,hits:1,range:14,radius:448,selfArea:true},
  "NPC_HELLJUDGEMENT:5": {kind:"weapon",element:"neutral",rate:500,hits:1,range:14,radius:448,selfArea:true},
  "NPC_HELLJUDGEMENT:10": {kind:"weapon",element:"neutral",rate:1000,hits:1,range:14,radius:448,selfArea:true},


  "WZ_WATERBALL:3": {kind:"magic",element:"water",rate:190,hits:9,range:9,radius:32,hitInterval:.15},
  "WZ_WATERBALL:5": {kind:"magic",element:"water",rate:250,hits:25,range:9,radius:32,hitInterval:.15},
  "WZ_WATERBALL:10": {kind:"magic",element:"water",rate:400,hits:81,range:9,radius:32,hitInterval:.15},
  "AM_DEMONSTRATION:5": {kind:"weapon",element:"fire",rate:200,hits:1,range:9,radius:32,fieldDuration:60,fieldInterval:.5},
  "MG_THUNDERSTORM:20": {kind:"magic",element:"wind",rate:100,hits:20,range:9,radius:96,area:true},

  "NPC_WATERATTACK:5": {kind:"weapon",element:"water",rate:500,hits:1,range:7,radius:40},
});
export function fixedMvpAttack(key, level) {
  if(!Number.isInteger(level)||level<1)return null;
  const physical={kind:"weapon",element:"neutral",rate:100,hits:1,range:7,radius:40};
  // Negative hit counts split the total. Positive counts repeat the full ratio.
  if(key==="NPC_COMBOATTACK"&&level<=10)return {...physical,rate:100+25*level,hits:level+1,splitTotal:true};
  if(key==="NPC_GUIDEDATTACK"&&level<=10)return {...physical,ignoreFlee:true};
  if(key==="NPC_BLEEDING"&&level<=5)return {...physical,range:9};
  if(key==="LK_SPIRALPIERCE"&&level<=5)return {...physical,rate:150+50*level,hits:5,range:4,forceRanged:true};
  if(key==="MG_FROSTDIVER"&&level===9)return {...fixedMvpAttacks["MG_FROSTDIVER:40"],rate:190};
  if(key==="MG_FIREBALL"&&level===7)return {...fixedMvpAttacks["MG_FIREBALL:5"],rate:280,outerRate:210};
  if(key==="NPC_PULSESTRIKE"&&level===1)return {...fixedMvpAttacks["NPC_PULSESTRIKE:2"],rate:100};
  if(key==="SM_MAGNUM"&&[5,10].includes(level))return {...fixedMvpAttacks["SM_MAGNUM:7"],rate:100+20*level};
  if(key==="NPC_HELLJUDGEMENT"&&[6,8].includes(level))return {...fixedMvpAttacks["NPC_HELLJUDGEMENT:5"],rate:100*level};
  if(key==="MG_THUNDERSTORM"&&level===5)return {...fixedMvpAttacks["MG_THUNDERSTORM:9"],hits:5};
  if(key==="AM_DEMONSTRATION"&&level===9)return {...fixedMvpAttacks["AM_DEMONSTRATION:5"],rate:280};
  return fixedMvpAttacks[key+":"+level] ?? null;
}

// PandasWS/Pandas db/re/skill_db.yml 653, skill.cpp UNT_EARTHQUAKE,
// battle.cpp blob 9f4147ec93e880305af61f11fee5136a3fe77e80.
// db/re/mob_skill_db.txt activates 653. This is not a verified 750 implementation.
export function fixedMvpEarthquake(level){
  if(!Number.isInteger(level)||level<1||level>10)return null;
  const cells=[5,7,9,11,13][(level-1)%5];
  const rate=200+100*level+100*Math.floor(level/2)+(level>4?100:0);
  return {rate,radius:cells*32,hits:Math.floor(910/300),interval:.3};
}

// Pandas const.hpp RE_LVL_DMOD(100), only at the battle.cpp call sites.
export function mvpLevelRatio(key,base,level){
  if(!["LK_SPIRALPIERCE","ASC_BREAKER","ASC_METEORASSAULT","CG_ARROWVULCAN","HW_NAPALMVULCAN","PA_PRESSURE","WL_EARTHSTRAIN","NPC_JACKFROST"].includes(key))return base;
  if(!Number.isFinite(level)||level<1)throw new RangeError("Missing MVP level");
  return level>99?Math.trunc(base*level/(key==="NPC_JACKFROST"?150:100)):base;
}

// Half-open rectangles, in cells relative to the locked impact point.
// skill.cpp skill_unit_layout: one cell can belong to only one band per pulse.
// Pandas map_calc_dir_xy / map_foreachindir. Lock the direction once,
// merge consecutive visible cells into non-overlapping warning rectangles.
function mvpDirection(dx,dy){
  const x=Math.abs(dx),y=Math.abs(dy);
  if(dx>=0?x>=3*y:x>3*y)return [Math.sign(dx)||1,0];
  if(dx>=0?y>3*x:y>=3*x)return [0,Math.sign(dy)];
  return [Math.sign(dx),Math.sign(dy)];
}
export function mvpBands(key,area,dx=0,dy=0,length=0,clear){
  if(length>0){
    const [sx,sy]=mvpDirection(dx,dy);
    const bands=[],last=length-1;
    const x0=Math.min(0,sx*last)-Math.abs(sy)*area,x1=Math.max(0,sx*last)+Math.abs(sy)*area;
    const y0=Math.min(0,sy*last)-Math.abs(sx)*area,y1=Math.max(0,sy*last)+Math.abs(sx)*area;
    for(let y=y0;y<=y1;y++){
      let start=null;
      for(let x=x0;x<=x1+1;x++){
        const along=x*sx+y*sy,across=Math.abs(x*sy-y*sx);
        const inside=x<=x1&&along>=0&&along<=(sx&&sy?2:1)*last&&across<=(sx&&sy?2:1)*area;
        if(inside&&(!clear||clear(x,y))){
          if(start===null)start=x;
        }else if(start!==null){
          const width=x-start,middle=(start+x-1)/2;
          const prev=bands.at(-1);
          if(prev&&prev[1]===width&&prev[3]===middle&&prev[0]+(prev[2]+1)/2===y){
            prev[0]+=.5;prev[2]++;
          }else bands.push([y,width,1,middle]);
          start=null;
        }
      }
    }
    return bands;
  }
  switch(key){
    case "MG_FIREWALL":{
      // Direction indices in skill.cpp firewall_unit_pos. Fourth coordinate is x offset.
      const [sx,sy]=mvpDirection(dx,dy);
      if(!sy)return [[0,1,3]];
      if(!sx)return [[0,3,1]];
      const side=Math.sign(dx*dy);
      return [[0,2,1,-side/2],[-1,2,1,side/2],[1,1,1,-side]];
    }
    case "NPC_GRANDDARKNESS":case "CR_GRANDCROSS":
      return [[0,9,1],[-1,5,1],[1,5,1],[-2,3,1],[2,3,1],[-3.5,1,2],[3.5,1,2]];
    case "NPC_EVILLAND": // 3x3 unit layout, each cell affects its square range
      return [[0,2*area+3,2*area+3]];
    // Pandas core.hpp has CIRCULAR_AREA disabled. Cell range includes both edges.
    default:return area>0?[[0,2*area+1,2*area+1]]:null;
  }
}

// Pinned Pandas battle.cpp weapon hit adjustments (before the hit chance cap).
export function mvpHitBonus(key,n){
  switch(key){
    case "SM_BASH":case "KN_PIERCE":return 5*n;
    case "SM_MAGNUM":return 10*n;
    case "NPC_FIREBREATH":case "NPC_ICEBREATH2":case "NPC_ACIDBREATH":case "NPC_DARKNESSBREATH":return 100;
    case "NPC_FIREATTACK":case "NPC_WATERATTACK":case "NPC_WINDATTACK":case "NPC_GROUNDATTACK":
    case "NPC_POISONATTACK":case "NPC_HOLYATTACK":case "NPC_DARKNESSATTACK":case "NPC_TELEKINESISATTACK":
    case "NPC_POISON":case "NPC_SILENCEATTACK":case "NPC_STUNATTACK":case "NPC_PETRIFYATTACK":
    case "NPC_BLEEDING2":case "NPC_BLEEDING":case "NPC_CURSEATTACK":case "NPC_CHANGEUNDEAD":return 20;
    default:return 0;
  }
}
