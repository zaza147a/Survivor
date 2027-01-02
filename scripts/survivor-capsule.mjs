import {zenyAvailable,spendZeny} from "./survivor-solo-controls.mjs";
import {baseGear,ltGear} from "./survivor-tw-gacha.mjs";
import {enchantApply,enchantCompatible,enchantEntry} from "./survivor-enchant.mjs";
import frontierGear from "./survivor-frontier.json" with {type:"json"};
import depthGear from "./survivor-depth-gear.json" with {type:"json"};
const frontierById=Object.fromEntries([...frontierGear,...depthGear].map(t=>[t.id,t]));
const frontierRecipes=id=>[...frontierGear,...depthGear].filter(t=>t.fromId===id&&id);
const frontierSkills={
  dragon_knight:["DK_SERVANTWEAPON","DK_HACKANDSLASHER"],
  imperial_guard:["IG_IMPERIAL_CROSS","IG_OVERSLASH"],
  biolo:["BO_DUST_EXPLOSION","BO_EXPLOSIVE_POWDER"],
  shadow_cross:["SHC_SAVAGE_IMPACT","SHC_CROSS_SLASH"],
  arch_mage:["AG_CRIMSON_ARROW AG_ROCK_DOWN","AG_ALL_BLOOM AG_VIOLENT_QUAKE"],
  inquisitor:["IQ_BLAZING_FLAME_BLAST","IQ_EXPOSION_BLASTER"],
  windhawk:["WH_GALESTORM","WH_CRESCIVE_BOLT"],
  sky_emperor:["SKE_SKY_SUN","SKE_SUNSET_BLAST"]
};
const capsuleTargets=[...baseGear,...frontierGear.filter(t=>t.slot==="頭上"),...depthGear.filter(t=>["gap","ring","rune","yorscalp","morocc","garnet","asprika","radiance","sky","curse","strategy"].includes(t.series)&&!t.from&&![510166,510172].includes(t.id))];
// MVP capsule rewards are account-wide. Roll a complete batch before committing it.
export const capsuleSupplies = Object.freeze({
  exp:"提要經驗值倍增書", drop:"掉寶率倍增糖", gum:"超黏掉寶率倍增糖", power:"戰鬥藥", life:"小型生命水"
});

export const capsuleBalls=Object.freeze({
  clear:["清澈","01","#009cad","#9ffff6"],
  dawn:["純淨","02","#e86d2e","#ffe18c"],
  master:["大師","03","#7646ce","#e3bcff"]
});
function capsuleBall(key){
  const [name,number,dark,light]=capsuleBalls[key];
  const badge=document.createElement("span");
  badge.textContent=number;
  badge.setAttribute("aria-label",name+"號碼球");
  badge.style.cssText="display:inline-grid;place-items:center;width:35px;height:35px;border-radius:50%;margin:3px 6px 3px 0;font:bold 13px/1 system-ui;color:#202840;background:radial-gradient(circle at 26% 20%,#fff 2%,transparent 13%),radial-gradient(circle,#fff 42%,transparent 45%),radial-gradient(circle at 35% 25%,"+light+","+dark+" 62%,#182342);box-shadow:inset 0 -2px 3px #15294355,0 2px 3px #26448230";
  return badge;
}
export const capsuleMaterials=Object.freeze({
  23436:"忽克連影子精煉鎚",23926:"忽克連高級影子精煉鎚",1001256:"伊美樂心臟能量碎片"
});
// Weights in tenths of one percent. Only the chosen prize has pity.
export const capsuleTable=Object.freeze([
  ["頭獎",5],["1001256",5],["23926",15],["23436",50],["gum",100],
  ["exp",150],["drop",125],["clear",1],["dawn",1],["master",10],["power",269],["life",269]
]);
export function capsulePrize(roll){
  let limit=0;
  for(const [key,weight] of capsuleTable){
    limit+=weight;
    if(roll<limit/1000)return key;
  }
  throw Error("轉蛋機率資料錯誤");
}
export function capsuleOdds(key){
  return capsuleTable.find(([name])=>key===name)[1]/10+"%";
}
const prizeParts=item=>item.id===510165?[item,frontierById[510166]]:item.id===28789?[item,frontierById[510172]]:[item];
export function capsuleDraw(wallet, target, count, create, random=Math.random) {
  const item = target===1001256?{id:target}:capsuleTargets.find(row=>row.id===target);
  if (!item || ![1,10,50,150].includes(count) ||
      !Number.isSafeInteger(wallet.mvpCapsules) || wallet.mvpCapsules<count)
    throw Error("請選擇頭獎並確認轉蛋數量");
  const parts=prizeParts(item);
  const state = {...wallet.capsuleState, target};
  const bag = state.bag = {...state.bag};
  const inventory = [...wallet.inventory];
  const results = [];
  let misses = state.misses??0;
  if (!Number.isInteger(misses)||misses<0||misses>=150) throw Error("保底紀錄異常");
  for(let i=0;i<count;i++){
    const pity = misses===149;
    const key=pity?"頭獎":capsulePrize(random());
    if(key==="頭獎"){
      if(target===1001256){
        if(!Number.isSafeInteger((bag[target]??0)+1))throw Error("材料數量異常");
        bag[target]=(bag[target]??0)+1;
      }
      else{
      for(const part of parts){
      const prize=create(part);
      if(!prize || prize.itemId!==part.id || prize.cards.length!==part.sockets)
        throw Error("裝備資料不完整");
      inventory.push({...prize,safe:true});
      }
      }
      results.push(pity?"保底":"頭獎");
      misses=0;
    }else{
      if(!Number.isSafeInteger((bag[key]??0)+1))throw Error("副獎數量異常");
      bag[key]=(bag[key]??0)+1;
      results.push(key);
      misses++;
    }
  }
  state.misses=misses;
  return {results,wallet:{...wallet,inventory,capsuleState:state,mvpCapsules:wallet.mvpCapsules-count}};
}

export function capsuleToggle(wallet,key){
  const state={...wallet.capsuleState};
  if(!Object.hasOwn(capsuleSupplies,key)||!(state.bag?.[key]>0))throw Error("道具不足");
  state.ready={...state.ready,[key]:!state.ready?.[key]};
  if(key==="drop"||key==="gum")state.ready[key==="drop"?"gum":"drop"]=false;
  return {...wallet,capsuleState:state};
}

export function capsuleConsume(wallet,offline=false){
  const state={...wallet.capsuleState,ready:{...wallet.capsuleState?.ready},bag:{...wallet.capsuleState?.bag}};
  const used={};
  for(const key of Object.keys(capsuleSupplies)){
    if(offline&&(key==="power"||key==="life"))continue;
    if(key==="gum"&&used.drop)continue;
    if(wallet.capsuleState?.ready?.[key]&&state.bag[key]>0){
      used[key]=true;
      if(!--state.bag[key])state.ready[key]=false;
    }
  }
  return {used,wallet:{...wallet,capsuleState:state}};
}

export function capsuleDropFactor(buffs){
  return buffs?.gum?3:buffs?.drop?2:1;
}
export function capsuleMerge(target,changes){
  for(const [key,value] of Object.entries(changes??{}))target[key]=(target[key]??0)+value;
}

export function capsuleCardFits(character,item,id){
  const side=capsuleCardSide(Number(id));
  return !side||!!item&&(capsuleAccessorySide(item.itemId)===side)&&capsuleCardsAllowSlot(item,side)&&
    character.equipped?.[side==="acc1"?"acc2":"acc1"]!==item.uid;
}
import cardDatabase from "./survivor-renewal-drop-items.json" with {type:"json"};
const capsuleCardLocations=Object.fromEntries(Object.values(cardDatabase.items).filter(t=>t.Type==="Card").map(t=>[t.Id,t]));
export function capsuleCardSide(id){
  if([27025,300202].includes(Number(id)))return "acc2";
  const loc=capsuleCardLocations[id]?.Locations;
  if(loc?.Right_Accessory)return "acc2";
  if(loc?.Left_Accessory)return "acc1";
}
export function capsuleReturnWrongCards(wallet,roster){
  const worn=new Map();
  for(const c of roster)for(const slot of ["acc1","acc2"]){
    const uid=c.equipped?.[slot];
    if(uid)worn.set(uid,slot);
  }
  let changed=false;
  for(const item of wallet.inventory){
    let slot=worn.get(item.uid);
    for(const [i,id] of (item.cards??[]).entries()){
      const side=capsuleCardSide(id);
      if(!side)continue;
      if((slot&&slot!==side)||capsuleAccessorySide(item.itemId)!==side){
        wallet.cards[id]=(wallet.cards[id]??0)+1;
        item.cards[i]=null;
        changed=true;
      }else slot=side;
    }
  }
  return changed;
}
export function capsuleCardsAllowSlot(item,slot){
  return !item.cards?.some(id=>capsuleCardSide(id)&&capsuleCardSide(id)!==slot);
}
// A universal accessory fits either hand but does not have a dedicated card side.
function capsuleAccessorySide(id){
  if(typeof survivorOriginalEquipment!=="undefined"){
    const loc=survivorOriginalEquipment[id]?.Locations;
    return loc?.Left_Accessory?"acc1":loc?.Right_Accessory?"acc2":undefined;
  }
  // Standalone module tests use the same TW catalog without the compiled client.
  const slot=frontierById[id]?.slot??baseGear.find(x=>x.id===id)?.slot??ltGear.find(x=>x.id===id)?.slot;
  return slot==="飾品(左)"?"acc1":slot==="飾品(右)"||id===28510?"acc2":undefined;
}
export function capsuleSlotAllowed(def,slot){
  const side=capsuleAccessorySide(def.id);
  return !side||slot===side;
}

export function capsulePerfectHit(game,roll){
  const chance=(game.stats.ext?.renewalLoadout?.capsulePerfectHit??0)+4*(game.stats.ext?.upper?.sincereFaith??0);
  return chance>0&&roll()<chance/100;
}
export function capsuleApplyBuffs(game,stats){
  if(!game.capsuleBuffs?.power)return;
  const ctx=stats.ext?.renewalLoadout;
  if(!ctx||ctx.capsulePower)return;
  stats.maxHp*=0.97;
  if(stats.ext.skillMaxHp!=null)stats.ext.skillMaxHp*=0.97;
  const affinity={...ctx.affinityRates,damageClass:{...ctx.affinityRates.damageClass,all:(ctx.affinityRates.damageClass.all??0)+5}};
  stats.ext.renewalLoadout={...ctx,capsulePower:true,
    damageRates:{...ctx.damageRates,matkRate:(ctx.damageRates.matkRate??0)+5},
    affinityRates:affinity,rightAffinityRates:affinity,leftAffinityRates:ctx.dualWield?affinity:null};
}
// rAthena skill.cpp CD_MEDIALE_VOTUM, status.cpp SC_MEDIALE (2 s, +2%/rank).
// Persistent equipment buffs come only from the active loadout.
export function capsulePierce(ctx,magic,ext){
  const pierce=(ctx?.enchantPierce??0)+(ctx?.capsuleProcs?.argutus?25:0)+(ctx?.[magic?"ltMind":"ltRevenge"]?20:0)+(magic&&ctx?.frontierMagic?15:0)+(!magic&&ctx?.dimensionPierce?15:0);
  const potent=!magic&&ext?.edpRank>0?ext.upper?.potentVenom??0:0;
  return Math.min(50,potent+pierce+(ctx?.[magic?"shadowMresPierce":"shadowResPierce"]??0));
}
export function capsuleResistance(ctx,value,magic,ext){
  const pierce=capsulePierce(ctx,magic,ext);
  return pierce&&value>0?Math.floor(value*Math.max(0,100-pierce)/100):value;
}
export function capsuleLifeTick(game){
  const ctx=game.stats?.ext?.renewalLoadout;
  if(ctx?.capsuleProcs?.guitarDrain||ctx?.capsuleProcs?.ribbon){
    const ticks=Math.floor(game.time/5);
    if(ticks>(game.guitarDrainTick??0)&&game.hp>0)game.hp=Math.max(1,game.hp-50*(Number(!!ctx.capsuleProcs.guitarDrain)+Number(!!ctx.capsuleProcs.ribbon))*(ticks-(game.guitarDrainTick??0)));
    game.guitarDrainTick=ticks;
  }
  if(ctx?.capsuleProcs?.ankuDrain){
    const ticks=Math.floor(game.time/4);
    const elapsed=ticks-(game.moroccDrainTick??0);
    if(elapsed>0&&game.hp>0)game.hp=Math.max(1,game.hp-6666*elapsed);
    game.moroccDrainTick=ticks;
  }
  const bearEnd=game.capsuleUntil?.timeEnchant;
  if(ctx?.capsuleProcs?.timeEnchant===4875&&bearEnd&&game.hp>0){
    const tick=game.bearTick+Math.floor(Math.min(game.time,bearEnd)-game.bearTick);
    if(tick>game.bearTick){
      game.hp=Math.max(1,game.hp-500*(tick-game.bearTick));
      game.bearTick=tick;
    }
  }
  if(ctx?.capsuleProcs?.votum&&game.hp>0){
    const step=Math.floor(game.time/2);
    if(step>(game.capsuleVotumStep??0)){
      game.capsuleVotumStep=step;
      if(game.hp<game.stats.maxHp&&!game.stats.ext.renewalBerserk){
        const heal=ctx.castHeal??{},base=Math.floor(((game.charExp?.level??ctx.level)+game.stats.int)/5)*30;
        // castHeal.healRate already includes H.Plus for ordinary heals.
        const hplus=1+(ctx.traits?.hplus??0)/100;
        const rate=Math.round(100*(heal.healRate??1)/hplus)+10+(heal.receivedHeal??0);
        const amount=Math.floor(base*rate/100)+game.stats.matk;
        game.healPlayer(Math.floor(amount*(100+(ctx.traits?.hplus??0))/100));
      }
    }
  }
  if(!game.capsuleBuffs?.life)return;
  if(game.hp<=0){game.capsuleBuffs.life=false;return}
  const step=Math.floor(game.time/5);
  if(step<=(game.capsuleLifeStep??0))return;
  game.capsuleLifeStep=step;
  if(!game.stats.ext?.renewalBerserk)game.hp=Math.min(game.stats.maxHp,game.hp+Math.floor(game.stats.maxHp*.05));
}

// Return modifiers in the same units as the Renewal loadout. Resolve set
// membership before iterating so that equipment slot order cannot change it.
// Existing graded equipment only. Never infer grade from rarity or refine.
export function capsuleGearEffects(character,equipped,traits){
  equipped=equipped.map(row=>capsuleCardsAllowSlot(row.inst,row.slot)?row:
    {...row,inst:{...row.inst,cards:row.inst.cards.map(id=>capsuleCardSide(id)&&capsuleCardSide(id)!==row.slot?null:id)}});
  const grade=id=>["","D","C","B","A"].indexOf(equipped.find(e=>e.inst.itemId===id)?.inst.equipmentGrade??"");
  const worn=new Map(equipped.map(({inst})=>[inst.itemId,inst.refine??0]));
  const has=id=>worn.has(id), ref=id=>worn.get(id)??0;
  const flat={},rates={},affinity={},stats={},special={},extra={};
  const add=(o,k,v)=>{if(v)o[k]=(o[k]??0)+v};
  const merge=(o,changes)=>{for(const [k,v] of Object.entries(changes))add(o,k,v)};
  const group=(key,value,types="all")=>{
    for(const t of types.split(" "))add(affinity[key]??={},t,value);
  };
  const magic=(v,types)=>group("magicAttackElement",v,types);
  const phys=v=>merge(rates,{meleeDamage:v,rangedDamage:v});
  const both=v=>{phys(v);magic(v)};
  const atk=(atk,matk=atk)=>merge(extra,{atk,matk});
  const pct=(atkRate,matkRate=atkRate)=>merge(rates,{atkRate,matkRate});
  const keys=["str","agi","vit","int","dex","luk"];
  const all=v=>keys.forEach(k=>add(stats,k,v));
  const [s,a,v,i,d,l]=keys.map(k=>character.stats?.[k]??0);
  const floor=Math.floor, level=character.level??1;
  const set=ref(450175)+ref(480076),boots=has(22202),cloak=has(480076);
  const cardIds=new Set(equipped.flatMap(({inst})=>inst.cards??[]).map(Number));
  const card=(...ids)=>ids.some(id=>cardIds.has(id));
  // VT 朝聖祭 300915–300932, supplied TW descriptions. Base stat and host refine are separate conditions.
  for(const {inst} of equipped){
    const refined=Number(inst.refine>=12);
    for(const id of inst.cards??[]){
      switch(id){
        case 300671:{
          const bonus=2+Math.max(0,(inst.refine??0)-8);
          group("damageElement",bonus);group("magicDamageElement",bonus);break;
        }
        case 300933:{
          const bonus=3+(inst.refine>=9?3:0)+(inst.refine>=14?4:0);
          group("damageRace",bonus);group("magicDamageRace",bonus);break;
        }
        case 300916:{
          const count=Number(l>=99)+refined;
          add(flat,"critical",3*count);add(rates,"criticalDamage",5*count);break;
        }
        case 300931:add(extra,"delay",(v>=99?3:0)+4*refined);break;
        case 300932:add(rates,"hitDamage",5*(Number(d>=99)+refined));break;
        case 300930:group("damageElement",5*(Number(s>=99)+refined));break;
        case 300915:group("magicDamageElement",5*(Number(i>=99)+refined));break;
      }
    }
  }
  // TWRO item_desc_twro 300220 and 300147. Count each set once.
  if(card(300220)&&card(300223))add(rates,"meleeDamage",8);
  if(card(300147)&&card(4089))pct(0,3);
  const pen=extra.pen={};
  const ignore=(rate,race="all")=>{
    for(const type of ["defRace","mdefRace"])add(pen[type]??={},race,rate);
  };
  const base=[s,a,v,i,d,l],total=s+a+v+i+d+l;
  const {POW=0,STA=0,WIS=0,SPL=0,CON=0,CRT=0}=character.traits??{};
  const eligible=POW+STA+WIS+SPL+CON+CRT>=160;
  const geneticJob=["genetic","biolo"].includes(character.upperJob);
  const merchantJob=["merchant","blacksmith","alchemist"].includes(character.job);
  const chaser=["shadow_chaser","abyss_chaser"].includes(character.upperJob);
  const pair=(type,n)=>{group("damage"+type,n);group("magicDamage"+type,n)};
  const power=n=>merge(special,{patk:n,smatk:n}),resist=n=>merge(special,{res:n,mres:n});
  const skill=(list,n)=>{if(n)for(const key of list.split(" "))add(extra.skills??={},key,n)};
  const cd=(list,n)=>{if(n)for(const key of list.split(" "))add(extra.cooldowns??={},key,n)};
  let dawnCluster;
  const mineProcs=[];let kronos=false,stormCast=0;
  if(has(510105)&&has(510106)){
    const sum=ref(510105)+ref(510106);
    pct(10,0);
    skill("GC_CROSSIMPACT",20+(sum>=18?15:0)+(sum>=22?10:0));
    skill("SHC_SHADOW_STAB",20+(sum>=18?10:0)+(sum>=22?10:0));
    if(sum>=14){atk(70,0);add(flat,"aspdRate",10)}
    if(sum>=18)group("damageSize",15);
    if(sum>=22)add(extra,"delay",15);
  }
  // EP21 temple pairs, db/re/item_combos.yml. Count each set once, independent of socket order.
  if(card(300524,300525)){
    for(const [id,key] of [[300515,"meleeDamage"],[300517,"rangedDamage"]]){
      if(card(id)){add(rates,key,15);group("damageElement",15)}
    }
  }
  if(card(300529)){
    for(const [id,elements] of [[300521,"fire neutral holy dark ghost"],[300522,"wind water earth poison undead"]]){
      if(card(id)){magic(15,elements);group("magicDamageElement",15)}
    }
  }
  // Set bonuses count once, even with duplicate cards in the same weapon.
  if(card(27172)){
    const small=(card(27170)?15:0)+(card(27175)?10:0);
    if(small)for(const key of ["damageSize","magicDamageSize"])group(key,small,"small");
  }
  if(card(27339)&&card(4047))pct(10,0);
  // Yormi checks the right hand even if the card is in the offhand.
  const rightId=equipped.find(e=>e.slot==="weapon")?.inst.itemId;
  const right=typeof survivorOriginalEquipment!=="undefined"&&survivorOriginalEquipment[rightId];
  const rightLevel5=right?.WeaponLevel===5;
  const twoHanded5=rightLevel5&&["2hSword","2hSpear","2hStaff","2hAxe","Katar","Bow","Huuma","Revolver","Rifle","Gatling","Shotgun","Grenade"].includes(right.SubType);
  for(const [small,other,key,stat] of [[300506,300519,"damageSize","patk"],[300507,300520,"magicDamageSize","smatk"]]){
    if(!card(small)||!card(other))continue;
    group(key,15);
    if(twoHanded5){
      group(key,25);add(special,stat,5);
    }
  }
  // CH2 combinations apply once per pair. Single cards stack per socket.
  for(const [hand,other,prefix,stat] of [[300768,300770,"damage","patk"],[300769,300771,"magicDamage","smatk"]]){
    const pair=card(hand)&&card(other)?(twoHanded5?35:10):0;
    if(pair&&twoHanded5)add(special,stat,7);
    for(const id of [hand,other]){
      const shield=card(id)&&card(300772);
      if(shield)add(extra,"hpRate",3);
      const value=pair+(shield?5:0);
      if(!value)continue;
      if(id===hand){
        group(prefix+"Element",value,"fire");group(prefix+"Race",value,"formless");
      }else group(prefix+"Size",value,"medium large");
    }
  }
  if(card(300773))for(const id of [300762,300780])if(card(id))add(rates,"hitDamage",8);
  if(card(4583)&&card(300761))group("magicDamageElement",18,"poison");
  if(card(4583)&&card(300764))group("damageElement",15,"poison");
  const sets=new Set(),once=id=>!sets.has(id)&&sets.add(id);
  if(has(490818)&&card(4372))pair("Element",30);
  for(const {slot,inst:{itemId:id,refine:r=0,cards=[],equipmentGrade}} of equipped){
    const g=["","D","C","B","A"].indexOf(equipmentGrade??""),D=g>=1,C=g>=2,B=g>=3,A=g>=4;
    const x=floor(r/2),y=floor(r/3),z=floor(r/4);
    const at=(threshold,value)=>r>=threshold?value:0;
    const delay=n=>add(extra,"delay",n),hp=n=>add(extra,"hpRate",n),fixed=n=>add(extra,"fixed",n);
    const speed=n=>add(flat,"aspdRate",n),crit=n=>add(rates,"criticalDamage",n);
    if(id===1586&&r>=6){
      cd("AB_LAUDAAGNUS AB_LAUDARAMUS",-3000);cd("AB_CLEARANCE",-10000);
    }
    const gear=frontierById[id],job=gear?.upper;
    if(id===540110)for(const key of ["MG_FIREBOLT","MG_COLDBOLT","MG_LIGHTNINGBOLT"])add(extra.skillFixedMs??={},key,-2500);
    if(gear?.series||gear?.effects){
      const crown=gear.crown,paired=has(crown),full=paired&&A&&grade(crown)===4;
      const sum=full?r+ref(crown):0;
      const result={flat,rates,affinity,stats,special,extra,traits};
      if(gear.series==="bio"){
        if(B&&(id===640080||id===650069)){group("resistSize",10);group("resistElement",10)}
        if(id===540153){
          for(const key of ["MG_FIREBOLT","MG_COLDBOLT","MG_LIGHTNINGBOLT"])add(extra.skillFixedMs??={},key,-2500);
          skill("EM_BURNING_FLAME EM_FROZEN_HAIL",12*y+at(9,20)+(D?10:0));
          skill("EM_STORM_RISE EM_TERRA_BURST EM_VENOM_BOMBARD",12*y+at(9,20)+(C?10:0));
        }
        if(id===500165&&has(2153)){
          pct(0,5);add(extra,"cast",10);
          if(ref(2153)>=9){pct(0,3);add(flat,"aspdFlat",2);skill("IG_JUDGEMENT_CROSS",20)}
          if(ref(2153)>=12){add(special,"smatk",7);delay(10);skill("IG_JUDGEMENT_CROSS",30)}
        }
        if(A){
          if(id===600091)cd("DK_HACKANDSLASHER",-200);
          if(id===510242)cd("ABC_ABYSS_FLAME",-200);
          if(id===540154)cd("SKE_ALL_IN_THE_SKY",-300);
          if(id===550245)cd("HN_JUPITEL_THUNDER_STORM",-600);
          if(id===640080)cd("AG_RAIN_OF_CRYSTAL AG_TORNADO_STORM",-2000);
          if(r>=12){
            extra.bio={id,refine:r,shield:ref(2153)};
            if(id===500165){skill("IG_CROSS_RAIN",15);cd("IG_CROSS_RAIN",-1000)}
            if(id===510242){skill("ABC_ABYSS_SQUARE",25);cd("ABC_ABYSS_SQUARE",-1000)}
            if(id===500166)add(rates,"hitDamage",10);
            if(id===640080)cd("AG_ALL_BLOOM AG_VIOLENT_QUAKE",-2500);
            if(id===570111||id===580110)cd("TR_FUGUE_DES_FLECHES",-300);
            if(id===560105)cd("IQ_BROKENHEAVEN",-200);
            if(id===610105)cd("SHC_SAVAGE_IMPACT",-200);
            if(id===800055)cd("NW_WILD_SHOT",-250);
            if(id===590142)cd("MT_A_MACHINE",-300);
            if(id===700148)cd("WH_FRAGMENT_BOLT",-200);
            if(id===650069)cd("SS_KAGEGEKIRYU",-200);
            if(id===550244)cd("SOA_TALISMAN_OF_FOUR_BEARING_GOD",-300);
            if(id===550246)cd("SH_HYUN_ROKS_BREEZE",-2000);
            if(id===550243)cd("CD_PNEUMATICUS_PROCELLA",-2000);
          }
        }
      }
      if(id===491142){
        atk(20*x);
        if(r>=9){add(extra,"cast",15);add(flat,"critical",15);speed(15)}
        if(r>=12)ignore(20);
        if(D)merge(special,{res:30,mres:30});
        if(C)fixed(200);
        if(B)merge(special,{patk:5,smatk:5});
        if(A){delay(8);if(r>=14)pair("Race",10)}
        // All 13 partners are garment cards. Each listed group accepts either card.
        const boss=(magic=false)=>group(magic?"magicDamageClass":"damageClass",18,"boss");
        if(card(4678,4671)){add(extra,"cast",20);boss(true);pct(0,60)}
        if(card(4679,4680)){speed(20);boss();phys(60)}
        if(card(4674,4676)){add(flat,"critical",15);boss();crit(120)}
        if(card(4677,4681)){add(extra,"perfectHit",15);boss();add(rates,"hitDamage",60)}
        if(card(4683,4673,4682)){delay(15);boss();boss(true);add(rates,"hitDamage",50);pct(0,50)}
        if(card(4675)){add(extra,"shadowMresPierce",20);boss(true);pct(0,60)}
        if(card(4672)){add(extra,"shadowResPierce",20);boss();phys(60)}
      }
      if(gear.boots&&has(gear.boots)){
        if(A&&grade(gear.boots)===4)group(gear.magic?"magicDamageClass":"damageClass",10,"normal");
        for(const [path,value] of gear.pair){
          const keys=path.split("."),key=keys.pop();
          add(keys.reduce((o,k)=>o[k]??={},result),key,value);
        }
      }
      if(id===480968&&A&&character.capsuleRanks?.ro_hn_selfstudy_tatics>=10){
        cd("HN_SPIRAL_PIERCE_MAX HN_SHIELD_CHAIN_RUSH",-100);
        extra.strategySlide=true;
      }
      const blackPair=gear.series==="black"&&gear.partner&&has(gear.partner);
      if(blackPair)group(gear.magic?"magicDamageRace":"damageRace",r+ref(gear.partner)+(A&&grade(gear.partner)===4?15:0));
      for(const [path,value,minimum,condition,step] of blackPair?[...gear.effects,...gear.pair]:gear.effects??[]){
        if(g<minimum)continue;
        const count=condition==="refine"?floor(r/step):condition==="min"?Number(r>=step):condition==="crown"?Number(paired):condition?floor((character.traits?.[condition]??0)/step):1;
        if(!count)continue;
        const parts=path.split("."),key=parts.pop();
        add(parts.reduce((o,k)=>o[k]??={},result),key,count*value);
      }
      if(gear.dimension&&A&&r>=12){
        extra.dimension={id,refine:r};
        if(id===550195&&character.capsuleRanks?.ro_soa_talisman_of_white_tiger>=5){
          skill("SOA_TALISMAN_OF_WHITE_TIGER SOA_TALISMAN_OF_BLACK_TORTOISE SOA_TALISMAN_OF_FOUR_BEARING_GOD",25);
          magic(20,"water wind earth fire neutral dark ghost holy");
        }
      }
      if(gear.series==="sky"&&slot==="weapon"&&paired){
        const ready=(key,level)=>full&&sum>=24&&(character.capsuleRanks?.["ro_"+key.toLowerCase()]??0)>=level;
        const hit=n=>add(rates,"hitDamage",n),far=n=>add(rates,"rangedDamage",n);
        switch(id){
          case 590116:
            skill("AT_GLACIER_NOVA",45);magic(15,"water");
            if(ready("AT_GLACIER_STOMP",5)){cd("AT_GLACIER_MONOLITH",-1000);extra.sky=id}
            break;
          case 550187:skill("SH_CHUL_HO_SONIC_CLAW",40);crit(15);if(ready("SH_HOGOGONG_STRIKE",7)){cd("SH_CHUL_HO_BATTERING",-250);extra.sky=id}break;
          case 550197:skill("SOA_CIRCLE_OF_DIRECTIONS_AND_ELEMENTALS",45);magic(15);if(ready("SOA_TALISMAN_OF_FOUR_BEARING_GOD",5))cd("SOA_TALISMAN_OF_FOUR_BEARING_GOD",-250);break;
          case 530076:skill("IG_CROSS_RAIN",35);magic(15,"neutral holy");
            if(full){skill("IG_CROSS_RAIN",20);cd("IG_CROSS_RAIN",-1000)}break;
          case 510199:skill("ABC_DEFT_STAB",45);hit(15);
            if(ready("ABC_DEFT_STAB",10)){cd("ABC_CHASING_BREAK",-300);extra.sky=id}break;
          case 28145:skill("MT_POWERFUL_SWING",35);hit(15);
            if(ready("MT_POWERFUL_SWING",5))extra.sky=id;break;
          case 700125:skill("WH_HAWKRUSH",40);crit(15);
            if(ready("WH_HAWKRUSH",5))extra.sky=id;break;
          case 500134:skill("HN_NAPALM_VULCAN_STRIKE",35);
            if(full&&sum>=24){skill("WL_CHAINLIGHTNING",2*sum);extra.sky=id}break;
          case 550190:skill("CD_FRAMEN",35);magic(15,"holy");
            if(ready("CD_FRAMEN",5))extra.sky=id;break;
          case 560086:skill("SR_TIGERCANNON",40);add(rates,"meleeDamage",15);
            if(ready("SR_TIGERCANNON",10))extra.sky=id;break;
          case 540122:skill("SKE_SKY_MOON",45);hit(15);
            if(ready("SKE_SKY_MOON",5)){cd("SKE_STAR_LIGHT_KICK",-250);extra.sky=id}break;
          case 610093:skill("SHC_SAVAGE_IMPACT",20);crit(20);
            if(ready("SHC_SAVAGE_IMPACT",10)){cd("SHC_SAVAGE_IMPACT",-200);add(rates,"meleeDamage",10)}break;
          case 550194:skill("AG_MYSTERY_ILLUSION AG_ASTRAL_STRIKE",40);
            if(ready("AG_ASTRAL_STRIKE",10)){cd("AG_SOUL_VC_STRIKE",-200);skill("AG_ASTRAL_STRIKE",20);magic(15,"neutral")}break;
          case 500136:skill("BO_MAYHEMIC_THORNS",20);crit(20);
            if(ready("BO_MAYHEMIC_THORNS",5)){cd("BO_MAYHEMIC_THORNS",-200);skill("BO_MAYHEMIC_THORNS",10)}break;
          case 570093:case 580093:skill("TR_ROSEBLOSSOM",20);hit(20);
            if(ready("TR_ROSEBLOSSOM",5)){cd("TR_ROSEBLOSSOM",-150);far(10)}break;
          case 630066:skill("DK_DRAGONIC_BREATH",20);hp(20);
            if(ready("DK_DRAGONIC_AURA",10)){cd("DK_DRAGONIC_BREATH",-150);far(10)}break;
          case 540125:skill("EM_TERRA_DRIVE",45);magic(15,"earth");
            if(ready("EM_TERRA_DRIVE",5)){cd("EM_DIAMOND_STORM",-300);cd("EM_PSYCHIC_STREAM",-1000);extra.sky=id}break;
          case 650062:skill("SS_RAIDENPOU",45);magic(15,"wind");
            if(ready("SS_REIKETSUHOU",10)){cd("SS_RAIDENPOU",-200);extra.sky=id}break;
          case 830047:skill("NW_MIDNIGHT_FALLEN",45);hit(15);
            if(ready("NW_MIDNIGHT_FALLEN",5)){far(10);extra.sky=id}break;
        }
      }
      if(gear.series==="radiance"&&slot==="weapon"){
        const rank=k=>character.capsuleRanks?.["ro_"+k.toLowerCase()]??0;
        const ready=full&&sum>=24;
        const hit=n=>add(rates,"hitDamage",n),far=n=>add(rates,"rangedDamage",n);
        const mastery=(n,powder=false)=>{group("damageRace",6*n);if(powder)hit(2*n);else speed(2*n)};
        if(id===510234&&equipped.some(e=>e.slot==="shield"&&e.inst.itemId===510235)){
          const total=r+ref(510235);
          add(extra,"perfectHit",5);atk(20*floor(total/3),0);hit(floor(total/3)+(total>=14?25:0));
          skill("SHC_IMPACT_CRATER",15+5*floor(total/4)+(total>=21?15:0));
          if(total>=18){speed(10);add(special,"patk",5)}
          if(paired){skill("SHC_SHADOW_STAB",40);hit(15)}
          if(full&&grade(510235)===4&&total+ref(crown)>=34&&rank("SHC_VENOMIGNITION")>=5){
            cd("SHC_IMPACT_CRATER",-500);add(rates,"meleeDamage",10);
          }
        }
        if(paired)switch(id){
          case 550228:skill("SH_HYUN_ROK_SPIRIT_POWER",40);magic(15);if(ready&&rank("SH_HYUN_ROK_SPIRIT_POWER")>=7){cd("SH_HYUN_ROK_SPIRIT_POWER",-300);magic(10)}break;
          case 520060:
            skill("AT_FRENZY_FANG",40);crit(20);
            if(ready&&rank("AT_SAVAGE_LUNGE")>=10)mastery(rank("AT_FRENZY_FANG"));
            break;
          case 550235:skill("SOA_TALISMAN_OF_BLACK_TORTOISE",40);magic(15);if(ready&&rank("SOA_TALISMAN_OF_BLACK_TORTOISE")>=5){extra.radiance=id;magic(10)}break;
          case 530087:skill("IG_GRAND_JUDGEMENT",40);hit(15);
            if(ready&&rank("IG_GRAND_JUDGEMENT")>=10){cd("IG_SHIELD_SHOOTING",-200);far(10)}break;
          case 550215:skill("AG_DESTRUCTIVE_HURRICANE AG_TORNADO_STORM",20);magic(20,"fire wind");
            if(ready&&rank("AG_DESTRUCTIVE_HURRICANE")>=5){group("magicDamageRace",30);magic(10,"fire wind")}break;
          case 500159:skill("IG_SHIELD_SHOOTING",20);hit(30);
            if(ready&&rank("HN_SHIELD_CHAIN_RUSH")>=10)extra.radiance=id;break;
          case 700142:skill("ABC_FRENZY_SHOT",40);crit(20);
            if(ready&&rank("ABC_ABYSS_SLAYER")>=10){cd("ABC_CHASING_SHOT",-350);far(25)}break;
          case 540147:skill("CD_PUNITIO",40);crit(15);
            if(ready&&rank("CD_PETITIO")>=10){cd("CD_PUNITIO",-150);extra.radiance=id}break;
          case 540142:skill("SKE_NOON_BLAST",40);crit(15);
            if(ready&&rank("SKE_SKY_SUN")>=5){cd("SKE_NOON_BLAST",-200);extra.radiance=id}break;
          case 650067:skill("SS_KAGEGISSEN",40);crit(20);
            if(ready&&rank("SS_KAGEGEKIRYU")>=10){cd("SS_KAGEGISSEN",-150);extra.radiance=id}break;
          case 600088:skill("DK_SERVANTWEAPON",40);crit(20);
            if(ready&&rank("DK_SERVANTWEAPON")>=5)extra.radiance=id;break;
          case 700145:skill("WH_CRESCIVE_BOLT",40);crit(15);
            if(ready&&rank("WH_CRESCIVE_BOLT")>=10)mastery(rank("WH_FRAGMENT_BOLT"));break;
          case 560102:skill("IQ_BROKENHEAVEN",40);crit(15);
            if(ready&&rank("IQ_THIRD_PUNISH")>=5)mastery(rank("IQ_BROKENHEAVEN"));break;
          case 986716:skill("BO_EXPLOSIVE_POWDER",40);speed(15);
            if(ready&&rank("BO_EXPLOSIVE_POWDER")>=5)mastery(rank("BO_EXPLOSIVE_POWDER"),true);break;
          case 590124:skill("MT_TRIPLE_LASER",40);crit(15);
            if(ready&&rank("MT_SUMMON_ABR_INFINITY")>=4){const n=rank("MT_TRIPLE_LASER");group("damageRace",6*n);add(flat,"critical",2*n)}break;
          case 550227:skill("EM_TERRA_DRIVE EM_DIAMOND_STORM",15);magic(15,"water earth");
            if(ready){
              if(rank("EM_VENOM_SWAMP")>=5)cd("EM_TERRA_DRIVE",350);
              if(rank("EM_LIGHTNING_LAND")>=5)cd("EM_DIAMOND_STORM",350);
              extra.radiance=id;
            }break;
          case 986718:skill("NW_MAGAZINE_FOR_ONE",40);crit(15);
            if(ready&&rank("NW_HIDDEN_CARD")>=10){far(10);cd("NW_WILD_SHOT",-250)}break;
          case 986717:case 986817:skill("TR_RHYTHMICAL_WAVE",40);magic(15);
            if(ready&&rank("TR_RHYTHMICAL_WAVE")>=5)extra.radiance=id;break;
        }
      }
      if(id===650058&&r>=12)extra.frontierHuuma=true;
      if(id===400541&&r>=11){
        group("damageElement",3*(character.capsuleRanks?.ro_kg_kyomu??0));
        group("magicDamageElement",3*(character.capsuleRanks?.ro_ob_oborogensou??0));
      }
      if(id===28789&&slot==="weapon"&&equipped.some(e=>e.slot==="shield"&&e.inst.itemId===510172)){
        const total=r+ref(510172);
        atk(25*floor(total/3),0);pct(floor(total/3),0);
        skill("SS_KUNAIKAITEN",5*floor(total/4)+(total>=21?15:0));
        if(total>=14)add(rates,"rangedDamage",25);
        if(total>=17){add(extra,"cast",10);add(special,"patk",7)}
        if(paired){skill("SS_KUNAIKUSSETSU",25);add(rates,"rangedDamage",15)}
        if(full&&grade(510172)===4)cd("SS_KUNAIKAITEN SS_KUNAIKUSSETSU",-700);
      }
      if(id===510165&&slot==="weapon"&&equipped.some(e=>e.slot==="shield"&&e.inst.itemId===510166)){
        const total=r+ref(510166);
        atk(25*floor(total/3),0);pct(floor(total/3),0);
        skill("SHC_CROSS_SLASH",5*floor(total/4)+(total>=21?15:0));
        if(total>=14)crit(20);
        if(total>=17){add(flat,"critical",15);add(special,"crate",5)}
        if(paired){
          const allA=full&&grade(510166)===4;
          skill("SHC_ETERNAL_SLASH",25+(allA?total+ref(crown):0));
          add(rates,"meleeDamage",15);if(allA)add(flat,"critical",15);
        }
      }
      if((id===450270||id===450271)&&has(id+19927)&&has(id+30013)){
        const m=id===450271,boost=n=>m?magic(n):phys(n);
        boost(5);delay(5);add(extra,"cast",5);
        let bonus=2*(r+ref(id+19927)+ref(id+30013));
        const w=equipped.find(e=>e.slot==="weapon")?.inst.itemId,def=frontierById[w];
        if(def?.series==="glacier"){
          bonus+=10*floor(ref(w)/3);
          const n=Math.max(0,grade(w)-1);
          add(special,m?"smatk":"patk",[0,6,11,15][n]);
          add(traits,m?"SPL":"POW",5*n);add(traits,"CON",5*n);
          if(n===3&&["2hSword","2hStaff","2hSpear","Bow","Katar"].includes(def.subtype))group(m?"magicDamageElement":"damageElement",20);
        }
        atk(m?0:bonus,m?bonus:0);
      }
      if(paired&&slot==="weapon"){
        const near=n=>add(rates,"meleeDamage",n),far=n=>add(rates,"rangedDamage",n);
        if(full)extra.depthWeapon=id;
        if(gear.fromId&&full&&sum>=24){
          extra.frontierSet={job,refine:r};
          if(id===620058)cd("MT_RUSH_STRIKE",-150);
        }
        switch(id){
          case 650046:skill("SS_KAGENOMAI",45);near(15);if(full){skill("SS_KAGEGISSEN",sum);cd("KO_JYUMONJIKIRI",-1500)}break;
          case 650047:skill("SS_ANTENPOU",45);magic(30,"dark");magic(10,"fire wind");if(full)skill("SS_SEKIENHOU SS_RAIDENPOU",sum);break;
          case 500094:skill("HN_DOUBLEBOWLINGBASH",45+sum);near(15);break;
          case 550133:skill("HN_NAPALM_VULCAN_STRIKE",45+sum);magic(30,"ghost");magic(10,"fire earth");break;
          case 550152:skill("HN_NAPALM_VULCAN_STRIKE",45);group("magicDamageElement",10);if(full){skill("HN_JACK_FROST_NOVA HN_NAPALM_VULCAN_STRIKE",sum);cd("HN_JUPITEL_THUNDER_STORM",-300)}break;
          case 650058:skill("SS_KUNAIKUSSETSU",25);add(rates,"hitDamage",15);break;
          case 550177:skill("HN_JUPITEL_THUNDER_STORM",25);magic(15,"water wind");break;
          case 550131:case 550132:
            skill("SOA_TALISMAN_OF_FOUR_BEARING_GOD",45);magic(10);
            if(full)skill(id===550131?"SOA_TALISMAN_OF_BLUE_DRAGON SOA_TALISMAN_OF_RED_PHOENIX":"SOA_TALISMAN_OF_WHITE_TIGER SOA_TALISMAN_OF_BLACK_TORTOISE",sum);
            break;
          case 550134:skill("SH_CHUL_HO_SONIC_CLAW",45+sum);far(15);if(full)cd("SH_HOWLING_OF_CHUL_HO",-300);break;
          case 620059:skill("AT_SAVAGE_LUNGE",60+sum);if(full)cd("AT_FRENZY_FANG",-200);break;
          case 510193:
            skill("AT_TEMPEST_FLAP",45);far(15);
            if(full){skill("AT_QUILL_SPEAR",sum);cd("AT_QUILL_SPEAR",-200)}
            break;
          case 520055:skill("AT_PRIMAL_CLAW AT_ALPHA_CLAW",25);crit(15);break;
          case 550135:skill("SH_HYUN_ROK_CANNON",45+sum);magic(10);if(full)cd("SH_HYUN_ROKS_BREEZE",-2000);break;
          case 550155:skill("SOA_EXORCISM_OF_MALICIOUS_SOUL",20);magic(10);if(full)cd("SOA_SOUL_GATHERING SOA_EXORCISM_OF_MALICIOUS_SOUL",-300);break;
          case 550159:skill("SH_CHUL_HO_SONIC_CLAW",45);far(15);if(full){skill("SH_CHUL_HO_BATTERING",sum);cd("SH_CHUL_HO_SONIC_CLAW",150)}break;
          case 640065:skill("SOA_TALISMAN_OF_WHITE_TIGER SOA_TALISMAN_OF_BLACK_TORTOISE",35);break;
          case 550178:skill("SH_HYUN_ROKS_BREEZE",25);magic(15,"neutral water wind earth fire dark holy");break;
          case 620043:skill("MT_RUSH_STRIKE",40);group("resistElement",15);if(full){skill("MT_MIGHTY_SMASH",sum);group("damageElement",15)}break;
          case 620037:skill("MT_AXE_STOMP",45);near(10);skill("NC_AXETORNADO",5*sum);break;
          case 590079:skill("MT_SPARK_BLASTER",45);far(15);skill("MT_TRIPLE_LASER MT_SPARK_BLASTER",sum);if(full)cd("MT_SPARK_BLASTER",-150);break;
          case 540096:case 540079:case 540080:
            skill("EM_VENOM_SWAMP",45);magic(30,"poison");magic(10,id===540096?"fire wind":id===540079?"fire water":"wind earth");
            skill(id===540096?"EM_PSYCHIC_STREAM":"EM_ELEMENTAL_BUSTER",2*sum);
            if(full&&id===540096)cd("EM_PSYCHIC_STREAM",-700);break;
          case 580075:case 570075:skill("TR_METALIC_FURY",15+sum);group("magicDamageElement",10);if(full)delay(10);break;
          case 580061:case 570062:skill("WM_REVERBERATION",45+2*sum);magic(10);break;
          case 580062:case 570063:skill("TR_RHYTHMSHOOTING",45+sum);far(10);break;
          case 800042:skill("NW_MAGAZINE_FOR_ONE",25+sum);far(15);if(full)cd("NW_WILD_SHOT",-200);break;
          case 810040:skill("NW_ONLY_ONE_BULLET",45);far(15);skill("NW_SPIRAL_SHOOTING",sum);break;
          case 840032:skill("NW_SPIRAL_SHOOTING",45);far(10);skill("NW_WILD_FIRE",sum);break;
          case 530060:skill("LG_CANNONSPEAR",45+2*sum);far(20);break;
          case 560072:skill("IQ_EXPOSION_BLASTER",25);far(15);skill("IQ_BLAZING_FLAME_BLAST IQ_EXPOSION_BLASTER",sum);if(full)cd("IQ_BLAZING_FLAME_BLAST IQ_EXPOSION_BLASTER",-300);break;
          case 550156:skill("CD_ARBITRIUM",20+sum);skill("CD_PNEUMATICUS_PROCELLA",15+sum);break;
          case 550130:skill("AB_ADORAMUS",45+2*sum);magic(10,"neutral holy");break;
          case 540081:skill("CD_EFFLIGO",45+sum);near(15);if(full)cd("CD_PETITIO",-150);break;
          case 640054:skill("AG_MYSTERY_ILLUSION",45+sum);magic(15,"ghost");magic(20,"dark");if(full)cd("AG_SOUL_VC_STRIKE",-200);break;
          case 630049:skill("DK_HACKANDSLASHER",20+sum);far(15);if(full){skill("DK_DRAGONIC_PIERCE",15);add(flat,"critical",10)}break;
          case 700108:skill("WH_CRESCIVE_BOLT",15);far(15);if(full){skill("WH_GALESTORM",15);cd("WH_GALESTORM",-150)}break;
          case 540094:skill("SKE_SKY_SUN SKE_SKY_MOON",30+sum);near(10);if(full)skill("SKE_STAR_LIGHT_KICK",15);break;
          case 28785:skill("ABC_ABYSS_SQUARE",25);group("magicDamageSize",15);if(full){pct(0,7);skill("ABC_ABYSS_FLAME",15);group("magicDamageElement",15)}break;
          case 500107:skill("BO_EXPLOSIVE_POWDER",25+sum);near(10);if(full)skill("BO_DUST_EXPLOSION",15);break;
          case 600054:skill("DK_STORMSLASH",45);near(15);skill("RK_IGNITIONBREAK",3*sum);if(full)cd("DK_HACKANDSLASHER",-200);break;
          case 610064:skill("GC_CROSSIMPACT",85);near(15);skill("SHC_SAVAGE_IMPACT",sum);if(full)cd("SHC_SAVAGE_IMPACT",-200);break;
          case 610065:skill("SHC_IMPACT_CRATER",45);near(15);skill("SHC_ETERNAL_SLASH",sum);if(full){cd("GC_PHANTOMMENACE",5000);cd("GC_ROLLINGCUTTER",2000)}break;
          case 630041:skill("RK_DRAGONBREATH RK_DRAGONBREATH_WATER",85);far(10);skill("DK_DRAGONIC_BREATH",sum);if(full)cd("DK_DRAGONIC_BREATH",-150);break;
          case 640049:case 640050:skill("AG_SOUL_VC_STRIKE",45+sum);magic(30,"ghost");magic(10,id===640049?"wind fire":"water earth");break;
          case 700092:skill("ABC_CHAIN_REACTION_SHOT",45);far(15);skill("ABC_FRENZY_SHOT ABC_CHAIN_REACTION_SHOT",sum);break;
          case 700093:skill("WH_GALESTORM",45);far(15);skill("SN_SHARPSHOOTING",2*sum);break;
          case 700094:skill("WH_HAWKBOOMERANG",45+sum);far(15);break;
          case 500092:skill("LG_RAYOFGENESIS",45+sum);cd("LG_RAYOFGENESIS",-500);magic(10,"neutral holy");if(full)cd("IG_CROSS_RAIN",-1000);break;
          case 500093:skill("BO_ACIDIFIED_ZONE_WATER BO_ACIDIFIED_ZONE_WIND BO_ACIDIFIED_ZONE_GROUND BO_ACIDIFIED_ZONE_FIRE",45);far(15);skill("BO_MAYHEMIC_THORNS",sum);if(full)cd("BO_MAYHEMIC_THORNS",-200);break;
          case 510139:skill("ABC_ABYSS_DAGGER",45+sum);near(10);skill("ABC_DEFT_STAB",sum);if(full)cd("ABC_DEFT_STAB",-200);break;
          case 530054:skill("LG_OVERBRAND",45+2*sum);near(10);break;
          case 540082:skill("SKE_MIDNIGHT_KICK",45+sum);near(10);break;
          case 540083:skill("SKE_NOON_BLAST",45+sum);near(15);break;
          case 560060:skill("SR_TIGERCANNON",85);near(10);skill("IQ_SECOND_FLAME",sum);if(full)cd("IQ_FIRST_BRAND",1500);break;
          case 560061:skill("IQ_MASSIVE_F_BLASTER",45+sum);far(15);if(full){cd("IQ_EXPOSION_BLASTER",-200);cd("IQ_MASSIVE_F_BLASTER",-2000)}break;
          case 590080:skill("GN_CART_TORNADO",45+2*sum);near(10);if(full)cd("BO_EXPLOSIVE_POWDER",-200);break;
        }
      }
    }else if(gear?.dimension){
      const ranks=character.capsuleRanks??{},full=A&&r>=12;
      const mage=id===640067,third=[530074,540115,610089,700127].includes(id);
      const count=third?y:x,base=third?25:20;
      if(mage){atk(0,base*count);pct(0,count)}
      else{atk(base*count,0);pct(count,0)}
      if(A)add(special,mage?"smatk":"patk",id===700127?10:15);
      const cast=n=>add(extra,"cast",n),far=n=>add(rates,"rangedDamage",n),near=n=>add(rates,"meleeDamage",n);
      const cri=n=>add(flat,"critical",n),crate=n=>add(special,"crate",n);
      const proc=()=>{extra.dimension={id,refine:r}};
      switch(id){
        case 500120:
          skill("BO_MAYHEMIC_THORNS",15+4*x+at(7,15)+at(12,10)+(B?15:0)+(full?15:0));
          cri(at(7,15)+(D?5:0));crate(at(9,7));cast(at(9,10)+(C?5:0));
          crit(at(12,15)+(D?10:0));if(C)far(20);if(full)cd("BO_MAYHEMIC_THORNS",-200);break;
        case 530074:
          skill("IG_RADIANT_SPEAR",20+5*y+at(7,25)+at(12,15)+(B?10:0));
          cri(at(9,15)+(D?5:0));crit(at(9,15)+(C?10:0));
          if(D)cast(10);if(C)far(15);if(B)crate(5);if(full)cd("IG_RADIANT_SPEAR",-300);
          if(r>=12&&ranks.ro_lg_cannonspear>=5)proc();break;
        case 540115:
          skill("SKE_SKY_MOON",20+5*y+at(9,20)+(C?15:0));
          cast(at(7,10)+(B?5:0));add(rates,"hitDamage",at(7,15)+(D?10:0));near(at(12,10)+(B?15:0));
          if(full){cd("SKE_SKY_MOON",-300);if(ranks.ro_ske_midnight_kick>=5&&ranks.ro_ske_dawn_break>=5)proc()}
          break;
        case 630060:
          skill("DK_MADNESS_CRUSHER",15+4*x+at(9,15)+at(12,15)+(C?15:0));
          hp(at(7,7)+(B?5:0));add(rates,"hitDamage",at(7,15));cast(at(9,10)+(D?5:0));far(at(12,15)+(D?15:0));
          if(B)add(special,"patk",5);break;
        case 640067:
          skill("AG_MYSTERY_ILLUSION",15+4*x+at(7,15)+(full?15:0));
          skill("AG_SOUL_VC_STRIKE",15+4*x+at(9,15)+at(12,10)+(C?15:0));
          magic(at(7,10)+(D?10:0)+(B?10:0),"dark ghost");add(special,"smatk",at(9,7)+(D?7:0));
          if(C)add(traits,"SPL",7);if(full){cd("AG_SOUL_VC_STRIKE",-200);cd("WL_TELEKINESIS_INTENSE",-30000)}break;
        case 700121:
          skill("ABC_CHASING_SHOT",15+4*x+at(7,20)+at(12,15)+(D?15:0));
          skill("ABC_FRENZY_SHOT",(C?15:0)+(B?20:0)+(full?15:0));
          cri(at(7,15));crate(at(9,7));crit(at(9,15));if(D)cast(10);if(C)far(15);
          if(full)cd("ABC_CHASING_SHOT",-300);if(r>=12)proc();break;
        case 610089:
          cri(5+at(9,10)+(D?5:0));crit(at(7,20)+(D?10:0));crate(at(9,10)+(B?5:0));
          skill("SHC_ETERNAL_SLASH",15+5*y+at(12,15)+(B?15:0));if(C)near(15);if(full)proc();break;
        case 560088:
          skill("IQ_SECOND_FLAME",25+at(12,15));skill("IQ_THIRD_FLAME_BOMB",4*x+at(9,20)+(C?15:0));
          hp(at(7,7)+(B?7:0));near(at(7,15)+(D?10:0));if(D)add(special,"patk",5);if(B)pct(8,0);
          if(full&&ranks.ro_iq_third_flame_bomb>=5){near(20);proc()}break;
        case 700127:
          cri(5+(D?5:0));crit(at(7,20)+(D?10:0));crate(at(9,5)+(B?5:0));cast(at(9,5)+(C?10:0));
          skill("WH_CRESCIVE_BOLT",15+5*y+at(12,15)+(B?15:0));delay((C?5:0)+(A?5:0));if(full)proc();break;
      }
    }else if(job==="cardinal"){
      if(id===400983){
        pct(0,4*y);skill("CD_DIVINUS_FLOS",5*z);
        magic(at(7,10)+at(12,15)+(B?10:0),"neutral holy");
        add(special,"smatk",at(9,7)+(D?5:0));group("magicDamageRace",at(9,15));
        if(C)hp(5);if(A)group("magicDamageSize",15);
        if(r>=12){atk(0,50);fixed(500)}
      }else if(id===550176){
        const paired=has(400983);
        atk(0,25*x);pct(0,x);add(special,"smatk",5+at(9,7)+(D?7:0)+(A?3*x:0));
        skill("CD_DIVINUS_FLOS",5+5*y+at(11,15)+at(12,20)+(C?10:0));
        skill("CD_PNEUMATICUS_PROCELLA",at(12,25)+(paired?25:0));
        magic(at(9,15)+(D?10:0)+(B?10:0)+(paired?15:0),"holy neutral");
        if(paired&&A&&grade(400983)===4&&r+ref(400983)>=24&&character.capsuleRanks?.ro_ab_adoramus>=10)
          extra.frontierSet={job,refine:r};
      }
    }else if(frontierSkills[job]){
      const [main,second]=frontierSkills[job];
      const mage=job==="arch_mage",hit=job==="imperial_guard"||job==="biolo";
      const far=job==="inquisitor"||job==="windhawk",dk=job==="dragon_knight",cross=job==="shadow_cross";
      const range=far?"rangedDamage":"meleeDamage",power=mage?"smatk":"patk";
      if(!gear.fromId){
        pct(mage?0:4*y,mage?4*y:0);
        skill(mage?main:main+" "+second,z*(hit?7:5));
        const dmg=at(7,10)+(B?10:0);
        if(mage)magic(dmg+at(12,15),"earth fire");else add(rates,range,dmg);
        add(special,power,at(9,7)+(D?5:0));
        group(mage?"magicDamageRace":"damageRace",at(9,15));
        if(C){hp(5);add(extra,"spRate",5)}
        if(A)group(mage?"magicDamageSize":"damageSize",15);
        if(r>=12){
          if(mage||far||job==="imperial_guard")fixed(500);
          if(mage)atk(0,50);
          else if(hit){atk(job==="biolo"?75:50,0);add(rates,"hitDamage",15)}
          else{add(flat,"critical",far?10:15);crit(15)}
        }
      }else{
        atk(mage?0:25*x,mage?25*x:0);pct(mage?0:x,mage?x:0);
        skill(main,5+5*y+at(11,dk?25:15)+at(12,dk?0:20)+(C?(dk||cross||mage||job==="windhawk"?15:10):0));
        if(!dk)skill(second,at(12,cross?35:25));
        if(hit||mage){
          add(special,power,5+at(9,7)+(D?7:0));
          const dmg=at(9,15)+(D?10:0);
          if(mage)magic(dmg+(B?10:0),"earth fire");
          else{add(rates,"meleeDamage",dmg);if(B)add(rates,"hitDamage",15)}
        }else{
          add(flat,"critical",5+at(9,15)+(D?5:0));add(special,"crate",at(9,5));
          if(D)add(special,power,5);
          if(B)add(rates,range,15);
        }
        if(A)add(special,power,3*x);
        if(has(gear.hat)&&once(id)){
          skill(cross?"SHC_ETERNAL_SLASH":second,dk||cross?45:mage?35:25);
          if(!mage)add(rates,hit?"hitDamage":"criticalDamage",15);
          if(A&&grade(gear.hat)===4&&r+ref(gear.hat)>=24){
            if(dk||cross)cd(dk?second:main,-200);
            extra.frontierSet={job,refine:r};
          }
        }
      }
    }
    // Each inserted card contributes its own effects. Pairs are evaluated once below.
    // Renewal equipment scripts with refine conditions cannot be handled
    // by the generic unconditional bonus parser.
    if(typeof survivorOriginalEquipment!=="undefined"&&survivorOriginalEquipment[id]?.Script){
      if(id===1646){
        add(stats,"int",4);add(flat,"mdef",r);skill("WZ_STORMGUST",r);
        if(r>9)stormCast=8;
      }
      if(id===2004){add(stats,"int",3+x);add(extra,"hp",300+25*r);kronos=true}
      if(id===640005){
        magic(15,"neutral water");add(extra,"cast",3*y);atk(0,6*y);
        skill("WL_JACKFROST WL_COMET",at(7,10)+at(11,20));
        if(r>=9){cd("WL_JACKFROST",-1500);cd("WL_COMET",-10000)}
      }
    }
    if(typeof survivorOriginalEquipment==="undefined"||survivorOriginalEquipment[id]?.Script){
    // Previously locked classes. The child hit of Rainstorm resolves under its cast ID.
    if(id===5119)for(const key of ["str","agi","vit","int","dex","luk"])add(stats,key,1);
    if(id===2521)add(extra,"hpRecoveryRate",5);
    if(id===500007){
      add(rates,"meleeDamage",3*floor(r/2));add(flat,"critical",2*floor(r/3));
      if(r>=7)speed(20);
      if(r>=9){group("damageSize",25,"small");group("damageSize",25,"large")}
    }
    if(id===1654){
      const bonus=Math.max(0,r-5)*2;
      skill("SO_PSYCHIC_WAVE",bonus);hp(-bonus);
      add(extra.skillVariableMs??={},"SO_PSYCHIC_WAVE",3000);
    }
    if(id===1920){speed(100);add(extra,"hpRecoveryRate",-100);add(stats,"dex",-d)}
    if(id===1944){
      const lesson=character.capsuleRanks?.ro_ba_musicallesson??0;
      speed(lesson);if(r>=7)atk(5*lesson,0);if(r>=9)add(flat,"aspdFlat",1);
    }
    if(id===28116)crit(r>=9?15:at(7,5));
    if(id===28608){add(stats,"int",4);skill("MG_FIREBOLT MG_COLDBOLT MG_LIGHTNINGBOLT WZ_EARTHSPIKE",10+at(7,10)+at(9,10))}
    if(id===520002){
      atk(12*y,0);skill("NC_POWERSWING",10+at(7,15));
      if(r>=9)cd("NC_AXETORNADO",-1000);
      skill("NC_AXEBOOMERANG",at(11,25));
    }
    if(id===540005){
      add(extra,"cast",3*y);atk(0,6*y);speed(at(9,10));
      skill("MG_FIREBOLT MG_LIGHTNINGBOLT",at(7,25)+at(11,30));
    }
    if(id===26200){
      const lesson=character.capsuleRanks?.ro_wm_lesson??0;
      speed(lesson);if(r>=7)atk(5*lesson,0);if(r>=9)add(flat,"aspdFlat",1);
    }
    if(id===1984||id===1930)for(const key of ["WA_SWING_DANCE","WM_LULLABY_DEEPSLEEP"])add(extra.skillVariableMs??={},key,2000);
    if(id===580005||id===570005){
      skill("WM_REVERBERATION WM_METALICSOUND",r>=9?25:10);
      atk(0,8*floor(r/3));if(r>=7)add(extra,"cast",10);
      if(r>=11)cd("WM_METALICSOUND",-2000);
    }
    if(id===700009){
      skill("WM_SEVERE_RAINSTORM",r>=11?45:r>=7?25:10);
      atk(12*floor(r/3),0);if(r>=9)cd("WM_SEVERE_RAINSTORM",-2500);
    }
    if(id===650003){
      atk(6*floor(r/3),0);add(extra,"cast",2*floor(r/3));
      skill("KO_HUUMARANKA",r>=11?35:15);
      if(r>=7)skill("KO_JYUMONJIKIRI",r>=11?35:15);
      if(r>=9){cd("KO_JYUMONJIKIRI",-1000);cd("KO_HUUMARANKA",-2000)}
    }
    if(id===13332)skill("KO_HUUMARANKA",r>=9?40:20);
    if(id===28721)skill("KO_BAKURETSU",character.capsuleRanks?.dagger_throwing??0);

    }
    const mine=typeof survivorMineWeapons==="undefined"?null:survivorMineWeapons[id];
    if(mine){
      if(mine.proc&&r>=9)mineProcs.push([id,...mine.proc]);
      for(const [min,grade,kind,target,base,step] of mine.effects){
        if(r<min||g<grade)continue;
        const value=base*(step?floor(r/step):1);
        switch(kind){
          case "SkillAtk":skill(target,value);break;
          case "SkillCooldown":cd(target,value);break;
          case "BaseAtk":atk(value,0);break;
          case "Matk":atk(0,value);break;
          case "AtkRate":pct(value,0);break;
          case "MatkRate":pct(0,value);break;
          case "AspdRate":speed(value);break;
          case "Delayrate":delay(-value);break;
          case "VariableCastrate":add(extra,"cast",-value);break;
          case "LongAtkRate":add(rates,"rangedDamage",value);break;
          case "ShortAtkRate":add(rates,"meleeDamage",value);break;
          case "MagicAtkEle":magic(value,target.slice(4).toLowerCase());break;
          case "AddEle":group("damageElement",value);break;
          case "MagicAddEle":group("magicDamageElement",value);break;
          case "AddSize":group("damageSize",value);break;
          case "MagicAddSize":group("magicDamageSize",value);break;
          case "Critical":add(flat,"critical",value);break;
          case "CritAtkRate":crit(value);break;
          case "HealPower":add(extra,"heal",value);break;
          case "PAtk":case "SMatk":add(special,kind.toLowerCase(),value);break;
          case "Pow":case "Con":case "Spl":add(traits,kind.toUpperCase(),value);break;
        }
      }
    }
    const fifth=typeof survivorOriginalEquipment!=="undefined"&&survivorOriginalEquipment[id]?.WeaponLevel===5;
    if(slot==="weapon"||slot==="shield"&&frontierById[id]?.subtype){
      for(const cid of cards??[]){
        for(const crownId of [400723,400724]){
          const list=frontierById[crownId].cardSkills[cid];
          if(!list?.length)continue;
          // TW 218160 grants weapon refine per card. pc_checkcombo (1c330583)
          // activates each distinct crown/card set once across all sockets.
          // Solo rule: +10 is the baseline. Only +11 through +20 add 12% each.
          const levels=Math.max(0,Math.min(20,ref(crownId))-10);
          const bonus=grade(crownId)===4&&once(+cid)?12*levels:0;
          skill(list.join(" "),r+bonus);
        }
      }
    }
    if(id===2153)skill("LG_SHIELDPRESS",20+2*Math.max(0,r-5));
    for(const cid of cards??[])switch(cid){
      case 301051:case 301052:case 301053:case 301054:
        add(rates,cid<=301052?"meleeDamage":"rangedDamage",7);add(special,"patk",3);add(rates,"hitDamage",4*y);break;
      case 301055:case 301056:case 301057:case 301058:
        add(special,"smatk",7);magic(6*y,cid<=301056?"water wind earth fire poison dark neutral":"fire neutral holy wind dark ghost undead");break;
      case 301059:case 301060:add(special,"crate",5);add(flat,"critical",7+y);crit(7*y);break;
      case 301061:case 301062:{
        const n=1+y+(cid===301061&&card(301062)&&once(cid)?2:0);
        add(extra,"cast",n);delay(n);break;
      }
      case 300372:
        group("resistElement",15+(card(300369)&&once(cid)?5:0),"neutral");magic(3*r,"ghost");break;
      case 300373:
        add(flat,"def",-30);add(special,"res",15);group("resistElement",15,"earth");
        group("resistRace",15,"insect");group("resistSize",15,"small");break;
      case 300379:
        group("resistRace",15);group("resistSize",r>=12?25:-25);
        if(typeof survivorOriginalEquipment!=="undefined"&&survivorOriginalEquipment[id]?.ArmorLevel===2)resist(50);
        break;
      case 300465:
        merge(stats,{str:10,vit:15,luk:-25});group("resistSize",20);
        group("magicDamageElement",-25,"holy dark ghost poison");
        add(flat,"def",20*r);add(special,"res",5*r);
        if(r>=7)group("damageElement",25,"water wind earth fire");
        phys(at(10,10));break;
      case 300459:
        power(2);add(extra,"cast",3);
        if(once(cid)){
          if(card(300461))add(rates,"meleeDamage",15);
          if(card(300466))add(rates,"rangedDamage",15);
        }
        break;
      case 300460:case 300462:case 300463:{
        const elements=cid===300460?"neutral dark ghost":cid===300462?"fire wind earth":"water poison holy";
        atk(0,40);magic(5+at(10,fifth?15:5)+(card(300459)&&once(cid)?15:0),elements);break;
      }
      case 300360:
        atk(10,0);add(special,"patk",1);add(rates,"meleeDamage",3+at(9,2));add(extra,"cast",at(11,5));break;
      case 300456:
        delay(3+at(10,typeof survivorOriginalEquipment!=="undefined"&&survivorOriginalEquipment[id]?.ArmorLevel===2?4:2));
        if(card(300455)&&once(cid))add(extra,"cast",5);
        break;
      case 300457:case 300458:{
        const physical=cid===300457,second=typeof survivorOriginalEquipment!=="undefined"&&survivorOriginalEquipment[id]?.ArmorLevel===2;
        add(rates,physical?"atkRate":"matkRate",5);add(extra,"cast",second?8:5);
        if(second){add(traits,physical?"POW":"SPL",3);add(traits,"CON",3)}
        if(card(300455)&&once(cid))group(physical?"damageSize":"magicDamageSize",10+3*x,"large");
        break;
      }
      case 300292:case 300295:pct(0,5);group("magicDamageRace",at(7,10)+at(9,7),cid===300292?"demon":"brute");break;
      case 300293:group("resistElement",15,"neutral");magic(3*r,"poison");break;
      case 300446:pct(5,0);
        if(typeof survivorOriginalEquipment!=="undefined"&&survivorOriginalEquipment[id]?.SubType==="Knuckle")
          add(rates,"meleeDamage",10+(level>=200?5:2)*y);

        break;
      case 300448:magic(35,"holy");break;
      case 300005:hp(10);skill("SO_EARTHGRAVE",10);break;
      case 300761:case 300781:
        add(special,"smatk",5);group("magicDamageElement",7+at(10,8),cid===300761?"poison":"undead");break;
      case 300764:case 300777:
        add(special,"patk",7);group("damageElement",12+at(10,8),cid===300764?"poison":"undead");break;
      case 300762:case 300780:
        group("resistElement",cid===300762?20:15,"neutral");
        add(rates,cid===300762?"meleeDamage":"rangedDamage",20);add(rates,"hitDamage",5*y);break;
      case 300763:
        add(flat,"hit",45);add(rates,"hitDamage",CON>=100?55:25);
        if(d>=120)add(extra,"perfectHit",20);break;
      case 300765:case 300776:
        pct(0,5);add(extra,"cast",cid===300765?5:-5);
        if(cid===300776)delay(4);
        if(cid===300765&&card(300776)&&once(cid)){add(special,"smatk",3);add(extra,"cast",10);delay(4)}
        break;
      case 300766:case 300767:case 300778:case 300779:{
        const left=cid===300766||cid===300778;
        add(flat,"hit",15);add(rates,cid>=300778?"meleeDamage":"rangedDamage",left?7:8);
        if(left&&card(cid+1)&&once(cid))add(rates,"hitDamage",10);
        break;
      }
      case 300768:case 300769:{
        const prefix=cid===300768?"damage":"magicDamage";
        group(prefix+"Element",rightLevel5?20:10,"fire");group(prefix+"Race",rightLevel5?20:10,"formless");break;
      }
      case 300770:case 300771:group(cid===300770?"damageSize":"magicDamageSize",rightLevel5?20:10,"medium large");break;
      case 300772:
        hp(-4);group("resistRace",15,"formless");group("resistSize",15,"medium large");group("resistTargetElement",15,"fire");break;
      case 300773:hp(3);phys(3*x+at(12,10));break;
      case 300774:add(special,"smatk",15);add(flat,"aspdFlat",3);break;
      case 300775:
        add(rates,"rangedDamage",level>=230?70:25);hp(-20);
        if(d>=70)extra.noSizeFix=true;
        if(level>=230)add(stats,"vit",-20);
        break;
      case 300782:phys(20);crit(-25);break;
      case 300783:
        group("damageClass",40,"boss");add(special,"patk",at(12,15));
        if(level>=200)merge(traits,{POW:10,CON:10});
        if(POW>=90)pct(15,0);break;
      case 300561:pct(8,0);group("damageRace",at(7,12)+at(9,8),"angel");break;
      case 300240:case 300241:
        atk(15,0);group("damageSize",15+(level>=200?25:0)+(card(cid===300240?4176:4214)?30:0),cid===300240?"large":"medium");break;
      case 300243:if(character.job==="super_novice")pct(0,10);break;
      case 300555:case 300556:case 300609:
        pct(0,5);group("magicDamageRace",at(7,10)+at(9,7),cid===300555?"demihuman":cid===300556?"plant":"fish");break;
      case 300557:add(flat,"critical",3*x);add(special,"crate",3);crit(7+x);break;
      case 300559:pct(8,0);group("damageRace",at(7,12)+at(9,8),"fish");break;
      case 300560:delay(25);add(extra,"cast",at(10,15));break;
      case 300610:
        add(flat,"critical",7+2*y);
        if(A)group("damageSize",10);
        if(slot==="weapon"&&twoHanded5){group("damageElement",15);group("resistTargetElement",5)}
        break;
      case 300613:hp(-20);group("damageRace",25,"angel formless");group("damageElement",25,"holy neutral");break;
      case 300614:atk(0,10);add(special,"smatk",1);magic(4+at(9,3),"wind");add(extra,"cast",at(11,5));break;
      case 300242:
        if(character.job==="super_novice"){add(rates,"atkRate",10);add(extra,"hp",1500)}
        break;
      case 300612:case 300636:case 300642:case 300648:case 300656:case 300664:
        add(special,"patk",7);group("damageElement",12+at(10,8),({300612:"dark",300636:"wind",300642:"fire",300648:"ghost",300656:"holy",300664:"neutral"})[cid]);break;
      case 300558:case 300611:case 300639:case 300647:case 300657:case 300658:case 300663:
        add(special,"smatk",5);group("magicDamageElement",7+at(10,8),({300558:"ghost",300611:"fire",300639:"earth",300647:"dark",300657:"water",300658:"holy",300663:"neutral"})[cid]);break;
      case 300562:case 300564:
        add(special,"patk",7);group("damageElement",12+at(10,8),cid===300562?"earth":"water");break;
      case 300563:add(special,"smatk",5);group("magicDamageElement",7+at(10,8),"wind");break;
      case 300565:
        if(slot==="acc2"){
          add(rates,"meleeDamage",level>=230?70:25);hp(-20);
          if(s>=70)extra.noSizeFix=true;
          if(level>=230)add(stats,"vit",-20);
        }
        break;
      case 300506:case 300507:group(cid===300506?"damageSize":"magicDamageSize",rightLevel5?20:10,"small");break;
      case 300505:case 300509:case 300511:pct(8,0);group("damageRace",at(7,12)+at(9,8),cid===300505?"brute":cid===300509?"insect":"undead");break;
      case 300514:case 300516:pct(8,0);group("damageRace",at(7,12)+at(9,8),cid===300514?"dragon":"formless");break;
      case 300515:case 300517:merge(flat,{flee:30,critical:-15});add(rates,cid===300515?"meleeDamage":"rangedDamage",10+7*y);break;
      case 300518:pct(0,5);group("magicDamageRace",at(7,10)+at(9,7),"dragon");break;
      case 300519:case 300520:group(cid===300519?"damageSize":"magicDamageSize",rightLevel5?20:10,"medium large");break;
      case 300521:case 300522:
        add(flat,"flee",30);add(extra,"cast",-15);
        magic(10+7*y,cid===300521?"fire neutral holy dark ghost":"wind water earth poison undead");break;
      case 300523:add(flat,"critical",5+at(9,5)+at(11,6));crit(12);break;
      case 300524:case 300525:
        add(special,"patk",10);hp(-7);merge(flat,{flee:30,critical:-3*floor(l/10)});
        pct(2*floor((cid===300524?s:d)/10),0);break;
      case 300528:hp(7+at(10,3)+at(14,2));break;
      case 300529:add(special,"smatk",10);hp(-7);add(flat,"flee",30);pct(0,2*floor(i/10));break;
      case 4456:
        add(stats,"int",5);
        if(["high_wizard","warlock"].includes(character.upperJob))extra.fixedRate=Math.max(extra.fixedRate??0,50);
        break;
      case 27321:pct(10,0);hp(-50);group("damageRace",30,"angel demihuman");break;
      case 27381:magic(100,"holy neutral");group("resistElement",-30);break;
      case 27383:hp(10);break;
      case 4601:case 4602:{
        const n=cid===4601?15:20;group("damageClass",n);pct(0,n);break;
      }
      case 4604:atk(30,0);break;
      case 300472:
        hp(-15);group("magicDamageClass",40,"boss");add(special,"smatk",at(12,15));
        if(level>=200)add(traits,"SPL",15);
        if(SPL>=90)pct(0,15);
        break;
      case 300530:
        add(flat,"critical",l>=120?35:25);add(special,"crate",CRT>=100?10:5);
        if(CRT>=100)crit(50);break;
      case 300531:magic(3*r,"ghost");break;
      case 300532:group("damageClass",fifth?30:20,"boss");break;
      case 300533:group("damageClass",30);hp(-15);pct(r,0);add(special,"patk",r);break;
    }
    if(id===22071){
      delay(at(11,4)+at(12,4)+at(13,4));
      if(card(4144)){delay(5);all(r);pct(r)}
    }
    if(id===470354){
      all(5);atk(50+at(7,100));delay(2*x);speed(3*y);
      fixed(at(9,500)+(C?500:0));
      if(r>=11)pair("Size",12);
      if(r>=13)pair("Race",12);
      if(card(4144)){
        delay(10);all(r);pct(r);power(2*x);
        for(const key of ["POW","STA","WIS","SPL","CON","CRT"])add(traits,key,2*x);
      }
      if(card(4236))both(25);
      if(card(4148)){group("damageClass",25,"boss");group("magicDamageClass",25,"boss")}
      if(D)merge(traits,{POW:3,SPL:3,CON:3});
      if(B)pair("Element",12);
      if(A)pair("Class",12);
    }
    if(id===470086){
      atk(0,30);
      const n=floor((character.capsuleRanks?.ro_wl_freeze_sp??0)/3);
      pct(0,2*n);delay(2*n);
      if(card(4456)){group("magicDamageClass",40,"boss");group("resistElement",-20)}
    }
    if(id===470341){
      if(SPL+WIS>=150)add(special,"smatk",15);
      atk(0,10*x);hp(2*y);delay(3*y);pct(0,at(7,10));magic(at(9,10));group("magicDamageElement",at(11,10));
      if(D)fixed(100*x);
      if(C)group("magicDamageSize",10);
      if(A)group("magicDamageRace",15);
      if(card(4456)){add(traits,"SPL",15);group("magicDamageClass",40)}
    }
    switch(id){
      case 470440:case 470441:{
        const lt=id===470441;
        atk(10*x,0);hp(4*y);delay(2*y);
        if(r>=7){add(extra,"perfectHit",10);add(flat,"critical",15)}
        phys(at(9,10));group("damageElement",at(11,10));
        if(has(410211)){merge(traits,{POW:15,CON:15});group("damageSize",10)}
        if(card(4386)){group("damageClass",40);if(lt)merge(traits,{POW:10,CON:10})}
        if(!lt){if(has(450356))phys(20);break}
        if(has(450358)){phys(25);cd("DK_DRAGONIC_PIERCE IG_RADIANT_SPEAR",-150)}
        if(D)fixed(700);
        if(C)group("damageSize",10);
        if(B)skill("DK_DRAGONIC_PIERCE DK_MADNESS_CRUSHER IG_RADIANT_SPEAR IG_IMPERIAL_CROSS",40);
        if(A)group("damageRace",15);
        break;
      }
      case 2936:add(stats,"vit",1);add(extra,"hp",250);hp(10);add(extra,"healOnly",5);break;
      case 490818:
        all(12);hp(15);both(5*z);add(extra,"heal",at(9,30));add(extra,"receivedHeal",at(9,30));
        pair("Element",at(12,10));if(D)power(12);if(C)atk(100);if(B)pair("Size",15);break;
      case 470183:
        all(2);hp(15);
        if(r>=10){
          atk(s>=108?80:0,i>=108?80:0);if(a>=108)add(flat,"aspdFlat",2);if(v>=108)hp(10);
          if(d>=108){fixed(500);add(rates,"rangedDamage",10)}if(l>=108)crit(35);
        }
        if(r>=13){
          if(POW>=60)group("damageSize",15);
          if(STA>=60){delay(5);add(special,"patk",15)}
          if(WIS>=60){delay(5);add(special,"smatk",15)}
          if(SPL>=60)group("magicDamageSize",15);
          if(CON>=60)speed(10);
          if(CRT>=60){fixed(200);crit(10)}
        }
        if(D)resist(30);if(C)atk(50);if(B)pair("Race",15);if(A)power(7);break;
      case 470182:
        atk(10*x);magic(10*y,"holy neutral");skill("SR_RIDEINLIGHTNING",20*y);
        add(extra,"cast",at(7,10));pct(at(9,7));pair("Race",at(11,10));
        if(r>=12){cd("SR_RIDEINLIGHTNING",-500);cd("AB_ADORAMUS",-1000);if(B)fixed(500)}
        if(D)power(2);break;
      case 470199:
        pct(5+x);add(rates,"rangedResistance",C?10:5);group("resistElement",C?10:5,"neutral");power(y);
        group("resistElement",at(11,10),"water wind earth fire dark holy poison ghost undead");
        fixed(at(13,A?800:600)+(B?200:0));delay(at(13,6)+(B?4:0));
        if(D)resist(30);if(A)group("resistElement",5);break;
      case 470205:
        all(3);
        if(r>=10){
          if(s>=100)hp(10);if(i>=100)fixed(500);if(v>=100)group("physicalResistSize",15,"medium");
          if(a>=100)speed(15);if(d>=100)delay(7);if(l>=100)merge(flat,{critical:10,perfectFlee:5});
        }
        if(r>=13){
          if(POW>=60)add(rates,"meleeDamage",15);if(SPL>=60)magic(15);if(CON>=60)add(rates,"rangedDamage",15);
          if(STA>=60){delay(8);add(special,"res",30)}if(WIS>=60){delay(8);add(special,"mres",30)}
          if(CRT>=60)merge(special,{hplus:10,crate:10});if(A)fixed(500);
        }
        if(D)resist(30);if(C)power(5);if(B)pair("Size",15);break;
      case 480341:
      case 480939: {
        const lt=id===480939,power=lt?2*x:3+3*y;
        atk((lt?15:10)*x,0);merge(traits,{POW:power,CON:power});
        group("damageSize",at(11,20)+(lt?4*y:0),"medium large");
        group("damageElement",at(13,lt?12:15));
        if(lt){
          speed(at(7,10));add(rates,"hitDamage",at(9,8)+(D?8:0));crit(at(9,15)+(D?15:0));
          if(C)phys(10);
          if(B)group("damageRace",12);
          if(A&&r>=14)extra.noSizeFix=true;
        }else pct(at(9,20),0);
        if(card(4403)){group("damageClass",20,"boss");if(!lt)delay(-15)}
        if(card(4480)){group("damageClass",12,"boss");if(!lt)delay(-8)}
        if(card(4403)&&card(4480)){delay(30);add(special,"patk",15)}
        break;
      }
      case 480894:
        atk(15*x+at(9,70),0);add(traits,"CON",2*x);add(flat,"critical",2*x);
        add(rates,"rangedDamage",8*y);delay(3*z);speed(at(7,15));
        skill("NW_ONLY_ONE_BULLET NW_SPIRAL_SHOOTING NW_MAGAZINE_FOR_ONE",at(9,20));
        add(rates,"hitDamage",at(11,12));crit(at(11,25));group("damageRace",at(13,12));
        if(D)group("damageElement",12);
        if(C)add(extra,"shadowResPierce",10);
        if(B)group("damageSize",12);
        break;
      case 480944:
        atk(15*x+at(9,70),0);add(traits,"POW",2*x);add(rates,"meleeDamage",8*y);
        speed(5*z);fixed(at(7,200));skill("SKE_RISING_MOON SKE_MIDNIGHT_KICK",at(9,20));
        add(rates,"hitDamage",at(11,12));crit(at(11,20));group("damageRace",at(13,12));
        if(D)group("damageElement",12);
        if(C)add(extra,"shadowResPierce",10);
        if(B)group("damageSize",12);
        if(A&&character.capsuleRanks?.ro_ske_sky_mastery>=10)cd("SKE_STAR_LIGHT_KICK",-300);
        break;
      case 480830:
        atk(15*x,0);add(traits,"POW",2*x);add(flat,"critical",2*x);phys(8*y);
        skill("KO_HAPPOKUNAI KO_HUUMARANKA",35*z);speed(at(7,15));
        skill("SS_FUUMASHOUAKU SS_FUUMAKOUCHIKU SS_KAGENOMAI SS_KAGEGISSEN",at(9,20));
        add(rates,"hitDamage",at(11,12));crit(at(11,25));group("damageRace",at(13,12));
        if(D)pair("Element",12);
        if(C&&character.capsuleRanks?.ro_ss_kagegari>=10&&character.capsuleRanks?.ro_ss_kagenomai>=10){
          cd("SS_SHINKIROU",-2000);cd("SS_KAGEGISSEN",-200);
        }
        if(B)group("damageSize",12);
        if(A&&r>=14)extra.noSizeFix=true;
        break;
      case 460112:case 460113:{
        const lt=id===460113, ranks=character.capsuleRanks??{};
        skill("IG_CROSS_RAIN LG_RAYOFGENESIS",(ranks.holy_cross??0)+(ranks.grand_cross??0)+(ranks.ro_cr_providence??0));
        atk(0,(lt?15:10)*x+at(9,lt?50:30));pct(0,at(9,lt?7:5));
        add(extra,"cast",at(7,15));magic(at(11,lt?10:8),"neutral holy");
        if(r>=13){cd("IG_CROSS_RAIN",lt?A?-600:-400:-300);cd("LG_RAYOFGENESIS",lt?-1500:-1000)}
        if(lt&&D){add(extra,"hp",5000);resist(15)}
        if(lt&&C)add(special,"smatk",7);
        if(lt&&B)add(pen.mdefRace??={},"all",30);
        break;
      }
      case 460118:case 460119:{
        const lt=id===460119,rank=character.capsuleRanks?.ro_bs_weaponresearch??0;
        add(extra,"hp",500*rank+(level<=200?15000:0));
        pct(rank+at(9,lt?7:5),0);atk(x*(lt?15:10)+at(9,lt?50:30),0);speed(at(7,10));phys(at(11,8));
        cd("SR_TIGERCANNON",at(12,lt?-1500:-1000));
        skill("HN_DOUBLEBOWLINGBASH HN_SHIELD_CHAIN_RUSH HN_MEGA_SONIC_BLOW HN_SPIRAL_PIERCE_MAX",at(13,lt?20:15));
        if(lt&&D)add(pen.defRace??={},"all",50);
        if(lt&&C)group("damageSize",8);
        if(lt&&B){cd("HN_SHIELD_CHAIN_RUSH",-100);cd("HN_DOUBLEBOWLINGBASH",-200)}
        break;
      }
      // TW iteminfo_new.lua 440c8d5 and supplied LT text. Grade tiers stack.
      case 450135:atk(0,10*x);pct(0,at(7,10));break;
      case 450272:
        atk(0,150+x*(15+2*D+3*C+3*B));
        pct(0,at(7,10)+x*(Number(C)+Number(B)+2*A));
        group("magicDamageSize",at(9,15));group("magicDamageClass",at(13,10)+Math.max(0,g)*z,"boss");
        if(A)add(special,"smatk",x);
        break;
      case 18849:add(stats,"dex",3);atk(0,40+7*r);break;
      case 2980:add(extra,"hp",500);add(extra,"formulaSp",200);break;
      case 28513:case 490866:{
        const lt=id===490866;
        pct(0,lt?10:5);add(extra,"hp",lt?3000:500);add(extra,"formulaSp",lt?500:250);
        add(extra,"cast",lt?30:10);add(flat,"aspdFlat",lt?2:1);
        if(lt){
          delay(at(7,7));group("magicDamageElement",at(13,10));
          if(C)magic(10);if(B)add(traits,"SPL",5);if(A)group("magicDamageClass",10,"boss");
        }
        break;
      }
      case 490482:magic(10);add(traits,"SPL",3);break;
      case 490867:
        magic(15);add(traits,"SPL",B?10:5);delay(at(7,7));group("magicDamageSize",at(13,12));
        if(D)pct(0,8);if(C)group("magicDamageElement",10);if(A)group("magicDamageClass",10,"boss");
        break;
      case 490810:{
        delay(5);both(15);merge(traits,{POW:floor(s/15),SPL:floor(i/15),CON:floor(d/15)});
        const pet=character.activePet;
        const combos={dark_lord:["SKE_MIDNIGHT_KICK SOA_EXORCISM_OF_MALICIOUS_SOUL",25],bacsojin:["SS_KAGEGISSEN SS_REIKETSUHOU",25],mistress:["NW_ONLY_ONE_BULLET NW_SPIRAL_SHOOTING",25],eddga:["SH_CHUL_HO_SONIC_CLAW SH_HYUN_ROKS_BREEZE",20],angeling:["HN_SHIELD_CHAIN_RUSH HN_NAPALM_VULCAN_STRIKE",30]};
        if(Object.hasOwn(combos,pet)){
          group("damageRace",10);add(pen.defClass??={},"all",30);
          if(pet!=="mistress"){group("magicDamageRace",10);add(pen.mdefClass??={},"all",30)}
          skill(...combos[pet]);
        }
        break;
      }
      case 480737:
      case 480738: {
        const lt=id===480738;
        atk(10*x+(lt&&D?80:0),0);
        add(rates,"hitDamage",(lt?8:4)*y);
        group("damageElement",at(9,lt?12:10));
        if(lt){
          merge(traits,{POW:x,CON:x});pct(at(7,15),0);speed(at(7,10));
          add(extra,"perfectHit",at(11,25)+(C?10:0));
          if(B)group("damageSize",12);
          if(A){delay(7);group("damageRace",at(13,12))}
          if(has(470283)){
            add(rates,"hitDamage",12);
            skill("MT_ENERGY_CANNONADE MT_SPARK_BLASTER MT_MIGHTY_SMASH MT_POWERFUL_SWING",20);
          }
        }else{
          add(extra,"perfectHit",at(7,8)+at(11,15));
          if(has(470120))add(rates,"hitDamage",12);
        }
        if(["mechanic","meister"].includes(character.upperJob)){phys(15);add(rates,"hitDamage",15)}
        if(card(27305)){add(extra,"perfectHit",30);group("damageClass",15,"boss");add(rates,"hitDamage",15)}
        break;
      }
      case 480312:
        atk(15*x);pct(4*y+at(7,7)+(D?5:0));add(flat,"critical",3*y);both(5*z);hp(5*z);speed(5*z);crit(5*z);delay(5*z);
        pair("Size",at(9,15));pair("Element",at(12,15));
        if(has(470183)){
          add(flat,"mdef",5);fixed(200);
          if(r+ref(470183)>=25){
            atk(s>=108?120:0,i>=108?120:0);if(a>=108)add(flat,"aspdFlat",1);if(v>=108)delay(8);
            if(d>=108)add(rates,"rangedDamage",15);if(l>=108)crit(20);
          }
        }
        if(C)merge(traits,{POW:5,SPL:5});if(B)power(7);if(A)pair("Race",at(13,15));break;
      case 450299:
        atk(150+15*x);pct(2*y+(D?3*x:0));if(r>=7)ignore(30);delay(at(9,10));both(at(11,10)+(C?3*x:0));pair("Element",at(13,15));
        if(has(480312)&&r+ref(480312)>=22)pair("Size",12);
        if(has(470183)){
          atk(80);if(r+ref(470183)>=22)pair("Class",10);
          if(has(480312)){
            if(r+ref(470183)+ref(480312)>=37)delay(10);
            if(grade(470183)===4&&grade(480312)===4)power(10);
          }
        }
        if(B)power(x);if(A)pair("Race",2*x);break;
      case 490404:
        pct(7);
        if(has(470183)&&once(id)){power(ref(470183));hp(2*ref(470183));if(grade(470183)===4)pair("Element",25)}
        break;
      case 410256:
        add(extra,"cast",10);
        ["neutral","wind","water","fire","earth","holy"].forEach((t,j)=>magic(2*floor(base[j]/12),t));
        if(total>=600){magic(10);add(flat,"aspdFlat",1)}
        if(eligible){add(traits,"SPL",5);add(special,"smatk",5)}break;
      case 420301:
        fixed(200);add(flat,"aspdFlat",1);
        if(has(410256)){
          pct(0,floor(s/12));delay(floor(a/12));
          ["Race","Class","Size","Element"].forEach((t,j)=>group("magicDamage"+t,floor(base[j+2]/12)));
          if(eligible)atk(0,100);
        }break;
      case 490619:
        add(extra,"cast",25);fixed(100);add(flat,"aspdFlat",2);
        if(once(id)){
          for(const k of [410256,420301])if(has(k)){add(extra,"cast",10);fixed(100);add(special,"smatk",5)}
          if(has(410256)&&has(420301))group("magicDamageClass",20);
        }break;
      case 410235:case 410339:{
        const lt=id===410339;
        add(flat,"hit",lt?20:10);
        // RC_Player_Human and RC_Player_Doram are distinct from monster races.
        ["formless undead","brute plant","insect fish","demon demihuman","angel dragon","playerhuman playerdoram"]
          .forEach((races,j)=>group("damageRace",(lt?2:1)*floor(base[j]/20),races));
        if(total>=600){
          group("damageRace",10);add(flat,"hit",10);
          if(lt)add(special,"res",10);
        }
        if(lt&&eligible){add(traits,"POW",5);add(special,"patk",5)}
        break;
      }
      case 420343:
        add(flat,"flee",20);["all","neutral","water","earth","fire","wind"].forEach((t,j)=>group("damageElement",2*floor(base[j]/20),t));
        if(total>=600){group("damageElement",10);add(flat,"flee",10);add(special,"mres",10)}
        if(eligible){add(traits,"CON",5);add(special,"patk",5)}break;
      case 420425:{
        pct(8);if(![2202,2201,2203,2204].some(has))break;
        const p=floor((s+l)/80),m=floor((i+d)/80),h=floor((a+v)/80),u=floor((POW+CRT)/60),w=floor((SPL+CON)/60);
        pair("Race",15);group("damageClass",5*p);add(flat,"critical",5*p);crit(15*p);
        atk(120*u,150*m);fixed(100*(m+w));add(extra,"heal",10*m);speed(7*h);hp(7*h);
        add(special,"crate",7*u);group("magicDamageClass",7*w);both(15*floor((STA+WIS)/60));break;
      }
      case 450357:case 450358:{
        const m=id===450357,prefix=m?"magicDamage":"damage",garment=m?2554:20946;
        all(12);hp(15);atk(m?0:12*floor(level/10)+15*x+(D?120:0),m?12*floor(level/10)+(D?120:0):0);
        if(m)pct(0,2*x);
        merge(traits,{[m?"SPL":"POW"]:2*y,CON:2*y});
        if(m)magic(at(9,25));else phys(at(9,20));
        group(prefix+"Size",at(11,30),"medium large");delay(at(13,15));
        if(card(m?4456:4386)){
          add(special,m?"smatk":"patk",15);group(prefix+"Class",30);
          add(pen[m?"mdefClass":"defClass"]??={},"all",50);group("resistElement",-20);
        }
        if(has(garment)){
          group(prefix+"Race",12);group(prefix+"Element",2*floor(ref(garment)/2));
          group(prefix+"Class",7*floor((ref(garment)+r)/6),"boss");
        }
        if(C)group(prefix+"Element",12);if(B)fixed(300);if(A)group(prefix+"Race",15);break;
      }
      case 480399:case 480428:case 480482:case 480526:case 480602:{
        const [elements,boost]={
          480399:["fire dark","EM_CONFLAGRATION AG_MYSTERY_ILLUSION"],
          480428:["holy neutral","IG_CROSS_RAIN CD_FRAMEN"],
          480482:["wind ghost","AG_SOUL_VC_STRIKE EM_LIGHTNING_LAND"],
          480526:["water earth","AG_FROZEN_SLASH AG_ROCK_DOWN EM_DIAMOND_STORM EM_TERRA_DRIVE"],
          480602:["undead poison","AG_DEADLY_PROJECTION EM_VENOM_SWAMP"]
        }[id];
        atk(0,15*x);if(id!==480428)add(traits,"SPL",x);
        magic(10*y+(B?20:0),elements);pct(0,at(7,15)+(D?8:0));skill(boost,at(9,id===480602?30:20));
        delay(at(11,12));group("magicDamageSize",at(12,15));if(r>=13)add(pen.mdefClass??={},"boss",10);
        if(C)group("magicDamageElement",12);if(A)group("magicDamageRace",15);
        if(id===480526){
          if(card(27167))magic(10,"water");if(card(4629))magic(10,"earth");
          if(card(27362)){magic(30,"water earth");group("resistElement",20)}
        }
        if(id===480428&&[16089,590044].some(has)){
          magic(10,elements);cd("AB_ADORAMUS",-500);add(pen.mdefRace??={},"all",15);
          skill("AB_ADORAMUS",20*floor(Math.max(ref(16089),ref(590044))/3));
        }
        if(id===480399&&[26151,550075].some(has)){
          const staff=Math.max(ref(26151),ref(550075));
          magic(15,elements);skill("WL_HELLINFERNO WL_CRIMSONROCK",20*floor(staff/3));
          if(staff>=13)cd("WL_HELLINFERNO WL_CRIMSONROCK",-2000);
        }
        if(id===480482){
          if(card(4568))magic(10+3*x,"wind");
          if(card(4366)){magic(30,"ghost");group("magicDamageSize",15)}
        }
        if(id===480602){
          if(card(300294)){atk(0,80);group("magicDamageRace",15);cd(boost,-500)}
          if(card(300382)){atk(0,150);group("magicDamageRace",30);merge(rates,{meleeResistance:10,rangedResistance:10})}
        }
        break;
      }
      case 470269:
        add(stats,"dex",3*x);merge(traits,{CON:B?2*x:x,SPL:B?2*x:x});
        skill("WM_SEVERE_RAINSTORM CG_ARROWVULCAN WM_METALICSOUND WM_REVERBERATION",20*y);
        pct(at(7,7));add(rates,"rangedDamage",at(9,10));magic(at(9,10));
        if(D)atk(20*(character.capsuleRanks?.ro_wm_lesson??0));if(C)resist(30);if(A)pair("Element",12);break;
      case 480453:case 480454:case 480481:{
        const far=id===480453,combo=id===480454;
        atk(10*x+(D?80:0),0);pct(at(7,15),0);speed(at(7,10));group("damageElement",at(9,12));
        if(combo){
          merge(traits,{POW:x,CON:x});phys(8*y+at(13,10));add(extra,"perfectHit",at(11,25)+(C?10:0));
          if(has(18979)){skill("IQ_SECOND_FLAME",15*floor(ref(18979)/3));skill("IQ_THIRD_FLAME_BOMB",10*floor(ref(18979)/3));if(ref(18979)>=13)hp(25)}
          if(card(4430)){group("damageRace",40,"demihuman angel demon");group("resistElement",50,"fire");group("resistElement",-30,"water")}
        }else{
          merge(traits,{[far?"CON":"POW"]:x,CRT:x});crit(5*y);add(rates,far?"rangedDamage":"meleeDamage",5*y+at(13,10));
          add(flat,"critical",at(11,20)+(C?10:0));add(special,"crate",at(13,7));
          if(far&&card(4145)){group("damageClass",30,"boss");group("resistElement",50,"undead");group("resistElement",-30,"ghost")}
          if(!far&&card(4647)){extra.noSizeFix=true;group("damageClass",20,"boss");group("resistElement",50,"dark");group("resistElement",-30,"fire")}
          if(far&&has(18983)){skill("LG_BANISHINGPOINT LG_CANNONSPEAR",25*floor(ref(18983)/3));cd("LG_CANNONSPEAR",-1500*floor(ref(18983)/13))}
          if(!far&&has(18975)){
            skill("SC_FATALMENACE RK_IGNITIONBREAK",30*floor(ref(18975)/3));skill("ABC_DEFT_STAB",20*floor(ref(18975)/3));
            if(ref(18975)>=13){cd("RK_IGNITIONBREAK",-1000);cd("GC_DARKCROW",-30000)}
          }
        }
        if(B)group("damageSize",12);if(A){delay(7);group("damageRace",at(13,12))}break;
      }
      case 460078:
        add(flat,"aspdFlat",2);pct(10);group("physicalResistSize",2*y);speed(at(7,20));delay(at(9,5));both(at(11,10));
        if(card(4207,4254,4250))pair("Size",25);
        if(D)merge(flat,{def:100,mdef:20});if(C)merge(traits,{POW:3,SPL:3,CON:3});
        if(B)pair("Race",15);if(A)ignore(70);break;
      case 450385:{
        group("physicalResistSize",C?13:5);hp(20);add(stats,"vit",(D?8:6)*x);atk(20*x);add(extra,"hp",1200*y+(D?500*x:0));
        delay(at(7,12));pair("Element",at(9,15));pair("Size",at(13,15));if(C)pair("Race",15);
        const n=STA>=90&&WIS>=90?8:18;
        if(r>=11)merge(rates,{meleeResistance:WIS>=90?n:0,rangedResistance:STA>=90?n:0});
        if(card(4141)){pair("Class",15);hp(8*Math.min(7,x))}
        if(card(4363)){pair("Class",25);if(r>=10)hp((Math.min(14,r)-4)**2)}
        break;
      }
      case 470283:
        add(traits,"POW",2*x);hp(4*y);delay(2*y);pct(at(7,7),0);phys(at(9,15));group("damageElement",at(11,10));
        if(r>=13){cd("NC_AXETORNADO",-2000);skill("NC_ARMSCANNON NC_AXETORNADO",60)}
        for(const boss of [true,false])if(card(boss?4342:4332)){
          atk((boss?100:80)+(merchantJob?(boss?150:100):0),0);group("physicalResistSize",boss?10:8,"medium large");
          phys((boss?5:4)*floor((equipped.find(e=>e.slot==="armor")?.inst.refine??0)/2));
        }
        if(D)fixed(700);if(C)group("damageSize",10);if(B)skill("MT_MIGHTY_SMASH MT_SPARK_BLASTER",40);if(A)group("damageRace",15);break;
      case 460066:
        all(x+at(9,3)+at(12,5));hp(2*x+at(9,5)+at(12,6));group("resistElement",5*y,"neutral");
        speed(at(11,10));delay(at(11,10)+(D?5:0));if(C)power(4);if(B)group("resistElement",5);
        if(A){add(flat,"critical",10);crit(30)}
        if(geneticJob){
          skill("CR_ACIDDEMONSTRATION GN_HELLS_PLANT GN_CART_TORNADO GN_CARTCANNON",50);
          if(B)group("damageSize",20);if(A){add(special,"patk",6);phys(20)}
        }break;
      case 480410:{
        const guard=["royal_guard","imperial_guard"].includes(character.upperJob);
        add(extra,"perfectHit",5+(guard||geneticJob?30+5*z:0));add(flat,"critical",2*x);speed(3*x);both(2*y);
        if(guard||geneticJob){
          all(at(12,15));add(rates,"meleeDamage",at(12,guard?20:30));
          if(guard){
            power(y);cd("LG_RAYOFGENESIS",-500*y);cd("LG_SHIELDPRESS",-250*y);
            skill("LG_RAYOFGENESIS",15*z);skill("LG_SHIELDPRESS",20*z);magic(at(12,20),"holy");
          }else{
            add(special,"patk",2*y);cd("GN_CART_TORNADO",-500*y);cd("GN_SPORE_EXPLOSION",-600*y);
            skill("GN_SPORE_EXPLOSION",15*z);skill("GN_CART_TORNADO",20*z);add(rates,"rangedDamage",at(12,20));
          }
        }
        if(D){delay(5);power([0,1,2,4,7][g])}
        if(C){skill("LG_RAYOFGENESIS",10);skill("GN_SPORE_EXPLOSION LG_SHIELDPRESS",20);skill("GN_CART_TORNADO",30)}
        if(B){skill("LG_RAYOFGENESIS LG_SHIELDPRESS",20);skill("GN_HELLS_PLANT GN_CART_TORNADO",30)}
        if(A){skill("LG_RAYOFGENESIS LG_SHIELDPRESS GN_SPORE_EXPLOSION",30);skill("GN_CART_TORNADO",40)}
        break;
      }
      case 480471:
        atk(10*x);pct(2*y);group("resistClass",3*z,"normal");power(at(9,5));both(at(11,12));delay(at(13,15));
        if(D)pair("Size",10);if(C)pair("Element",10);if(B)pair("Race",10);if(A)pair("Class",10);break;
      case 480522:
        all(5+x);atk(15*y+at(11,50)+(D?50:0));pct(y+at(9,5)+at(11,7));pair("Element",4*z);
        delay(at(9,7));add(extra,"cast",at(9,15));speed(at(11,15));
        if(C)merge(traits,{POW:5,STA:5,WIS:5,SPL:5,CON:5,CRT:5});if(B)pair("Race",10);if(A)pair("Class",10);
        for(const [k,t,apply] of [
          [4594,"POW",()=>crit(30)],[27295,"CRT",()=>add(rates,"meleeDamage",35)],[4593,"CRT",()=>add(rates,"rangedDamage",35)],
          [27296,"CON",()=>crit(30)],[4595,"CON",()=>speed(15)],[27290,"WIS",()=>fixed(300)],
          [4596,"SPL",()=>magic(25)],[27177,"SPL",()=>magic(40)],[4588,"STA",()=>group("damageElement",25)],
          [27176,"POW",()=>phys(30)],[4589,"WIS",()=>hp(20)],[27292,"STA",()=>add(extra,"hp",8000)]
        ])if(card(k)){add(traits,t,5);apply()}
        break;
      case 480554:
        atk(0,15*x);add(traits,"SPL",x);magic(7*y+(C?15:0)+(B?15:0));pct(0,at(7,15));group("magicDamageSize",at(11,15));
        if(r>=13&&chaser){atk(0,150);group("magicDamageRace",15)}
        if(D)add(pen.mdefClass??={},"all",30);break;
      case 460115:
        cd("AL_DECAGI",10000);atk(10*x,0);pct(2*x,0);group("physicalResistSize",2*y);merge(flat,{def:at(7,100),mdef:at(7,20)});
        delay(at(9,8));phys(at(13,10));if(card(4494)){add(traits,"POW",4);group("damageClass",25)}
        if(card(4305)){add(traits,"POW",7);group("damageClass",35)}if(card(27119))group("resistRace",30);
        if(D)resist(30);if(C)group("damageSize",10);if(B)group("resistElement",5);if(A)group("damageClass",3*z);break;
      case 480650:case 480651:{
        const m=id===480651,p=m?"magicDamage":"damage",n=10*x+(D?80:0);
        atk(m?0:n,m?n:0);merge(traits,{[m?"SPL":"POW"]:x,CON:x});group("resistRace",4*y,"dragon");
        group(p+"Race",8*z,"dragon demihuman");if(m)pct(0,at(7,15));else pct(at(7,15),0);
        delay(at(9,8));group(p+"Element",at(11,12));(m?magic:phys)(at(13,25)+(C?20:0));
        if(card(4457)){add(special,m?"smatk":"patk",10);group(p+"Element",30,"neutral");group(p+"Class",40,"boss")}
        if(B)group(p+"Size",10);break;
      }
      case 460133:
        cd("SA_MAGICROD",60000);
        merge(flat,{def:5*x,mdef:5*x});both(2*y+at(13,7));speed(at(7,15));delay(at(9,5));
        if(card(4128)){group("resistTargetElement",15);pair("Element",25)}
        if(C)merge(traits,{POW:5,SPL:5,CON:5});if(B)pair("Element",10);break;
      case 450538:
        all(15);add(extra,"perfectHit",15);atk(35*x+(D?120:0)+(A?at(14,80):0),0);
        merge(traits,{POW:2*y,CON:2*y,CRT:2*y});add(rates,"hitDamage",at(9,25)+(A?at(14,15):0));crit(at(9,35)+(A?at(14,30):0));
        group("damageSize",at(11,30),"medium large");delay(at(13,15));if(merchantJob)phys(15);
        if(has(470283)){cd("MT_ENERGY_CANNONADE",-300);cd("MT_POWERFUL_SWING",-150)}
        if(has(460066))cd("BO_MAYHEMIC_THORNS BO_DUST_EXPLOSION",-150);
        for(const boss of [true,false])if(card(boss?4342:4332)){
          add(rates,"hitDamage",boss?25:18);crit(boss?35:30);group("damageClass",boss?25:18);add(pen.defClass??={},"all",boss?50:20);
        }
        if(C)group("damageElement",12);if(B)fixed(300);break;
      case 420323:
        speed(10);add(flat,"aspdFlat",1);pct(0,3);add(traits,"SPL",3);break;
      case 400980:{
        const g=grade(id);
        pct(0,y*4);atk(0,at(12,50));add(flat,"aspdFlat",at(12,2));
        merge(extra.skills??={},{ABC_FROM_THE_ABYSS:z*5,ABC_ABYSS_FLAME:z*5});
        magic(at(7,10)+at(12,15)+(g>=3?10:0),"neutral fire");
        add(special,"smatk",at(9,7)+(g>=1?5:0));
        group("magicDamageRace",at(9,15));
        if(g>=2){hp(5);add(extra,"spRate",5)}
        if(g>=4)group("magicDamageSize",15);
        break;
      }
      case 510192:{
        const g=grade(id);
        atk(0,25*x);pct(0,x);
        add(special,"smatk",5+at(9,7)+(g>=1?7:0)+(g>=4?3*x:0));
        magic(at(9,15)+(g>=1?10:0)+(g>=3?10:0),"neutral fire");
        add(extra.skills??={},"ABC_FROM_THE_ABYSS",5+5*y+at(11,25)+(g>=2?10:0));
        break;
      }
      case 410254:{
        const shared=2*(floor(v/8)+floor(d/8));
        atk(shared+5*floor(s/8)+3*floor(a/8),shared+5*floor(i/8)+3*floor(l/8));break;
      }
      case 420236:
        merge(special,{patk:5,smatk:5});group("damageRace",5,"demihuman angel");group("magicDamageRace",5,"demihuman angel");group("resistRace",3,"demihuman angel");break;
      case 420199:{
        add(extra,"cast",8);delay(5);fixed(100);break;
      }
      case 19181:delay(5);break;
      case 420194:{
        const full=s+a+v+i+d+l>=600;
        add(flat,"flee",full?20:10);
        ["all","neutral","water","earth","fire","wind"].forEach((t,j)=>group("damageElement",floor([s,a,v,i,d,l][j]/20),t));
        if(full)group("damageElement",10);break;
      }
      case 410215:case 410213:case 410216:{
        const [sum,key,kind]=id===410215?[s+v,"POW","meleeDamage"]:id===410213?[d+l,"CON","rangedDamage"]:[i+a,"SPL","magicDamageRace"];
        add(traits,key,floor(sum/15));
        const amount=floor(sum/30)+(sum===250?15:0);
        if(key==="SPL")group(kind,amount);else add(rates,kind,amount);break;
      }
      case 450175:
        atk(30+at(7,50)+(boots?80:0));pct(y*2);
        for(const k of ["damage","magicDamage"]){
          group(k+"Element",at(11,10));
          if(cloak&&set>=22)group(k+"Size",10);
        }
        if(cloak&&set>=22)crit(8);
        if(cloak&&boots)delay((set+ref(22202)>=27?5:0)+(set+ref(22202)>=37?8:0));
        break;
      case 480076:
        pct(x+at(9,7));add(rates,"rangedDamage",x);add(flat,"critical",3*x);crit(x+3*z);
        group("damageSize",3*z);magic(3*z);hp(3*z);speed(3*z);delay(3*z);break;
      case 22202:
        all(at(10,2));atk(s>=108?50:0,i>=108?60:0);
        if(a>=108)add(flat,"aspdFlat",1);
        if(v>=108)hp(8);
        if(d>=108){fixed(500);add(rates,"rangedDamage",5)}
        if(l>=108)crit(30);break;
      case 490030:all(1);break;
      case 490097:
        all(2);if(cloak)add(flat,"mdef",5);
        if(boots){
          add(flat,"mdef",5);
          if(s>=120){pct(8,0);group("damageSize",8)}
          if(a>=120){speed(4);crit(15)}
          if(v>=120){hp(8);delay(8)}
          if(i>=120){pct(0,8);magic(8)}
          if(d>=120){add(rates,"rangedDamage",5);pct(8,0)}
          if(l>=120){crit(10);add(flat,"aspdFlat",1)}
        }break;
      case 420106:
        delay(cloak?6:3);if(cloak)speed(10);
        if(has(450175))hp(15);
        if(boots){group("damageClass",10);group("magicDamageClass",10)}
        if(cloak&&has(450175)){
          if(set>=18)atk(80);
          if(set>=20)pct(10);
          if(set>=26){group("damageElement",10);group("magicDamageElement",10)}
          if(boots)both(8);
        }break;
      case 450355:case 450356:case 450537:{
        const mage=id===450355,mine=id===450537;
        all(10);add(traits,"CON",y);add(traits,mage?"SPL":"POW",y);delay(at(13,15));
        if(mine){
          add(flat,"critical",5);atk(x*20,0);add(traits,"CRT",y);crit(at(9,25));add(rates,"hitDamage",at(9,12));
          if(["merchant","alchemist","blacksmith"].includes(character.job))phys(12);
        }else{
          hp(15);const n=floor(level/10)*10;
          if(mage){atk(0,n);pct(0,2*x);magic(at(9,20))}
          else{atk(n,0);pct(2*x,0);phys(at(9,15))}
        }
        group(mage?"magicDamageSize":"damageSize",at(11,mine?20:25),"medium large");break;
      }
      case 460132:merge(flat,{def:5*x,mdef:5*x});both(y*2+at(13,5));speed(at(7,5));delay(at(9,5));break;
      case 460077:add(flat,"aspdFlat",2);pct(10);group("physicalResistSize",x);speed(at(7,15));delay(at(9,5));both(at(11,7));break;
      case 460114:
        atk(x*10,0);pct(2*x,0);group("physicalResistSize",2*y);merge(flat,{def:at(7,100),mdef:at(7,20)});delay(at(9,5));phys(at(13,10));
        break;
      case 460030:
        merge(stats,{str:x+at(9,5)+at(11,5),int:x+at(9,5)+at(11,10)});
        hp(2*x+at(9,3)+at(11,5));group("resistElement",5*z,"neutral");break;

      case 480269:case 480270:{
        const m=id===480270,kind=m?"magicDamage":"damage";
        atk(m?0:10*x,m?10*x:0);group("resistRace",4*y,"dragon");
        group(kind+"Race",8*z,"dragon demihuman");group(kind+"Element",at(12,12),"neutral");
        pct(m?0:at(7,10),m?at(7,10):0);delay(at(9,8));
        const n=at(11,10)+at(13,15);
        if(m)magic(n,"water fire ghost");else phys(n);break;
      }
      case 480601:case 480276:case 480242:case 480154:case 480088:{
        const types={480601:"undead poison",480276:"water earth",480242:"wind ghost",480154:"fire dark",480088:"holy neutral"};
        atk(0,10*x);magic(3*z,types[id]);pct(0,at(id===480088?9:7,10));delay(at(11,12));
        if(id===480276||id===480242)group("magicDamageSize",at(9,10));
        if(id===480154&&r>=9)merge(extra.skills??={},{WL_HELLINFERNO:30,WL_CRIMSONROCK:30});
        if(id===480601&&r>=9)merge(extra.skills??={},{AG_DEADLY_PROJECTION:20,EM_VENOM_SWAMP:20});
        break;
      }
      case 480175:atk(0,4*r);magic(2*y);speed(at(7,10));pct(0,at(9,10));break;
      case 480306:
        all(5+x);atk(3*y+at(11,25));pct(y+at(9,3)+at(11,7));delay(at(9,5));speed(at(11,5));add(extra,"cast",at(9,5));
        group("damageElement",3*z);group("magicDamageElement",3*z);break;
      case 480480:case 480452:case 480149:
        atk(10*x,0);group("damageElement",at(9,10));
        if(id===480149)phys(4*y);
        else{add(rates,id===480480?"meleeDamage":"rangedDamage",3*y);crit(3*y);add(flat,"critical",at(7,8)+at(11,10))}
        break;
      case 480070:all(z);group("resistClass",3*z,"normal");delay(at(13,10));break;
      case 480153:merge(flat,{critical:2*y,flee:3*y,hit:3*y});both(2*z);break;
      case 470291:{
        // TWRO 470291, https://ragnaplace.com/zh-t/ro/tw/item/470291
        // Check the actual armor enchant slot. Cosmic and Lv.1 are separate items.
        const armor=equipped.find(({inst})=>{
          const stone=inst.enchantments?.[2];
          return stone>=310675&&stone<=310691&&(stone-310674)%3!==0&&enchantEntry(inst,2);
        })?.inst;
        if(armor){
          const stone=armor.enchantments[2],max=(stone-310674)%3===2;
          const kind=floor((stone-310674)/3);
          const [key,value]=[["str",max?120:100],["vit",max?150:120],["dex",max?200:150],
            ["atkRate",max?25:20],["int",max?150:120],["matkRate",max?35:30]][kind];
          dawnCluster={key,value,magic:kind>=4};
          // C and A are equipment bonuses, independent of the ten-second proc.
          if(C)switch(kind){
            case 0:add(traits,"POW",max?10:7);if(A){add(traits,"POW",max?18:12);add(extra,"perfectHit",max?15:8)}break;
            case 1:hp(max?10:8);add(special,"patk",10);
              if(A){hp(max?20:15);add(special,"patk",15);group("damageSize",max?30:25)}break;
            case 2:add(traits,"CON",max?12:10);
              if(A){add(traits,"CON",max?27:20);add(rates,"rangedDamage",max?15:8)}break;
            case 3:add(flat,"critical",max?8:7);
              if(A){add(flat,"critical",max?17:12);add(special,"crate",max?12:10)}break;
            case 4:add(traits,"SPL",max?12:10);
              if(A){add(traits,"SPL",max?27:20);fixed(max?300:200)}break;
            case 5:add(extra,"cast",max?25:20);add(special,"smatk",10);
              if(A){add(extra,"cast",max?45:35);add(special,"smatk",15);group("magicDamageSize",max?30:25)}break;
          }
        }
        if(D)hp(5);if(C)pct(7);if(B)fixed(300);if(A)pair("Class",10);
        atk(10*x);merge(traits,{POW:2*y,SPL:2*y,CON:2*y});both(at(7,12));delay(at(9,8));fixed(at(11,700));
        group("damageRace",at(13,12));group("magicDamageRace",at(13,12));break;
      }
      case 470290:
        if(D)merge(traits,{POW:2,SPL:2,CON:2});if(C)atk(30);if(B)fixed(500);if(A)power(7);
        hp(x);group("damageSize",4*y);group("magicDamageSize",4*y);pct(at(7,5));delay(at(9,5));fixed(at(12,500));break;
      case 470120:add(stats,"str",2*x);hp(2*y);pct(at(7,7),0);fixed(at(9,500));group("damageElement",at(11,7));break;
      case 470098:
        add(stats,"dex",3*x);pct(at(7,5),0);add(rates,"rangedDamage",at(9,7));
        merge(extra.skills??={},{WM_SEVERE_RAINSTORM:10*y,CG_ARROWVULCAN:20*y});break;
      case 470187:
        atk(10*x,0);group("damageRace",4*y,"demon angel dragon");pct(at(7,10),0);fixed(at(9,500));phys(at(11,10));group("damageElement",at(12,10));break;
      case 470127:
        pct(5+x);add(rates,"rangedResistance",5);group("resistElement",5,"neutral");group("resistElement",at(11,10),"water wind earth fire");fixed(at(13,600));delay(at(13,6));break;
      case 22167:
        all(1);
        if(r>=10){
          if(s>=100)hp(s>=120?7:5);
          if(i>=100){extra.fixedRate=Math.max(extra.fixedRate??0,30);if(i>=120)fixed(500)}
          if(v>=100)group("physicalResistSize",v>=120?15:10,"medium");
          if(a>=100){speed(8);if(a>=120)add(flat,"aspdFlat",1)}
          if(d>=100)delay(d>=120?5:3);
          if(l>=100)merge(flat,{critical:l>=120?7:5,perfectFlee:l>=120?1:0});
        }break;
      case 15367:
        if(cards.includes(4141))hp(3*Math.min(x,7));
        if(cards.includes(4363)&&r>=10)hp((Math.min(r,14)-5)**2);
        break;
      case 470129:add(extra,"hp",1500);pct(0,2*y);add(special,"smatk",y);magic(at(7,10),"holy ghost dark");fixed(at(9,500));group("magicDamageElement",at(11,10));break;
      case 22222:
        group("damageRace",10,"demihuman demon undead");group("magicDamageRace",10,"demihuman demon undead");break;
      case 470095:
        atk(0,30);group("magicDamageRace",4*y,"demon undead angel");magic(at(7,10),"dark fire earth");fixed(at(9,500));
        if(r>=12)merge(extra.skills??={},{WL_COMET:30,WL_HELLINFERNO:30,WL_EARTHSTRAIN:30});break;
      case 32243:
        add(extra,"cast",20);add(flat,"aspdFlat",1);break;
      case 420087:
        fixed(200);if(has(32243))add(extra,"cast",20);
        if(has(19393)){
          pct(0,floor(s/20));delay(floor(a/20));group("magicDamageRace",floor(v/20));
          group("magicDamageClass",floor(i/20));group("magicDamageSize",floor(d/20));group("magicDamageElement",floor(l/20));
        }break;
      case 19393:
        add(extra,"cast",5);
        ["neutral","wind","water","fire","earth","holy"].forEach((t,j)=>magic(2*floor([s,a,v,i,d,l][j]/12),t));
        if(has(32243)){atk(30);add(extra,"cast",5);fixed(200);group("magicDamageClass",20,"boss")}break;
      case 490704:pct(0,10);magic(10);delay(5);break;
      case 490804:case 490669:both(15);delay(id===490804?8:5);break;
      case 491101:phys(10);add(rates,"hitDamage",10);crit(15);delay(5);break;
      case 28502:
        if(has(2202)){
          const p=floor((s+l)/80),m=floor((i+d)/80),h=floor((a+v)/80);
          group("damageClass",4*p);add(flat,"critical",5*p);crit(10*p);atk(0,60*m);
          extra.fixedRate=Math.max(extra.fixedRate??0,Math.min(30,10*m));
          add(extra,"heal",10*m);speed(5*h);hp(5*h);
        }break;
      case 2202:break; // The pair bonus belongs to the scarf.
      case 400710:
        merge(traits,{POW:5,CON:5});atk(x*20,0);add(flat,"hit",8*x);phys(7*y);pct(at(7,10),0);delay(at(9,10));
        group("damageRace",at(12,15));fixed(at(13,500));break;
      case 400401:
        atk(0,x*20);magic(7*y);pct(0,at(7,10));delay(at(9,10));group("magicDamageRace",at(11,15));
        group("magicDamageElement",at(12,15));fixed(at(13,500));break;
    }
  }
  if(boots&&cloak&&ref(480076)+ref(22202)>=22){
    atk(s>=108?50:0,i>=108?50:0);
    if(a>=108)add(flat,"aspdFlat",1);
    if(v>=108)add(extra,"delay",5);
    if(d>=108)add(rates,"rangedDamage",7);
    if(l>=108)add(rates,"criticalDamage",7);
  }
  // Resolve named pairs once per loadout, independently of per-copy card stats.
  if(boots&&has(490030))add(extra,"hpRate",15);
  if(equipped.some(({inst})=>inst.itemId===2347&&inst.cards?.includes(300200)))extra.waterBall=true;
  if(boots&&(has(20717)||has(20718)))add(extra,"hpRate",15);
  if(has(15367)&&has(22167)&&has(20905)){
    all(3);add(extra,"hpRate",15);group("physicalResistSize",5,"medium");
  }
  if(has(460030)&&["genetic","biolo"].includes(character.upperJob)){
    const ranks=character.capsuleRanks??{};
    const cart=3*((ranks.ro_gn_remodeling_cart??0)+(ranks.ro_gn_cartboost??0));
    merge(extra.skills??={},{
      CR_ACIDDEMONSTRATION:cart,GN_HELLS_PLANT:cart,
      GN_CARTCANNON:3*(ranks.ro_gn_cart_tornado??0)
    });
    if(has(470120)){
      const total=ref(460030)+ref(470120);
      group("damageSize",3*floor(total/4));
      phys(5*floor(total/6));
      if(total>=23)add(extra,"hpRate",-15);
    }
  }
  if(has(480149)&&card(4430)){
    group("damageRace",30,"demihuman");group("damageRace",40,"demon angel");
    group("resistElement",50,"fire");group("resistElement",-30,"water");
  }
  if(has(480452)&&card(4145)){
    group("damageClass",20,"boss");group("resistElement",50,"undead");group("resistElement",-30,"ghost");
  }
  if(has(460114)){
    if(card(4494)){add(traits,"POW",4);group("damageClass",20)}
    if(card(27119))group("resistRace",30);
  }
  if(has(490669)){
    if([450274,450279,450281,450282,450283,450285].some(has)){
      add(pen.defClass??={},"all",50);group("damageClass",30);
    }
    if(has(450280)||has(450284)){
      add(pen.mdefClass??={},"all",50);group("magicDamageClass",30);
    }
  }
  if(has(450175))for(const k of ["brute","demon"])ignore((ref(450175)>=9?30:0)+(boots&&ref(450175)+ref(22202)>=22?20:0),k);
  if(cloak&&boots)add(flat,"mdef",5);
  if(has(420106)&&cloak&&boots&&has(450175)&&set+ref(22202)>=39)ignore(100);
  if(has(490097)&&cloak)ignore(ref(480076)>=12?15:ref(480076)>=9?5:0);
  if(ref(470290)>=11)ignore(25);
  for(const id of [480601,480276,480242,480154,480088])if(ref(id)>=13)add(pen.mdefClass??={},"boss",10);
  if(card(27383))for(const [id,n] of [[4601,5],[4602,10]]){
    if(card(id)){group("damageRace",n);pct(0,n)}
  }
  if(has(420236)){
    if(card(27321)){add(extra,"hpRate",50);group("damageRace",40)}
    if(card(27322)){group("damageSize",15);group("magicDamageSize",15)}
    if(card(27323)){group("damageRace",15);group("magicDamageRace",15)}
  }
  if(has(450355)){
    if(card(4456)){add(special,"smatk",15);group("magicDamageClass",30)}
    if(has(2554))group("magicDamageElement",floor(ref(2554)/2)+6*floor((ref(2554)+ref(450355))/6));
  }
  if(has(450356)&&has(20946)){
    group("damageElement",floor(ref(20946)/2));
    group("damageClass",6*floor((ref(20946)+ref(450356))/6),"boss");
  }
  if(has(480601))group("magicDamageRace",(card(300294)?15:0)+(card(300382)?30:0));
  if(has(480306)){
    if(card(4588)){add(traits,"STA",4);group("damageElement",15)}
    if(card(4589)){add(traits,"WIS",4);add(extra,"hpRate",20)}
  }
  if(has(400710)){
    if(card(4258)){merge(traits,{POW:3,CON:3});phys(4*floor(ref(400710)/3))}
    if(card(4262))add(rates,"rangedDamage",15);
    if(card(4232))add(rates,"meleeDamage",15);
  }
  if(has(470120)&&card(4332,4342)){
    const boss=card(4342),merchant=["merchant","blacksmith","alchemist"].includes(character.job);
    atk((boss?100:50)+(merchant?(boss?120:80):0),0);
    group("physicalResistSize",boss?10:8,"medium large");
    const armor=equipped.find(e=>e.slot==="armor");
    phys(4*floor((armor?.inst.refine??0)/(boss?2:3)));
  }
  const royal=["royal_guard","imperial_guard"].includes(character.upperJob);
  if(has(480153)&&(royal||["genetic","biolo"].includes(character.upperJob))){
    const steps=floor(ref(480153)/4);
    if(steps)merge(extra.cooldowns??={},royal
      ? {LG_RAYOFGENESIS:-500*steps,LG_SHIELDPRESS:-300*steps}
      : {GN_CART_TORNADO:-500*steps});
    if(ref(480153)>=12){
      all(10);add(rates,"meleeDamage",15);
      if(royal)magic(15,"holy");
    }
  }
  if(ref(470129)>=12)merge(extra.skills??={},{CD_FRAMEN:20,AG_SOUL_VC_STRIKE:20});
  if(has(410254)){
    if(card(4148))extra.intravision=true;
    for(const [key,delay,n] of [[4112,8,12],[4148,15,25]])if(card(key)){
      add(extra,"delay",delay);group("damageElement",n);group("magicDamageElement",n);
    }
  }
  if(has(460132)&&card(4128)){group("resistTargetElement",15);group("damageElement",20);group("magicDamageElement",20)}
  if(has(460114)&&card(4305)){add(traits,"POW",7);group("damageClass",30)}
  if(has(460077))for(const [key,types] of [[4207,"medium large"],[4254,"small large"],[4250,"small medium"]]){
    if(card(key)){group("damageSize",20,types);group("magicDamageSize",20,types)}
  }
  if(has(480306)){
    if(card(4594)){add(traits,"POW",4);add(rates,"criticalDamage",20)}
    if(card(4593)){add(traits,"CRT",4);add(rates,"rangedDamage",15)}
    if(card(4595)){add(traits,"CON",4);add(flat,"aspdRate",15)}
    if(card(4596)){add(traits,"SPL",4);group("magicDamageElement",15)}
  }
  if(has(450356)&&card(4386)){add(special,"patk",15);group("damageClass",30)}
  if(has(450537)&&card(4342,4332)){
    const boss=card(4342);
    add(rates,"hitDamage",boss?25:18);add(rates,"criticalDamage",boss?35:30);group("damageClass",boss?25:18);add(pen.defClass??={},"all",boss?50:20);
  }
  if(has(480269)&&card(4457)){add(special,"patk",10);group("damageClass",20,"boss")}
  if(has(480270)&&card(4457)){add(special,"smatk",10);group("magicDamageClass",20,"boss")}
  if(has(400401)&&card(4556)){
    add(extra,"fixed",200);add(special,"smatk",20);skill("WL_COMET",7*floor(ref(400401)/2));
    if(["warlock","arch_mage"].includes(character.upperJob))cd("WL_COMET",-20000);
  }
  if(has(400710)&&card(4330)){merge(traits,{POW:5,CON:5});phys(8*floor(ref(400710)/3))}
  if(has(490704)){
    // Each distinct partner completes one set, regardless of socket order
    // or how many copies of the same stone or card are equipped.
    const minor=[4577,27125,27262,27161,300294].filter(id=>cardIds.has(id)).length;
    const major=[4576,27362,27381,300145,300382].filter(id=>cardIds.has(id)).length;
    if(minor||major){
      add(traits,"SPL",5*minor+10*major);
      group("magicDamageClass",15*minor+30*major);
    }
    if(major){
      group("resistElement",30*major);add(pen.mdefClass??={},"all",30*major);
      if(character.capsuleGarment2)group("magicDamageElement",20*major);
    }
  }
  if(has(491101)){
    const minor=[300220,300223,300447,300449,300366,300368,300467,300468].filter(id=>cardIds.has(id)).length;
    if(minor){
      merge(traits,{POW:5*minor,CON:5*minor,CRT:5*minor});group("damageClass",15*minor);
    }
    if(card(300473,300474)){
      merge(traits,{POW:8,CON:8,CRT:8});group("damageClass",30);add(flat,"critical",floor(l/20)*10);
      add(pen.defClass??={},"all",30);
      if(character.capsuleGarment2)group("damageElement",20);
    }
  }
  if(has(470187)&&has(480149)){
    group("damageClass",12,"boss");
    skill("SR_HOWLINGOFLION",20*floor(ref(480149)/2));
    cd("SR_HOWLINGOFLION",ref(480149)>=12?-8000:-3000);
  }
  if(has(470187)&&card(4123)){
    atk(50,0);group("damageClass",30,"boss");
    add(extra.cooldowns??={},"SR_TIGERCANNON",-500);
  }
  if(has(480242)){
    if(card(4568))magic(10+3*floor(ref(480242)/2),"wind");
    if(card(4366)){magic(30,"ghost");group("magicDamageSize",15)}
  }
  if(has(480480)&&card(4647)){
    extra.noSizeFix=true;group("resistElement",50,"dark");group("resistElement",-30,"fire");
  }
  if(has(470129)){
    if(card(4435)){pct(0,5);group("magicDamageElement",5)}
    if(card(4441)){
      add(special,"smatk",10);group("magicDamageElement",10);
      skill("CD_FRAMEN",15);cd("WL_TELEKINESIS_INTENSE",-120000);
    }
  }
  if(has(470095)&&card(4168)){
    atk(0,50);group("magicDamageClass",30,"boss");
  }
  if(has(470095)&&ref(470095)>=11){
    add(extra.cooldowns??={},"WL_HELLINFERNO",-2000);
    add(extra.cooldowns??={},"WL_CRIMSONROCK",-1000);
  }
  if(has(480154)&&has(26151)){
    magic(10,"fire dark");
    add(extra.skills??={},"WL_HELLINFERNO",20*floor(ref(26151)/4));
  }
  if(has(480154)&&ref(26151)>=12){
    add(extra.cooldowns??={},"WL_HELLINFERNO",-1000);
    add(extra.cooldowns??={},"WL_CRIMSONROCK",-1000);
  }
  if(has(480480)&&has(18975)){
    if(ref(18975)>=13)merge(extra.cooldowns??={},{RK_IGNITIONBREAK:-500,GC_DARKCROW:30000});
    add(extra.skills??={},"SC_FATALMENACE",30*floor(ref(18975)/3));
    add(extra.skills??={},"RK_IGNITIONBREAK",20*floor(ref(18975)/3));
  }
  if(has(480452)&&has(18983)){
    for(const skill of ["LG_BANISHINGPOINT","LG_CANNONSPEAR"])add(extra.skills??={},skill,15*floor(ref(18983)/3));
    add(extra.cooldowns??={},"LG_CANNONSPEAR",-700*floor(ref(18983)/13));
  }
  if(has(480175)){
    extra.autoStorm=ref(480175)>=11;
    if(character.capsuleShadow===10){
      atk(0,150);group("magicDamageElement",10);
      if(ref(480175)>=13)add(pen.mdefClass??={},"all",15);
    }
  }
  // Evaluate thresholds after all equipment and card trait bonuses.
  if(has(420199)&&has(19181)){
    const n=k=>floor((traits[k]??0)/18);
    group("damageRace",7*n("POW"));group("magicDamageRace",7*n("SPL"));
    atk(60*n("STA"),60*n("WIS"));pct(4*n("CON"));add(rates,"criticalDamage",7*n("CRT"));add(extra,"fixed",50*n("CRT"));
  }
  // bPerfectHitAddRate bypasses the accuracy check without changing critical chance.
  let perfectHit=(extra.perfectHit??0)+(has(450537)?5:0);
  if(has(480149))perfectHit+=(ref(480149)>=7?8:0)+(ref(480149)>=11?15:0);
  if(has(480153)){
    perfectHit+=3;
    if(royal||["genetic","biolo"].includes(character.upperJob))perfectHit+=25+4*floor(ref(480153)/4);
  }
  if(has(400710))perfectHit+=(ref(400710)>=11?15:0)+(card(4330)?40:0);
  if(has(491101)&&card(300473,300474))perfectHit+=15;
  if(perfectHit)extra.perfectHit=Math.min(100,perfectHit);
  const ifrit=has(480454)&&card(4430)?200:has(480149)&&card(4430)?150:false;
  if(ifrit)add(extra.cooldowns??={},"MO_EXPLOSIONSPIRITS",20000);
  if(has(460114))add(extra.cooldowns??={},"AL_DECAGI",15000);
  const frontier=has(510192)&&has(400980);
  if(frontier)merge(extra.skills??={},{ABC_ABYSS_FLAME:35,ABC_ABYSS_SQUARE:35});
  const ranks=character.capsuleRanks??{};
  const telescopeAid=has(410235)&&has(420194)||has(410339)&&has(420343);
  if(telescopeAid){
    add(extra,"delay",has(410339)?15:10);
    add(extra,"fixed",200);
    cd("NV_FIRSTAID",5000);
  }
  // Equipment pairs activate once, independent of accessory order.
  const dress=has(450272)?2:has(450135)?1:0,ribbon=ref(18849),glove=has(2980);
  const brooch=has(28513),ltPin=has(490866),pendant=has(490867);
  const celine=dress&&card(31023)?(dress===2?10:5):0;
  if(glove){
    if(dress)atk(0,50*dress);
    if(brooch)atk(50);
    if(ltPin)atk(250);
  }
  if(has(18849)){
    if(dress){
      group("resistRace",dress===2?12:7,"demihuman player_human player_doram");
      if(dress===2)add(special,"smatk",floor(ribbon/2));
      if(ribbon>=12)group("magicDamageClass",dress===2?10:15,"boss");
    }
    if(brooch||ltPin)extra.fixedRate=Math.max(extra.fixedRate??0,ltPin?70:50);
    if(brooch&&ribbon>=7){
      group("resistRace",ribbon>=9?12:10,"demihuman player_human");
      group("magicDamageClass",ribbon>=9?40:20,"boss");
    }
    if(ltPin){group("resistRace",12);group("magicDamageClass",20*floor(ribbon/3),"boss")}
    if(has(490482))group("magicDamageRace",3*floor(ribbon/2));
    if(pendant)group("magicDamageRace",25);
  }
  if(has(490482)&&brooch)group("magicDamageElement",25);
  if(dress===2&&brooch){
    const r=ref(450272);atk(0,8*r);
    if(r>=9)magic(10,"water wind fire earth poison");
    if(r>=11)group("magicDamageElement",10);
  }
  if(dress===2&&ltPin){atk(0,200);magic(10);group("magicDamageElement",35)}
  if(ltPin&&pendant)magic(20,"dark");
  const procs={
    celine,glove,gloveDress:glove?dress:0,glovePin:glove&&(ltPin?2:brooch?1:0),
    celinePair:dress===2&&ltPin,celineJewels:ltPin&&pendant,ribbon:has(18849),
    telescopeAid,
    ghostLude:character.job==="super_novice"&&card(300242)&&card(300243),
    dawnCluster,judgementBook:grade(540119)>=2,blackmist:grade(480894)===4,evilBlades:grade(480830)>=2,odinShield:ref(460113)>=13?2:ref(460112)>=13?1:0,
    guitarDrain:has(1920),pickaxe:has(28116),recordBook:has(540005),
    kronos,stormCast,angelRelocation:grade(460119)===4,sky:extra.sky,radiance:extra.radiance,bio:extra.bio,
    jeweliant:card(300006),electricEel:Math.min(10,ref(1972)),whipBlow:has(1980),resonanceTarot:has(2679),
    frontierSet:extra.frontierSet,dimension:extra.dimension,depthWeapon:extra.depthWeapon,frontierHuuma:extra.frontierHuuma,
    servantSword:ref(600071)>=12&&ranks.ro_dk_servantweapon>=5,
    mineProcs:mineProcs.length?mineProcs:undefined,
    charm:has(420323)?Math.max(2,ranks.ro_abc_from_the_abyss??0):0,
    frontierDagger:ref(510192)>=12&&ranks.ro_abc_from_the_abyss>=5,
    slayerBonus:frontier&&grade(510192)===4&&grade(400980)===4&&ref(510192)+ref(400980)>=24&&ranks.ro_abc_abyss_flame>=5?3*ref(510192):0,
    flask:has(460030)&&has(470120)&&ref(460030)+ref(470120)>=23&&["genetic","biolo"].includes(character.upperJob),
    wind:(ref(480242)>=12||ref(480482)>=12)&&card(4568),
    argutus:has(490818)&&card(4372),votum:grade(490818)===4,platinum:grade(460133)===4,
    turtleMud:has(460115)&&card(27119),
    astraStone:grade(450385)>=3,astraLex:grade(450385)>=4,
    flameAnima:card(300774),
    ltCape:ref(480554)>=9?(chaser&&ref(480554)>=13?6:2):0,
    ltMagic:equipped.some(e=>e.inst.itemId===490866&&["D","C","B","A"].includes(e.inst.equipmentGrade))||grade(480554)===4||(has(490103)||has(490467))&&!["warlock","arch_mage"].includes(character.upperJob),ltStar:has(490619),ltTrio:has(490619)&&has(410256)&&has(420301),
    dragonBoots:ref(470441)>=13?2:ref(470440)>=13?1:0,
    prayer:ref(470341)>=13,judgement:grade(470182)>=2,emerald:ref(470269)>=11,
    ltRevenge:has(480650)&&card(4457),ltMind:has(480651)&&card(4457),
    shadow:character.capsuleShadow===10&&ref(480175)>=9?ref(480175):0,
    ifrit,slowShield:has(460115)?15:has(460114)?10:false,star:has(32243),darkLord:has(470095)&&card(4168),hawkeye:ref(470098)>=11,beast:ref(470187)>=13,bishop:ref(470129)>=13,tiger:has(470187)&&card(4123),
    revenge:has(480269)&&card(4457),mind:has(480270)&&card(4457)};
  if(Object.values(procs).some(Boolean))extra.procs=procs;
  const result=enchantApply(character,equipped,{flat,rates,stats,special,extra,affinity});
  if(card(27322)&&card(27323))add(extra,"hpRate",5);
  // TWRO Garnet: original accessories combine with either boot. LT bonuses require exact LT pieces.
  if(has(490189)){
    pct(floor(s/16),floor(i/16));
    if(character.job==="super_novice"){
      phys(floor((s+l)/24));magic(2*floor((i+d)/24));
    }
    if(has(490103)){
      group("resistElement",5);
      const r=ref(470127)||ref(470199);
      group("resistElement",3*floor(r/3),"neutral");
      if(has(470199))group("resistElement",3*floor(r/4),"water wind earth fire");
    }
  }
  if(has(490467)&&has(490468)){
    add(rates,"rangedResistance",5);
    group("resistRace",3,"demihuman");
    if(has(470199)){
      const r=ref(470199);
      group("resistElement",5+3*floor(r/3));
      group("resistElement",3*floor(r/4),"water wind earth fire");
      // The set increases incoming damage, hence negative resistance.
      add(rates,"rangedResistance",(grade(470199)===4?5:0)-2*floor((POW+SPL)/10));
    }
  }
  if(has(490088)&&card(27322))add(extra,"hpRate",15);
  if(has(490452)){
    for(const cid of [27322,27323])if(card(cid)){add(extra,"hpRate",15);atk(50)}
    const stone=extra.morocc??{};
    if(stone.loyalty&&has(420236))pair("Class",25);
    if(stone.ambition&&card(27321)){
      const shoes=equipped.find(e=>e.slot==="shoes")?.inst.refine??0;
      merge(special,{patk:shoes,smatk:shoes});
    }
    if(stone.sorcerer&&card(27326)){
      pct(30);merge(extra,{hpRate:30,heal:30});
    }
    for(const [enabled,stat] of [[stone.heart&&card(27322),"POW"],[stone.soul&&card(27323),"SPL"]]){
      if(enabled){
        merge(result.traits??={},{[stat]:10,CON:10});
        group("resistElement",-5,"neutral water earth fire wind poison holy dark ghost undead");
      }
    }
    if(stone.anku&&card(27327)){
      for(const prefix of ["damage","magicDamage"]){
        group(prefix+"Race",18,"angel demon demihuman undead");
        group(prefix+"Element",18,"holy dark neutral undead");
      }
      (extra.procs??={}).ankuDrain=true;
    }
  }
  return result;
}

// TW Star Force Ring and Changeable Magic Cape use separate bAutoSpell rolls.
export function capsuleAutocasts(ctx,hit,basic,random){
  const rows=[];
  if(hit.survivorSecondary||hit.survivorEquipmentProc||hit.final||hit.survivorRightLanded===false)return rows;
  const normal=basic&&hit.src===basic&&!hit.part;
  const fx=ctx.capsuleProcs;
  const roll=(chance,skill,level)=>{if(random()<chance)rows.push({skill,level,celine:true})};
  if(hit.survivorAttackKind==="magic"){
    if(fx?.celine===10)roll(.08,"AB_VITUPERATUM",1);
    if(fx?.glove)roll(.01,"WZ_FROSTNOVA",10);
    return rows;
  }
  if(hit.survivorAttackKind!=="weapon"&&!(normal&&!hit.survivorAttackKind))return rows;
  if(fx?.glove){
    roll(.02,"SO_PSYCHIC_WAVE",1);roll(.02,"WZ_FROSTNOVA",10);
    if(fx.gloveDress===1)roll(.02,"WL_SOULEXPANSION",3);
    if(fx.gloveDress===2){roll(.05,"WL_SOULEXPANSION",5);roll(.05,"AG_SOUL_VC_STRIKE",3)}
    if(fx.glovePin===1||normal&&fx.glovePin===2){
      const lt=fx.glovePin===2;
      roll(lt?.07:.02,"SO_VARETYR_SPEAR",lt?10:1);roll(lt?.07:.02,"SO_EARTHGRAVE",lt?5:1);
    }
  }
  if(normal&&fx?.celinePair){roll(.05,"WL_SOULEXPANSION",5);roll(.05,"AG_SOUL_VC_STRIKE",4)}
  if(normal&&fx?.celineJewels){roll(.03,"AG_MYSTERY_ILLUSION",4);roll(.03,"SS_ANTENPOU",8)}
  if(ctx.capsuleProcs?.star){
    for(const skill of ["MG_FIREBOLT","MG_COLDBOLT","MG_LIGHTNINGBOLT"]){
      if(random()<.03)rows.push({skill,level:3});
    }
  }
  const meleeNormal=normal&&hit.survivorWeaponRange!=="ranged"&&
     !["Bow","Musical","Whip","Revolver","Rifle","Gatling","Shotgun","Grenade"].includes(ctx.weaponType);
  if(meleeNormal&&ctx.capsuleProcs?.snowMeteor&&random()<ctx.capsuleProcs.snowMeteor/100)
    rows.push({skill:"WZ_METEOR",level:7});
  if(meleeNormal&&ctx.capsuleProcs?.flameAnima&&random()<.12)
    rows.push({skill:"AG_CRIMSON_ARROW",level:5,flameAnima:true});
  if(normal&&ctx.capsuleProcs?.ltCape){
    const ranged=hit.survivorWeaponRange==="ranged"||["Bow","Musical","Whip","Revolver","Rifle","Gatling","Shotgun","Grenade"].includes(ctx.weaponType);
    for(const [skill,level,chance] of [["AB_JUDEX",10,.20],["LG_RAYOFGENESIS",7,.20],["AG_CRIMSON_ARROW",5,.20],["HN_HELLS_DRIVE",10,.20],["HN_JACK_FROST_NOVA",10,.05],["EM_LIGHTNING_LAND",5,.05]].slice(0,ctx.capsuleProcs.ltCape)){
      if(random()<chance/(ranged?2:1))rows.push({skill,level,ltCape:true});
    }
  }
  const shadow=ctx.capsuleProcs?.shadow;
  if(shadow>=9){
    const keys=["WL_HELLINFERNO","SO_DIAMONDDUST"];
    if(shadow>=11)keys.push("SO_EARTHGRAVE","WL_CHAINLIGHTNING");
    for(const skill of keys)if(random()<.05)rows.push({skill,level:3});
  }
  if(normal&&ctx.capsuleAutoStorm){
    for(const skill of ["MG_THUNDERSTORM","WZ_HEAVENDRIVE"]){
      if(random()<.05)rows.push({skill,level:5});
    }
  }
  return rows;
}
export function capsuleMaxMatk(game){
  const fx=game.stats?.ext?.renewalLoadout?.capsuleProcs;
  return !!game.stats?.ext?.upper?.recognizedSpell||!!fx?.ltMagic||!!(fx?.star||fx?.ltTrio||fx?.glovePin)&&game.capsuleUntil?.recognized>game.time;
}
// Values in seconds. Each new proc refreshes its own deadline.
export function capsuleOnHit(game,hit,damage,random){
  const fx=game.stats?.ext?.renewalLoadout?.capsuleProcs;
  if(!fx||damage<=0||hit.survivorSecondary||hit.survivorEquipmentProc||hit.final||hit.survivorRightLanded===false)return;
  const weapon=hit.survivorAttackKind==="weapon"||(!hit.survivorAttackKind&&hit.src===game.basicAttack&&!hit.part);
  const magic=hit.survivorAttackKind==="magic";
  let refresh=capsuleTimeProc(game,fx.timeEnchant,false,weapon,magic,random);
  if(magic){
    const timed=(key,seconds)=>{(game.capsuleUntil??={})[key]=game.time+seconds;refresh=true};
    if(fx.celine&&random()<.02)timed("celine",fx.celine);
    if(fx.glove&&random()<.01)timed("glove",60);
    if(fx.gloveDress&&random()<(fx.gloveDress===2?.01:.02))timed("gloveDress",60);
    if(fx.celinePair&&random()<.01)timed("celinePair",60);
  }
  if(fx.dawnCluster&&(fx.dawnCluster.magic?magic:weapon)&&random()<.03){
    (game.capsuleUntil??={}).dawnCluster=game.time+10;
    refresh=true;
  }
  if(fx.pickaxe&&weapon&&!survivorPhysicalRanged(hit.src)&&random()<.05){
    (game.capsuleUntil??={}).pickaxe=game.time+7;refresh=true;
  }
  // db/re/item_combos.yml @ 1c330583. Solo magic trigger uses the same 1/1000 chance.
  if(fx.ghostLude&&(weapon||magic)&&random()<.001){
    (game.capsuleUntil??={})[weapon?"ghostSize":"ludeMagic"]=game.time+7;refresh=true;
  }
  if(fx.recordBook&&(weapon||magic)&&random()<.001){
    (game.capsuleUntil??={}).recordBook=game.time+5;refresh=true;
  }
  const warrant=weapon?"arbiter":magic?"bailiff":null;
  if(warrant&&fx[warrant]&&random()<.05){
    (game.capsuleUntil??={})[warrant]=game.time+10;
    refresh=true;
  }
  for(const [id,type,chance,seconds] of fx.mineProcs??[]){
    if((type==="both"?weapon||magic:type==="weapon"?weapon:magic)&&random()<chance){
      (game.capsuleUntil??={})["mine"+id]=game.time+seconds;
      refresh=true;
    }
  }
  if(magic&&fx.bio?.id===640080&&random()<.03){
    (game.capsuleUntil??={}).bio=game.time+10;
    refresh=true;
  }
  if(magic&&fx.frontierSet?.job==="arch_mage"&&random()<.05){
    (game.capsuleUntil??={}).frontierSet=game.time+10;
    refresh=true;
  }
  if(fx.kronos&&magic&&random()<.001){
    (game.capsuleUntil??={}).kronos=game.time+5;
    refresh=true;
  }
  if(fx.charm&&weapon&&!hit.survivorFireExtra&&random()<.10){
    const s=survivorRenewal.ro_abc_from_the_abyss;
    if(!upperActive(game,s.key)||!game.survivorPermanentSkills?.has(s.id)){
      survivorSetRenewalBuff(game,s.id,upperDuration(s,fx.charm),stats=>survivorUpperApply(stats,s,fx.charm));
    }
    game.abyssPool={count:5,next:game.time+3-.5*fx.charm};
    if(game.fxRoom?.())coffeePlayImpact(game,game.player,"str_abc_from_the_abyss_4");
  }
  if(fx.wind&&magic&&random()<.01){
    if(game.fxRoom?.())coffeePlayImpact(game,game.player,survivorSkillFx.wind);
    game.capsuleWind={x:game.player.x,y:game.player.y,end:game.time+180};
    capsuleWindTick(game);
  }
  if((fx.star||fx.ltTrio||fx.glovePin)&&magic&&random()<.01){
    (game.capsuleUntil??={}).recognized=game.time+60;
  }
  for(const [key,ok,chance] of [["dragonBoots",weapon,.03],["prayer",magic,.02],["judgement",magic||weapon,.03],["emerald",magic||weapon,.03],["ltStar",magic||weapon,.05],["ltRevenge",weapon,.02],["ltMind",magic,.02],["darkLord",magic,.05],["hawkeye",weapon,.03],["beast",weapon,.03],["bishop",magic,.03],["tiger",weapon,.03],["revenge",weapon,.02],["mind",magic,.02]]){
    if(!fx[key]||!ok||random()>=chance)continue;
    (game.capsuleUntil??={})[key]=game.time+(key==="ltStar"?5:10);
    refresh=true;
  }
  if(refresh)game.recomputeStats();
}
// db/re/item_db_etc.yml 4875–4880, autobonus rates are per thousand.
export function capsuleTimeProc(game,id,hurt,weapon,magic,random){
  if(!id||(!weapon&&!magic))return false;
  const rate=hurt?(id===4880?1:weapon&&(id===4875||id===4878)?20:0):
    id===4880||magic&&id===4876?15:weapon&&id===4877?10:weapon&&id===4879?30:0;
  if(!rate||random()>=rate/1000)return false;
  const timers=game.capsuleUntil??={};
  if(id===4875&&!(timers.timeEnchant>game.time))game.bearTick=game.time;
  timers.timeEnchant=game.time+(id===4876?10:5);
  return true;
}
export function capsuleCastBuff(game,key){
  if(!game.stats.ext?.renewalLoadout?.capsuleProcs?.[key])return;
  (game.capsuleUntil??={})[key]=game.time+(key==="ifrit"?10:15);
  game.recomputeStats();
}
export function capsuleExpire(game){
  capsuleWindTick(game);
  if(!game.capsuleUntil)return;
  let refresh=false;
  for(const [key,end] of Object.entries(game.capsuleUntil)){
    if(end>game.time)continue;
    delete game.capsuleUntil[key];refresh=true;
  }
  if(refresh)game.recomputeStats();
}
// Status-bound sets share the live skill entry, including refreshes and early removal.
export function capsuleFrontierActive(game,ctx){
  const set=ctx.capsuleProcs?.frontierSet;
  if(!set)return false;
  const active=id=>game.survivorRenewalBuffs?.get(id)?.until>game.time;
  const mastered=id=>ctx.upperRanks?.[id]>=5;
  if(set.job==="elemental_master"){
    const rank=id=>Math.max(ctx.upperRanks?.[id]??0,game.loadout?.survivorAttackRanks?.[id]??0);
    return active("ro_so_spellfist")&&rank("napalm")>=10&&["firebolt","coldbolt","lightning"].some(id=>rank(id)>0);
  }
  if(set.job==="spirit_handler")return active("ro_sh_temporary_communion")&&ctx.upperRanks?.ro_sh_hyun_roks_breeze>=7;
  if(set.job==="hyper_novice")return active("ro_hn_rulebreak");
  if(set.job==="night_watch")return active("ro_nw_hidden_card");
  if(set.job==="troubadour"||set.job==="trouvere")return active("ro_tr_mystic_symphony");
  if(set.job==="biolo")return active("ro_bo_researchreport")&&mastered("ro_bo_explosive_powder");
  if(set.job==="sky_emperor")return active("ro_ske_enchanting_sky")&&mastered("ro_ske_sky_sun")&&mastered("ro_ske_sunset_blast");
  return game.capsuleUntil?.frontierSet>game.time;
}
export function capsuleProcStats(game,stats,traitFn){
  const ctx=stats.ext?.renewalLoadout;
  if(ctx&&capsuleWindActive(game))stats.ext.cardFlee=(stats.ext.cardFlee??0)+9;
  if(!ctx)return;
  const dim=ctx.capsuleProcs?.dimension?.id;
  const sustained=dim===840039&&ctx.upperRanks?.ro_nw_wild_fire>=5&&game.survivorRenewalBuffs?.get("ro_nw_hidden_card")?.until>game.time||
    dim===590112&&game.survivorRenewalBuffs?.get("ro_hn_breakinglimit")?.until>game.time;
  const moon=sustained||dim===540115&&game.survivorRenewalBuffs?.get("ro_ske_enchanting_sky")?.until>game.time;
  const set=capsuleFrontierActive(game,ctx)&&ctx.capsuleProcs.frontierSet;
  const bio=ctx.capsuleProcs?.bio;
  const boosted=bio?.id===600091?game.survivorRenewalBuffs?.get("ro_dk_servantweapon")?.until>game.time:game.capsuleUntil?.bio>game.time;
  const circle=game.upperStacks?.directionsCircle;
  if(!game.capsuleUntil&&!moon&&!set&&!boosted&&!circle)return;
  const active=k=>game.capsuleUntil?.[k]>game.time&&ctx.capsuleProcs?.[k];
  const traits={...ctx.traits},rates={...ctx.damageRates},affinity={...ctx.affinityRates};
  const values={...ctx.traitValues};
  if(circle?.until>game.time)capsuleMerge(traits,{smatk:5*circle.count});
  if(ctx.capsuleProcs?.ghostLude){
    if(game.capsuleUntil?.ghostSize>game.time)stats.ext.renewalIgnoreSize=true;
    if(game.capsuleUntil?.ludeMagic>game.time){
      affinity.magicAttackElement={...affinity.magicAttackElement};
      capsuleMerge(affinity.magicAttackElement,{water:40,fire:40});
    }
  }
  if(active("recordBook"))affinity.resistClass={...affinity.resistClass,normal:(affinity.resistClass?.normal??0)+15};
  let frontierCri=0;
  const weapon=moon?ctx.capsuleProcs.dimension:active("dimension");
  const evil=active("evilBlades"),odin=active("odinShield");
  const skillWeapons=active("celine")||evil||odin||boosted||weapon||["alitea","spirit_handler","cardinal","troubadour","trouvere","elemental_master"].includes(set?.job)?{...ctx.skillWeapons,skills:{...ctx.skillWeapons?.skills},cooldowns:{...ctx.skillWeapons?.cooldowns}}:ctx.skillWeapons;
  if(evil)capsuleMerge(skillWeapons.cooldowns,{SS_FUUMAKOUCHIKU:-200});
  if(odin)capsuleMerge(skillWeapons.skills,{IG_CROSS_RAIN:odin===2?30:20,LG_RAYOFGENESIS:odin===2?50:35});
  if(boosted&&bio){
    const n=bio.refine;
    switch(bio.id){
      case 520072:
        frontierCri=10;capsuleMerge(traits,{crate:7});capsuleMerge(rates,{meleeDamage:25,criticalDamage:30});
        capsuleMerge(skillWeapons.skills,{AT_FRENZY_FANG:30});break;
      case 640080:capsuleMerge(rates,{matkRate:15});break;
      case 800055:frontierCri=2*n;capsuleMerge(rates,{rangedDamage:20});capsuleMerge(skillWeapons.skills,{NW_MAGAZINE_FOR_ONE:25});break;
      case 590142:frontierCri=2*n;capsuleMerge(rates,{rangedDamage:2*n,criticalDamage:25});break;
      case 600091:capsuleMerge(rates,{criticalDamage:25});capsuleMerge(skillWeapons.skills,{DK_SERVANTWEAPON:4*n});break;
      case 540154:capsuleMerge(skillWeapons.skills,{SKE_NOON_BLAST:20+4*n,SKE_SKY_SUN:20+4*n});break;
      case 550246:
        affinity.magicAttackElement={...affinity.magicAttackElement};
        capsuleMerge(affinity.magicAttackElement,{water:15,wind:15,earth:15,fire:15,neutral:15,dark:15,holy:15});
        capsuleMerge(skillWeapons.skills,{SH_HYUN_ROK_CANNON:5*n});break;
      case 550243:
        affinity.magicAttackElement={...affinity.magicAttackElement};
        capsuleMerge(affinity.magicAttackElement,{holy:20,neutral:20});
        capsuleMerge(skillWeapons.skills,{CD_ARBITRIUM:4*n});break;
    }
  }
  if(weapon){
    const n=weapon.refine;
    switch(weapon.id){
      case 510205:
        frontierCri=2*n;capsuleMerge(traits,{crate:5});capsuleMerge(rates,{rangedDamage:n});
        capsuleMerge(skillWeapons.skills,{AT_PINION_SHOT:30});break;
      case 550196:frontierCri=2*n;capsuleMerge(traits,{crate:5});capsuleMerge(rates,{rangedDamage:2*n,criticalDamage:15});break;
      case 840039:capsuleMerge(rates,{hitDamage:15});capsuleMerge(skillWeapons.skills,{NW_SPIRAL_SHOOTING:5*n,NW_WILD_FIRE:5*n});break;
      case 540119:frontierCri=15;capsuleMerge(traits,{crate:10});capsuleMerge(rates,{meleeDamage:20});capsuleMerge(skillWeapons.skills,{AB_DUPLELIGHT:85*n,CD_EFFLIGO:7*n});capsuleMerge(skillWeapons.cooldowns,{CD_PETITIO:-250});break;
      case 570090:case 580090:
        affinity.magicAttackElement={...affinity.magicAttackElement};capsuleMerge(affinity.magicAttackElement,{all:15});capsuleMerge(skillWeapons.skills,{TR_METALIC_FURY:40});break;
      case 590111:capsuleMerge(rates,{hitDamage:20});capsuleMerge(skillWeapons.skills,{MT_SPARK_BLASTER:15,MT_ENERGY_CANNONADE:8*n});capsuleMerge(skillWeapons.cooldowns,{MT_SPARK_BLASTER:-150});break;
      case 590112:capsuleMerge(rates,{hitDamage:15});affinity.damageElement={...affinity.damageElement};capsuleMerge(affinity.damageElement,{all:15});capsuleMerge(skillWeapons.cooldowns,{HN_DOUBLEBOWLINGBASH:-200});break;
      case 650061:affinity.magicAttackElement={...affinity.magicAttackElement};capsuleMerge(affinity.magicAttackElement,{wind:2*n,earth:2*n});capsuleMerge(skillWeapons.skills,{SS_RAIDENPOU:30+4*n,SS_KINRYUUHOU:30+4*n});break;
      case 540115:
        capsuleMerge(rates,{hitDamage:15});
        capsuleMerge(skillWeapons.skills,{SKE_DAWN_BREAK:4*n,SKE_MIDNIGHT_KICK:4*n});break;
      case 530074:
        stats.str+=7*n;capsuleMerge(rates,{rangedDamage:3*n});capsuleMerge(skillWeapons.skills,{LG_CANNONSPEAR:65*n});break;
      case 700121:
        frontierCri=3*n;capsuleMerge(traits,{crate:12});capsuleMerge(rates,{rangedDamage:5*n});
        capsuleMerge(skillWeapons.skills,{ABC_FRENZY_SHOT:3*n});break;
      case 610089:
        frontierCri=10;capsuleMerge(rates,{meleeDamage:15});capsuleMerge(skillWeapons.skills,{SHC_ETERNAL_SLASH:15+3*n});
        capsuleMerge(skillWeapons.cooldowns,{SHC_ETERNAL_SLASH:-150});break;
      case 700127:
        frontierCri=2*n;capsuleMerge(traits,{crate:5});capsuleMerge(rates,{rangedDamage:15});break;
    }
  }
  if(set){
    const n=set.refine;
    switch(set.job){
      case "shinkiro":
        capsuleMerge(skillWeapons.skills,{SS_FUUMAKOUCHIKU:25,KO_HUUMARANKA:125+85*n});
        capsuleMerge(skillWeapons.cooldowns,{KO_HUUMARANKA:-2500});
        capsuleMerge(rates,{hitDamage:2*n,rangedDamage:8*n});break;
      case "hyper_novice":capsuleMerge(skillWeapons.skills,{AG_TORNADO_STORM:7*n,AG_RAIN_OF_CRYSTAL:7*n});break;
      case "spirit_handler":capsuleMerge(skillWeapons.cooldowns,{SH_HYUN_ROK_SPIRIT_POWER:-200});break;
      case "alitea":
        frontierCri=2*n;capsuleMerge(traits,{crate:n});capsuleMerge(skillWeapons.skills,{AT_ALPHA_CLAW:15});break;
      case "night_watch":frontierCri=25;capsuleMerge(traits,{crate:15});break;
      case "elemental_master":
        capsuleMerge(skillWeapons.skills,{MG_NAPALMBEAT:75*n,MG_SOULSTRIKE:7*n});
        capsuleMerge(skillWeapons.cooldowns,{MG_NAPALMBEAT:2000});break;
      case "trouvere":case "troubadour":
        capsuleMerge(skillWeapons.cooldowns,{WM_SEVERE_RAINSTORM:-1500});
        capsuleMerge(skillWeapons.skills,{TR_ROSEBLOSSOM:20,WM_SEVERE_RAINSTORM:150+75*n});
        capsuleMerge(rates,{hitDamage:2*n,rangedDamage:8*n});break;
      case "cardinal":capsuleMerge(skillWeapons.skills,{AB_ADORAMUS:35*n});break;
      case "biolo":capsuleMerge(rates,{hitDamage:2*n,meleeDamage:8*n});break;
      case "sky_emperor":frontierCri=15;capsuleMerge(traits,{crate:10});break;
      case "arch_mage":
        affinity.magicAttackElement={...affinity.magicAttackElement};
        affinity.magicDamageElement={...affinity.magicDamageElement};
        capsuleMerge(affinity.magicAttackElement,{earth:15,fire:15});
        capsuleMerge(affinity.magicDamageElement,{wind:15,water:15});
        break;
      case "inquisitor":case "windhawk":{
        const bow=set.job==="windhawk";
        frontierCri=(bow?3:2)*n;
        capsuleMerge(traits,{crate:n});
        capsuleMerge(rates,bow?{criticalDamage:4*n}:{rangedDamage:5*n});
        break;
      }
    }
  }
  for(const [proc,prefix] of [["arbiter","damage"],["bailiff","magicDamage"]]){
    if(!active(proc))continue;
    for(const type of ["Race","Size","Element","Class"]){
      const key=prefix+type;
      affinity[key]={...affinity[key],all:(affinity[key]?.all??0)+20};
    }
  }
  const cluster=active("dawnCluster");
  if(cluster){
    const target=cluster.key==="atkRate"||cluster.key==="matkRate"?rates:stats;
    target[cluster.key]=(target[cluster.key]??0)+cluster.value;
  }
  if(active("kronos"))rates.matkRate=(rates.matkRate??0)+12;
  if(active("judgement")){rates.atkRate=(rates.atkRate??0)+25;rates.matkRate=(rates.matkRate??0)+25}
  for(const [id,,,,physical,magic] of ctx.capsuleProcs?.mineProcs??[]){
    if(!(game.capsuleUntil?.["mine"+id]>game.time))continue;
    for(const [key,rate] of [["damageSize",physical],["magicDamageSize",magic]]){
      if(rate)affinity[key]={...affinity[key],all:(affinity[key]?.all??0)+rate};
    }
  }
  if(active("dragonBoots")){
    for(const key of ["meleeDamage","rangedDamage"])rates[key]=(rates[key]??0)+15;
    if(active("dragonBoots")===2)for(const key of ["POW","CON"])values[key]=(values[key]??0)+10;
  }
  if(active("prayer")){
    stats.int+=150;values.SPL=(values.SPL??0)+15;rates.matkRate=(rates.matkRate??0)+10;
  }
  if(active("emerald")){stats.int+=200;stats.dex+=200}
  if(ctx.cardSpecial?.ankuChance&&game.capsuleUntil?.ankuPower>game.time)capsuleMerge(rates,{atkRate:25,matkRate:25});
  if(ctx.cardSpecial?.[31026]&&game.capsuleUntil?.stefanFlee>game.time)stats.ext.cardFlee=(stats.ext.cardFlee??0)+200;
  if(active("celine")){
    capsuleMerge(rates,{matkRate:25});
    capsuleMerge(skillWeapons,{delay:50});
  }
  if(active("glove"))stats.ext.magicPower=Math.max(1,stats.ext.magicPower??0);
  if(active("ltStar"))traits.smatk=(traits.smatk??0)+10;
  if(active("slowShield")){
    rates.meleeResistance=(rates.meleeResistance??0)+(active("slowShield")===15?15:10);
    rates.rangedResistance=(rates.rangedResistance??0)+(active("slowShield")===15?15:10);
  }
  if(active("darkLord")){stats.int+=30;rates.matkRate+=20}
  switch(active("timeEnchant")){
    case 4875:stats.str+=200;break;
    case 4876:stats.int+=200;break;
    case 4877:stats.ext.cardAspd=(stats.ext.cardAspd??0)+100;stats.ext.cardFlee=(stats.ext.cardFlee??0)+100;break;
    case 4878:stats.ext.cardDefense=(stats.ext.cardDefense??0)+1000;break;
    case 4880:stats.luk+=200;break;
  }
  if(active("hawkeye")||active("timeEnchant")===4879)stats.dex+=200;
  if(active("beast")){values.POW+=10;rates.atkRate+=15}
  if(active("bishop")){values.SPL+=10;rates.matkRate+=15}
  if(active("tiger")){stats.str+=30;rates.atkRate+=20}
  if(active("revenge"))affinity.damageClass={...affinity.damageClass,boss:(affinity.damageClass.boss??0)+20};
  if(active("mind")){
    affinity.magicDamageClass={...affinity.magicDamageClass,boss:(affinity.magicDamageClass.boss??0)+20};
    affinity.magicAttackElement={...affinity.magicAttackElement};
    capsuleMerge(affinity.magicAttackElement,{fire:30,water:30,ghost:30});
  }
  const old=traitFn(null,ctx.traitValues);
  for(const [k,n] of Object.entries(traitFn(null,values)))traits[k]+=n-old[k];
  // TWRO dual wield reads both hand aliases, including during temporary buffs.
  const boost=active("ifrit")===200?200:active("ifrit")?150:0;
  const cardSpecial=ctx.cardSpecial?.[31026]&&game.capsuleUntil?.stefanSpeed>game.time?
    {...ctx.cardSpecial,speedRate:(ctx.cardSpecial.speedRate??0)+25}:ctx.cardSpecial;
  stats.ext.renewalLoadout={...ctx,cardSpecial,skillWeapons,dimensionPierce:boosted&&[590142,600091,800055].includes(bio?.id)||["night_watch","alitea"].includes(set?.job)||[510205,530074,700121,700127,550196].includes(weapon?.id),capsuleCri:(ctx.capsuleCri??0)+frontierCri+(active("pickaxe")?20:0),frontierMagic:boosted&&[640080,550246].includes(bio?.id)||[570090,580090,650061].includes(weapon?.id)||set?.job==="arch_mage",ltRevenge:!!active("ltRevenge"),ltMind:!!active("ltMind"),traits,traitValues:values,damageRates:rates,capsuleAtk:(ctx.capsuleAtk??0)+boost,equipAtk:(ctx.equipAtk??0)+boost,
    affinityRates:affinity,rightAffinityRates:affinity,leftAffinityRates:ctx.dualWield?affinity:null};
}

// The wallet writer also updates the shared inventory index. Verify persistence
// before reporting success, since the legacy storage adapter swallows quota errors.
function capsuleSave(next){
  Yo(next);
  const actual=Pt();
  if(JSON.stringify(actual.capsuleState)!==JSON.stringify(next.capsuleState)||
    JSON.stringify(actual.raidMaterials)!==JSON.stringify(next.raidMaterials)||actual.zeny!==next.zeny||(actual.zenyTokens??0)!==(next.zenyTokens??0)||actual.mvpCapsules!==next.mvpCapsules||actual.inventory.length!==next.inventory.length)
    throw Error("儲存失敗，請檢查瀏覽器空間後重試");
}
function capsuleStart(game){
  if(game.capsuleBuffs||game.coop||game.serverDrops||game.replayMoves||!game.script?.survivorExpedition)return;
  const {wallet,used}=capsuleConsume(Pt());
  if(Object.keys(used).length){
    try{capsuleSave(wallet)}catch{return}
  }
  game.capsuleBuffs=used;
  if(used.power){game.recomputeStats();game.hp=Math.min(game.hp,game.stats.maxHp)}
}
export function survivorVisibleDeadline(game,enemy){
  return !enemy.def?.boss&&!enemy.def?.t3&&game.stats?.ext?.renewalLoadout?.cardSpecial?.intravision?0:enemy.survivorConcealedUntil;
}
function frontierGradeText(a){
 const n=["","D","C","B","A"].indexOf(a.equipmentGrade);
 const lines=frontierById[a.itemId].grades;
 return '<li class="bon-capsule" style="white-space:normal">D 階 · '+lines.slice(0,n).map((line,i)=>(i?'DCBA'[i]+' 階 · ':'')+Tc(line)).join('</li><li class="bon-capsule" style="white-space:normal;overflow-wrap:anywhere;margin-top:4px">')+'</li>';
}
function survivorCapsuleDescription(id){
  return (capsuleNotes[id]??survivorMineWeapons[id]?.desc??"").split(/。|(?=〔)/).filter(Boolean).map(line=>
    '<li class="bon-capsule" style="white-space:normal;overflow-wrap:anywhere;line-height:1.55;margin-block:4px;color:'+(line.startsWith("〔")?"#86613f":"#244785")+'">'+Tc(line)+'</li>').join("");
}
const capsuleGrades=["","D","C","B","A"];
const capsuleCosts=[10000000,30000000,50000000,100000000];
function mineRecipes(item){
  return typeof survivorMineWeapons==="undefined"?[]:Object.values(survivorMineWeapons).filter(t=>t.fromId&&t.fromId===item.itemId);
}
function conversionRequiresRefine(item){
  if(typeof au==="function"&&typeof Ae!=="undefined")return !!au(Ae[item.itemId]);
  const base=baseGear.find(g=>g.id===item.itemId)??frontierById[item.itemId];
  return !["頭中","頭下","飾品","飾品(左)","飾品(右)"].includes(base?.slot)&&item.itemId!==2541;
}
function conversionBlocked(item){
  return conversionRequiresRefine(item)&&(!Number.isInteger(item.refine)||item.refine<10);
}
const capsuleGradableIds=new Set([...baseGear,...ltGear].filter(g=>g.gradable&&g.armorLevel===2).map(g=>g.id));
function capsuleGradePlan(item){
  if(["morocc","garnet","asprika"].includes(frontierById[item.itemId]?.series))return null;
  if(!Number.isInteger(item.refine)||item.refine<10)return null;
  const index=capsuleGrades.indexOf(item.equipmentGrade??"");
  if(index<0||index===4||!((typeof survivorMineWeapons!=="undefined"&&survivorMineWeapons[item.itemId]?.gradable)||frontierById[item.itemId]||capsuleGradableIds.has(item.itemId)))return null;
  return {cost:capsuleCosts[index],grade:capsuleGrades[index+1],label:"升至 "+capsuleGrades[index+1]+" 階 · "+capsuleCosts[index].toLocaleString()+" Zeny"};
}
function capsulePlan(item,design,grading=false){
  // An explicit grade request must never select a conversion or spend its materials.
  if(grading)return capsuleGradePlan(item);
  const options=frontierRecipes(item.itemId);
  if(options.length){
    const target=design==null?options[0]:options.find(t=>t.id===design);
    return target?{target,frontier:true,cost:0,label:"改造為 "+target.name+" · 精煉 +10 以上，免材料"}:null;
  }
  const recipes=mineRecipes(item);
  if(recipes.length){
    const target=design==null?recipes[0]:recipes.find(t=>t.plan===design);
    return target?{target,design:target.plan,label:"改造為 "+target.name+" · "+target.material+" × 1"}:null;
  }
  if(design!=null)return null;
  const target=ltGear.find(g=>g.from===item.itemId)??depthGear.find(g=>g.from&&g.from===item.itemId);
  if(target){
    const cost=target.fragments??1;
    return {target,cost,label:"改造為 "+target.name+" · "+target.slot+" · Lv."+target.level+" · "+cost+" 顆伊美樂心臟能量碎片"};
  }
  return capsuleGradePlan(item);
}
export function capsuleUpgrade(wallet,uid,worn,design){
  const matches=wallet.inventory.filter(x=>x.uid===uid);
  if(!uid||matches.length!==1||worn.has(uid))throw Error("請先卸下裝備並重新選擇");
  const item=matches[0],plan=capsulePlan(item,design==="grade"?null:design,design==="grade");
  if(!plan)throw Error("這件裝備無法再提升");
  const updated={...item},next={...wallet,inventory:wallet.inventory.map(x=>x===item?updated:x)};
  if(plan.target){
    if(conversionBlocked(item))throw Error("裝備須精煉至 +10 才可改造");
    if(plan.frontier){
      const narrowAxe=item.itemId===620038&&[520055,520072].includes(plan.target.id);
      if(!Array.isArray(item.cards)||item.cards.length>(narrowAxe?3:plan.target.sockets))throw Error("卡槽不相容");
      if(narrowAxe&&item.cards[2]){
        const card=item.cards[2],total=(wallet.cards?.[card]??0)+1;
        if(!Number.isSafeInteger(total)||total<1)throw Error("卡冊數量異常");
        next.cards={...wallet.cards,[card]:total};
      }
    }else if(plan.design){
      if(design!==plan.design)throw Error("請選擇對應設計圖");
      const stock=wallet.raidMaterials?.[design];
      if(!Number.isSafeInteger(stock)||stock<1)throw Error("缺少對應設計圖");
      if(!Array.isArray(item.cards)||item.cards.length>2)throw Error("卡槽不相容");
      if(plan.target.id===510106){
        next.cards={...wallet.cards};
        for(const id of item.cards)if(id){
          const total=(next.cards[id]??0)+1;
          if(!Number.isSafeInteger(total))throw Error("卡冊數量異常");
          next.cards[id]=total;
        }
      }else if(item.cards.length>plan.target.sockets)throw Error("卡槽不相容");
      next.raidMaterials={...wallet.raidMaterials,[design]:stock-1};
    }else{
    const bag={...wallet.capsuleState?.bag};
    if(!Number.isSafeInteger(bag[1001256])||bag[1001256]<plan.cost)throw Error("伊美樂心臟能量碎片不足");
    if(!Array.isArray(item.cards)||item.cards.length>plan.target.sockets)throw Error("卡槽不相容");
    bag[1001256]-=plan.cost;
    next.capsuleState={...wallet.capsuleState,bag};
    }
    if(item.enchantments?.some(Boolean)&&!enchantCompatible(item,plan.target.id))throw Error("改造後附魔槽不相容，請先清除附魔");
    updated.itemId=plan.target.id;
    delete updated.quality;delete updated.affixes;delete updated.unid;
    updated.cards=Array.from({length:plan.target.sockets},(_,n)=>plan.target.id===510106?null:item.cards[n]??null);
    // The right-only Garnet becomes a universal accessory. Return incompatible cards now.
    if(plan.target.id===490467&&updated.cards.some(id=>capsuleCardSide(id))){
      next.cards={...wallet.cards};
      capsuleReturnWrongCards({cards:next.cards,inventory:[updated]},[]);
      if(!Number.isSafeInteger(next.cards[item.cards[0]]))throw Error("卡冊數量異常");
    }
  }else{
    if(!spendZeny(next,plan.cost))throw Error("Zeny 不足");
    updated.equipmentGrade=plan.grade;
  }
  return next;
}
const christmasDeadline="台灣時間 2026/12/29 00:00 停止掉落，2027/01/02 00:00 關閉兌換";
export function christmasShopOpen(at=Date.now()){
  return at>=Date.parse("2026-12-25T17:40:00+08:00")&&at<Date.parse("2027-01-02T00:00:00+08:00");
}
export function christmasActive(at=Date.now()){
  return at>=Date.parse("2026-12-25T17:40:00+08:00")&&at<Date.parse("2026-12-29T00:00:00+08:00");
}
const christmasCosts={skin:300,prize:100,card:200,drop:10,gum:20};
export function christmasRedeem(wallet,kind,id,{skins,cards,create,quantity=1},at=Date.now()){
  if(!christmasShopOpen(at))throw Error("聖誕活動未開放");
  const state={...wallet.capsuleState},event={...state.christmas26};
  const candy=kind==="drop"||kind==="gum";
  if(!Number.isSafeInteger(quantity)||quantity<1||(!candy&&quantity!==1))throw Error("兌換數量異常");
  const cost=christmasCosts[kind]*quantity;
  const next={...wallet,capsuleState:state};
  if(!Number.isSafeInteger(cost)||!Number.isSafeInteger(event.count)||event.count<cost)throw Error("聖誕雪花不足");
  if(!candy){
    if(event[kind])throw Error("本帳號已兌換");
    event[kind]=true;
  }
  if(kind==="skin"){
    if(!skins.get(id)||state.petSkins?.[id])throw Error("請選擇尚未取得的外觀");
    state.petSkins={...state.petSkins,[id]:true};
  }else if(kind==="card"){
    if(!cards.has(id))throw Error("請選擇開放掉落的王卡");
    next.cards={...wallet.cards,[id]:(wallet.cards?.[id]??0)+1};
    if(!Number.isSafeInteger(next.cards[id]))throw Error("卡片數量異常");
  }else if(kind==="prize"&&id!==1001256){
    const target=capsuleTargets.find(x=>x.id===id);
    if(!target)throw Error("請選擇轉蛋頭獎");
    next.inventory=[...wallet.inventory];
    for(const part of prizeParts(target)){
      const gear=create(part);
      if(gear?.itemId!==part.id||gear.cards.length!==part.sockets)throw Error("裝備資料不完整");
      next.inventory.push({...gear,safe:true});
    }
  }else{
    const key=kind==="prize"?1001256:kind;
    state.bag={...state.bag,[key]:(state.bag?.[key]??0)+quantity};
    if(!Number.isSafeInteger(state.bag[key]))throw Error("材料數量異常");
  }
  event.count-=cost;
  state.christmas26=event;
  return next;
}

function christmasCards(){
  const ids=new Set(survivorRaids.flatMap(survivorRaidCardPool));
  for(const region of new Set(survivorRegionCandidates.map(row=>row.region)))
    for(const map of survivorReadyMaps(region))
      for(const row of sourceMapFinalCandidates(map)){
        if(row.kind!=="mvp")continue;
        const id=survivorMvpCard(row.id)?.card;
        if(id&&survivorDropPreview(row.id,map.id).cards.includes(id))ids.add(id);
      }
  return ids;
}
let christmasAnnounced=false;
function christmasNotice(){
  document.getElementById("christmas-notice")?.remove();
  if(christmasAnnounced||!christmasShopOpen())return;
  christmasAnnounced=true;
  const box=document.createElement("aside");
  box.id="christmas-notice";
  box.style.cssText="position:fixed;z-index:1500;left:50%;transform:translateX(-50%);top:12%;width:min(410px,92vw);padding:14px;box-sizing:border-box;border:1px solid #b5cfeb;border-radius:14px;background:#f7fcff;box-shadow:0 6px 25px #17305a40;color:#183b68;text-align:center;font:15px/1.6 system-ui";
  box.innerHTML='<b>❄ 聖誕節活動</b><br>'+(christmasActive()?'一般、高難、副本與離線通關每場 1 片':'掉落已結束，請把握時間兌換')+'<br>'+christmasDeadline+'<br><button style="margin:6px;padding:6px 14px">前往兌換</button><button style="padding:6px 14px">稍後</button>';
  box.querySelector("button").onclick=()=>{box.remove();if(christmasShopOpen())capsuleTown("christmas")};
  box.lastElementChild.onclick=()=>box.remove();
  document.body.append(box);
  setTimeout(()=>box.remove(),12000);
}
function capsuleTown(initial="draw"){
  const existing=document.getElementById("mvp-machine");
  if(existing?.open)return;
  existing?.remove();
  const panel=document.createElement("dialog");
  panel.id="mvp-machine";
  panel.setAttribute("aria-labelledby","mvp-title");
  panel.innerHTML=`<style>
  #mvp-machine::backdrop{background:#14274899}
  #mvp-machine{position:fixed;inset:0;margin:auto;padding:0;width:min(940px,96vw);height:min(738px,94dvh);max-width:none;max-height:none;overflow:hidden;border:1px solid #9ab2dc;border-radius:18px;background:#f4f7fe;color:#243960;box-shadow:0 16px 55px #071c4b55;font:15px/1.45 system-ui,sans-serif;letter-spacing:normal;text-align:left}
  #mvp-machine[open]{display:flex;flex-direction:column}
  #mvp-machine *{box-sizing:border-box;min-width:0}
  #mvp-machine [hidden]{display:none!important}
  #mvp-machine button,#mvp-machine input{font:inherit;color:inherit;border-radius:9px;background:white;border:1px solid #bccce8;cursor:pointer;padding:7px 11px;margin:0;white-space:normal;line-height:1.35}
  #mvp-machine input{cursor:text;font-size:16px;width:100%;padding:9px 12px}
  #mvp-machine button:enabled:hover{border-color:#4674ca;background:#eef5ff}
  #mvp-machine :focus-visible{outline:2px solid #2469d5;outline-offset:-3px}
  #mvp-machine button:disabled{background:#eef2f9;color:#7584a1;cursor:default}
  #mvp-machine .mc-head{display:flex;align-items:center;gap:16px;padding:13px 18px;color:white;background:linear-gradient(#688dd0,#354f94)}
  #mvp-title{font-size:21px;white-space:nowrap}
  #mvp-machine .mc-head button{background:#18367055;color:white;border-color:#b9ceed99}
  #mvp-machine .mc-meter{flex:1;max-width:390px;margin-left:auto}
  #mvp-machine [data-count]{display:flex;justify-content:space-between;gap:6px;font-size:14px;font-variant-numeric:tabular-nums}
  #mvp-machine progress{display:block;margin-top:5px;width:100%;height:7px;border:none;appearance:none;background:#1f3977;border-radius:9px;overflow:hidden;accent-color:#ffda84}
  #mvp-machine progress::-webkit-progress-bar{background:#1f3977}
  #mvp-machine progress::-webkit-progress-value{background:#ffda84;border-radius:8px}
  #mvp-machine .skin-info,#mvp-machine .skin-result:not(:empty){border:1px solid #c4d6fa;border-radius:12px;background:#f1f6ff;padding:12px 15px;line-height:1.65}
  #mvp-machine .skin-unlocks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:8px}
  #mvp-machine .skin-unlocks .skin-tile{background:#fff4d8;border:1px solid #dda642;color:#774110;display:grid;justify-items:center;padding:8px;border-radius:10px}
  #mvp-machine .skin-unlocks img{height:60px;max-width:100%;object-fit:contain}
  #mvp-machine [data-page=skins] .skin-result[role=status]:not(:empty){max-height:none;overflow:visible;color:#28528e;background:#f1f6ff}
  #mvp-machine .skin-unlocks{margin-block:10px}
  #mvp-machine .skin-gallery summary{cursor:pointer;font-weight:bold;padding:8px;background:#eaf1ff;border-radius:8px}
  #mvp-machine .skin-info strong{color:#224f99;font-size:18px}
  #mvp-machine .skin-buttons{display:flex;gap:8px;margin:12px 0}
  #mvp-machine .skin-buttons button{flex:1;padding:8px 3px}
  #mvp-machine .skin-buttons input{flex:3}
  #mvp-machine .skin-buttons button[aria-pressed=true]{background:#365cb0;color:white}
  #mvp-machine [data-page=skins] details{margin:12px 0;color:#385782;line-height:1.7}
  #mvp-machine .skin-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:9px}
  #mvp-machine .skin-tile{background:white;padding:10px 5px;border:1px solid #c9d9ee;border-radius:10px;text-align:center;overflow-wrap:anywhere;display:grid;justify-items:center;gap:5px}
  #mvp-machine .skin-tile img{object-fit:contain;width:75px;height:60px;image-rendering:pixelated}
  #mvp-machine .skin-tile small{color:#516e93}
  #mvp-machine nav button{flex-shrink:0}
  #mvp-machine .snow-banner{background:#e4f5f3;border-radius:12px;padding:12px 16px;color:#185856}
  #mvp-machine .snow-banner strong{font-size:20px}
  #mvp-machine .snow-banner b{color:#963b2c}
  #mvp-machine .snow-options,#mvp-machine .snow-results{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(146px,100%),1fr));gap:8px;margin:12px 0}
  #mvp-machine .snow-options button{font-weight:600}
  #mvp-machine .snow-options button[aria-pressed=true]{background:#30599f;color:white}
  #mvp-machine .snow-options button[aria-pressed=true]:hover{background:#244982}
  #mvp-machine .snow-options button small{color:inherit;font-size:14px;font-weight:500}
  #mvp-machine [data-page=christmas] small{display:block;margin-top:4px}
  #mvp-machine .snow-results button{display:flex;align-items:center;text-align:left;gap:8px;overflow-wrap:anywhere}
  #mvp-machine .snow-results button:disabled{opacity:1;color:#526589;background:#f9fbff;cursor:default}
  #mvp-machine .snow-results img{width:40px;height:48px;object-fit:contain;flex:none}
  #mvp-machine [data-page=christmas] input[type=search]{position:sticky;top:0;z-index:1}
  #mvp-machine .snow-results .snow-order{display:grid;gap:10px;min-width:0}
  #mvp-machine .snow-quantity{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:8px}
  #mvp-machine .snow-quantity input{text-align:center;min-width:0}
  #mvp-machine .snow-order button{justify-content:center}
  #mvp-machine .snow-order > button:not(:disabled){background:#30599f;color:white;font-weight:600}
  #mvp-machine nav{display:flex;overflow-x:auto;gap:6px;padding:8px 14px;border-bottom:1px solid #ccd8ef;background:#e7eefb}
  #mvp-machine nav button{font-weight:700;border-color:transparent;background:transparent}
  #mvp-machine nav button[aria-pressed=true]:enabled,#mvp-machine [data-filters] button[aria-pressed=true]{background:#365cb0;color:white;border-color:#365cb0}
  #mvp-machine [data-page]{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:14px}
  #mvp-machine :is([data-page=draw],[data-page=pets]){display:grid;grid-template-columns:40% 1fr;gap:14px;overflow:hidden}
  #mvp-machine .mc-catalog,#mvp-machine .mc-prize{display:flex;flex-direction:column;min-height:0}
  #mvp-machine [data-filters]{display:flex;flex-wrap:wrap;gap:5px;margin:9px 0}
  #mvp-machine [data-filters] button{padding:5px 10px;font-size:14px}
  #mvp-machine [data-list],#mvp-machine [data-effects]{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#99b4e2 transparent;flex:1;min-height:0}
  #mvp-machine [data-list]{padding-right:4px}
  #mvp-machine .mc-search{display:flex;align-items:center;gap:8px;flex:none}
  #mvp-machine .mc-search input{flex:1}
  #mvp-machine .mc-found{font-size:13px;color:#365382;font-variant-numeric:tabular-nums;white-space:nowrap}
  #mvp-machine .mc-result{display:block;overflow-wrap:anywhere}
  #mvp-machine .mc-result b{display:block;font-size:15px}
  #mvp-machine .mc-dock [role=status]:has(.mc-win){background:linear-gradient(105deg,#ffedb8,#fffbec);border-color:#d49a24;color:#734008}
  #mvp-machine .mc-dock [role=status]:has(.mc-error){background:#ffeded;color:#982c2c;border-color:#d18989}
  #mvp-machine .mc-row{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:10px 12px;background:white;border:1px solid #d0dcf1;border-radius:11px;margin-bottom:7px;overflow-wrap:anywhere}
  #mvp-machine .mc-row[aria-pressed=true]{background:#e6f0ff;box-shadow:inset 0 0 0 1px #4072d4;border-color:#4072d4;color:#163d88}
  #mvp-machine .mc-copy{flex:1}
  #mvp-machine small{display:block;color:#50678f;font-size:13px;line-height:1.5;margin-top:3px}
  #mvp-machine .mc-icon{display:grid;place-items:center;flex:none;width:44px;height:44px;background:linear-gradient(140deg,#fff,#e6edfc);border:1px solid #c3d1ed;border-radius:10px}
  #mvp-machine .mc-icon img{width:32px;height:32px;margin:0!important}
  #mvp-machine .mc-stats{padding:9px;margin:6px 0 12px;border:1px solid #d4af61;border-radius:10px;background:#fffaed}
  #mvp-machine .mc-stats div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin-top:5px}
  #mvp-machine .mc-stats button{min-width:0;padding:6px 0;font-size:14px}
  #mvp-machine .mc-stats button[aria-pressed=true]{background:#2456ae;color:white}
  #mvp-machine .mc-tag{flex:none;font-weight:700;font-size:13px;color:#2556ab}
  #mvp-machine .mc-prize{background:white;border:1px solid #cedcf1;border-radius:14px;overflow:hidden}
  #mvp-machine [data-detail]{display:flex;align-items:center;gap:12px;padding:16px;background:linear-gradient(120deg,#eef4ff,#fcfdff);border-bottom:1px solid #d7e2f5}
  #mvp-machine [data-detail] strong{font-size:19px;color:#163f86}
  #mvp-machine [data-detail] .mc-icon{width:60px;height:60px}
  #mvp-machine [data-detail] img{width:45px;height:60px;object-fit:contain;image-rendering:auto!important}
  #mvp-machine [data-effects]{padding:12px 16px;line-height:1.65;user-select:text}
  #mvp-machine [data-effects] ul{padding-left:1.35em;margin:5px 0}
  #mvp-machine [data-effects] li{margin-bottom:8px;overflow-wrap:anywhere;white-space:normal}
  #mvp-machine [data-effects] .mc-condition{font-weight:700;color:#245997;margin-right:.6em;display:inline-block}
  #mvp-machine [data-effects] .mc-grade{color:#784915;background:#fff2da;padding:1px 7px;border-radius:5px}
  #mvp-machine [data-effects] .mc-set{border-top:1px solid #d7e2f5;padding-top:9px}
  #mvp-machine li::marker{color:#5d86d7}
  #mvp-machine .mc-empty{display:grid;place-content:center;text-align:center;gap:8px;padding:24px;color:#536993}
  #mvp-machine [data-effects] .mc-empty{min-height:100%}
  #mvp-machine .mc-empty strong{font-size:18px;color:#2b4e90}
  #mvp-machine .mc-dock{border-top:1px solid #d6e0f4;padding:12px 16px;background:#f7faff}
  #mvp-machine [data-picked]{font-weight:bold;color:#234d9e;overflow-wrap:anywhere}
  #mvp-machine [data-actions]{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-top:9px}
  #mvp-machine [data-actions] button{padding:10px 0;font-weight:700}
  #mvp-machine [data-actions] button:enabled{background:linear-gradient(#547bcf,#3457a5);border-color:#3155a5;color:white}
  #mvp-machine [data-actions] button:enabled:hover{background:#284a91}
  #mvp-machine [role=status]:not(:empty){color:#764208;background:#fff4d9;border:1px solid #f4d896;border-radius:8px;margin-top:8px;padding:6px 10px;max-height:12dvh;overflow:auto}
  #mvp-machine [data-back]{display:none}
  #mvp-machine [data-bag],#mvp-machine [data-material],#mvp-machine [data-balls]{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(350px,100%),1fr));column-gap:12px;margin:12px 0}
  #mvp-machine .mc-info{max-width:800px;margin:0 auto}
  #mvp-machine .mc-info>strong{font-size:17px;color:#204584}
  @media(max-width:720px){
    #mvp-machine{height:96dvh;width:97vw;font-size:14px}
    #mvp-machine .mc-head{padding:9px 12px;gap:5px;flex-wrap:wrap}
    #mvp-machine .mc-meter{order:3;flex-basis:100%;max-width:none}
    #mvp-machine .mc-head button{margin-left:auto;padding:5px 12px}
    #mvp-machine nav{padding:6px;gap:2px}
    #mvp-machine nav button{flex:1 0 auto;padding:7px 4px;white-space:nowrap;font-size:13px;min-height:36px}
    #mvp-machine nav{scrollbar-width:thin;overscroll-behavior-x:contain}
    #mvp-machine :is([data-page=draw],[data-page=pets]){grid-template-columns:1fr;padding:8px}
    #mvp-machine [data-back]{display:block;align-self:flex-start;margin:6px;padding:6px 10px}
    #mvp-machine:not(.mc-view) .mc-prize,#mvp-machine.mc-view .mc-catalog{display:none}
    #mvp-machine [data-detail],#mvp-machine [data-effects],#mvp-machine .mc-dock{padding:10px 12px}
    #mvp-machine [data-detail] strong{font-size:17px}
    #mvp-machine [data-list]{padding-right:0}
  }
  @media(max-height:510px){
    #mvp-machine{height:98dvh;width:98vw}
    #mvp-machine .mc-head,#mvp-machine nav{padding:3px 9px}
    #mvp-machine .mc-meter{order:0;flex:1}
    #mvp-machine :is([data-page=draw],[data-page=pets]){padding:5px;gap:5px}
    #mvp-machine .mc-prize,#mvp-machine .mc-catalog{display:block;overflow:auto}
    #mvp-machine [data-effects]{overflow:visible}
    #mvp-machine [data-list]{overflow:visible}
    #mvp-machine [data-detail]{padding:6px 10px}
  }
  </style>
  <div class="mc-head"><strong id="mvp-title">MVP 轉蛋機</strong>
    <div class="mc-meter"><div data-count></div><progress aria-label="保底進度" max="150"></progress></div>
    <button data-close>關閉</button>
  </div>
  <nav aria-label="轉蛋機功能"><button data-tab="draw">自選頭獎</button><button data-tab="christmas" hidden>聖誕節</button><button data-tab="pets">寵物</button><button data-tab="skins">寵物外觀</button><button data-tab="bag">補給袋</button><button data-tab="other">材料與兌換</button></nav>
  <div data-page="draw">
    <div class="mc-catalog">
      <div class="mc-search"><input type="search" aria-label="搜尋頭獎" placeholder="名稱、編號或效果" autocomplete="off" enterkeyhint="search"><span class="mc-found" aria-live="polite"></span></div>
      <div data-filters></div><div data-list></div>
    </div>
    <div class="mc-prize">
      <button data-back>‹ 返回頭獎清單</button>
      <div data-detail></div><div data-effects tabindex="0"></div>
      <div class="mc-dock"><div data-picked></div>
        <small>每抽 1 顆 · 頭獎 ${capsuleOdds("頭獎")} · 第 150 抽必得，換獎保留進度，抽中頭獎後重置</small>
        <div data-actions></div><div role="status"></div>
      </div>
    </div>
  </div>
  <div data-page="pets" hidden></div>
  <div data-page="christmas" hidden></div><div data-page="skins" hidden></div>
  <div data-page="bag" hidden><div class="mc-info"><strong>遠征補給袋</strong>
    <small>點選備用，再點一下取消。單人遠征每場各消耗 1 件，直到取消或用完。掉寶道具二選一，離線每場另扣經驗書和掉寶糖。</small><div data-error role="alert"></div><div data-bag></div></div></div>
  <div data-page="other" hidden><div class="mc-info"><strong>改造與精煉材料</strong>
    <small>忽克連的「LT 改造」每件消耗 1 顆碎片。副獎沒有保底，抽到副獎碎片不會重置頭獎進度。</small>
    <div data-material></div><strong>號碼球兌換</strong><div data-balls></div></div></div>`;
  const el=q=>panel.querySelector(q),status=el('[role=status]'),list=el("[data-list]"),search=el("input");
  const fragment={id:1001256,name:capsuleMaterials[1001256],slot:"材料"};
  const choices=[...capsuleTargets,fragment];
  const category=item=>item.subtype?"武器":item.slot.startsWith("飾品")?"飾品":item.slot;
  const description=item=>item===fragment?"頭獎 1 顆，另有 0.5% 副獎 1 顆。副獎不重置保底。可用於忽克連的 LT 改造。":[capsuleNotes[item.id],...(item.grades??[]).map((line,i)=>"「"+"DCBA"[i]+"階」"+line)].join("。");
  const meta=item=>item===fragment?"LT 改造材料 · 1 顆":item.slot+" · Lv."+(item.level??1)+" · "+(item.sockets?item.sockets+" 孔":"無孔");
  let picked=choices.find(i=>i.id===Number(Pt().capsuleState?.target)),filter="全部";
  function node(tag,text,cls){
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(text)n.textContent=text;
    return n;
  }
  function icon(id){
    const tile=node("span","","mc-icon");
    tile.append(capsuleIcon(id));return tile;
  }
  function row(tag,image,name,detail,tagText){
    const r=node(tag,"","mc-row"),copy=node("span","","mc-copy");
    copy.append(node("strong",name),node("small",detail));
    r.append(image,copy,node("span",tagText,"mc-tag"));
    return r;
  }
  function christmasShop(){
    const page=el('[data-page=christmas]'),skins=survivorSkinPool(),cards=christmasCards();
    const titles={skin:"寵物外觀",prize:"MVP 轉蛋頭獎",card:"野外／副本王卡",drop:"掉寶糖",gum:"超黏掉寶糖"};
    page.innerHTML='<div class="snow-banner"><strong></strong><div>'+(christmasActive()?'一般、高難、副本通關每場 1 片，含離線。塔與世界王除外。':'掉落已結束，剩餘雪花仍可兌換。')+'</div><b>'+christmasDeadline+'</b></div><div class="snow-options"></div><p aria-live="polite"></p><input type="search" aria-label="搜尋聖誕獎勵" placeholder="搜尋名稱或編號"><div class="snow-results"></div>';
    const tools=page.querySelector(".snow-options"),items=page.lastElementChild,input=page.querySelector("input"),msg=page.querySelector("p");
    let kind="skin",limit=36;
    function render(){
      const state=Pt().capsuleState??{},event=state.christmas26??{},count=event.count??0;
      page.querySelector("strong").textContent="❄ 聖誕雪花 × "+count;
      tools.replaceChildren();
      for(const [k,title] of Object.entries(titles)){
        const b=node("button",title);
        b.append(node("small",christmasCosts[k]+" 片 · "+(event[k]?"已兌換":k==="drop"||k==="gum"?"不限次數":"帳號限一次")));
        b.setAttribute("aria-pressed",String(kind===k));
        b.onclick=()=>{kind=k;limit=36;input.value="";msg.textContent="";render()};
        tools.append(b);
      }
      const candy=kind==="drop"||kind==="gum";
      input.hidden=candy;
      const rows=kind==="skin"?skins.all.map(s=>[s.sprite,d(s.name),s.mvp?"MVP":"普通"]):
        kind==="card"?[...cards].map(id=>[id,Tc(jt(id)),"王卡"]):
        kind==="prize"?choices.map(x=>[x.id,x.name,category(x)]):[[kind,capsuleSupplies[kind],"補給袋"]];
      const term=input.value.trim().toLowerCase();
      items.replaceChildren();
      for(const [id,name,group] of rows){
        if(!input.hidden&&!(name+" "+group+" "+id).toLowerCase().includes(term))continue;
        if(items.childElementCount>=limit){
          const more=node("button","顯示更多");
          more.onclick=()=>{limit+=36;render()};
          items.append(more);
          break;
        }
        const owned=kind==="skin"&&state.petSkins?.[id];
        const b=node("button"),copy=node("span",name);
        if(!input.hidden){
          const img=node("img");img.alt="";img.loading="lazy";
          img.src=kind==="skin"?Tt(id):kind==="card"?Ca(id):capsuleIcon(id).src;
          b.append(img);
        }
        copy.append(node("small",group+" · "+(owned?"已取得":event[kind]?"已兌換":count<christmasCosts[kind]?"尚缺 "+(christmasCosts[kind]-count)+" 片":"點選兌換")));
        b.append(copy);
        b.disabled=!!(owned||event[kind]||count<christmasCosts[kind]||!christmasShopOpen());
        let quantity=1;
        if(candy){
          const unit=christmasCosts[kind],max=Math.floor(count/unit);
          const order=node("div","","snow-order"),controls=node("div","","snow-quantity");
          const amount=node("input"),all=node("button","最大"),summary=node("span");
          amount.type="number";amount.inputMode="numeric";amount.min="1";amount.max=String(max);
          amount.value=max?"1":"";amount.disabled=all.disabled=max<1;
          amount.setAttribute("aria-label",name+"兌換數量");
          const update=()=>{
            quantity=amount.valueAsNumber;
            const valid=Number.isSafeInteger(quantity)&&quantity>0&&quantity<=max;
            summary.textContent=!max?"尚缺 "+(unit-count)+" 片聖誕雪花":valid?
              "使用 "+unit*quantity+" 片雪花，剩餘 "+(count-unit*quantity)+" 片":"請輸入 1 至 "+max+" 的整數";
            b.textContent="兌換"+name+(valid?" × "+quantity:"");
            b.disabled=!valid||!christmasShopOpen();
          };
          amount.oninput=update;
          all.onclick=()=>{amount.value=String(max);update()};
          controls.append(node("span","數量"),amount,all);
          order.append(controls,summary,b);
          items.append(order);
          update();
        }else items.append(b);
        b.onclick=()=>{
          if(!b.isConnected||b.disabled)return;
          if(!window.confirm("使用 "+christmasCosts[kind]*quantity+" 片聖誕雪花兌換「"+name+"」"+(candy?" × "+quantity+"？":"？本帳號此類限一次。")))return;
          b.disabled=true;
          try{
            const next=christmasRedeem(Pt(),kind,id,{skins,cards,quantity,create:item=>Lh(item.id,item.sockets)});
            capsuleSave(next);refresh();msg.textContent="已兌換 "+name+" × "+quantity;
          }catch(e){msg.textContent=e.message}
          render();page.scrollTop=0;
        };
      }
      if(!items.childElementCount)items.textContent="找不到符合的獎勵";
    }
    input.oninput=()=>{limit=36;render()};render();
  }
  function tab(key){
    if(key==="christmas")christmasShop();
    panel.classList.toggle("pet-mode",key==="pets");
    panel.classList.toggle("skin-mode",key==="skins");
    if(key==="skins")survivorSkinMachine(panel,refresh,node);
    else if(key==="pets")petMachine(panel,refresh,node,row);
    else{
      panel.classList.toggle("mc-view",!!picked);
      updateCounts(Pt());
    }
    for(const b of panel.querySelectorAll("[data-tab]"))b.setAttribute("aria-pressed",String(key===b.dataset.tab));
    for(const page of panel.querySelectorAll("[data-page]"))page.hidden=key!==page.dataset.page;
    if(panel.open)el('nav [aria-pressed=true]')?.scrollIntoView({block:"nearest",inline:"nearest"});
  }
  for(const b of panel.querySelectorAll("[data-tab]"))b.onclick=()=>tab(b.dataset.tab);
  const filters=el("[data-filters]");
  for(const slot of ["全部","武器","頭上","頭中","頭下","鎧甲","盾牌","披肩","靴子","飾品","材料"]){
    const b=node("button",slot);
    b.onclick=()=>{filter=slot;showList()};
    filters.append(b);
  }
  const options=choices.map(item=>{
    const b=row("button",icon(item.id),item.name,meta(item),"");
    b.dataset.prize=String(item.id);
    b.onclick=()=>{
      picked=item;status.textContent="";
      panel.classList.add("mc-view");
      showPrize();
      el(".mc-prize").scrollTop=0;
      if(el("[data-back]").offsetWidth)el("[data-back]").focus({preventScroll:true});
    };
    list.append(b);
    return {item,b,keywords:[item.id,item.name,item.slot,item.id===401174?"天籟頌者、樂之舞靈":item.upper==="shinkiro"?"流浪忍者、疾風忍者":item.upper?upperNames[item.upper]:item.jobs,description(item)].join(" ").normalize("NFKC").toLowerCase()};
  });
  const empty=node("div","","mc-empty"),reset=node("button","清除篩選");
  reset.onclick=()=>{filter="全部";search.value="";showList();search.focus()};
  empty.append(node("strong","找不到符合的頭獎"),reset);
  list.append(empty);
  function showList(){
    const term=search.value.normalize("NFKC").trim().toLowerCase();
    for(const b of filters.children)b.setAttribute("aria-pressed",String(b.textContent===filter));
    let count=0;
    for(const {item,b,keywords} of options){
      b.hidden=(filter!=="全部"&&category(item)!==filter)||!keywords.includes(term);
      if(!b.hidden)count++;
    }
    empty.hidden=!!count;
    el(".mc-found").textContent=count+" 項";
    list.scrollTop=0;
  }
  search.oninput=showList;
  // Navigation changes the preview only. Draw buttons have no keyboard shortcut.
  search.onkeydown=e=>{
    if(e.isComposing||e.keyCode===229||e.repeat)return;
    if(e.key==="Escape"&&search.value){
      e.preventDefault();search.value="";showList();return;
    }
    if(e.key!=="ArrowDown"&&e.key!=="Enter")return;
    e.preventDefault();
    const rows=options.filter(o=>!o.b.hidden);
    if(e.key==="Enter"&&rows.length===1)rows[0].b.click();
    else rows[0]?.b.focus();
  };
  list.onkeydown=e=>{
    if(!e.target.matches("[data-prize]")||!["ArrowUp","ArrowDown","Home","End"].includes(e.key))return;
    e.preventDefault();
    const rows=options.filter(o=>!o.b.hidden),i=rows.findIndex(o=>o.b===e.target);
    const j=e.key==="Home"?0:e.key==="End"?rows.length-1:i+(e.key==="ArrowDown"?1:-1);
    if(j<0)search.focus();else rows[j]?.b.focus();
  };
  el("[data-back]").onclick=()=>{
    panel.classList.remove("mc-view");
    const selected=list.querySelector('[aria-pressed=true]');
    selected?.focus({preventScroll:true});
    selected?.scrollIntoView({block:"nearest"});
  };
  function showPrize(){
    for(const {item,b} of options){
      b.setAttribute("aria-pressed",String(item===picked));
      b.lastElementChild.textContent=item===picked?"✓ 已選":"›";
    }
    const head=el("[data-detail]"),body=el("[data-effects]");
    head.hidden=!picked;
    head.replaceChildren();body.replaceChildren();
    body.scrollTop=0;
    el("[data-picked]").textContent=picked?"已選頭獎 · "+picked.name:"尚未選擇頭獎";
    if(picked){
      const copy=node("div");
      copy.append(node("strong",picked.name),node("small",meta(picked)),node("small",picked.id===480968?"初學者系列":picked.id===401174?"天籟頌者、樂之舞靈":picked.upper==="shinkiro"?"流浪忍者、疾風忍者":picked.upper?upperNames[picked.upper]:["yorscalp","morocc","asprika","garnet"].includes(picked.series)?"全職業":picked.jobs));
      const preview=icon(picked.id);
      preview.querySelector("img").src="assets/capsule/"+picked.id+"_art.png";
      head.append(preview,copy);
      body.append(node("strong",picked===fragment?"碎片用途":"特殊裝備 · 能力與條件"));
      const ul=node("ul");
      for(const part of description(picked).split(/。|\n/))if(part.trim()){
        const text=part.trim(),li=node("li");
        const grade=text.match(/^「([DCBA]階)」(.+)$/),step=text.match(/^(基礎|精煉(?:每)? \+\d+) · (.+)$/);
        if(grade||step){
          const [,label,value]=grade||step;
          li.append(node("span",label,grade?"mc-condition mc-grade":"mc-condition"),document.createTextNode(value));
        }else{
          if(/^搭配|^雙 A 階/.test(text))li.className="mc-set";
          li.textContent=text;
        }
        ul.append(li);
      }
      body.append(ul);
      if(picked!==fragment)body.append(node("small","特殊裝備無稀有度，取得後自動上鎖，不會自動販售。"));
    }else{
      const hint=node("div","","mc-empty");
      hint.append(node("strong","選擇想要的頭獎"),node("span","從左側選擇裝備或能量碎片，查看完整效果。"));
      body.append(hint);
    }
    updateCounts(Pt());
  }
  const buttons=[1,10,50,150].map(n=>{
    const b=node("button",n+" 抽");
    b.onkeydown=e=>{if(e.repeat&&e.key==="Enter")e.preventDefault()};
    b.onclick=()=>perform(()=>{
      const {wallet,results}=capsuleDraw(Pt(),picked.id,n,item=>{
        const gear=Lh(item.id,item.sockets);
        return gear;
      },Math.random);
      capsuleSave(wallet);
      const totals={};
      for(const key of results)totals[key]=(totals[key]??0)+1;
      const result=node("div","","mc-result"),win=totals["頭獎"]||totals["保底"];
      if(win)result.classList.add("mc-win");
      const title=win?(totals["保底"]?"保底獲得":"抽中頭獎")+" · "+picked.name:n+" 抽結果";
      result.append(node("b",title));
      result.append(Object.entries(totals).map(([key,v])=>(capsuleSupplies[key]??capsuleMaterials[key]??capsuleBalls[key]?.[0]??key)+" × "+v).join("、"));
      return result;
    });
    el("[data-actions]").append(b);
    return [n,b];
  });
  function updateCounts(wallet){
    const petMode=panel.classList.contains("pet-mode"),state=wallet.capsuleState;
    const n=wallet.mvpCapsules??0,misses=(petMode?state?.pet:state)?.misses??0;
    const max=petMode?100:150,full=petMode&&!petAvailable(Ln().pets,state?.pet??{}).length;
    el("progress").max=max;
    const skins=panel.classList.contains("skin-mode");
    el("progress").hidden=full||skins;
    el("[data-count]").replaceChildren(node("b","持有 "+n+" 顆"),node("span",skins?"無保底":full?"一階已集滿":"距保底 "+(max-misses)+" 抽"));
    el("progress").value=misses;
    for(const [cost,b] of buttons)b.disabled=!picked||cost>n;
  }
  const effects={exp:"Base、Job 經驗 ×2",drop:"裝備、卡片 ×2",gum:"裝備、卡片 ×3",power:"全階級物傷、MATK +5%，HP 上限 −3%",life:"每 5 秒回復 5% HP，狂怒時無效"};
  function refresh(){
    const wallet=Pt(),state=wallet.capsuleState??{},qty=key=>state.bag?.[key]??0;
    updateCounts(wallet);
    const materials=el("[data-material]"),balls=el("[data-balls]"),bag=el("[data-bag]");
    materials.replaceChildren();balls.replaceChildren();bag.replaceChildren();
    for(const [id,label] of Object.entries(capsuleMaterials))
      materials.append(row("div",icon(id),label,capsuleOdds(id)+(id==="1001256"?" · LT 改造材料":id==="23926"?" · 影子裝備直升 +9":" · 影子裝備必定 +1，最高 +10"),"× "+qty(id)));
    for(const [key,[label]] of Object.entries(capsuleBalls)){
      const box=row("div",capsuleBall(key),label,capsuleOdds(key)+" · 每件消耗 1 顆","× "+qty(key));
      balls.append(box);
      const choices=document.createElement("div");
      for(const [id,item] of Object.entries(shadowBook)){
        if(item.ball!==key)continue;
        const button=document.createElement("button");
        button.className="tab-btn";button.textContent="兌換 "+item.name;
        button.disabled=!qty(key);button.title=item.description;
        button.onclick=()=>{if(window.confirm("使用"+label+" × 1 兌換"+item.name+"？\n"+item.description))perform(()=>{
          const next=Pt();shadowExchange(next,id);capsuleSave(next);return "已取得"+item.name+"，請到裝備背面穿戴";
        })};
        choices.append(button);
      }
      box.style.gridColumn="1/-1";choices.style.gridColumn="1/-1";balls.append(choices);
    }
    for(const [key,label] of Object.entries(capsuleSupplies)){
      const ready=!!state.ready?.[key];
      const b=row("button",icon(({exp:12411,drop:12210,gum:12412,power:12791,life:14534})[key]),label+" × "+qty(key),capsuleOdds(key)+" · "+effects[key],ready?"✓ 已備用":qty(key)?"備用":"未持有");
      b.disabled=!qty(key);
      b.setAttribute("aria-pressed",String(ready));
      b.onclick=()=>{
        try{el("[data-error]").textContent="";capsuleSave(capsuleToggle(Pt(),key));refresh();bag.children[Object.keys(capsuleSupplies).indexOf(key)].focus({preventScroll:true})}
        catch(error){el("[data-error]").textContent=error.message}
      };
      bag.append(b);
    }
  }
  function perform(fn){
    try{status.replaceChildren(fn())}catch(error){status.replaceChildren(node("div",error.message,"mc-result mc-error"))}
    status.scrollTop=0;
    if(window.innerHeight<=510)status.scrollIntoView({block:"nearest"});
    refresh();
  }
  el("[data-close]").onclick=()=>panel.close();
  panel.onclose=()=>panel.remove();
  panel.onkeydown=e=>e.stopPropagation();
  document.body.append(panel);
  el('[data-tab=christmas]').hidden=!christmasShopOpen();
  tab(initial==="christmas"&&christmasShopOpen()?"christmas":"draw");showList();showPrize();refresh();
  panel.classList.toggle("mc-view",!!picked);
  panel.showModal();
  list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:"nearest"});
}
function capsuleIcon(id){
  const img=document.createElement("img");
  img.alt="";img.width=24;img.height=24;img.style.cssText="vertical-align:middle;margin-right:5px;image-rendering:pixelated";
  img.src="assets/capsule/"+id+".png";
  return img;
}

// TW item descriptions and Landgris skill formulas. Keep proc-only spells
// outside the learnable tree. A negative database hit count splits one total.
export function capsuleArea(g,point,cells,scale=1){
  const d=32*(cells+.5)*scale;
  return g.enemiesInRadius(point.x,point.y,d*Math.SQRT2).filter(e=>
    !e.dead&&!e.removed&&e.hp>0&&Math.max(Math.abs(e.x-point.x),Math.abs(e.y-point.y))<d);
}
export function capsuleSpell(g,e,key,random=ge,inherit=false){
  const mod=inherit?shadowBasicMod(g):{dmg:0};
  const area=inherit?survivorAreaScale(g,{mod:()=>mod}):1;
  const level=upperLevel(g);
  const alive=t=>!g.player.dead&&g.state!=="over"&&t&&!t.dead&&!t.removed&&t.hp>0;
  const art={WL_HELLINFERNO:"str_wl_hellinferno_0",WL_CHAINLIGHTNING:"str_wl_chainlightning_1",SO_EARTHGRAVE:"str_new_earthgrave",SO_DIAMONDDUST:"str_new_diamonddust",WL_COMET:"str_wl_comet_0"};
  const hit=(t,element,ratio,n=1)=>{
    if(!alive(t))return;
    if(g.fxRoom?.()&&(t===e||key==="WL_CHAINLIGHTNING")){
      const fx=element==="dark"?"str_wl_hellinferno_1":art[key];
      coffeePlayImpact(g,t,re.strs.get(fx)?.data.ready?fx:survivorSkillFx[element]??"str_dkhit");
    }
    const extra=g.stats.ext.renewalLoadout?.skillWeapons?.skills?.[key]??0;
    const factor=ratio*(1+extra/100)*(1+mod.dmg);
    survivorDisplaySplitHit(g,n,()=>g.damageEnemy(t,Math.max(1,Math.round(g.stats.matk*factor)),{
      src:"ro_"+key.toLowerCase(),part:"裝備自動詠唱",survivorMagicSplit:n,survivorEquipmentProc:true,
      survivorCritical:false,element,...survivorMagicComponents(factor)
    }));
  };
  if(!alive(e))return;
  // TW calculator ratios at the six fixed cape ranks. Judex follows rAthena.
  const spl=g.stats.ext.renewalLoadout?.traitValues?.SPL??0;
  const wave=(center,radius,element,pct,parts=1)=>{
    for(const t of capsuleArea(g,center,radius,area))hit(t,element,pct*level/10000,parts);
  };
  switch(key){
    case "AB_JUDEX":wave(e,1,"holy",1000,3);break;
    case "LG_RAYOFGENESIS":wave(g.player,5,"holy",2450+3*g.stats.int,7);break;
    case "AG_CRIMSON_ARROW":
      hit(e,"fire",(2000+3*spl)*level/10000);
      wave(e,1,"fire",3750+5*spl,2);break;
    case "HN_HELLS_DRIVE":wave(e,4,"earth",11100+3*spl,3);break;
    case "HN_JACK_FROST_NOVA":case "EM_LIGHTNING_LAND":{
      const cold=key==="HN_JACK_FROST_NOVA",point={x:e.x,y:e.y};
      for(let n=0;n<10;n++)g.schedule(.3*n,()=>wave(point,4,cold?"water":"wind",cold?5700+4*spl:6200+5*spl,cold?2:1));
      break;
    }
    case "WL_HELLINFERNO":
      for(const t of capsuleArea(g,e,1,area)){
        hit(t,"fire",12*level/100);
        g.schedule(.3,()=>hit(t,"dark",18*level/100,3));
      }
      break;
    case "SO_DIAMONDDUST":
      for(const t of capsuleArea(g,e,3,area)){
        hit(t,"water",(1500+5*g.stats.int)*level/10000,5);
        if(alive(t)&&!survivorEnemyStatusImmune(t)&&random()<.20){
          const seconds=Math.max(.001,16-.1*(survivorOriginalMonster(t)?.Vit??0));
          t.survivorCrystalUntil=Math.max(t.survivorCrystalUntil??0,g.time+seconds);
        }
      }
      break;
    case "WL_COMET":
      for(const t of capsuleArea(g,e,6)){
        hit(t,"neutral",36*level/100,10);
        if(alive(t))t.capsuleMagicPoisonUntil=g.time+20;
      }
      break;
    case "SO_EARTHGRAVE":
      // TW calculator, Lv.3. One earth attack displayed as three parts.
      for(const t of capsuleArea(g,e,3,area))hit(t,"earth",(1500+5*g.stats.int)*level/10000,3);
      break;
    case "WL_CHAINLIGHTNING":{
      const bounce=(target,i)=>{
        if(!alive(target))return;
        hit(target,"wind",8*level/100+8-i);
        if(i===6)return;
        const others=capsuleArea(g,target,3,area).filter(t=>t!==target);
        const next=others.length?others[Math.floor(random()*others.length)]:i<3?target:null;
        if(next)g.schedule(.65,()=>bounce(next,i+1));
      };
      bounce(e,0);
      break;
    }
  }
}
export function capsuleReaction(g,enemy,random){
  const ctx=g.stats.ext.renewalLoadout,fx=ctx?.capsuleProcs;
  if(!fx)return;
  const later=fn=>g.schedule(.01,()=>{
    if(g.player.dead||g.state==="over"||enemy.dead||enemy.removed||enemy.hp<=0)return;
    fn();
  });
  if(fx.darkLord&&random()<.03)later(()=>capsuleSpell(g,enemy,"WL_COMET",random));
  if(fx.turtleMud&&random()<.15&&!survivorEnemyStatusImmune(enemy)){
    const until=g.time+20;
    enemy.survivorQuagmire={rank:3,agi:30,dex:30,until};
    g.applyStatus(enemy,{slow:20,src:"ro_wz_quagmire"});
  }
  if(!fx.flask)return;
  for(const [id,rate] of [["ro_cr_aciddemonstration",.4],["ro_gn_spore_explosion",.3]]){
    if(random()>=rate)continue;
    const s=survivorRenewal[id],r=Math.min(s.rank,Math.max(1,ctx.upperRanks?.[id]??0));
    const w={id,element:"neutral",survivorEquipmentProcRank:r,reach:()=>s.range*32,
      mod:()=>({dmg:0,reach:0,hit:{survivorEquipmentProc:true}})};
    later(()=>{
      if(s.key==="GN_SPORE_EXPLOSION"){
        const cells=survivorRenewalValue(s.area,r);
        upperStrike(g,w,s,r,capsuleArea(g,enemy,cells),enemy,0,enemy);
      }else survivorRenewalAttack(g,w,s,{e:enemy});
    });
  }
}
export function capsuleWindActive(g){
  const field=g.capsuleWind;
  return !!(field&&g.time<field.end&&Math.max(Math.abs(g.player.x-field.x),Math.abs(g.player.y-field.y))<112);
}
// SC_MAGIC_POISON, independent of elemental affinity. Refresh, never stack.
export function capsuleMagicPoison(g,e,h){
  if(h.survivorIgnoreElement)return 1;
  const element=h.element?.toLowerCase?.();
  const weak=element==="fire"&&e.climaxFireUntil>g.time||element==="earth"&&e.climaxEarthUntil>g.time;
  return 1+(e.capsuleMagicPoisonUntil>g.time?.5:0)+(weak?1:0);
}
export function capsuleWindBonus(g,element){
  return element==="Wind"&&capsuleWindActive(g)?17:0;
}
export function capsuleWindTick(g){
  if(!g.capsuleWind)return;
  const active=capsuleWindActive(g);
  if(g.time>=g.capsuleWind.end)delete g.capsuleWind;
  if(active!==g.capsuleWindInside){
    g.capsuleWindInside=active;
    g.recomputeStats();
  }
}

// Renewal UNT_GOSPEL, original 33-cell cross. No self or party rolls in solo.
export function capsuleGospel(g,id,rank,random=ge){
  const point={x:g.player.x,y:g.player.y};
  const state=g.capsuleGospel={};
  survivorSetRenewalBuff(g,id,60,()=>{});
  const pulse=i=>{
    if(g.capsuleGospel!==state||g.player.dead||g.state==="over"||!(g.survivorRenewalBuffs?.get(id)?.until>g.time))return;
    if(i&&g.hp<=30){
      g.survivorRenewalBuffs.delete(id);
      g.recomputeStats();return;
    }
    if(i)g.hp-=30;
    if(g.fxRoom?.())coffeePlayImpact(g,g.player,"str_angelus");
    for(const e of capsuleArea(g,point,3)){
      if(Math.min(Math.abs(e.x-point.x),Math.abs(e.y-point.y))>=48||random()>=(50+5*rank)/100)continue;
      const pick=Math.floor(random()*10);
      if(pick<2){
        const m=survivorOriginalMonster(e),d=m&&survivorEffectiveMonsterStats(g,e,m);
        const raw=pick?1500+Math.floor(random()*4000):3000+Math.floor(random()*5000);
        const amount=pick||!d?raw:Math.max(0,raw-d.hardDef-d.softDef);
        g.damageEnemy(e,amount,{src:id,part:"聖音",final:true,survivorEquipmentProc:true});
      }else if(!survivorEnemyStatusImmune(e)){
        if(pick===2||pick===3){
          const status=survivorMonsterStatus(g,e,pick===2?"curse":"blind",1,1800);
          if(random()<status.chance){
            if(pick===2)e.survivorCurseUntil=g.time+status.duration;
            else g.applyStatus(e,{blind:status.duration,src:id});
          }
        }else if(pick===4)survivorEnvenomPoison(g,e,1,random,{chance:1,duration:1800,source:id});
        else if(pick===5){
          e.survivorProvoke={until:Infinity,defensePct:55,attack:.32};
        }else e[["gospelDef","gospelAtk","gospelFlee","gospelSlow"][pick-6]]=g.time+20;
      }
    }
    if(i<5)g.schedule(10,()=>pulse(i+1));
  };
  pulse(0);
  return true;
}
