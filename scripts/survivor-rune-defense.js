// Class-independent. Process each enemy hit once. Debt uses the game's death
// and revive path but never rolls avoidance, proc effects or reductions again.
const runeDefenses={
 血:["石化之血","單次傷害令生命低於一半時，低於一半的部分延後 40%，其中 75% 在 4 秒分期扣除。延傷可致死。"],
 盾:["AA 盾","自帶 25% 物理格擋。符文格擋或自動防禦成功時回復最大 HP 4% 的護盾，上限 20%。不需持盾。"],
 幻:["幻步","自帶 15% 物理閃避。閃避成功後，3 秒內下次受擊減傷 40%。"],
 壁:["鐵壁","單次傷害超過最大 HP 20% 的部分，一半在 3 秒分期扣除。分期可致死。"]
};
const runeDefMods={
 靈:"符文格擋或閃避機率 +5 個百分點",
 固:"成功格擋多回 2% 護盾，容量提高至 30%",
 迅:"幻步保護延長至 5 秒，減傷改為 50%",
 緩:"分期時間增加 2 秒，總額不變",
 消:"分期總額再減少 20%",
 息:"生命低於 30% 時每秒自然回復最大 HP 1%",
 守:"來自敵人的魔法直接傷害減少 10%",
 堅:"來自敵人的物理直接傷害減少 8%",
 危:"自身生命不高於 30% 時，直接受傷額外減少 12%"
};
const runeDefAllow={血:"緩消息守堅危",盾:"靈固息守堅危",幻:"靈迅息守堅危",壁:"緩消息守堅危"};
function runeDefenseValid(v){
 return typeof v?.core==="string"&&Object.hasOwn(runeDefAllow,v.core)&&typeof v.pair==="string"&&
  v.pair.length<=6&&new Set(v.pair).size===v.pair.length&&[...v.pair].every(k=>runeDefAllow[v.core].includes(k));
}
function runeDefense(g){
 const d=g.runeDefense;
 return d&&gauntletMode(g)===d.mode?d:null;
}
function runeAvoid(g,event,random=ge){
 const d=runeDefense(g);
 if(!d||!(d.core==="盾"||d.core==="幻"))return false;
 const guard=d.core==="盾";
 if(event==="roll"){
  if(random()>=(guard?.25:.15)+(d.p.includes("靈")?.05:0))return false;
  if(guard)g.survivorShowGuard?.();
  else if(g.fxRoom?.())g.addFx(survivorCombatMessage("miss",g.player,95));
 }else if(event!==(guard?"block":"dodge"))return false;
 d.triggers++;
 if(guard){
  const plus=d.p.includes("固"),hp=g.stats.maxHp;
  d.shield=Math.min(Math.floor(hp*(plus?.3:.2)),d.shield+Math.ceil(hp*(plus?.06:.04)));
 }else d.until=g.time+(d.p.includes("迅")?5:3);
 return true;
}
function runeMitigate(g,damage,physical,magic){
 const d=runeDefense(g);
 if(!d||damage<=0)return damage;
 const hp=g.stats.maxHp;
 if(d.p.includes("危")&&runeLow(g))damage=Math.ceil(damage*.88);
 if(physical&&d.p.includes("堅"))damage=Math.ceil(damage*.92);
 else if(magic&&d.p.includes("守"))damage=Math.ceil(damage*.9);
 if(d.core==="盾"){
  const spent=Math.min(damage,d.shield);
  d.shield-=spent;
  if(spent>0&&typeof survivorSkillCue==="function")survivorSkillCue(g,g.player,"shield","Water","defense");
  return damage-spent;
 }
 if(d.core==="幻"){
  if(!(d.until>g.time))return damage;
  d.until=0;
  if(typeof survivorSkillCue==="function")survivorSkillCue(g,g.player,"link","Ghost","defense");
  return Math.ceil(damage*(d.p.includes("迅")?.5:.6));
 }
 const blood=d.core==="血",portion=blood?damage-Math.max(0,g.hp-hp*.5):damage-hp*.2;
 const held=Math.floor(portion*(blood?.4:.5));
 if(held<1)return damage;
 if(typeof survivorSkillCue==="function")survivorSkillCue(g,g.player,"shield",blood?"Undead":"Earth","defense");
 const count=(blood?8:6)+(d.p.includes("緩")?4:0);
 const owed=Math.ceil(held*(blood?.75:1)*(d.p.includes("消")?.8:1));
 // A deferred payment is still owed, even though it is not lost on impact.
 if(typeof survivorReportState==="function")survivorReportState(g).deferred=owed;
 for(let i=1;i<=count;i++){
  const due=Math.round(g.time*2)+i;
  d.debt.set(due,(d.debt.get(due)??0)+Math.floor(owed*i/count)-Math.floor(owed*(i-1)/count));
 }
 d.triggers++;
 return damage-held;
}
function runeDefenseTick(g){
 const d=runeDefense(g);
 if(!d||g.player.dead||g.hp<=0)return;
 if(d.p.includes("息")&&g.time>=d.next){
  d.next=g.time+1;
  if(runeLow(g))g.healPlayer(Math.floor(g.stats.maxHp*.01));
 }
 let payment=0;
 for(const [at,value] of d.debt)if(at<=g.time*2){payment+=value;d.debt.delete(at)}
 if(!payment)return;
 if(typeof survivorReportHurt==="function")survivorReportHurt(g,null,payment,payment,"符文延遲傷害");
 g.hp-=payment;
 g.addNumber(payment,g.player.x,g.player.y,90,16732240,1.4);
 if(g.hp<=0){d.debt.clear();g.runeResolveDeath()}
}
