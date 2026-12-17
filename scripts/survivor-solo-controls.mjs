const PREFIX = "survivor-solo.";
const OPTIONS = PREFIX + "automation.v1";
const CHARACTERS = PREFIX + "characters.v1";
const ACCOUNT = PREFIX + "account.v1";
const FORMAT = "survivor-solo-save";
const MODES = ["off", "still", "smart", "circle"];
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
    return [id,{maps,stage:validId(row.stage)?row.stage:"",
      converter:["fire","water","earth","wind"].includes(row.converter)?row.converter:""}];
  }));
}

export function soloSettings(value = {}) {
  return {
    speed: [1, 2, 3].includes(value?.speed) ? value.speed : 1,
    mode: MODES.includes(value?.mode) ? value.mode : "off",
    autoCards: value?.autoCards === true,
    retry: value?.retry === true,
    ...(record(value?.expeditions)?{expeditions:normalizeExpeditions(value.expeditions)}:{}),
    priorities: normalizePriorities(value?.priorities),
    aspectPriorities: normalizePriorities(value?.aspectPriorities),
    castRules: normalizeCastRules(value?.castRules),
    skillRules: normalizeSkillRules(value?.skillRules),
    chestPriorities: normalizePriorities(value?.chestPriorities),
    chestRules: normalizeSkillRules(value?.chestRules),
    ...(value?.panelCollapsed===true?{panelCollapsed:true}:{}),
    autoSellQuality: Number.isInteger(value?.autoSellQuality)&&value.autoSellQuality>=0&&value.autoSellQuality<=3?value.autoSellQuality:-1,
    attackDisabled: normalizePriorities(value?.attackDisabled),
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

// Track one visible shooter through a crowd. Avoid scanning the full area every frame.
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
function shooter(game, isRanged) {
  const {player, time} = game;
  const visible = e => visiblePoint(game.walk,player,e.x,e.y);
  const alive = e => !e.dead && !e.removed && !(e.hiddenUntil > time) && !(e.hp <= 0);
  const distance = e => Math.hypot(e.x-player.x,e.y-player.y);
  const state = hunting.get(game);
  if (state?.target && alive(state.target) && distance(state.target) <= 560 && visible(state.target))
    return state.target;
  if (state && !state.target && time < state.next) return null;
  let target = null, best = 512;
  for (const e of game.enemiesInRadius(player.x,player.y,best)) {
    if (!alive(e) || !isRanged(e)) continue;
    const d = distance(e);
    if (d < best && visible(e)) { target = e; best = d; }
  }
  hunting.set(game,{target,next:time+0.2});
  return target;
}

export function soloMovement(game, mode, isRanged = e => !!e.def?.ranged, projectile = false) {
  if (mode === "off" || mode === "still") return ZERO;
  const {player} = game;
  const center = game.bounds;
  const normalized = (x, y) => {
    const length = Math.hypot(x, y);
    return length > 0 ? {x: x / length, y: y / length} : ZERO;
  };
  const orbit = {x: Math.cos(game.time * 0.95), y: Math.sin(game.time * 0.95)};
  let desired = orbit;
  const target = mode === "smart" && shooter(game,isRanged);
  if (target) {
    const dx = target.x-player.x, dy = target.y-player.y;
    // Stay inside even the fist's 70px reach. Projectile users can fire from farther away.
    if (Math.hypot(dx,dy) <= (projectile ? 200 : 55)) return ZERO;
    desired = normalized(dx,dy);
  } else if (mode === "smart") {
    const enemies = game.enemiesInRadius(player.x, player.y, 150);
    let danger = ZERO, closest = 105;
    for (const enemy of enemies) {
      if (enemy.dead || !visiblePoint(game.walk,player,enemy.x,enemy.y)) continue;
      const dx = player.x - enemy.x, dy = player.y - enemy.y;
      const distance = Math.hypot(dx, dy);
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
    if(!chosen||closest<105)pursuing.delete(game);
    else if(chosen!==last?.pickup||lootDistance<=last.distance-6)pursuing.set(game,{pickup:chosen,distance:lootDistance,at:game.time});
    desired = closest < 105 && danger !== ZERO ? danger : loot !== ZERO ? loot : orbit;
  }
  for (const turn of [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2, Math.PI]) {
    const cos = Math.cos(turn), sin = Math.sin(turn);
    const x = desired.x * cos - desired.y * sin, y = desired.x * sin + desired.y * cos;
    const tx = Math.max(center.x0, Math.min(center.x1, player.x + 24 * x));
    const ty = Math.max(center.y0, Math.min(center.y1, player.y + 24 * y));
    const [px, py] = game.walk?.resolve(player.x, player.y, tx, ty) ?? [tx, ty];
    if ((px - player.x) * x + (py - player.y) * y >= 12) return {x, y};
  }
  return ZERO;
}

function saveKeys(storage) {
  const ownCharacters = new Set();
  try {
    for (const character of JSON.parse(storage.getItem(CHARACTERS) ?? "[]")) {
      if (character?.id) ownCharacters.add(character.id);
    }
  } catch {}
  return Array.from({length: storage.length}, (_, i) => storage.key(i))
    .filter(key => key && SAVES.test(key) &&
      (!key.startsWith("ro-survivors.") || ownCharacters.has(key.split(".").at(-1))));
}

export function exportSoloSave(storage) {
  const data = Object.fromEntries(saveKeys(storage).map(key => [key, storage.getItem(key)]));
  data[CHARACTERS] ??= "[]";
  return JSON.stringify({format: FORMAT, version: 1, data}, null, 2);
}

export function parseSoloSave(text) {
  if (typeof text !== "string" || text.length > SAVE_LIMIT) throw Error("存檔檔案過大");
  const save = JSON.parse(text);
  if (save?.format !== FORMAT || save.version !== 1 || !record(save.data)) {
    throw Error("請選擇由 Survivor 單人版匯出的 JSON 存檔");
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

export function restoreSoloSave(storage, text) {
  const {data, characterCount} = parseSoloSave(text);
  const keys = new Set([...saveKeys(storage), ...Object.keys(data)]);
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

export function bindSoloControls({storage, onSpeed, onCards, onRetry}) {
  const select = id => document.getElementById(id);
  let preferences = readSoloSettings(storage);
  const speed = select("solo-speed"), mode = select("solo-movement");
  const quick = select("solo-card-toggle"), quickRetry = select("solo-retry-toggle");
  const sell = select("solo-auto-sell"), quickSell = select("solo-battle-sell");
  quickSell.replaceChildren(...Array.from(sell.options, option => option.cloneNode(true)));
  const cards = select("solo-auto-cards"), retry = select("solo-auto-retry");
  const stop = select("solo-stop-retry"), status = select("solo-save-status");
  const pace=select("solo-pace");
  pace.onclick=()=>update({panelCollapsed:!preferences.panelCollapsed});
  function update(record) {
    preferences = soloSettings({...preferences, ...record});
    pace.setAttribute("aria-expanded",String(!preferences.panelCollapsed));
    speed.value = String(preferences.speed);
    mode.value = preferences.mode;
    cards.checked = preferences.autoCards;
    quick.setAttribute("aria-checked",String(preferences.autoCards));
    quickRetry.setAttribute("aria-checked",String(preferences.retry));
    retry.checked = preferences.retry;
    stop.checked = preferences.retry;
    quickSell.value = sell.value = String(preferences.autoSellQuality);
    try { storage.setItem(OPTIONS, JSON.stringify(preferences)); } catch {}
  }
  for (const input of [quickSell,sell]) input.onchange=()=>update({autoSellQuality:Number(input.value)});
  speed.onchange = () => { update({speed: Number(speed.value)}); onSpeed(preferences.speed); };
  mode.onchange = () => update({mode: mode.value});
  function setCards(enabled) { update({autoCards:enabled}); onCards(enabled); }
  cards.onchange = () => setCards(cards.checked);
  quick.onclick = () => setCards(!preferences.autoCards);
  function setRetry(enabled) { update({retry:enabled}); onRetry(); }
  quickRetry.onclick = () => setRetry(!preferences.retry);
  for (const input of [retry,stop]) input.onchange = () => setRetry(input.checked);
  update({});
  const file = select("solo-save-file");
  select("solo-export").onclick = () => {
    try {
      const url = URL.createObjectURL(new Blob([exportSoloSave(storage)], {type: "application/json"}));
      const link = document.createElement("a");
      link.href = url;
      link.download = "survivor-save-" + new Date().toISOString().slice(0, 10) + ".json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = "角色存檔已匯出。";
    } catch (error) {
      status.textContent = "匯出失敗：" + error.message;
    }
  };
  select("solo-import").onclick = () => file.click();
  file.onchange = async () => {
    const picked = file.files[0];
    file.value = "";
    if (!picked) return;
    try {
      if (picked.size > SAVE_LIMIT) throw Error("存檔檔案過大");
      const text = await picked.text();
      const {characterCount} = parseSoloSave(text);
      if (!window.confirm("匯入 " + characterCount + " 名角色並取代此瀏覽器的 Survivor 存檔？請先匯出現有存檔以便復原。")) return;
      restoreSoloSave(storage, text);
      location.reload();
    } catch (error) {
      status.textContent = "匯入失敗：" + error.message;
    }
  };
  return {get preferences() { return preferences; }, update};
}

 // Only fresh, identified, unmodified drops are eligible. Unknown prices are kept.
export function autoSellRunLoot(loot,limit,priceOf,balance=0){
  if(!Number.isInteger(limit)||limit<0||limit>3)return {kept:loot.slice(),zeny:0,count:0};
  const kept=[];let zeny=0,count=0;
  for(const item of loot){
    const quality=item?.quality;
    const price=Number.isInteger(quality)&&quality>=0&&quality<=limit&&!item.unid&&!item.refine&&!item.cards?.some(Boolean)&&!item.jewels?.some(Boolean)?priceOf(item):null;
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
export function retryLootSnapshot(previous,game,sale) {
  const items=new Map(previous?.items);
  function add(kind,id,quality=null){
    const key=[kind,id,quality].join(":");
    const row=items.get(key);
    items.set(key,{kind,id,quality,count:(row?.count??0)+1});
  }
  for(const id of game.runCards??[])add("卡片",id);
  for(const id of game.runEggs??[])add("寵物蛋",id);
  for(const gear of sale?.kept??game.runLoot??[])add("裝備",gear.id,gear.quality);
  const sales=sale?.zeny??0;
  return {items,runs:(previous?.runs??0)+1,sales:(previous?.sales??0)+sales,
    zeny:(previous?.zeny??0)+runZenyIncome(game)+sales};
}
