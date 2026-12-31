const PREFIX = "survivor-solo.";
const OPTIONS = PREFIX + "automation.v1";
const CHARACTERS = PREFIX + "characters.v1";
const ACCOUNT = PREFIX + "account.v1";
const FORMAT = "survivor-solo-save";
const MODES = ["off", "still", "smart", "hunt", "circle"];
const SAVES = /^(?:survivor-solo\.(?:characters\.v1|account\.v1|achievements\.v1|pets\.v1|cosmetics\.v1|profile\.v1|automation\.v1)|(?:survivor-solo\.run|ro-survivors\.stages-seen)\.v1\.[\w-]{1,80})$/;
const SAVE_LIMIT = 10 * 1024 * 1024;
const ZERO = Object.freeze({x: 0, y: 0});
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);

const validId = id => typeof id === "string" && /^[a-zA-Z0-9_-]+$/.test(id);

function normalizeSkillRules(value) {
  if (!record(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([job, rules]) =>
    validId(job) && record(rules)).map(([job, rules]) => [job, Object.fromEntries(
    Object.entries(rules).filter(([id, rule]) => validId(id) && record(rule)).map(([id, rule]) => [
      id, {
        cap: Number.isSafeInteger(rule.cap) && rule.cap > 0 ? rule.cap : null,
        star: rule.star === true,
        banned: rule.banned === true,
        ...normalizeAspects(rule.aspects),
        ...normalizeAspectCaps(rule.aspectCaps),
      },
    ]).filter(([, rule]) => rule.cap !== null || rule.star || rule.banned || rule.aspects || rule.aspectCaps),
  )]));
}

function normalizeCastRules(value) {
  if (!record(value)) return {};
  const result = {};
  for (const [key, rules] of Object.entries(value)) {
    if (!validId(key) || !record(rules) || key === "__proto__") continue;
    const clean = {};
    for (const [id, rule] of Object.entries(rules)) {
      if (!validId(id) || !record(rule) || id === "__proto__") continue;
      const priority = Number.isSafeInteger(rule.priority) && rule.priority > 0 ? rule.priority : 0;
      const interval = Number.isFinite(rule.interval) && rule.interval > 0 ? rule.interval : 0;
      if (priority || interval) clean[id] = {priority, interval};
    }
    if (Object.keys(clean).length) result[key] = clean;
  }
  return result;
}

function normalizePriorities(value) {
  return record(value) ? Object.fromEntries(
    Object.entries(value)
      .filter(([job, order]) => validId(job) && Array.isArray(order))
      .map(([job, order]) => [job, [...new Set(order.filter(validId))]]),
  ) : {};
}

function normalizeExpeditions(value) {
  if(!record(value))return {};
  return Object.fromEntries(Object.entries(value).filter(([id,row])=>validId(id)&&record(row)).map(([id,row])=>{
    const maps=Object.fromEntries(Object.entries(record(row.maps)?row.maps:{}).flatMap(([stage,plan])=>
      validId(stage)&&validId(plan?.sourceId)&&validId(plan?.finalId)
        ? [[stage,{sourceId:plan.sourceId,finalId:plan.finalId}]] : []));
    const potions=Object.fromEntries(Object.entries(record(row.potions)?row.potions:{}).filter(([key,n])=>validId(key)&&[645,656,657].includes(n)));
    const towerItems=Object.fromEntries(["potion","elixir","blessing","dish","deity"]
      .filter(k=>validId(row.towerItems?.[k])).map(k=>[k,row.towerItems[k]]));
    const worldCrow=Object.fromEntries(["GC_DARKCROW","SHC_FATAL_SHADOW_CROW"]
      .filter(k=>typeof row.worldCrow?.[k]==="boolean").map(k=>[k,row.worldCrow[k]]));
    return [id,{maps,...(Object.keys(worldCrow).length?{worldCrow}:{}),
      ...([1,2,3].includes(row.worldSpeed)?{worldSpeed:row.worldSpeed}:{}),
      ...(MODES.includes(row.worldMode)?{worldMode:row.worldMode}:{}),
      ...(Object.keys(towerItems).length?{towerItems}:{}),
      ...([1,2,3].includes(row.towerSpeed)?{towerSpeed:row.towerSpeed}:{}),...(Number.isSafeInteger(row.meal)&&row.meal>0?{meal:row.meal}:{}),...(Object.keys(potions).length?{potions}:{}),stage:validId(row.stage)?row.stage:"",
      ...(["off","on"].includes(row.mado)?{mado:row.mado}:{}),
      ...(typeof row.spirit==="string"&&/^(?:none|(?:fire|water|wind|earth)(?:[23]|2_guard)?|(?:water|wind|earth)_guard|high_(?:fire|water|wind|earth|poison)(?:_guard)?)$/.test(row.spirit)?{spirit:row.spirit}:{}),
      ...(["firebolt","coldbolt","lightning"].includes(row.fist)?{fist:row.fist}:{}),
      ...(["off","water","wind","earth","fire"].includes(row.shape)?{shape:row.shape}:{}),
    ...Object.fromEntries(["crest","enemyCrest"].filter(k=>/^(off|(fire|water|wind|earth)[123])$/.test(row[k])).map(k=>[k,row[k]])),
    ...(["water","wind","earth","fire","dark","holy","clear"].includes(row.fragment)?{fragment:row.fragment}:{}),
      ...(["fire","water","wind","earth","poison"].includes(row.integration)?{integration:row.integration}:{}),
      ...(["earth","wind","water","fire","ghost","dark","holy"].includes(row.wind)?{wind:row.wind}:{}),
      ...(["neutral","fire","water","wind","earth","holy","dark","ghost","poison"].includes(row.arrow)?{arrow:row.arrow}:{}),
      ...(["ro_pr_aspersio","enchant_poison","off"].includes(row.endow)?{endow:row.endow}:{}),
      converter:["fire","water","earth","wind"].includes(row.converter)?row.converter:""}];
  }));
}

// Account-wide preferences use game IDs, never translated labels or item UIDs.
function normalizeLootGoals(value){
  const out={},route=k=>typeof k==="string"&&/^(map|raid):[a-zA-Z0-9_-]{1,96}$/.test(k);
  for(const [key,valid] of [
    ["sellKeep",n=>Number.isSafeInteger(n)&&n>0],
    ["dropGoals",k=>typeof k==="string"&&/^[ec][1-9]\d{0,8}$/.test(k)],
    ["favoriteMaps",route],["recentMaps",route]
  ]){
    if(!Array.isArray(value?.[key]))continue;
    const list=[...new Set(value[key].filter(valid))];
    if(list.length)out[key]=key==="recentMaps"?list.slice(0,12):list;
  }
  if(record(value?.mapVisits)){
    const entries=Object.entries(value.mapVisits).filter(([k,n])=>route(k)&&Number.isSafeInteger(n)&&n>0);
    if(entries.length)out.mapVisits=Object.fromEntries(entries.slice(-512));
  }
  return out;
}

function cleanHudLayout(value){
  if(!record(value))return {};
  const hud={};
  if(value.contrast===true)hud.contrast=true;
  for(const key of ["basic-info","buffs","skillbar","runitems","boss-bar"]){
    const src=value[key];
    if(!record(src))continue;
    const row={};
    if(src.hidden===true)row.hidden=true;
    if(Number.isFinite(src.x)&&Number.isFinite(src.y)){
      row.x=Math.round(Math.max(0,Math.min(100,src.x)));
      row.y=Math.round(Math.max(0,Math.min(100,src.y)));
    }
    for(const [field,min,max] of [["size",70,135],["opacity",35,100]]){
      const n=src[field];
      if(Number.isFinite(n)&&n!==100){
        const v=Math.round(Math.max(min,Math.min(max,n)));
        if(v!==100)row[field]=v;
      }
    }
    if(Object.keys(row).length)hud[key]=row;
  }
  return Object.keys(hud).length?{hudLayout:hud}:{};
}

export function soloSettings(value = {}) {
  return {
    ...normalizeLootGoals(value),
    speed: [1, 2, 3].includes(value?.speed) ? value.speed : 1,
    mode: MODES.includes(value?.mode) ? value.mode : "off",
    ...(value?.adaptiveFx===false?{adaptiveFx:false}:{}),
    ...(value?.impactSounds===false?{impactSounds:false}:{}),
    ...(value?.backgroundEconomy===false?{backgroundEconomy:false}:{}),
    ...cleanHudLayout(value?.hudLayout),
    ...(value?.adaptiveRange===false?{adaptiveRange:false}:{}),
    autoCards: value?.autoCards === true,
    ...(value?.areaSkills===true?{areaSkills:true}:{}),
    ...(record(value?.autoByJob)?{autoByJob:Object.fromEntries(Object.entries(value.autoByJob)
      .filter(([key,v])=>validId(key)&&key!=="__proto__"&&typeof v==="boolean"))}:{}),
    retry: value?.retry === true,
    ...(record(value?.expeditions)?{expeditions:normalizeExpeditions(value.expeditions)}:{}),
    priorities: normalizePriorities(value?.priorities),
    aspectPriorities: normalizePriorities(value?.aspectPriorities),
    castRules: normalizeCastRules(value?.castRules),
    skillRules: normalizeSkillRules(value?.skillRules),
    chestPriorities: normalizePriorities(value?.chestPriorities),
    chestRules: normalizeSkillRules(value?.chestRules),
    ...(value?.panelCollapsed===true?{panelCollapsed:true}:{}),
    ...(validSellRule(value?.sellRule)?{sellRule:value.sellRule}:{}),
    ...(value?.sellSpecial===true?{sellSpecial:true}:{}),
    autoSellQuality: value?.autoSellQuality===5?5:value?.autoSellQuality===4&&validSellRule(value.sellRule)?4:Number.isInteger(value?.autoSellQuality)&&value.autoSellQuality>=0&&value.autoSellQuality<=3?value.autoSellQuality:-1,
    attackDisabled: normalizePriorities(value?.attackDisabled),
    ...(record(value?.climaxLevels)?{climaxLevels:Object.fromEntries(Object.entries(value.climaxLevels)
      .filter(([key,n])=>validId(key)&&key!=="__proto__"&&Number.isInteger(n)&&n>=1&&n<=5))}:{}),
    ...(record(value?.ancillaEnabled)?{ancillaEnabled:Object.fromEntries(Object.entries(value.ancillaEnabled)
      .filter(([key,flag])=>validId(key)&&key!=="__proto__"&&flag===true))}:{}),
    supportDisabled: normalizePriorities(value?.supportDisabled),
    supportPriorities: normalizePriorities(value?.supportPriorities),
  };
}

export function soloPriority(preferences, job, kind = "skill") {
  const orders = kind === "chest" ? preferences.chestPriorities : preferences.priorities;
  return Object.hasOwn(orders, job) ? orders[job] : [];
}

export function pickSoloPriority(offers, priority, idOf) {
  const byId = new Map(offers.map(offer => [idOf(offer), offer]));
  return byId.get(priority.find(id => byId.has(id)));
}

export function soloRules(preferences, job, kind = "skill") {
  const rules = kind === "chest" ? preferences.chestRules : preferences.skillRules;
  return Object.hasOwn(rules, job) ? rules[job] : {};
}

export function soloAllowsSkill(rules, id, rank = 0) {
  const rule = Object.hasOwn(rules, id) && rules[id];
  return !rule || (!rule.banned && (rule.cap === null || rank <= rule.cap));
}

export function pickSoloBuild(offers, priority, rules, idOf) {
  const starred = offers.filter(offer => Object.hasOwn(rules, idOf(offer)) && rules[idOf(offer)].star);
  const choices = starred.length ? starred : offers;
  return pickSoloPriority(choices, priority, idOf) ?? starred[0];
}

// Upgrade preference breaks ties within the selected skill; other skill rules keep precedence.
export const soloUpgradeAspects = Object.freeze(["dmg","count","targets","area","reach","cd","cast","duration","speed","new"]);
function normalizeAspects(raw){
  const aspects=Array.isArray(raw)?[...new Set(raw.filter(key=>soloUpgradeAspects.includes(key)))]:[];
  return aspects.length?{aspects}:{};
}

function normalizeAspectCaps(raw){
  if(!record(raw))return {};
  const caps=Object.entries(raw).filter(([key,n])=>key!=="new"&&soloUpgradeAspects.includes(key)&&Number.isSafeInteger(n)&&n>=0);
  return caps.length?{aspectCaps:Object.fromEntries(caps)}:{};
}

// A compound card can spend two levels of the same aspect. The first part
// counts against the limit while rolling its second part, before it is saved.
export function soloBlockedAspects(caps,history=[],pending=[]){
  const blocked=new Set();
  if(!caps)return blocked;
  const remaining={...caps};
  for(const {aspect} of history)if(Object.hasOwn(remaining,aspect))remaining[aspect]--;
  for(const {aspect} of pending)if(Object.hasOwn(remaining,aspect))remaining[aspect]--;
  for(const [key,n] of Object.entries(remaining))if(n<=0)blocked.add(key);
  return blocked;
}

function aspectRank(card,order){
  const aspects=card.isNew?["new"]:(card.upgrade?.parts??[card.upgrade]).map(part=>part?.aspect);
  const rank=order?.findIndex(key=>aspects.includes(key))??-1;
  return rank<0?Infinity:rank;
}

// Compare every variant of the preferred skill before falling back to other skills.
export function pickSkillUpgrade(cards,preferred,rules,legacy,idOf){
  let best=preferred,rank=Infinity;
  for(const card of cards){
    const id=idOf(card);
    if(preferred&&id!==idOf(preferred))continue;
    const score=aspectRank(card,rules[id]?.aspects??legacy);
    if(score<rank){rank=score;best=card}
  }
  return best;
}

export function pickSoloAspect(offers, order) {
  return offers.reduce((best,card)=>!best||aspectRank(card,order)<aspectRank(best,order)?card:best,undefined);
}

export function chooseSoloBuild(hand, {allows, pick, redraw, constrained}) {
  const choices = hand.filter(allows);
  if (choices.length) return pick(choices);
  if (!constrained) return hand[0] ?? null;
  const refreshed = redraw(allows).filter(allows);
  return refreshed.length ? pick(refreshed) : null;
}

// Keep per-item caps and stars when changing the whole job's chest pool.
export function soloSetChestBans(rules,ids,banned){
  const next={...rules};
  for(const id of ids)next[id]={...rules[id],banned};
  return next;
}

export function soloChestBans(slots,rules,runBans){
  const excluded=new Set(runBans);
  for(const [id,rule] of Object.entries(rules))if(rule.banned)excluded.add(id);
  for(const {item,vals} of slots.values()){
    const cap=rules[item]?.cap;
    if(cap>0&&vals.length>=cap)excluded.add(item);
  }
  return excluded;
}

export function soloChestAllowed(slots, rules, banned, card) {
  const equipped = slots.get(card.slot);
  return (!equipped || equipped.item === card.item) && !banned.has(card.item)
    && soloAllowsSkill(rules, card.item, (equipped?.vals.length ?? 0) + 1);
}

export function readSoloSettings(storage) {
  try {
    return soloSettings(JSON.parse(storage.getItem(OPTIONS)));
  } catch {
    return soloSettings();
  }
}

// Traverse every crossed cell, including both neighbours at a diagonal corner.
// Sampling at fixed distances can miss a thin slice of a blocked cell.
export function soloGridClear(walk,size,x,y,tx,ty){
  if(![x,y,tx,ty,size].every(Number.isFinite)||size<=0||!walk.walkable(x,y)||!walk.walkable(tx,ty))return false;
  let col=Math.floor(x/size),row=Math.floor(y/size);
  const endX=Math.floor(tx/size),endY=Math.floor(ty/size);
  const sx=Math.sign(tx-x),sy=Math.sign(ty-y),dx=Math.abs(tx-x),dy=Math.abs(ty-y);
  const open=(c,r)=>c>=0&&r>=0&&c<walk.w&&r<walk.h&&walk.mask[r*walk.w+c]===1;
  while(col!==endX||row!==endY){
    const a=col===endX?Infinity:Math.abs((col+(sx>0?1:0))*size-x)*dy;
    const b=row===endY?Infinity:Math.abs((row+(sy>0?1:0))*size-y)*dx;
    if(a<=b&&!open(col+sx,row))return false;
    if(b<=a&&!open(col,row+sy))return false;
    if(a<=b)col+=sx;
    if(b<=a)row+=sy;
    if(a===b&&!open(col,row))return false;
  }
  return true;
}
function visiblePoint(walk,p,x,y){
  const clear=walk?.impactClear??walk?.lineClear;
  return !clear||clear.call(walk,p.x,p.y,x,y);
}
export function soloChestPoint(game,x,y){
  const {walk,player:p}=game;
  if(!walk||!p||visiblePoint(walk,p,x,y))return [x,y];
  // Keep the chest on the player's side of the first wall.
  let lo=0,hi=1;
  const dx=x-p.x,dy=y-p.y;
  for(let i=0;i<12;i++){
    const t=(lo+hi)/2;
    if(visiblePoint(walk,p,p.x+dx*t,p.y+dy*t))lo=t;
    else hi=t;
  }
  const t=Math.max(0,lo-12/Math.max(1,Math.hypot(dx,dy)));
  return [p.x+dx*t,p.y+dy*t];
}
const pursuing=new WeakMap(),ignoredUntil=new WeakMap();
const hunting = new WeakMap();
// The encounter roster survives a dodge beyond the local enemy grid.
function encounterBoss(game){
  const last=hunting.get(game)?.target;
  let best=null,priority=0,distance=Infinity;
  for(const e of game.bosses??[]){
    if(e.dead||e.removed||e.hp<=0||e.hiddenUntil>game.time)continue;
    const rank=e===game.towerRun?.boss||e.def?.boss==="mvp"||e.def?.id&&e.def.id===game.script?.survivorSourcePlan?.final?.id?2:1;
    const d=e===last?0:Math.hypot(e.x-game.player.x,e.y-game.player.y);
    if(rank>priority||rank===priority&&d<distance){best=e;priority=rank;distance=d;}
  }
  return best;
}
function pursuitTarget(game, isRanged, hunt) {
  const {player, time} = game;
  const visible = e => visiblePoint(game.walk,player,e.x,e.y);
  const alive = e => !e.dead && !e.removed && !(e.hiddenUntil > time) && !(e.hp <= 0);
  const distance = e => Math.hypot(e.x-player.x,e.y-player.y);
  const saved = hunting.get(game);
  const state = !saved?.boss && saved?.hunt === hunt ? saved : null;
  if (state?.target && alive(state.target) && distance(state.target) <= 560 && visible(state.target))
    return state.target;
  if (state && !state.target && time < state.next) return null;
  let target = null, best = 512;
  for (const e of game.enemiesInRadius(player.x,player.y,best,true)) {
    if (!alive(e) || (!hunt && !isRanged(e))) continue;
    const d = distance(e);
    if (d < best && visible(e)) { target = e; best = d; }
  }
  hunting.set(game,{target,hunt,next:time+0.2});
  return target;
}

export function bossWarningMargin(z,x,y){
  if(!z.box){
    const dx=x-z.x,dy=y-z.y;
    // Native warnings use a line origin, half-angle or inner radius (client id()).
    if(z.kind==="line"){
      const c=Math.cos(z.ang),s=Math.sin(z.ang),along=dx*c+dy*s;
      return Math.max(-along,along-z.len,Math.abs(dy*c-dx*s)-z.w/2);
    }
    const d=Math.hypot(dx,dy);
    if(z.kind==="ring")return Math.max(z.r0-d,d-z.r);
    if(z.kind==="cone"){
      const a=Math.atan2(dy,dx)-z.ang;
      const side=(Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))-z.half)*d;
      // The caster's immediate surroundings are hit regardless of angle.
      return Math.max(d-z.r,Math.min(d-16,side));
    }
    return d-z.r;
  }
  const b=z.box,dx=Math.max(b.x0-x,x-b.x1),dy=Math.max(b.y0-y,y-b.y1);
  return dx>0&&dy>0?Math.hypot(dx,dy):Math.max(dx,dy);
}
export function soloWarningClear(game,x,y){
  if(!game.survivorBossWarnings?.size)return true;
  for(const z of game.survivorBossWarnings){
    if(!z.cancelled&&!z.enemy.dead&&!z.enemy.removed&&bossWarningMargin(z,x,y)<16)return false;
  }
  return true;
}
// Follow the shortest walkable route out of the union of live warnings.
// Cache only the first waypoint briefly. Replan when casts change or a wall blocks it.
const escapeSteps=new WeakMap();
function bossEscape(game){
  const warnings=game.survivorBossWarnings;
  if(!warnings?.size)return null;
  const p=game.player,b=game.bounds,walk=game.walk;
  const zones=[...warnings].filter(z=>!z.cancelled&&!z.enemy.dead&&!z.enemy.removed);
  const margin=(x,y)=>{
    let best=Infinity;
    for(const z of zones)best=Math.min(best,bossWarningMargin(z,x,y));
    return best;
  };
  const initial=margin(p.x,p.y);
  if(initial>=16)return null;
  const clear=(a,x,y)=>{
    if(x<b.x0||x>b.x1||y<b.y0||y>b.y1||!visiblePoint(walk,a,x,y))return false;
    const end=walk?.resolve?.(a.x,a.y,x,y);
    return !end||Math.hypot(end[0]-x,end[1]-y)<1;
  };
  const last=escapeSteps.get(game);
  if(last&&last.until>game.time&&last.zones.length===zones.length&&last.zones.every((z,i)=>z===zones[i])&&
     Math.hypot(last.x-p.x,last.y-p.y)>5&&clear(p,last.x,last.y))return last.move;

  const queue=[{x:p.x,y:p.y,i:0,j:0}],seen=new Set([0]);
  let best=initial,exit=null;
  const step=24;
  for(let k=0;k<queue.length&&k<1800;k++){
    const a=queue[k];
    for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
      const i=a.i+di,j=a.j+dj,key=i*4096+j;
      if(seen.has(key))continue;
      const x=p.x+i*step,y=p.y+j*step;
      if(!clear(a,x,y))continue;
      seen.add(key);
      const next={x,y,i,j,first:a.first??{x,y}};
      queue.push(next);
      const gap=margin(x,y);
      if(gap>best){best=gap;exit=next.first}
    }
    if(best>=24)break;
  }
  if(!exit)return ZERO;
  const dx=exit.x-p.x,dy=exit.y-p.y,d=Math.hypot(dx,dy);
  const move={x:dx/d,y:dy/d};
  escapeSteps.set(game,{...exit,move,zones,until:game.time+.12});
  return move;
}

// Reuse the map's pathfinder. Keep a route through bends even when the
// first leg leads away from a monster. Only follow fully visible segments.
const navigation=new WeakMap();
function terrainMove(game,isRanged,roaming,boss=null){
  const {walk,player:p,time,bounds:b}=game;
  if(!walk?.pathTo)return null;
  let state=navigation.get(game);
  if(!state||state.boss!==boss||state.walk!==walk||time-state.at>2||time<state.at){
    state={walk,boss,x:p.x,y:p.y,at:time,next:0};
    navigation.set(game,state);
  }
  const dist=q=>Math.hypot(q.x-p.x,q.y-p.y);
  const inside=q=>q.x>=b.x0&&q.x<=b.x1&&q.y>=b.y0&&q.y<=b.y1;
  const active=e=>!e.dead&&!e.removed&&!(e.hp<=0)&&!(e.hiddenUntil>time);
  // Measure net movement over a window so short reversals also count as stuck.
  const stalled=time-state.at>.9&&dist(state)<56;
  if(time-state.at>.9){
    Object.assign(state,{x:p.x,y:p.y,at:time});
    if(stalled)state.route=null;
  }
  const follow=()=>{
    const r=state.route;
    if(!r||time>r.until)return null;
    const e=r.enemy;
    if(e&&(!roaming||!active(e)||visiblePoint(walk,p,e.x,e.y)||Math.hypot(e.x-r.x,e.y-r.y)>64))return null;
    const path=r.path;
    while(path.length>1&&visiblePoint(walk,p,path[1].x,path[1].y))path.shift();
    const q=path[0];
    if(!q||dist(q)<2||!visiblePoint(walk,p,q.x,q.y))return null;
    const d=dist(q);
    return {x:(q.x-p.x)/d,y:(q.y-p.y)/d,distance:d};
  };
  const move=follow();
  if(move)return move;
  state.route=null;
  const plan=(q,enemy)=>{
    if(!inside(q)||!walk.walkable(q.x,q.y))return null;
    const path=walk.pathTo(p.x,p.y,q.x,q.y);
    if(!path?.length||!path.every(inside))return null;
    state.route={path,enemy,x:q.x,y:q.y,until:time+3};
    return follow();
  };
  if(boss){
    // Do not fall back to a nearby mob while the boss is behind a wall.
    if(time<state.next)return null;
    state.next=time+.35;
    return plan(boss,boss);
  }
  if(stalled){
    // Prefer an open exit over sliding back and forth along either wall.
    const exits=[];
    for(let i=0;i<16;i++){
      const dx=Math.cos(i*Math.PI/8),dy=Math.sin(i*Math.PI/8);
      for(const d of [160,96,48]){
        const q={x:p.x+dx*d,y:p.y+dy*d};
        if(!inside(q)||!visiblePoint(walk,p,q.x,q.y))continue;
        const space=[[32,0],[-32,0],[0,32],[0,-32]].filter(([x,y])=>
          inside({x:q.x+x,y:q.y+y})&&visiblePoint(walk,q,q.x+x,q.y+y)).length;
        exits.push({...q,score:d+space*40});
        break;
      }
    }
    for(const q of exits.sort((a,b)=>b.score-a.score)){
      const escape=plan(q,null);
      if(escape)return escape;
    }
  }
  if(!roaming||time<state.next)return null;
  state.next=time+.45;
  const candidates=[];
  for(const e of game.enemiesInRadius(p.x,p.y,512,true)){
    if(!active(e))continue;
    if(visiblePoint(walk,p,e.x,e.y))return null;
    candidates.push(e);
  }
  candidates.sort((a,b)=>Number(isRanged(b))-Number(isRanged(a))||dist(a)-dist(b));
  let attempts=0;
  for(const e of candidates){
    if(ignoredUntil.get(e)>time)continue;
    if(++attempts>3)break;
    const step=plan(e,e);
    if(step)return step;
    ignoredUntil.set(e,time+3);
  }
  return null;
}

export function soloMovement(game, mode, isRanged = e => !!e.def?.ranged, projectile = false, band = null) {
  if (mode === "off" || mode === "still") return ZERO;
  const {player} = game;
  const hunt = mode === "hunt", smart = hunt || mode === "smart";
  if(smart){
    const escape=bossEscape(game);
    if(escape){navigation.delete(game);pursuing.delete(game);return escape;}
  }
  const center = game.bounds;
  const normalized = (x, y) => {
    const length = Math.hypot(x, y);
    return length > 0 ? {x: x / length, y: y / length} : ZERO;
  };
  const orbit = {x: Math.cos(game.time * 0.95), y: Math.sin(game.time * 0.95)};
  let desired = orbit;
  const boss=smart&&encounterBoss(game);
  const target = boss || smart && pursuitTarget(game,isRanged,hunt);
  let look=24, threats=null;
  if(boss){
    if(hunting.get(game)?.boss!==boss)hunting.set(game,{target:boss,boss});
    pursuing.delete(game);
  }
  if(boss&&!visiblePoint(game.walk,player,boss.x,boss.y)){
    const step=terrainMove(game,isRanged,true,boss);
    if(!step)return ZERO;
    desired=step;
    look=Math.min(24,step.distance);
  } else if (target) {
    if(boss)navigation.delete(game);
    const dx = target.x-player.x, dy = target.y-player.y;
    const runeLimit=hunt&&boss?game.runes?.huntReach:null;
    const reach=band?Math.min(band.max,runeLimit??Infinity):(projectile?runeLimit??200:55);
    const distance=Math.hypot(dx,dy);
    if(distance<=reach){
      navigation.delete(game);
      // In survival mode, create space for ranged attacks without running out
      // of reach. Do not interrupt a hold position in pursuit mode.
      if(hunt||!band?.min||distance>=band.min||distance===0)return ZERO;
      desired=normalized(-dx,-dy);
      threats=game.enemiesInRadius(player.x,player.y,150,true).filter(e=>!e.dead&&!e.removed&&e.hp!==0&&!(e.hiddenUntil>game.time));
    }else desired=normalized(dx,dy);
  } else if (smart) {
    const enemies = game.enemiesInRadius(player.x, player.y, 150,true);
    let danger = ZERO, closest = 105;
    for (const enemy of enemies) {
      if (hunt || enemy.dead || enemy.removed || enemy.hp<=0 || enemy.hiddenUntil>game.time || !visiblePoint(game.walk,player,enemy.x,enemy.y)) continue;
      const dx = player.x - enemy.x, dy = player.y - enemy.y;
      const distance = Math.hypot(dx, dy);
      (threats??=[]).push(enemy);
      if (distance < closest) {
        closest = distance;
        danger = normalized(dx, dy);
      }
    }
    let loot = ZERO, lootDistance = 300, chosen;
    const last=pursuing.get(game);
    for (const pickup of game.pickups) {
      if (pickup.dead) continue;
      const distance = Math.hypot(pickup.x - player.x, pickup.y - player.y);
      if (distance < lootDistance && !(ignoredUntil.get(pickup)>game.time) && visiblePoint(game.walk,player,pickup.x,pickup.y)) {
        if(game.walk&&last?.pickup===pickup&&game.time-last.at>=1.5&&distance>last.distance-6){
          ignoredUntil.set(pickup,game.time+5);
          continue;
        }
        chosen=pickup;
        lootDistance = distance;
        loot = normalized(pickup.x - player.x, pickup.y - player.y);
      }
    }
    if(closest>=105||threats?.length<2)threats=null;
    if(!chosen||closest<105)pursuing.delete(game);
    else if(chosen!==last?.pickup||lootDistance<=last.distance-6)pursuing.set(game,{pickup:chosen,distance:lootDistance,at:game.time});
    desired = closest < 105 && danger !== ZERO ? danger : loot !== ZERO ? loot : orbit;
  }
  if(smart&&!boss){
    if(game.survivorBossWarnings?.size)navigation.delete(game);
    else {
      const step=terrainMove(game,isRanged,desired===orbit);
      if(step){threats=null;desired=step;look=Math.min(24,step.distance);}
    }
  }
  let safest=ZERO, bestRisk=Infinity;
  for (const turn of [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2, Math.PI]) {
    if((boss||target&&threats)&&turn===Math.PI)break;
    const cos = Math.cos(turn), sin = Math.sin(turn);
    const x = desired.x * cos - desired.y * sin, y = desired.x * sin + desired.y * cos;
    const tx = Math.max(center.x0, Math.min(center.x1, player.x + look * x));
    const ty = Math.max(center.y0, Math.min(center.y1, player.y + look * y));
    const [px, py] = game.walk?.resolve(player.x, player.y, tx, ty) ?? [tx, ty];
    if(smart&&!soloWarningClear(game,px,py))continue;
    if(smart&&game.walk?.impactClear&&(!visiblePoint(game.walk,player,px,py)||
       Math.hypot(px-player.x-look*x,py-player.y-look*y)>1))continue;
    if ((px - player.x) * x + (py - player.y) * y < look/2) continue;
    if(target&&threats&&Math.hypot(target.x-px,target.y-py)<Math.hypot(target.x-player.x,target.y-player.y))continue;
    if(!threats)return {x,y};
    // Score only legal landings during close-range evasion. Preserve the
    // original direction on ties. Penalize crossing through an attacker.
    let risk=0;
    const vx=px-player.x,vy=py-player.y,len2=vx*vx+vy*vy;
    for(const e of threats){
      const dx=e.x-player.x,dy=e.y-player.y;
      const t=Math.max(0,Math.min(1,(dx*vx+dy*vy)/len2));
      const ax=dx-t*vx,ay=dy-t*vy,bx=e.x-px,by=e.y-py;
      risk+=1/(64+ax*ax+ay*ay)+1/(64+bx*bx+by*by);
      if(risk>=bestRisk)break;
    }
    if(risk<bestRisk){bestRisk=risk;safest={x,y}}
  }
  return safest;
}

export function isSoloSaveKey(storage,key) {
  if (!SAVES.test(key)) return false;
  if (!key.startsWith("ro-survivors.")) return true;
  const id = key.split(".").at(-1);
  try {
    return JSON.parse(storage.getItem(CHARACTERS) ?? "[]").some(character => character?.id === id);
  } catch {}
  return false;
}

function saveKeys(storage) {
  return Array.from({length: storage.length}, (_, i) => storage.key(i))
    .filter(key => key && isSoloSaveKey(storage,key));
}

export function exportSoloSave(storage,include=()=>true) {
  const data = Object.fromEntries(saveKeys(storage).filter(include).map(key => [key, storage.getItem(key)]));
  data[CHARACTERS] ??= "[]";
  return JSON.stringify({format: FORMAT, version: 1, data}, null, 2);
}

export function parseSoloSave(text) {
  if (typeof text !== "string" || text.length > SAVE_LIMIT) throw Error("存檔超過容量上限");
  const save = JSON.parse(text);
  if (save?.format !== FORMAT || save.version !== 1 || !record(save.data)) {
    throw Error("存檔格式或版本不相容");
  }
  const values = {};
  for (const [key, raw] of Object.entries(save.data)) {
    if (!SAVES.test(key) || typeof raw !== "string") throw Error("存檔欄位不符");
    values[key] = JSON.parse(raw);
  }
  const characters = values[CHARACTERS];
  if (!Array.isArray(characters) || characters.length > 15) throw Error("角色欄位不符");
  const ids = new Set(), slots = new Set();
  for (const character of characters) {
    if (!record(character) || typeof character.id !== "string" || !/^[\w-]{1,80}$/.test(character.id)
        || typeof character.name !== "string" || !character.name.trim()
        || typeof character.job !== "string" || !record(character.look)
        || !record(character.equipped) || !Number.isInteger(character.slot)
        || character.slot < 0 || character.slot >= 15 || slots.has(character.slot) || ids.has(character.id)) {
      throw Error("角色資料不符，或角色欄位重複");
    }
    ids.add(character.id);
    slots.add(character.slot);
  }
  if (Object.hasOwn(values, ACCOUNT)) {
    const account = values[ACCOUNT];
    if (!record(account) || !Array.isArray(account.inventory) || !record(account.cards)
        || account.inventory.some(item => !record(item) || typeof item.uid !== "string" || !item.uid
          || !Number.isInteger(item.itemId) || (item.cards != null && (!Array.isArray(item.cards)
            || item.cards.some(card => card != null && !Number.isSafeInteger(card)))))
        || new Set(account.inventory.map(item => item.uid)).size !== account.inventory.length
        || Object.values(account.cards).some(count => !Number.isSafeInteger(count) || count < 0)) {
      throw Error("背包或卡片資料不符");
    }
  }
  for (const [key, value] of Object.entries(values)) {
    if (key.startsWith("ro-survivors.stages-seen.v1.")) {
      if (!ids.has(key.split(".").at(-1)) || !Array.isArray(value)) throw Error("關卡紀錄的角色不符");
    } else if (key !== CHARACTERS && !record(value)) {
      throw Error("存檔資料不符");
    }
  }
  return {data: save.data, characterCount: characters.length};
}

export function restoreSoloSave(storage, text, keepLocal=()=>false) {
  const {data, characterCount} = parseSoloSave(text);
  const keys = new Set([...saveKeys(storage).filter(key=>!keepLocal(key)), ...Object.keys(data)]);
  const before = new Map([...keys].map(key => [key, storage.getItem(key)]));
  try {
    for (const key of keys) storage.removeItem(key);
    for (const [key, raw] of Object.entries(data)) storage.setItem(key, raw);
  } catch (error) {
    for (const key of keys) storage.removeItem(key);
    for (const [key, raw] of before) if (raw !== null) storage.setItem(key, raw);
    throw error;
  }
  return characterCount;
}

// Migrate the old shared skill maps before either area can be edited. An
// empty custom list after reset must not inherit ordinary preferences again.
const skillFields=["attackDisabled","supportDisabled","supportPriorities","castRules","climaxLevels","ancillaEnabled"];
function readAreaSettings(storage){
  const prefs=readSoloSettings(storage);
  if(!prefs.areaSkills){
    for(const field of skillFields){
      const map=prefs[field];
      if(!map)continue;
      for(const [key,value] of Object.entries(map))map["custom_"+key]=structuredClone(value);
    }
    prefs.areaSkills=true;
  }
  return prefs;
}

export function bindSoloControls({storage, onSpeed, onCards, onRetry,skillKey,upperRoutes={},onSaveError,historyOwner}) {
  const select = id => document.getElementById(id);
  let preferences = readAreaSettings(storage);
  const speed = select("solo-speed"), mode = select("solo-movement");
  const quick = select("solo-card-toggle"), quickRetry = select("solo-retry-toggle");
  const sell = select("solo-auto-sell"), quickSell = select("solo-battle-sell");
  quickSell.replaceChildren(...Array.from(sell.options, option => option.cloneNode(true)));
  const special=[select("solo-sell-special"),select("solo-battle-special")].filter(Boolean);
  const cards = select("solo-auto-cards"), retry = select("solo-auto-retry");
  const stop = select("solo-stop-retry");
  const pace=select("solo-pace");
  pace.onclick=()=>update({panelCollapsed:!preferences.panelCollapsed});
  // The editor can inspect either area without changing the running game's
  // quick switch. Keep legacy (ordinary) keys so existing saves still work.
  let activeJob,editorJob;
  const cardFields=["priorities","aspectPriorities","skillRules","chestPriorities","chestRules"];
  const baseJob=(c,legacy)=>c?.emperor?"star_emperor":c?.advanced?"high_"+c.rebirthJob+"_"+c.job:legacy;
  const jobId=(c,legacy)=>typeof c==="string"?c:c.upperJob??baseJob(c,legacy);
  const areaKey=(job,custom)=>custom?"custom_"+job:job;
  function cardProfiles(c,legacy){
    const saved=preferences.autoByJob??{default:preferences.autoCards};
    const registered=key=>Object.hasOwn(saved,key)||cardFields.some(field=>Object.hasOwn(preferences[field],key));
    // Cards and chests are shared by job across the roster. Only a new
    // tier inherits both areas. False and explicitly cleared orders count.
    const current=jobId(c,legacy);
    const previous=Object.values(upperRoutes).find(([,fourth])=>fourth===current)?.[0];
    const job=[current,previous,baseJob(c,legacy),legacy].find(key=>
      validId(key)&&(registered(key)||registered(areaKey(key,true))))??current;
    function snapshot(key,fallback){
      const result={autoCards:saved[key]??fallback};
      for(const field of cardFields){
        const empty=field.endsWith("Rules")?{}:[];
        result[field]=structuredClone(preferences[field][key]??empty);
      }
      return result;
    }
    const normal=snapshot(job,saved.default??false),key=areaKey(job,true);
    const custom=registered(key)?snapshot(key,normal.autoCards):structuredClone(normal);
    // Skill settings already follow the character and its rebirth route.
    if(c?.job&&skillKey){
      for(const profile of [normal,custom]){
        const id=skillKey(c,profile===custom);
        if(!id)continue;
        profile.skills=structuredClone({
          attackDisabled:preferences.attackDisabled[id]??[],
          supportDisabled:preferences.supportDisabled[id]??[],
          supportPriorities:preferences.supportPriorities[id]??[],
          castRules:preferences.castRules[id]??{},
          climaxLevel:preferences.climaxLevels?.[id]??null,
          ancillaEnabled:preferences.ancillaEnabled?.[id]===true
        });
      }
    }
    return {normal,custom};
  }
  function profilePatch(job,profiles){
    const patch={autoByJob:{...preferences.autoByJob,default:preferences.autoByJob?.default??preferences.autoCards}};
    for(const field of cardFields)patch[field]={...preferences[field]};
    for(const name of ["normal","custom"]){
      const key=areaKey(job,name==="custom"),profile=profiles[name];
      if(typeof profile?.autoCards!=="boolean")throw Error("套組的選卡設定不完整");
      patch.autoByJob[key]=profile.autoCards;
      for(const field of cardFields){
        const value=profile[field];
        if(!(field.endsWith("Rules")?record(value):Array.isArray(value)))throw Error("套組的選卡規則不完整");
        if(Object.keys(value).length)patch[field][key]=value;
        else delete patch[field][key];
      }
    }
    return patch;
  }
  function setJob(c,legacy,custom=false){
    const job=jobId(c,legacy);
    if(!validId(job))return;
    const key=areaKey(job,custom);
    editorJob=undefined;
    const saved=preferences.autoByJob??{};
    if(!Object.hasOwn(saved,job)||!Object.hasOwn(saved,areaKey(job,true))){
      const patch=profilePatch(job,cardProfiles(c,legacy));
      activeJob=key;
      update({...patch,autoCards:patch.autoByJob[key]},false);
    }else if(activeJob!==key){
      activeJob=key;
      update({autoCards:saved[key]},false);
    }else cards.checked=preferences.autoCards;
    return key;
  }
  function editCards(c,legacy,custom){
    const job=jobId(c,legacy);
    if(activeJob!==job&&activeJob!==areaKey(job,true))setJob(c,legacy);
    editorJob=areaKey(job,custom);
    cards.checked=preferences.autoByJob?.[editorJob]??preferences.autoCards;
    return editorJob;
  }
  function applyCardProfiles(c,legacy,profiles){
    const job=jobId(c,legacy);
    if(!validId(job))throw Error("無法辨識套組職業");
    const patch=profilePatch(job,profiles);
    // Old sets carry just the two card profiles. Never clear skills when
    // those snapshots are missing. Explicitly empty new snapshots do clear.
    for(const area of ["normal","custom"]){
      const skills=profiles[area].skills;
      if(skills===undefined)continue;
      const id=skillKey?.(c,area==="custom");
      if(!validId(id)||!record(skills)||!Array.isArray(skills.attackDisabled)||
          !Array.isArray(skills.supportDisabled)||!Array.isArray(skills.supportPriorities)||
          !record(skills.castRules)||typeof skills.ancillaEnabled!=="boolean"||
          ![null,1,2,3,4,5].includes(skills.climaxLevel))throw Error("套組的技能設定不完整");
      for(const field of skillFields){
        const map=patch[field]??={...preferences[field]};
        const value=field==="climaxLevels"?skills.climaxLevel:skills[field];
        const filled=Array.isArray(value)?value.length:record(value)?Object.keys(value).length:value;
        if(filled)map[id]=value;
        else delete map[id];
      }
    }
    // This is the last part of the equipment-set transaction. Only expose
    // the new settings once the same bytes can be read back.
    const key=activeJob===areaKey(job,true)?activeJob:job;
    const next=soloSettings({...preferences,...patch,autoCards:patch.autoByJob[key]});
    if(!commitSettings(next,true))throw Error("技能、選卡與寶箱設定儲存失敗");
    activeJob=key;editorJob=undefined;
    renderControls();
  }

  // Keep only the edited map entries, never an inventory, roster or whole save.
  // A tab-local history is partitioned by signed-in account and not cloud-synced.
  let history=[],owner;
  const tracked=[...cardFields,...skillFields,"autoByJob"];
  function historyKey(){
    const id=historyOwner?.();
    return id?"survivor.settings.undo."+id:null;
  }
  function loadHistory(){
    const key=historyKey();
    if(owner===key)return;
    owner=key;history=[];
    if(!key)return;
    try{
      const items=JSON.parse(sessionStorage.getItem(key));
      if(Array.isArray(items))history=items.slice(-8).filter(item=>Array.isArray(item?.changes)&&item.changes.length&&
        item.changes.every(v=>Array.isArray(v)&&tracked.includes(v[0])&&validId(v[1])&&v[1]!=="__proto__"&&v[1]!=="default"));
    }catch{}
  }
  function persistHistory(){
    if(!owner)return;
    try{
      while(history.length>1&&JSON.stringify(history).length>300000)history.shift();
      sessionStorage.setItem(owner,JSON.stringify(history));
    }catch{try{sessionStorage.removeItem(owner)}catch{}}
  }
  function backup(before,after){
    const changes=[];
    for(const field of tracked){
      const old=before[field]??{},next=after[field]??{};
      for(const key of new Set([...Object.keys(old),...Object.keys(next)])){
        if(key==="default"||key==="__proto__")continue;
        if(JSON.stringify(old[key])!==JSON.stringify(next[key]))changes.push([field,key,old[key]??null,next[key]??null]);
      }
    }
    if(!changes.length)return;
    loadHistory();
    history.push({time:Date.now(),changes:structuredClone(changes)});
    if(history.length>8)history.shift();
    persistHistory();
  }
  function undoIndex(c,legacy){
    if(!c?.job)return -1;
    loadHistory();
    const job=jobId(c,legacy),keys=[job,areaKey(job,true),skillKey?.(c,false),skillKey?.(c,true)];
    return history.findLastIndex(item=>item.changes.every(([field,key,,value])=>
      keys.includes(key)&&JSON.stringify(preferences[field]?.[key]??null)===JSON.stringify(value)));
  }
  function undoInfo(c,legacy){
    const i=undoIndex(c,legacy),item=history[i];
    if(!item)return null;
    const fields=new Set(item.changes.map(row=>row[0]));
    return {time:item.time,areas:[...new Set(item.changes.map(row=>row[1].startsWith("custom_")?"自創":"普通"))],
      shared:[...fields].some(field=>!skillFields.includes(field)),
      skills:[...fields].some(field=>skillFields.includes(field))};
  }
  function undo(c,legacy){
    const i=undoIndex(c,legacy);
    if(i<0)return false;
    const patch={};
    for(const [field,key,value] of history[i].changes){
      const map=patch[field]??={...preferences[field]};
      if(value===null)delete map[key];else map[key]=value;
    }
    const live=preferences.autoCards;
    if(activeJob&&patch.autoByJob)patch.autoCards=patch.autoByJob[activeJob]??patch.autoByJob.default??false;
    if(!update(patch,false))return false;
    history.splice(i,1);persistHistory();
    if(live!==preferences.autoCards)onCards?.(preferences.autoCards);
    return true;
  }
  function commitSettings(next,remember){
    const raw=JSON.stringify(next);
    let before,wrote=false;
    try{
      before=storage.getItem(OPTIONS);
      if(raw!==before){
        wrote=true;storage.setItem(OPTIONS,raw);
        if(storage.getItem(OPTIONS)!==raw)throw Error("verify");
      }
    }catch{
      if(wrote)try{if(before===null)storage.removeItem(OPTIONS);else storage.setItem(OPTIONS,before)}catch{}
      onSaveError?.();
      return false;
    }
    if(wrote&&remember)try{backup(preferences,next)}catch{}
    preferences=next;
    if(wrote&&typeof window!=="undefined")window.dispatchEvent(new CustomEvent("survivor-save-changed",{detail:OPTIONS}));
    return true;
  }
  function update(record,remember=true) {
    if(activeJob&&typeof record.autoCards==="boolean")
      record={...record,autoByJob:{...(record.autoByJob??preferences.autoByJob),[activeJob]:record.autoCards}};
    const changed=Object.keys(record);
    const ok=!changed.length||commitSettings(soloSettings({...preferences,...record}),remember&&changed.some(k=>tracked.includes(k)));
    renderControls();
    return ok;
  }
  function renderControls(){
    pace.setAttribute("aria-expanded",String(!preferences.panelCollapsed));
    // Tower and world boss borrow both selectors while saving their own preferences.
    if(!select("solo-battle-options")?.classList?.contains("tower-controls")){
      speed.value = String(preferences.speed);
      mode.value = preferences.mode;
    }
    cards.checked = preferences.autoByJob?.[editorJob]??preferences.autoCards;
    quick.setAttribute("aria-checked",String(preferences.autoCards));
    quickRetry.setAttribute("aria-checked",String(preferences.retry));
    retry.checked = preferences.retry;
    stop.checked = preferences.retry;
    for(const box of special)box.checked=!!preferences.sellSpecial;
    quickSell.value = sell.value = String(preferences.autoSellQuality);
  }
  for(const box of special)box.onchange=()=>update({sellSpecial:box.checked});
  for (const input of [quickSell,sell]) input.onchange=()=>{
    const value=Number(input.value);
    if(value===4){input.value=String(preferences.autoSellQuality);input.dispatchEvent(new Event("sale-rule",{bubbles:true}));}
    else update({autoSellQuality:value});
  };
  speed.onchange = () => { update({speed: Number(speed.value)}); onSpeed(preferences.speed); };
  mode.onchange = () => update({mode: mode.value});
  function setCards(enabled) { if(update({autoCards:enabled})) onCards(enabled); }
  cards.onchange = () => {
    if(editorJob&&editorJob!==activeJob)
      update({autoByJob:{...preferences.autoByJob,[editorJob]:cards.checked}});
    else setCards(cards.checked);
  };
  quick.onclick = () => setCards(!preferences.autoCards);
  function setRetry(enabled) { if(update({retry:enabled})) onRetry(); }
  quickRetry.onclick = () => setRetry(!preferences.retry);
  for (const input of [retry,stop]) input.onchange = () => setRetry(input.checked);
  update({});
  return {get preferences() { return preferences; }, update, setJob, editCards, cardProfiles, applyCardProfiles, undoInfo, undo,
    restore(){activeJob=editorJob=owner=undefined;history=[];preferences=readAreaSettings(storage);update({})}};
}

 // Only fresh, identified, unmodified drops are eligible. Unknown prices are kept.
export const saleStats=["str","agi","vit","int","dex","luk"];
export function validSellRule(rule){
  if(!rule||![1,2,3].includes(rule.need)||!record(rule.stats))return false;
  const keys=Object.keys(rule.stats);
  return keys.length>=rule.need&&keys.every(k=>saleStats.includes(k)&&Number.isInteger(rule.stats[k])&&rule.stats[k]>0&&rule.stats[k]<=5);
}
export function keepByAffix(item,rule){
  if(!validSellRule(rule)||item.unid||!Array.isArray(item.affixes)||!item.affixes.length)return true;
  return Object.keys(rule.stats).filter(k=>item.affixes.some(a=>a.stat===k&&a.value>=rule.stats[k])).length>=rule.need;
}
import {baseGear as capsuleCatalog,ltGear} from "./survivor-tw-gacha.mjs";
export const throneDrops=[...Array.from({length:12},(_,i)=>980100+i),470484,470485,470486,470487,470488,491124,491125,491126,491127,491128];
// Only the 18 mine drops enter loot rolls. The 19 blueprint results are special gear only.
const mineDropIds=[1867,2058,13346,16099,18190,21054,26162,26215,28045,28140,28635,28771,28772,32026,32110,32303,32352,550006];
const specialWeaponIds=new Set([...mineDropIds,510189,510191,620057,510193,620059,520055,510205,520072,650028,500055,510076,580033,650046,500094,650047,550133,550152,580075,28789,510172,650058,550177,550090,550131,550132,550134,550135,550174,550178,640065,550244,550246,540114,840039,540119,570090,580090,590111,590112,550195,550196,650061,570111,580110,800055,560105,590142,700148,500166,640080,610105,600091,510242,540154,540153,500165,550245,650069,550243,530060,560072,640054,630049,700108,540094,28785,510165,510166,500107,600054,610064,610065,630041,640049,640050,700092,700093,700094,500092,500093,510139,530054,540082,540083,560060,560061,590080,600030,610041,630019,640034,700059,500054,510075,520021,530034,540056,550089,560037,590047,450270,450271,470197,470198,480283,480284,550156,550130,540081,620043,620037,590079,620019,590048,540096,540079,540080,570075,570062,570063,570032,800042,810040,840032,800015,810015,820011,830015,840010,580061,580062,600056,500119,630059,590081,510140,700117,810048,650048,550137,530071,620038,540109,610084,570086,560080,640051,580086,600071,530072,590107,610085,510192,640064,560081,700119,540111,500120,530074,540115,630060,640067,700121,610089,560088,700127,550176,620058,540110,570087,810049,580087]);
export function isSpecialDrop(id){return specialWeaponIds.has(+id)||throneDrops.includes(+id)}
const convertedMineIds=[500056,510077,510105,510106,530035,540058,550091,550092,560038,570033,580034,590049,600031,610042,620020,640035,650029,700060,800016];
const capsuleGearIds=new Set([400999,401195,401175,590116,401340,520060,400541,400545,490938,490961,400987,400991,400544,400546,490962,491056,550155,550159,400990,400992,401060,401220,401447,401554,550187,550197,550228,550235,...convertedMineIds,...specialWeaponIds,...capsuleCatalog.map(g=>g.id),...ltGear.map(g=>g.id),400975,400976,400978,400979,400980,400981,400983,400984,400985,400989,
  ...throneDrops,480968,491142,490088,490452,490103,490189,490467,490468,2541,480115,400723,400724,400529,400530,400532,400533,400534,400535,400537,400538,400539,400543,490905,490958,490959,490960,490963,490964,490965,490974,491015,491055,
  401058,530076,401059,510199,401115,28145,401116,700125,401117,500134,401118,550190,401119,560086,401120,540122,401171,610093,401172,550194,401173,500136,401174,570093,580093,401216,630066,401217,540125,401218,650062,401219,830047,
  401339,530087,401391,550215,401393,500159,401401,700142,401448,540142,401524,540147,401523,510234,510235,401525,650067,401551,600088,401552,700145,401553,560102,986616,986716,986617,986817,401338,590124,401446,550227,986717,986618,986718,400977,400982,400986,400988,400531,400536,400540,400542,490973,490906,491016,490939]);
export function isCapsuleEquipment(id){return capsuleGearIds.has(Number(id))}

export function autoSellRunLoot(loot,limit,priceOf,balance=0,rule,sellSpecial=false,sellKeep){
  const protect=Array.isArray(sellKeep)&&sellKeep.length?new Set(sellKeep):null;
  const ordinary=Number.isInteger(limit)&&limit>=0&&limit<=5&&(limit!==4||validSellRule(rule));
  const kept=[];let zeny=0,count=0;
  for(const item of loot){
    const quality=item?.quality;
    const id=item?.itemId??item?.id;
    if(protect?.has(Number(id))){kept.push(item);continue}
    const eligible=isCapsuleEquipment(id)?sellSpecial===true&&isSpecialDrop(id):ordinary&&Number.isInteger(quality)&&quality>=0&&(limit===5||quality<=limit)&&(limit!==4||!keepByAffix(item,rule));
    const price=eligible&&!item.safe&&!item.unid&&!item.refine&&!item.cards?.some(Boolean)&&!item.jewels?.some(Boolean)?priceOf(item):null;
    if(!Number.isSafeInteger(price)||price<=0||!Number.isSafeInteger(balance+zeny+price)){kept.push(item);continue;}
    zeny+=price;count++;
  }
  return {kept,zeny,count};
}

// 1:1 settlement. For runs saved before gross earnings were tracked, only
// the unspent balance can be recovered.
export function runZenyIncome(game){
  const amount=game.survivorEarnedZeny??game.zeny??0;
  return Number.isFinite(amount)&&amount>=0&&Number.isSafeInteger(Math.floor(amount))?Math.floor(amount):0;
}

// Each retry carries only grouped totals, never previous games or inventory objects.
export function retryLootSnapshot(previous,game,sale,shadowBook={}) {
  const items=new Map(previous?.items);
  function add(kind,id,quality=null){
    const key=[kind,id,quality].join(":");
    const row=items.get(key);
    items.set(key,{kind,id,quality,count:(row?.count??0)+1});
  }
  // Shadow stock settles through raidMaterials, independently of kept/sold gear.
  for(const id of game.raidDrops??[]){
    if(shadowBook[id])add("影子裝備",id);
    else if(id===1001253||id>=982001&&id<=982172)add("材料",id);
  }
  for(const id of game.runCards??[])add("卡片",id);
  for(const id of game.runEggs??[])add("寵物蛋",id);
  for(const gear of sale?.kept??game.runLoot??[])add("裝備",gear.id,gear.quality);
  const sales=sale?.zeny??0;
  return {items,runs:(previous?.runs??0)+1,sales:(previous?.sales??0)+sales,
    zeny:(previous?.zeny??0)+runZenyIncome(game)+sales};
}

// Keep redeemed cash spendable until the next actual income, even across reloads.
const zenyTokenValue=100000000,zenyThreshold=1000000000;
export function zenyAvailable(wallet){
  const cash=wallet.zeny??0,tokens=wallet.zenyTokens??0;
  if(!Number.isSafeInteger(cash)||cash<0||!Number.isSafeInteger(tokens)||tokens<0)return -1;
  return Math.min(Number.MAX_SAFE_INTEGER,cash+tokens*zenyTokenValue);
}
export function spendZeny(wallet,cost){
  if(!Number.isSafeInteger(cost)||cost<0||cost>zenyAvailable(wallet))return false;
  if(!cost)return true;
  const gap=cost-(wallet.zeny??0);
  if(gap>0){
    wallet.zenyTokens-=Math.ceil(gap/zenyTokenValue);
    wallet.zeny=(zenyTokenValue-gap%zenyTokenValue)%zenyTokenValue;
  }else wallet.zeny=gap===0?0:-gap;
  if(wallet.zeny<=zenyThreshold)delete wallet.redeemedCash;
  else if(wallet.redeemedCash>wallet.zeny)wallet.redeemedCash=wallet.zeny;
  return true;
}
export function bankSurplusZeny(account){
  const cash=account.zeny??0,tokens=account.zenyTokens??0;
  if(!Number.isSafeInteger(cash)||cash<0||!Number.isSafeInteger(tokens)||tokens<0)throw RangeError("存檔金額超出範圍");
  if(cash<=zenyThreshold){delete account.redeemedCash;return 0}
  if(cash<=account.redeemedCash){account.redeemedCash=cash;return 0}
  const count=Math.ceil((cash-zenyThreshold)/zenyTokenValue);
  if(!Number.isSafeInteger(tokens+count))throw RangeError("代幣超出範圍");
  delete account.redeemedCash;
  account.zenyTokens=tokens+count;
  account.zeny=cash-count*zenyTokenValue;
  return count;
}
export function redeemZenyToken(account){
  if(!Number.isSafeInteger(account.zenyTokens)||account.zenyTokens<1||!Number.isSafeInteger(account.zeny+zenyTokenValue))return false;
  account.zenyTokens--;
  account.zeny+=zenyTokenValue;
  if(account.zeny>zenyThreshold)account.redeemedCash=account.zeny;
  return true;
}
