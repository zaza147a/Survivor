// Solo rules. Pet eggs, ownership receipts and essence are committed together.
// Legacy per-account pet records still own the battle intimacy counter.
import petBook from "./survivor-pets.json" with {type:"json"};
export const petIds=Object.keys(petBook);
export const petFirst=petIds.filter(k=>!petBook[k].parent&&!petBook[k].mvp);
export const petRecipes=petIds.filter(k=>!petFirst.includes(k));
const petLevels=["非常陌生","稍微陌生","普通","有點親密","非常親密"];
function petTier(n){return n>=910?4:n>=750?3:n>=250?2:n>=100?1:0}
export function petCost(id){
  const row=petBook[id];
  return row.mvp?20:row.parent?(petBook[row.parent].parent?10:5):0;
}
export function petRoster(old,wallet){
  const pets={...old};
  for(const [id,at] of Object.entries(wallet.capsuleState?.pet?.born??{})){
    if(Object.hasOwn(petBook,id)&&!pets[id])pets[id]={intimacy:250,at};
  }
  // Offline rewards and the claim token share a single wallet commit.
  // Keep the higher online value when the legacy pet record catches up.
  for(const [id,value] of Object.entries(wallet.capsuleState?.pet?.offlineIntimacy??{})){
    if(Object.hasOwn(pets,id)&&Number.isSafeInteger(value)&&value<=1000&&value>pets[id].intimacy)
      pets[id]={...pets[id],intimacy:value};
  }
  return pets;
}
export function petOfflineCredit(wallet,id,owned,seconds,count,interval,cap){
  if(!Object.hasOwn(owned,id)||!Number.isFinite(seconds)||seconds<=0||!Number.isSafeInteger(count)||count<=0)return;
  const before=owned[id].intimacy;
  if(!Number.isSafeInteger(before)||before<0||before>cap)return;
  const after=Math.min(cap,before+Math.floor(seconds/interval)*count);
  if(after>before){
    const state=wallet.capsuleState??={},pet=state.pet??={};
    (pet.offlineIntimacy??={})[id]=after;
  }
  return {id,gain:after-before,after};
}
function petDraft(wallet){
  const state={...wallet.capsuleState},p=state.pet??{};
  if(!Number.isSafeInteger(p.essence??0)||(p.essence??0)<0)throw Error("精髓數量異常");
  state.pet={...p,eggs:{...p.eggs},born:{...p.born},essence:p.essence??0};
  return {...wallet,capsuleState:state};
}
export function petUnlock(wallet,owned,id,at=Date.now()){
  const next=petDraft(wallet),p=next.capsuleState.pet;
  if(!Object.hasOwn(petBook,id)||owned[id]||Object.hasOwn(p.born,id))throw Error("已持有或無此寵物");
  const row=petBook[id],cost=petCost(id);
  if(cost){
    if(row.parent&&!(owned[row.parent]?.intimacy>=910))throw Error("前置寵物須達非常親密");
    if(p.essence<cost)throw Error("強烈靈魂精髓不足");
    p.essence-=cost;
  }else{
    if(p.eggs[id]!==1)throw Error("未持有寵物蛋");
    delete p.eggs[id];
  }
  p.born[id]=at;
  return next;
}
export function petSidePool(table,full=false){
  const other=table.filter(([k])=>!["頭獎","1001256","clear","dawn"].includes(k));
  const sum=other.reduce((n,[,v])=>n+v,0);
  return [["clear",.001],["dawn",.001],...other.map(([k,v])=>[k,(full?.898:.888)*v/sum])];
}
export function petAvailable(owned,p){
  return petFirst.filter(id=>!owned[id]&&!Object.hasOwn(p.born??{},id)&&!p.eggs?.[id]);
}
export function petDraw(wallet,owned,target,count,table,random=Math.random){
  if(![1,10,50,100].includes(count)||!Number.isSafeInteger(wallet.mvpCapsules))throw Error("請確認 MVP 轉蛋數量");
  const next=petDraft(wallet),state=next.capsuleState,p=state.pet;
  const available=petAvailable(owned,p),full=!available.length;
  if(full?target!=null:!available.includes(target))throw Error("請選擇尚未收集的一階寵物");
  let misses=p.misses??0;
  if(!Number.isInteger(misses)||misses<0||misses>=100)throw Error("寵物保底紀錄異常");
  const limitCount=full?count:Math.min(count,100-misses);
  if(wallet.mvpCapsules<limitCount)throw Error("MVP 轉蛋不足");
  const bag=state.bag={...state.bag},side=petSidePool(table,full),results=[];
  p.target=target;
  const roll=()=>{const r=random();if(!(r>=0&&r<1))throw Error("無效亂數");return r};
  const cutoff=full?.10:.11;
  for(let i=0;i<limitCount;i++){
    const pity=!full&&misses===99;
    const r=pity?0:roll();
    if(!full&&r<.01){
      p.eggs[target]=1;
      results.push({egg:target,pity});
      delete p.target;
      misses=0;
      break;
    }
    if(!full)misses++;
    if(r<cutoff){
      if(!Number.isSafeInteger(++p.essence))throw Error("精髓數量異常");
      results.push({essence:1});
    }else{
      let limit=cutoff,key=side.at(-1)[0];
      for(const [k,rate] of side){limit+=rate;if(r<limit){key=k;break}}
      let n=bag[key]??0;
      if(!Number.isSafeInteger(n)||n<0||!Number.isSafeInteger(n+1))throw Error("道具數量異常");
      bag[key]=n+1;
      results.push({side:key});
    }
  }
  p.misses=full?0:misses;
  next.mvpCapsules-=results.length;
  return {next,results};
}

export function petStage(id,bond){
  return petBook[id].stages[Math.max(0,petTier(bond)-1)];
}
export function petApply(id,bond,fx,statusRates){
  for(const [key,n] of Object.entries(petStage(id,bond).fx)){
    const [group,field]=key.split(".");
    const target=group==="status"?statusRates.resist:
      ["pet","flat","stats","extra","rates","traits","special"].includes(group)?
        (fx[group]??={}):(fx.affinity[group]??={});
    target[field]=(target[field]??0)+n;
  }
}
function petText(id,n){
  const {text,pending}=petStage(id,n);
  return (text||"無額外能力")+(pending?"（未啟用："+pending+"）":"");
}
function petSideName(k){
  return capsuleMaterials[k]??capsuleSupplies[k]??(capsuleBalls[k][0]+"號碼球");
}

export function petStrike(game,hit,damage,random){
  const p=game.stats.ext?.renewalLoadout?.petEffects;
  if(!(p?.regen||p?.drain)||!(damage>0&&game.hp>0)||hit.final||hit.survivorSecondary||
    hit.survivorEquipmentProc||hit.survivorRightLanded===false)return;
  if(hit.survivorAttackKind!=="weapon"&&!(hit.src===game.basicAttack&&!hit.part&&hit.survivorAttackKind==null))return;
  if(p.drain&&random()<.03)game.trickleHeal(Math.floor(damage*p.drain/100));
  if(!p.regen||(p.short&&!survivorCoatedMelee(game,hit))||random()>=p.rate/100)return;
  const token=game.petRecovery={};
  for(let i=1;i<=5;i++)game.schedule(i,()=>{
    if(game.petRecovery===token&&game.hp>0&&!game.player.dead&&game.state!=="over")game.trickleHeal(p.regen);
  });
}
export function petHurt(game,damage,physical,random){
  const p=game.stats.ext?.renewalLoadout?.petEffects;
  if(!p||!(damage>0&&game.hp>0)||game.player.dead)return;
  if(p.marionette&&random()<.1){
    game.petNeutralUntil=game.time+p.marionette;
    game.trickleHeal(100);
  }
  if(!physical)return;
  if(p.heal&&random()<.01)survivorRenewalSupport(game,{id:"heal",survivorCastRank:p.heal},survivorRenewal.heal,null);
  if(p.kyrie&&random()<.05)survivorApplyKyrieShield(game,"ro_pr_kyrie",p.kyrie,survivorRenewal.ro_pr_kyrie.duration/1000,true);
}
export function petResists(game,rates){
  if(!(game.petNeutralUntil>game.time))return rates;
  const r=rates?.resistElement;
  return {...rates,resistElement:{...r,neutral:(r?.neutral??0)+20}};
}
export function petHide(game){
  if(!game.stats.ext?.renewalLoadout?.petEffects?.hide||game.state!=="playing"||game.player.dead)return;
  if(game.hiddenUntil>game.time){
    if(game.survivorHideSkill==="hiding"&&game.petHideUntil===game.hiddenUntil)survivorEndHiding(game);
    return;
  }
  game.hidePlayer(survivorRenewal.hiding.duration[0]/1000);
  game.petHideUntil=game.hiddenUntil;
  game.survivorHideSkill="hiding";
}

export function petSkinCatalog(mobs,records,mapping,available){
 const unique=new Map();
 function add(sprite,name,mvp){
  if(!available(sprite)||unique.has(sprite)&&(!mvp||unique.get(sprite).mvp))return;
  unique.set(sprite,{sprite,name,mvp});
 }
 for(const [id,mob] of Object.entries(mobs)){
  const row=records[mapping[id]];
  if(!row)continue;
  const mvp=!!row.Modes?.Mvp;
  if(!mvp&&(row.Class==="Boss"||mob.boss==="mini"))continue;
  add(mob.sprite??id,mob.name,mvp);
 }
 add("mer_pope_normal","教皇（標準服）",true);
 add("mer_pope_casual","教皇（便服）",true);
 const all=[...unique.values()];
 return {all,normal:all.filter(x=>!x.mvp),mvp:all.filter(x=>x.mvp),get:key=>unique.get(key)};
}
export function petSkinDraw(wallet,count,catalog,table,random=Math.random){
 if(![1,10,50,100].includes(count)||!Number.isSafeInteger(wallet.mvpCapsules)||wallet.mvpCapsules<count)throw Error("請確認 MVP 轉蛋數量");
 if(!catalog.normal.length||!catalog.mvp.length)throw Error("外觀資料尚未就緒");
 const state={...wallet.capsuleState},bag=state.bag={...state.bag},skins=state.petSkins={...state.petSkins};
 const side=table.filter(([k])=>k!=="頭獎"),sum=side.reduce((n,[,v])=>n+v,0);
 if(!(sum>0))throw Error("副獎資料異常");
 const roll=()=>{const v=random();if(!(v>=0&&v<1))throw Error("無效亂數");return v};
 const results=[];
 for(let i=0;i<count;i++){
  if(roll()<.05){
   const pool=roll()<.10?catalog.mvp:catalog.normal;
   const skin=pool[Math.floor(roll()*pool.length)];
   results.push({skin,duplicate:skins[skin.sprite]===true});
   skins[skin.sprite]=true;
  }else{
   let v=roll()*sum;
   const key=(side.find(([,n])=>(v-=n)<0)??side.at(-1))[0],n=bag[key]??0;
   if(!Number.isSafeInteger(n)||n<0||!Number.isSafeInteger(n+1))throw Error("副獎數量異常");
   bag[key]=n+1;results.push({side:key});
  }
 }
 return {next:{...wallet,mvpCapsules:wallet.mvpCapsules-count,capsuleState:state},results};
}
