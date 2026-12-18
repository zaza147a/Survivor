import {baseGear} from "./survivor-tw-gacha.mjs";
// MVP capsule rewards are account-wide. Roll a complete batch before committing it.
export const capsuleSupplies = Object.freeze({
  exp:"提要經驗值倍增書", drop:"掉寶率倍增糖", gum:"超黏掉寶率倍增糖", power:"戰鬥藥", life:"小型生命水"
});

export const capsuleBalls=Object.freeze({
  clear:["清澈","01","#009cad","#9ffff6"],
  dawn:["黎明","02","#e86d2e","#ffe18c"],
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
export function capsuleDraw(wallet, target, count, create, random=Math.random) {
  const item = baseGear.find(row=>row.id===target);
  if (!item || ![1,10,50,150].includes(count) ||
      !Number.isSafeInteger(wallet.mvpCapsules) || wallet.mvpCapsules<count)
    throw Error("請選擇頭獎並確認轉蛋數量");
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
      const prize=create(item);
      if(!prize || prize.itemId!==item.id || prize.cards.length!==item.sockets)
        throw Error("裝備資料不完整");
      inventory.push({...prize,safe:true});
      results.push(pity?"保底":"頭獎");
      misses=0;
    }else{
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

export function capsuleSlotAllowed(def,slot){
  if(def.id===491101)return slot==="acc2";
  if(def.id===490097)return slot==="acc1";
  return true;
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
export function capsuleLifeTick(game){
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
  for(const {inst:{itemId:id,refine:r=0,cards=[]}} of equipped){
    const x=floor(r/2),y=floor(r/3),z=floor(r/4);
    const at=(threshold,value)=>r>=threshold?value:0;
    const delay=n=>add(extra,"delay",n),hp=n=>add(extra,"hpRate",n),fixed=n=>add(extra,"fixed",n);
    const speed=n=>add(flat,"aspdRate",n),crit=n=>add(rates,"criticalDamage",n);
    switch(id){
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
        if(id===480601&&r>=9)merge(extra.skills??={},{AG_DEADLY_PROJECTION:20,AG_VENOM_SWAMP:20});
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
      case 470291:
        atk(10*x);merge(traits,{POW:2*y,SPL:2*y,CON:2*y});both(at(7,12));delay(at(9,8));fixed(at(11,700));
        group("damageRace",at(13,12));group("magicDamageRace",at(13,12));break;
      case 470290:hp(x);group("damageSize",4*y);group("magicDamageSize",4*y);pct(at(7,5));delay(at(9,5));fixed(at(12,500));break;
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
          if(i>=100){extra.fixedRate=30;if(i>=120)fixed(500)}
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
  const cardIds=new Set(equipped.flatMap(({inst})=>inst.cards??[]));
  const card=(...ids)=>ids.some(id=>cardIds.has(id));
  const pen=extra.pen={};
  const ignore=(rate,race="all")=>{
    for(const type of ["defRace","mdefRace"])add(pen[type]??={},race,rate);
  };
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
    group("damageClass",20);group("resistRace",50,"undead");group("resistElement",-30,"ghost");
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
  if(has(480601)&&card(300294,300382))group("magicDamageRace",card(300382)?30:15);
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
  if(ref(470129)>=12)merge(extra.skills??={},{WL_SOULEXPANSION:20,AG_SOUL_VC_STRIKE:20});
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
    add(extra,"fixed",200);add(special,"smatk",20);add(extra.skills??={},"WL_COMET",7*floor(ref(400401)/2));
  }
  if(has(400710)&&card(4330)){merge(traits,{POW:5,CON:5});phys(8*floor(ref(400710)/3))}
  if(has(490704)){
    if(card(4577,27125,27262,27161,300294)){add(traits,"SPL",5);group("magicDamageClass",15)}
    if(card(4576,27362,27381,300145,300382)){
      add(traits,"SPL",10);group("magicDamageClass",30);group("resistElement",30);add(pen.mdefClass??={},"all",30);
      if(character.capsuleGarment2)group("magicDamageElement",20);
    }
  }
  if(has(491101)){
    if(card(300220,300223,300447,300449,300366,300368,300467,300468)){
      merge(traits,{POW:5,CON:5,CRT:5});group("damageClass",15);
    }
    if(card(300473,300474)){
      merge(traits,{POW:8,CON:8,CRT:8});group("damageClass",30);add(flat,"critical",floor(l/20)*10);
      add(pen.defClass??={},"all",30);
      if(character.capsuleGarment2)group("damageElement",20);
    }
  }
  if(has(470187)&&has(480149)){
    group("damageClass",12,"boss");
    add(extra.skills??={},"SR_LIONSHOWL",20*floor(ref(480149)/2));
    add(extra.cooldowns??={},"SR_LIONSHOWL",ref(480149)>=12?-8000:-3000);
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
      add(extra.skills??={},"AG_SOUL_VC_STRIKE",15);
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
  let perfectHit=has(450537)?5:0;
  if(has(480149))perfectHit+=(ref(480149)>=7?8:0)+(ref(480149)>=11?15:0);
  if(has(480153)){
    perfectHit+=3;
    if(royal||["genetic","biolo"].includes(character.upperJob))perfectHit+=25+4*floor(ref(480153)/4);
  }
  if(has(400710))perfectHit+=(ref(400710)>=11?15:0)+(card(4330)?40:0);
  if(has(491101)&&card(300473,300474))perfectHit+=15;
  if(perfectHit)extra.perfectHit=Math.min(100,perfectHit);
  const ifrit=has(480149)&&card(4430);
  if(ifrit)add(extra.cooldowns??={},"MO_EXPLOSIONSPIRITS",20000);
  if(has(460114))add(extra.cooldowns??={},"AL_DECAGI",15000);
  const frontier=has(510192)&&has(400980);
  if(frontier)merge(extra.skills??={},{ABC_ABYSS_FLAME:35,ABC_ABYSS_SQUARE:35});
  const ranks=character.capsuleRanks??{};
  const procs={
    charm:has(420323)?Math.max(2,ranks.ro_abc_from_the_abyss??0):0,
    frontierDagger:ref(510192)>=12&&ranks.ro_abc_from_the_abyss>=5,
    slayerBonus:frontier&&grade(510192)===4&&grade(400980)===4&&ref(510192)+ref(400980)>=24&&ranks.ro_abc_abyss_flame>=5?3*ref(510192):0,
    flask:has(460030)&&has(470120)&&ref(460030)+ref(470120)>=23&&["genetic","biolo"].includes(character.upperJob),
    wind:ref(480242)>=12&&card(4568),
    shadow:character.capsuleShadow===10&&ref(480175)>=9?ref(480175):0,
    ifrit,slowShield:has(460114),star:has(32243),darkLord:has(470095)&&card(4168),hawkeye:ref(470098)>=11,beast:ref(470187)>=13,bishop:ref(470129)>=13,tiger:has(470187)&&card(4123),
    revenge:has(480269)&&card(4457),mind:has(480270)&&card(4457)};
  if(Object.values(procs).some(Boolean))extra.procs=procs;
  return {flat,rates,stats,special,extra,affinity};
}

// TW Star Force Ring and Changeable Magic Cape use separate bAutoSpell rolls.
export function capsuleAutocasts(ctx,hit,basic,random){
  const rows=[];
  if(hit.survivorSecondary||hit.survivorEquipmentProc||hit.final||hit.survivorRightLanded===false)return rows;
  const normal=basic&&hit.src===basic&&!hit.part;
  if(hit.survivorAttackKind!=="weapon"&&!(normal&&!hit.survivorAttackKind))return rows;
  if(ctx.capsuleProcs?.star){
    for(const skill of ["MG_FIREBOLT","MG_COLDBOLT","MG_LIGHTNINGBOLT"]){
      if(random()<.03)rows.push({skill,level:3});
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
  return !!game.stats?.ext?.renewalLoadout?.capsuleProcs?.star&&game.capsuleUntil?.recognized>game.time;
}
// Values in seconds. Each new proc refreshes its own deadline.
export function capsuleOnHit(game,hit,damage,random){
  const fx=game.stats?.ext?.renewalLoadout?.capsuleProcs;
  if(!fx||damage<=0||hit.survivorSecondary||hit.survivorEquipmentProc||hit.final||hit.survivorRightLanded===false)return;
  const weapon=hit.survivorAttackKind==="weapon"||(!hit.survivorAttackKind&&hit.src===game.basicAttack&&!hit.part);
  const magic=hit.survivorAttackKind==="magic";
  let refresh=false;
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
  if(fx.star&&magic&&random()<.01){
    (game.capsuleUntil??={}).recognized=game.time+60;
  }
  for(const [key,ok,chance] of [["darkLord",magic,.05],["hawkeye",weapon,.03],["beast",weapon,.03],["bishop",magic,.03],["tiger",weapon,.03],["revenge",weapon,.02],["mind",magic,.02]]){
    if(!fx[key]||!ok||random()>=chance)continue;
    (game.capsuleUntil??={})[key]=game.time+10;
    refresh=true;
  }
  if(refresh)game.recomputeStats();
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
export function capsuleProcStats(game,stats,traitFn){
  const ctx=stats.ext?.renewalLoadout;
  if(ctx&&capsuleWindActive(game))stats.ext.cardFlee=(stats.ext.cardFlee??0)+9;
  if(!ctx||!game.capsuleUntil)return;
  const active=k=>game.capsuleUntil[k]>game.time&&ctx.capsuleProcs?.[k];
  const traits={...ctx.traits},rates={...ctx.damageRates},affinity={...ctx.affinityRates};
  const values={...ctx.traitValues};
  if(active("slowShield")){
    rates.meleeResistance=(rates.meleeResistance??0)+10;
    rates.rangedResistance=(rates.rangedResistance??0)+10;
  }
  if(active("darkLord")){stats.int+=30;rates.matkRate+=20}
  if(active("hawkeye"))stats.dex+=200;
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
  stats.ext.renewalLoadout={...ctx,traits,traitValues:values,damageRates:rates,capsuleAtk:(ctx.capsuleAtk??0)+(active("ifrit")?150:0),equipAtk:(ctx.equipAtk??0)+(active("ifrit")?150:0),
    affinityRates:affinity,rightAffinityRates:affinity,leftAffinityRates:ctx.dualWield?affinity:null};
}

// The wallet writer also updates the shared inventory index. Verify persistence
// before reporting success, since the legacy storage adapter swallows quota errors.
function capsuleSave(next){
  Yo(next);
  const actual=Pt();
  if(JSON.stringify(actual.capsuleState)!==JSON.stringify(next.capsuleState)||
    actual.mvpCapsules!==next.mvpCapsules||actual.inventory.length!==next.inventory.length)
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
 const lines=a.itemId===400980?["S.MATK +5","最大 HP +5%（SP 尚未開放）","無、火魔傷 +10%","全體型魔傷 +15%。雙 A 階且精煉合計 +24、深淵之焰 Lv.5 時，攜帶深淵殺手進場後，整場近距離普攻有 8% 自詠深淵之焰 Lv.5，匕首每 +1 增加深淵之焰與深淵墳場傷害 3%"]:["S.MATK +7、無與火魔傷 +10%","萬丈深淵傷害 +10%","無、火魔傷 +10%","每精煉 +2，S.MATK +3"];
 return '<li class="bon-capsule" style="white-space:normal">'+a.equipmentGrade+' 階 · '+lines.slice(0,n).join("。")+'</li>';
}
function survivorCapsuleDescription(id){
  return (capsuleNotes[id]??"").split(/。|(?=〔)/).filter(Boolean).map(line=>
    '<li class="bon-capsule" style="white-space:normal;overflow-wrap:anywhere;color:'+(line.startsWith("〔")?"#86613f":"#244785")+'">'+Tc(line)+'</li>').join("");
}
function capsuleTown(){
  const existing=document.getElementById("mvp-machine");
  if(existing?.open)return;
  existing?.remove();
  const panel=document.createElement("dialog");
  panel.id="mvp-machine";
  panel.style.cssText="width:min(500px,90vw);max-height:85dvh;overflow:auto;border:2px solid #94abdf;border-radius:18px;padding:20px;color:#263760;background:#f5f8ff;font:16px/1.6 system-ui";
  panel.innerHTML=`<style>
  #mvp-machine::backdrop{background:#10234c88}
  #mvp-machine button,#mvp-machine select{font:inherit;color:#243e79;background:white;border:1px solid #98afe3;border-radius:10px;padding:7px 12px;margin:3px 0;cursor:pointer}
  #mvp-machine button:disabled{opacity:.45;cursor:default}
  #mvp-machine button[aria-pressed=true]{color:white;background:#365cbb}
  #mvp-machine progress,#mvp-machine select{width:100%;accent-color:#426bd3}
  </style><button style="float:right" data-close>關閉</button>
  <strong style="font-size:22px">MVP 轉蛋機</strong>
  <div data-count></div><progress max="150"></progress>
  <label>自選頭獎 · 每抽 ${capsuleOdds("頭獎")}，第 150 抽必得
  <select></select></label><div data-detail></div>
  <small>每抽消耗 1 顆。換獎不清空保底，中獎即重置。特殊裝備不分稀有度，自動上鎖且不會自動販售。</small>
  <div data-actions style="display:flex;justify-content:space-between"></div>
  <div role="status" style="color:#7c4600;font-weight:bold"></div>
  <hr><strong>補給袋 · 點選備用，再點取消</strong>
  <div data-bag></div><small>勾選後每場單人遠征各消耗 1 件，直到取消或用完。掉寶道具二選一。離線每場另扣經驗書和掉寶糖。<hr>材料收藏 · 暫不開放使用，副獎無保底</small><div data-material></div><hr><strong>號碼球收藏</strong><div data-balls></div>`;
  const el=q=>panel.querySelector(q), select=el("select"), status=el('[role=status]');
  const grouped=new Map();
  select.add(new Option("請選擇頭獎",""));
  for(const item of baseGear){
    if(!grouped.has(item.slot)){
      const group=document.createElement("optgroup");
      group.label=item.slot;select.append(group);grouped.set(item.slot,group);
    }
    grouped.get(item.slot).append(new Option(item.name+" ["+item.sockets+"]",item.id));
  }
  const buttons=[1,10,50,150].map(n=>{
    const b=document.createElement("button");
    b.textContent=n+" 抽";
    b.onclick=()=>perform(()=>{
      const {wallet,results}=capsuleDraw(Pt(),Number(select.value),n,item=>Lh(item.id,item.sockets));
      capsuleSave(wallet);
      const totals={};
      for(const key of results)totals[key]=(totals[key]??0)+1;
      return Object.entries(totals).map(([key,v])=>(capsuleSupplies[key]??capsuleMaterials[key]??capsuleBalls[key]?.[0]??key+" "+select.selectedOptions[0].textContent)+" × "+v).join("、");
    });
    el("[data-actions]").append(b);
    return [n,b];
  });
  const effects={exp:"Base、Job 經驗 ×2",drop:"裝備、卡片 ×2",gum:"裝備、卡片 ×3",power:"全階級物傷、MATK +5%，HP 上限 −3%",life:"每 5 秒回復 5% HP，狂怒時無效"};
  function refresh(){
    const wallet=Pt(),state=wallet.capsuleState??{}, n=wallet.mvpCapsules??0;
    const item=baseGear.find(r=>r.id===Number(select.value));
    el("[data-count]").textContent="持有 "+n+" 顆 · 距保底 "+(150-(state.misses??0))+" 抽";
    el("progress").value=state.misses??0;
    el("[data-detail]").textContent=item?"特殊 · "+item.slot+" · Lv."+(item.level??1)+" · "+item.jobs+" · "+capsuleNotes[item.id]:"";
    for(const [cost,b] of buttons)b.disabled=!item||cost>n;
    if(item)el("[data-detail]").prepend(capsuleIcon(item.id));
    const materials=el("[data-material]");materials.replaceChildren();
    for(const [id,n] of Object.entries(capsuleMaterials)){
      const row=document.createElement("div");
      row.append(capsuleIcon(id),n+" × "+(state.bag?.[id]??0)+" · "+capsuleOdds(id)+(id==="1001256"?" · 改造材料，暫供收藏":" · 影子裝備精煉用，暫供收藏"));materials.append(row);
    }
    const balls=el("[data-balls]");balls.replaceChildren();
    for(const [key,[label]] of Object.entries(capsuleBalls)){
      const row=document.createElement("div");
      row.append(capsuleBall(key),label+" × "+(state.bag?.[key]??0)+" · "+capsuleOdds(key)+" · 收藏用，無戰鬥效果");
      balls.append(row);
    }
    const bag=el("[data-bag]");bag.replaceChildren();
    for(const [key,label] of Object.entries(capsuleSupplies)){
      const b=document.createElement("button"),qty=state.bag?.[key]??0;
      b.disabled=!qty;b.style.width="100%";
      b.setAttribute("aria-pressed",String(!!state.ready?.[key]));
      b.textContent=(state.ready?.[key]?"✓ ":"")+label+" × "+qty+" · "+capsuleOdds(key)+" · "+effects[key];
      b.prepend(capsuleIcon(({exp:12411,drop:12210,gum:12412,power:12791,life:14534})[key]));
      b.onclick=()=>perform(()=>{capsuleSave(capsuleToggle(Pt(),key));return ""});
      bag.append(b);
    }
  }
  function perform(fn){
    try{status.textContent=fn()}catch(error){status.textContent=error.message}
    refresh();
  }
  select.value=String(Pt().capsuleState?.target??"");
  select.onchange=()=>{status.textContent="";refresh()};
  el("[data-close]").onclick=()=>panel.close();
  panel.onclose=()=>panel.remove();
  panel.onkeydown=e=>e.stopPropagation();
  document.body.append(panel);refresh();panel.showModal();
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
  switch(key){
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
  return !h.survivorIgnoreElement&&e.capsuleMagicPoisonUntil>g.time?1.5:1;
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
          e.addMark("provoke",.55,Infinity,g.time);
          e.survivorProvoke={until:Infinity,attack:.32};
        }else e[["gospelDef","gospelAtk","gospelFlee","gospelSlow"][pick-6]]=g.time+20;
      }
    }
    if(i<5)g.schedule(10,()=>pulse(i+1));
  };
  pulse(0);
  return true;
}
