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
  return pets;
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
export function petSidePool(table){
  const other=table.filter(([k])=>!["頭獎","1001256","clear","dawn"].includes(k));
  const sum=other.reduce((n,[,v])=>n+v,0);
  return [["clear",.001],["dawn",.001],...other.map(([k,v])=>[k,.888*v/sum])];
}
export function petDraw(wallet,owned,count,table,random=Math.random){
  if(![1,10,50,150].includes(count)||!Number.isSafeInteger(wallet.mvpCapsules)||wallet.mvpCapsules<count)throw Error("請確認 MVP 轉蛋數量");
  const next=petDraft(wallet),state=next.capsuleState,p=state.pet;
  const bag=state.bag={...state.bag},side=petSidePool(table),results=[];
  const available=petFirst.filter(id=>!owned[id]&&!Object.hasOwn(p.born,id)&&!p.eggs[id]);
  const roll=()=>{const r=random();if(!(r>=0&&r<1))throw Error("無效亂數");return r};
  for(let i=0;i<count;i++){
    const r=roll();
    if(r<.01&&available.length){
      const [id]=available.splice(Math.floor(roll()*available.length),1);
      p.eggs[id]=1;
      results.push({egg:id});
    }else if(r<.11){
      if(!Number.isSafeInteger(++p.essence))throw Error("精髓數量異常");
      results.push({essence:1});
    }else{
      let limit=.11,key=side.at(-1)[0];
      for(const [k,rate] of side){limit+=rate;if(r<limit){key=k;break}}
      let n=bag[key]??0;
      if(!Number.isSafeInteger(n)||n<0||!Number.isSafeInteger(n+1))throw Error("道具數量異常");
      bag[key]=n+1;
      results.push({side:key});
    }
  }
  next.mvpCapsules-=count;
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
