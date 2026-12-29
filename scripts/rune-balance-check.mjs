// node scripts/test-survivor-runes-built.mjs <site> --jobs --balance
// IDS=17,31 restricts cores. BALANCE_SEED sets comma-separated base seeds.
// BALANCE_LOW=1 keeps HP at 20%, auto does so only with 背水, last uses 1 HP. For retests,
// BALANCE_PAIRS can name a JSON file of {coreId: [supportStrings]}.
// Only instrument the disposable test bundle. Never change player saves.
import assert from 'node:assert/strict';
import fs from 'node:fs';

export function instrumentBalance(source){
 const patch=(from,to)=>{
  assert.ok(source.includes(from),from);
  source=source.replace(from,to);
 };
 patch('export const qrune={','export const qrune={survivorActionInterval,survivorSkillSharedDelay,survivorSkillCanCrit,');
 const shared='function survivorSkillSharedDelay(game,weapon,delta=0){';
 patch(shared,shared+'if(game.rateProbe)return 0;');
 const attack='const attack={hit:s,raw:t,accuracy:survivorAccuracy,critical:f};';
 patch(attack,`if(this.rateProbe){
   s={...s,survivorIgnoreElement:true};
   if(!runeSpell&&!h&&!s.final&&!s.runeEcho&&!s.survivorSecondary&&s.survivorCritical===undefined&&
    survivorSkillCanCrit(s.src)&&survivorCriticalEnabled(this,survivorRenewal[s.src]?.key)&&survivorCriticalChance(this,e,s)>0)f=true;
 }`+attack);
 // Measure pre-defence coefficients, keeping the engine's cast and echo logic.
 patch('let runeValue=survivorBeforeReduction;', 'let runeValue=this.rateProbe?Math.round(t*(f?renewalCriticalMultiplier(0):1)):survivorBeforeReduction;');
 const spell='critical=chance>0&&random()<chance;';
 patch(spell,spell+'if(g.rateProbe){if(chance>0)g.spellReady=true;critical=chance>0;}');
 const scale='const rate=runeCoreRate(r.id,r.p);';
 patch(scale,scale+'if(g.rateProbe)g.scaledHit=h;');
 const damage='let y=survivorRaidDamage(e,e.runeGuard?';
 patch(damage,'if(this.rateProbe)this.rateProbe(e,s,runeValue,f);'+damage);
 return source;
}

export function balanceConfigs(q,file=process.env.BALANCE_PAIRS){
 const requested=file?JSON.parse(fs.readFileSync(file,'utf8')):null;
 return row=>{
  const unique=new Map();
  const add=p=>{
   assert.ok(q.runePair(row,p),row.id+" "+p);
   const key=[...p].sort().join("");
   if(!unique.has(key))unique.set(key,p);
  };
  if(requested){
   for(const p of requested[row.id]??[])add(p);
   return [...unique.values()];
  }
  // Presets and single-target candidates. This is not exhaustive.
  const fill=(prefix,order,skip)=>{
   let p="";
   for(const k of prefix+order+row.allow){
    if(!skip.includes(k)&&q.runePair(row,p+k))p+=k;
    if(p.length===6)break;
   }
   add(p);
  };
  for(const prefix of ["","印雙詠擊","爆星齊多","響殘影封","暴","暴爆","咒","咒暴","咒暴爆","咒暴印雙詠"]){
   if(prefix.startsWith("暴")&&(row.allow.includes("咒")||!row.allow.includes("暴")))continue;
   if(prefix.includes("咒")&&!row.allow.includes("咒"))continue;
   const skip="觸率球載"+(prefix.includes("暴")?"":"暴")+(prefix.includes("咒")?"毀":"咒");
   fill(prefix,"短聚近毀慢拳機術點武殊盛狂骨浪雙響詠擊印火暗電冰猛普七封震影速祭群疾取殺",skip);
  }
  for(const [,p] of q.runePresets(row))add(p);
  const modes=row.allow.includes("咒")?["毀","咒暴"]:row.allow.includes("暴")?["暴"]:[""];
  for(const mode of modes){
   for(const order of ["爆短聚近慢武術點盛殊狂","霧網星短聚近慢密拳武封機狂","震幻封密網拳短近聚元術狂","術點刻機元聚近慢武短殊狂","域網星聚近短拳武術點慢暗"]){
    fill(mode,order+"術點武機聚近爆短慢元封殊盛狂骨",mode.includes("咒")?"觸":"觸咒");
   }
  }
  // Cover each compatible support in at least one legal six-socket
  // layout. Keep required spell unlocks together, including Overload.
  const covered=new Set([...unique.values()].filter(p=>p.length===6).join(''));
  const priority=[...row.allow].sort((a,b)=>Number(b==="觸")-Number(a==="觸"));
  for(const k of priority){
   if(covered.has(k))continue;
   let p=row.tags.includes("法術")&&"載暴率球".includes(k)?"咒"+k:k;
   const fillOrder=priority.filter(t=>!covered.has(t)).join("")+"短聚近慢武術點殊盛元暗"+row.allow;
   for(const t of fillOrder){
    if(q.runePair(row,p+t))p+=t;
    if(p.length===6)break;
   }
   assert.equal(p.length,6,row.id+" "+k);
   add(p);
   for(const t of p)covered.add(t);
  }
  return [...unique.values()];
 };
}

export function measureBalance(q,game,row,ids,pair,zone,route,baseSeed){
 const id=row.id,base=5000;
 game.survivorCustomPerks={mode:zone,level:95,autoElement:false};
 assert.equal(q.gauntletActive(game)?.level,95);
 assert.equal(game.runes?.p,pair);
 const timed={},commit=game.survivorCommitAttack.bind(game);
 game.survivorCommitAttack=w=>{
  if(game.runes.ids.has(w.id)||row.tags.includes('普攻')&&w.id===game.basicAttack){
   const t=timed[w.id]??={at:[]};
   t.at.push(game.time);
   t.cd=q.survivorIndependentCooldown(game,w);
   const full=q.survivorIndependentCooldown({...game,survivorCustomPerks:null},w);
   assert.ok(Math.abs(t.cd-full*.05)<1e-8);
   t.shared=q.survivorSkillSharedDelay(game,w);
   assert.equal(t.shared,0);
   t.cast=w.finalCastTime?.(game)??0;
   t.action=q.survivorActionInterval(game);
  }
  return commit(w);
 };
 const tick=game.tick.bind(game);
 game.stats.critChance=10;
 game.tick=dt=>{
  game.stats.atk=game.stats.matk=base;
  game.stats.critChance=10;
  tick(dt);
 };
 const boss=game.spawnBoss(route.bosses[2],game.player.x+1,game.player.y);
 boss.damage=0;
 boss.busyUntil=Infinity;
 boss.update=()=>{};
 if(id===310)game.quickDraw={e:boss,until:game.time+1.5};
 if([109,153,285].includes(id))game.spiritEnergy={count:5,at:0};
 if(pair.includes("觸"))assert.ok(game.runes.link,"invalid trigger "+id);
 let total=0,scaled=0,hits=0,spell=0,crit=0;
 game.rateProbe=(e,h,n,f)=>{
  if(e!==boss||!(n>0))return;
  if(!h.runeLink&&!game.runes.ids.has(h.src)&&!h.runeEcho&&!(id===73&&['firebolt','coldbolt'].includes(h.src))&&
   !(h.src===game.basicAttack&&row.tags.includes('普攻')))return;
  if(game.scaledHit===h)scaled+=n;
  game.scaledHit=null;
  total+=n;
  hits++;
  if(f)crit++;
  if(h.survivorAttackKind==='magic'||h.survivorAttackKind==='singleMagic')spell++;
 };
 // Optional ceiling scenario. Replenish prerequisites in the test only.
 // Missing-HP attacks are balanced at full HP. Explicit low-HP probes are diagnostic.
 const missingHp=row.keys.some(k=>k==="LG_RAGEBURST"||k==="SR_GATEOFHELL");
 const low=process.env.BALANCE_LOW==="1"||(!missingHp&&process.env.BALANCE_LOW==="auto"&&pair.includes("危"));
 const oneHp=process.env.BALANCE_LOW==="last";
 const ready=process.env.BALANCE_READY==="1";
 for(let i=0;i<600;i++){
  if(ready&&id===310)game.quickDraw={e:boss,until:game.time+1.5};
  if(ready&&[109,153,285].includes(id))game.spiritEnergy={count:5,at:game.time};
  // Follow the retreat from the opposite side to avoid a map boundary.
  boss.x=game.player.x+(id===257&&Object.values(timed)[0]?.at.length%2?-1:1);
  boss.y=game.player.y;
  boss.maxHp=1e14;
  boss.hp=5e13;
  game.hp=oneHp ? 1 : game.stats.maxHp*(low ? .2 : 1);
  game.advance(.1);
 }
 assert.ok(Math.abs(game.time-60)<.01&&Number.isFinite(total));
 const cadence=Object.fromEntries(Object.entries(timed).map(([key,t])=>{
  const n=t.at.length;
  return [key,[n,t.cd,t.shared,n>1?(t.at.at(-1)-t.at[0])/(n-1):null,t.cast,t.action]];
 }));
 const pct=+(total*100/base/game.time).toFixed(3);
 console.log('RATE',JSON.stringify([id,pair,pct,hits,ids.some(k=>q.survivorSkillCanCrit(k)),spell,
  !!game.spellReady,crit,game.time,game.stats.atk,game.stats.matk,total,cadence,game.runes.link?.skill,game.runes.link?.casts,scaled,ready,baseSeed,low,oneHp]));
}
