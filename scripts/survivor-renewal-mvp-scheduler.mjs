// Pure MVP skill scheduling. Time is simulation time in seconds.
export class RenewalMvpScheduler {
  constructor(rows, supported, {interval=1, gcd=2.2}={}) {
    this.rows=rows.filter(r=>!r.policy.startsWith("disabled")&&supported.has(r.key));
    this.interval=interval; this.gcd=gcd; this.next=0; this.ready=new Map();
  }
  choose(now, context, rng=Math.random) {
    if (!Number.isFinite(now)||now<this.next||context.blocked||!context.hasTarget) return null;
    this.next=now+this.interval;
    const available=this.rows.filter(r=>{
      // Filter before rolling so exhausted Heal cannot take another skill's turn.
      if (r.key==="AL_HEAL"&&context.heal&&(context.heal.casts>=3||context.heal.readyAt>now)) return false;
      if ((this.ready.get(r.key)??0)>now||!context.inRange(r)) return false;
      if (r.state!==context.state&&r.state!=="any") return false;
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
    this.next=now+Math.max(this.gcd,row.castMs/1000);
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
  "SM_MAGNUM:7": {kind:"weapon",element:"fire",rate:240,hits:1,range:4,radius:128,selfArea:true},
  "MG_FIREBALL:5": {kind:"magic",element:"fire",rate:240,outerRate:180,hits:1,range:9,radius:64,innerRadius:32},
  "MG_FIREBALL:9": {kind:"magic",element:"fire",rate:320,outerRate:240,hits:1,range:9,radius:64,innerRadius:32},
  "MG_THUNDERSTORM:9": {kind:"magic",element:"wind",rate:100,hits:9,range:9,radius:96,area:true},
  "MC_MAMMONITE:22": {kind:"weapon",element:"neutral",rate:1200,hits:1,range:1,radius:40},
  "SM_BASH:10": {kind:"weapon",element:"neutral",rate:400,hits:1,range:1,radius:40},
  "MG_FIREBALL:43": {kind:"magic",element:"fire",rate:1000,outerRate:750,hits:1,range:9,radius:64,innerRadius:32},
  "MG_FROSTDIVER:40": {kind:"magic",element:"water",rate:500,hits:1,range:9,radius:32},
  "NPC_GUIDEDATTACK:5": {kind:"weapon",element:"neutral",rate:100,hits:1,range:7,radius:40,ignoreFlee:true},
  "NPC_PULSESTRIKE:5": {kind:"weapon",element:"neutral",rate:500,hits:1,range:7,radius:224,selfArea:true},
  // Pinned hellsjudgement.cpp adds 100% per level after the first.
  "NPC_HELLJUDGEMENT:4": {kind:"weapon",element:"neutral",rate:400,hits:1,range:14,radius:448,selfArea:true},
  "NPC_HELLJUDGEMENT:5": {kind:"weapon",element:"neutral",rate:500,hits:1,range:14,radius:448,selfArea:true},
  "NPC_HELLJUDGEMENT:10": {kind:"weapon",element:"neutral",rate:1000,hits:1,range:14,radius:448,selfArea:true},
  "NPC_COMBOATTACK:2": {kind:"weapon",element:"neutral",rate:150,hits:3,range:7,radius:40,splitTotal:true},
  "NPC_BLEEDING:5": {kind:"weapon",element:"neutral",rate:100,hits:1,range:9,radius:40},
  "WZ_WATERBALL:3": {kind:"magic",element:"water",rate:190,hits:9,range:9,radius:32,hitInterval:.15},
  "WZ_WATERBALL:5": {kind:"magic",element:"water",rate:250,hits:25,range:9,radius:32,hitInterval:.15},
  "WZ_WATERBALL:10": {kind:"magic",element:"water",rate:400,hits:25,range:9,radius:32,hitInterval:.15},
  "AM_DEMONSTRATION:5": {kind:"weapon",element:"fire",rate:200,hits:1,range:9,radius:32,fieldDuration:60,fieldInterval:.5},
  "MG_THUNDERSTORM:20": {kind:"magic",element:"wind",rate:100,hits:20,range:9,radius:96,area:true},
  "LK_SPIRALPIERCE:5": {kind:"weapon",element:"neutral",rate:200,hits:5,range:4,radius:40,forceRanged:true},
  "NPC_WATERATTACK:5": {kind:"weapon",element:"water",rate:500,hits:1,range:7,radius:40},
});
export function fixedMvpAttack(key, level) {
  return fixedMvpAttacks[key+":"+level] ?? null;
}

// Fixed source ranks: Earthquake uses the legacy physical base in pinned Pandas.
// The source explicitly notes that the Renewal-specific variant is unimplemented.
export function fixedMvpEarthquake(level) {
  if(level===2)return {rate:500,radius:7*32,hits:3,interval:.3};
  if(level===5)return {rate:1000,radius:13*32,hits:3,interval:.3};
  return null;
}
