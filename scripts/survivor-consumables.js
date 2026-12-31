// Item IDs from the TW item descriptions. A zero level marks unavailable items.
const survivorRunes=[
 [12731,1,"突里薩茲","STR +30，近戰普攻有 30% 機率造成 2.5 倍傷害"],
 [12728,2,"伊札","HP 恢復量 ×1.5，受到近距離物理傷害減半"],
 [12732,3,"培爾多羅","附近有敵人時詠唱 2 秒，造成 7 × 7 格風暴衝擊，可暴擊，額外暴傷加成減半，間隔 1 秒"],
 [12733,4,"哈卡拉茲","進場消耗 20% HP，依 Job 與精熟增加 DEF、MDEF。未支援武器破壞與反制"],
 [12729,5,"艾伊瓦茲","依盧恩精熟增加 ATK 與攻速"],
 [12730,0,"烏魯茲","目前沒有 SP 消耗"],
 [12726,7,"萊德赫","詠唱 1 秒後強化下一次近戰普攻，30 秒冷卻。未支援武器損壞"],
 [12725,8,"那特席茲","免疫已支援的異常狀態，進場滿血，不重複回血"],
 [12727,9,"貝爾卡諾","2 至 4 面盾，各 1000 HP，擋下溢傷。用完且滿 60 秒再補充"],
 [22540,10,"力量根源","最大 HP、全體型物傷、暴傷及近遠物傷各 +30%，近戰普攻 15% 觸發風暴衝擊，可暴擊，額外暴傷加成減半。無 MSP"]
];
const survivorPoisons=[
 [12717,1,"麻痺","自身移速增加。敵方攻擊延遲 +10%，迴避 -10%，移速 -25%"],
 [12722,2,"熱病","自身暴傷與普通攻擊 +15%。敵人黑暗，每 3 秒損失 100 HP。幻覺與中斷詠唱未實裝"],
 [12720,3,"汙染","自身每秒恢復 1% 最大 HP。敵方接受治療量 -20%"],
 [12718,4,"吸血","自身免疫黑暗與暈眩。敵方每秒依最大 HP、VIT 及新毒研究等級扣血"],
 [12724,6,"衰弱","未支援反射減免。敵方最大 HP -15%，持續 15 秒"],
 [12723,7,"狂笑","自身共通延遲 -10%。敵方每 4 秒損失 3% HP，未支援隨機施法"],
 [12721,8,"麻醉","每 3 秒受到 1 點傷害，未支援扣 SP 與斷詠"],
 [12719,9,"失憶","自身免疫沉默與詛咒。敵方無法使用技能，未支援 SP 恢復限制"]
];
// db/re/item_db_usable.yml (645,656,657), Landgris official potion rates.
function survivorSpeedPotions(c){
 const rows=[[645,"集中藥水",10,1,true],
 // Survivor allows both fourth-job performers despite the base bard/dancer restriction.
 [656,"覺醒藥水",15,40,c.upperJob==="trouvere"||c.upperJob==="troubadour"||"alchemist archer assassin blacksmith crusader gunslinger hunter knight mage merchant monk ninja rogue sage soul_linker star_gladiator super_novice swordsman taekwon thief wizard".split(" ").includes(c.job)],
 [657,"波瑟克藥水",20,85,"alchemist blacksmith crusader gunslinger knight mage merchant rogue soul_linker star_gladiator swordsman taekwon wizard".split(" ").includes(c.job)]];
 return rows.map(([id,name,rate,min,job])=>({id,name,rate,min,job,allowed:job&&c.level>=min}));
}
function survivorSpeedPotion(c){
 if(!c?.id||typeof survivorExpeditionSettings!=="function")return;
 const id=survivorExpeditionSettings(c.id).potions?.[c.job];
 return id&&survivorSpeedPotions(c).find(p=>p.id===id&&p.allowed);
}
// Landgris ROCalculator data/consumables.json: StatusG (12202–7 or
// 14616–21) plus independent Status20G (12429–34). Use default stick rolls.
const survivorMeals=[
 {name:"普通料理",value:10,cost:0},
 {name:"棒棒條",value:15,cost:2000000,sticks:true},
 {name:"普通料理＋20 料理",value:30,cost:5000000},
 {name:"棒棒條＋20 料理",value:35,cost:8000000,sticks:true}
];
function survivorMealSelector(c,practice=false){
 const select=document.createElement("select");
 select.id="solo-meal";
 select.add(new Option("不攜帶","0"));
 for(const meal of survivorMeals){
  const price=meal.cost?meal.cost/10000+" 萬 Zeny／場":"免費";
  select.add(new Option(meal.name+" · 六圍 +"+meal.value+(practice?"":" · "+price),String(meal.value)));
 }
 select.value=String(survivorMealByValue(survivorExpeditionSettings(c.id).meal)?.value??0);
 const box=document.createElement("div"),note=document.createElement("small");
 box.append(select,note);
 const refresh=()=>{
  const meal=survivorMealByValue(Number(select.value));
  note.textContent=!meal?"":(meal.sticks?"另加 ATK、MATK、CRI 各 11。":"")+
   (!practice&&meal.cost?"可用 "+zenyAvailable(Pt()).toLocaleString()+" Zeny（含代幣）。再戰與離線逐場扣款，現金不足自動兌換，餘額不足時該場不吃。":"");
 };
 select.onchange=()=>{if(!practice)survivorRememberExpedition(c.id,{meal:Number(select.value)});refresh()};
 refresh();
 return box;
}
// Training never spends Zeny, reads inventory, or changes the saved expedition meal.
function survivorPracticeSupplies(c,entry={},prefix="dummy"){
 const box=document.createElement("section"),heading=document.createElement("label"),hint=document.createElement("small");
 const food=survivorMealSelector(c,true),select=food.querySelector("select");
 box.style.cssText="min-width:0;padding:10px;border-radius:10px;border:1px solid #b7ccec;background:white;display:grid;gap:6px;grid-template-columns:minmax(0,1fr)";
 select.id=prefix==="world"?"solo-meal":"dummy-meal";
 select.style.cssText="display:block;box-sizing:border-box;width:100%;max-width:100%;min-width:0;padding:6px;color:#19305b;background:#f8fbff;border:1px solid #99afe0;border-radius:7px;font:16px system-ui";
 heading.htmlFor=select.id;heading.textContent="入場料理";
 heading.style.cssText="font-weight:700;color:#204b8c;padding:0;border:0";
 if(entry.meal!==undefined){
   select.value=String(survivorMealByValue(entry.meal)?.value??0);
   select.onchange();
 }
 const row=document.createElement("div");
 row.style.cssText="display:flex;flex-wrap:wrap;gap:4px 14px";
 const check=(key,name)=>{
   const label=document.createElement("label"),input=document.createElement("input");
   input.type="checkbox";input.id=prefix+"-"+key;input.checked=entry[key]===true;
   label.style.cssText="display:inline-flex;align-items:center;gap:5px;min-height:32px;cursor:pointer;padding:0;border:0";
   input.style.cssText="margin:0;width:17px;height:17px";
   label.append(input,name);row.append(label);return input;
 };
 const power=check("power","戰鬥藥"),life=check("life","小型生命水");
 hint.textContent="練習免費使用，不扣 Zeny 或道具，無須持有。";
 box.append(heading,food,row,hint);
 return {box,power,life,read:()=>({meal:Number(select.value),power:power.checked,life:life.checked})};
}
function survivorMealByValue(value){
 return survivorMeals.find(meal=>meal.value===value);
}
function survivorTakeMeal(wallet,value){
 const meal=survivorMealByValue(value);
 if(!meal||!spendZeny(wallet,meal.cost))return;
 return meal;
}
function survivorStartWithMeal(character,loadout,save,create){
 // This runs synchronously after map and sheet loading. Only publish the
 // debit after the battle constructor has succeeded.
 const selected=save?save.survivorMeal:survivorExpeditionSettings(character.id).meal;
 const requested=survivorMealByValue(selected);
 if(save&&save.survivorMealChoice)loadout.survivorMealChoice=save.survivorMealChoice;
 if(!requested)return create();
 const wallet=save?null:Pt();
 const meal=save?requested:survivorTakeMeal(wallet,selected);
 loadout.survivorMealChoice=save?save.survivorMealChoice:selected;
 if(meal){
  loadout.survivorMeal=meal.value;
  loadout.applyStats=yg(character,meal,loadout.survivorCustomSkills).applyStats;
 }
 const game=create();
 if(!save&&meal?.cost)capsuleSave(wallet);
 if(!save&&!meal)loadout.mealSkipped=true;
 return game;
}
function survivorApplyMeal(meal,bonus,gear){
 if(!meal)return;
 if(meal.sticks){
  gear.flat.critical=(gear.flat.critical??0)+11;
  for(const key of ["atk","matk"])gear.extra[key]=(gear.extra[key]??0)+11;
 }
 for(const key of ["str","agi","vit","int","dex","luk"])bonus[key]=(bonus[key]??0)+meal.value;
}
function survivorPotionSelector(c){
 const select=document.createElement("select");
 select.id="solo-aspd-potion";select.add(new Option("不使用","0"));
 for(const {id,name,rate,min,job,allowed} of survivorSpeedPotions(c)){
   const opt=new Option(name+" +"+rate+"%"+(!job?"（職業不符）":!allowed?"（需 Lv."+min+"）":""),String(id));
   opt.disabled=!allowed;select.add(opt);
 }
 select.value=String(survivorSpeedPotion(c)?.id??0);
 select.onchange=()=>survivorRememberExpedition(c.id,{potions:{...survivorExpeditionSettings(c.id).potions,[c.job]:Number(select.value)}});
 return select;
}
// Homunculus S, owner effects only. Use the project's pinned rAthena
// 1c330583 conf/battle/homunc.conf and SC_* in src/map/status.cpp.
// TW measurements https://www.pttweb.cc/bbs/RO/M.1685366220.A.F40
// take precedence for Pain Killer and Overed Boost. This is a single
// species selection, independent of the native attack of AM_CALLHOMUN.
const survivorHomunculi=Object.freeze({
 dieter:["迪爾特","火山塵暴 Lv.10 後段 ATK +475，回火 Lv.10 P.ATK +15，花崗岩鎧甲 Lv.5 受到的非固定傷害減少 10%。"],
 bayeri:["巴耶黎","岩壁 Lv.5 裝備 DEF +500、MDEF +150，黃金音調 Lv.10 RES、MRES 各 +30。"],
 eira:["艾蘿","重生之光 Lv.5 每場可滿血復活一次。"],
 sera:["賽拉","鎮痛劑 Lv.10 受到的普通攻擊傷害減少 1,600，最低為 0。"],
 eleanor:["伊琳諾雅","生命體 S 技能僅強化生命體本身，沒有額外的主人增益。"]
});
const survivorOveredText="瞬間增壓 Lv.5 固定 FLEE 600、ASPD 190，裝備 DEF 減半。";
function survivorHomunculusJob(c){
 return c.job==="alchemist"&&(c.upperJob==="genetic"||c.upperJob==="biolo");
}
function survivorHomunculusPanel(root,c,l,save){
 const box=document.createElement("fieldset"),title=document.createElement("legend");
 box.style.cssText="border:1px solid #b5c9f6;border-radius:10px;padding:10px;line-height:1.6;min-width:0";
 title.textContent="生命體 S · Lv.275 · 單選";
 box.append(title,"學習並攜帶「生命體召喚」後，選中的主人增益進場常駐。原有召喚攻擊照常生效。");
 const enabled=l.call_homunculus>0;
 const chosen=enabled&&typeof c.homunculusS==="string"&&Object.hasOwn(survivorHomunculi,c.homunculusS)?c.homunculusS:"";
 for(const [id,[name,detail]] of [["",["不使用額外增益",""]],...Object.entries(survivorHomunculi)]){
   const row=document.createElement("label"),input=document.createElement("input");
   input.type="radio";input.name="homunculus-s";input.value=id;
   input.checked=chosen===id;input.disabled=!enabled;
   input.onchange=()=>{if(input.checked)save({...c,homunculusS:id})};
   row.style.cssText="display:block;padding:5px 0";
   row.append(input," "+name);
   if(detail){
     const desc=document.createElement("small");
     desc.style.cssText="display:block;margin-left:1.6em";desc.textContent=detail;row.append(desc);
   }
   box.append(row);
   if(id==="eira"&&chosen===id){
     const line=document.createElement("label"),boost=document.createElement("input");
     boost.type="checkbox";boost.checked=c.overedBoost!==false;
     boost.onchange=()=>save({...c,overedBoost:boost.checked});
     line.style.cssText="display:block;margin-left:1.6em";
     line.append(boost," "+survivorOveredText);box.append(line);
   }
 }
 root.append(box);
}
function survivorHomunculusStart(g,items){
 const id=items.homunculusS;
 if(typeof id!=="string"||!Object.hasOwn(survivorHomunculi,id)||!(g.loadout.survivorSupportRanks?.call_homunculus>0)||id==="eleanor")return;
 // Give the passive its own buff key so it never blocks native summons.
 survivorSetRenewalBuff(g,"homunculus",Infinity,s=>{
   const x=s.ext,load=x.renewalLoadout;
   x.homunculusS=id;
   if(id==="eira")x.overedBoost=items.overedBoost!==false;
   if(id==="dieter"){x.pyroclastic=200+275;s.atk+=x.pyroclastic}
   if(load&&(id==="dieter"||id==="bayeri")){
     const traits={...load.traits};
     if(id==="dieter")traits.patk=(traits.patk??0)+15;
     else for(const k of ["res","mres"])traits[k]=(traits[k]??0)+30;
     x.renewalLoadout={...load,traits};
   }
 });
}
function survivorHomunculusDerived(x){
 const d=x.renewalDerived;
 if(x.homunculusS==="bayeri"){d.hardDef+=500;d.hardMdef+=150}
 if(x.overedBoost){
   d.flee=600;d.hardDef=Math.floor(d.hardDef/2);
   d.equipmentAspd=190;d.baseAttackInterval=renewalAspdInterval(190);
 }
}
function survivorHomunculusDamage(id,damage,normal){
 if(id==="dieter")return damage-Math.floor(damage/10);
 if(id==="sera"&&normal)return Math.max(0,damage-1600);
 return damage;
}
function survivorConsumableLoadout(c,learned){
 if(!c?.upperJob)return {runes:[]};
 const l=learned??inheritedSkills(c,survivorHighTree(c));
 const mastery=l.ro_rk_runemastery||0,research=l.ro_gc_researchnewpoison||0;
 const runes=survivorRunes.filter(([id,min])=>min&&mastery>=min&&Array.isArray(c.runeIds)&&c.runeIds.includes(id)).slice(0,4).map(row=>row[0]);
 const poison=l.ro_gc_createnewpoison&&l.ro_gc_poisoningweapon?survivorPoisons.find(([id,min])=>id===c.newPoisonId&&research>=min)?.[0]:0;
 const choice=survivorHomunculusJob(c)&&l.call_homunculus>0&&typeof c.homunculusS==="string"&&Object.hasOwn(survivorHomunculi,c.homunculusS)?c.homunculusS:null;
 return {mastery,research,runes,poison,jobLevel:c.jobLevel,...(choice?{homunculusS:choice,overedBoost:choice==="eira"&&c.overedBoost!==false}:{})};
}
function survivorConsumablePanel(root,c,l,save){
 if(survivorHomunculusJob(c))survivorHomunculusPanel(root,c,l,save);
 const {mastery,research,runes,poison}=survivorConsumableLoadout(c,l);
 if(!mastery&&!research)return;
 const box=document.createElement("fieldset");
 box.style.cssText="border:1px solid #b5c9f6;border-radius:10px;padding:10px;line-height:1.8";
 const legend=document.createElement("legend");
 legend.textContent=(mastery?"盧恩石 "+runes.length+" / 4":"新毒 · 單選")+"　進場常駐，免耗材料";
 box.append(legend);
 if(research&&!l.ro_gc_poisoningweapon)box.append("需學習劇毒武器並帶入場");
 for(const [id,min,name,text] of mastery?survivorRunes:[[0,1,"不使用",""],...survivorPoisons]){
  const row=document.createElement("label"),input=document.createElement("input");
  input.type=mastery?"checkbox":"radio";input.name="survivor-item";
  input.checked=mastery?runes.includes(id):(poison||0)===id;
  input.disabled=!min||min>(mastery||research)||(mastery?!input.checked&&runes.length>=4:!l.ro_gc_poisoningweapon);
  row.style.display="block";if(input.disabled)row.style.opacity=".6";
  input.onchange=()=>save({...c,...(mastery?{runeIds:input.checked?[...runes,id]:runes.filter(n=>n!==id)}:{newPoisonId:id})});
  row.append(input," "+name+(min?" Lv."+min:"（暫未開放）")+"　"+text);box.append(row);
 }
 root.append(box);
}
function survivorStartRunes(g){
 if(g.loadout.survivorConsumables?.homunculusS)survivorHomunculusStart(g,g.loadout.survivorConsumables);
 const {runes,mastery}=g.loadout.survivorConsumables??{};
 if(!runes?.length)return;
 g.survivorRunes=new Set(runes);
 survivorSetRenewalBuff(g,"ro_rk_runemastery",Infinity,s=>{
  if(g.survivorRunes.has(12733))s.ext.runeDef=Math.floor((g.loadout.survivorConsumables.jobLevel??1)*mastery/4);
  if(g.survivorRunes.has(12731))s.str+=30;
  if(g.survivorRunes.has(12729)){s.ext.runeAtk=70+7*mastery;s.atk+=s.ext.runeAtk;s.ext.runeSpeed=Math.floor(4*mastery/10)}
  if(g.survivorRunes.has(22540)){survivorModifyHp(s,hp=>Math.floor(hp*1.3));s.ext.runePower=30}
 });
}
function survivorCoatedMelee(g,h){
 return !h.final&&!h.survivorSecondary&&h.survivorAttackKind!=="magic"&&
  (h.src===g.basicAttack?!h.part&&!survivorPhysicalRanged(h.src):h.survivorAttackKind==="weapon"&&h.survivorWeaponRange==="melee");
}
function survivorNewPoison(g,e,chance,random=ge){
 const {poison:id,research}=g.loadout.survivorConsumables??{};
 if(!id||!g.survivorPermanentSkills?.has("ro_gc_poisoningweapon")||e.dead||e.removed||survivorEnemyStatusImmune(e)||e.newPoison||random()>=chance)return false;
 const token=e.newPoison=id,seconds=id===12724?15:300;
 const old=e.maxHp;
 if(id===12724){e.maxHp=Math.floor(old*.85);e.hp=Math.min(e.hp,e.maxHp)}
 if(id===12722)e.blindUntil=Math.max(e.blindUntil??0,g.time+seconds);
 const interval=({12718:1,12722:3,12721:3,12723:4})[id];
 function tick(){
  if(e.dead||e.removed||e.newPoison!==token)return;
  const amount=id===12718?Math.floor(old/100)+(survivorOriginalMonster(e)?.Vit??0)*(research-3):id===12722?100:id===12721?1:Math.floor(old*.03);
  if(amount>0)g.damageEnemy(e,amount,{src:"ro_gc_poisoningweapon",final:true,part:"新毒",survivorSecondary:true});
  if(!e.dead)g.schedule(interval,tick);
 }
 if(interval)g.schedule(interval,tick);
 g.schedule(seconds,()=>{if(e.newPoison===token){delete e.newPoison;if(id===12724)e.maxHp=old}});
 return true;
}
function survivorItemHit(g,e,h,damage){
 if(!(damage>0)||!survivorCoatedMelee(g,h))return;
 if(g.loadout?.survivorConsumables?.poison)survivorNewPoison(g,e,(2+2*g.loadout.survivorSupportRanks.ro_gc_poisoningweapon)/100);
 if(h.src===g.basicAttack&&g.survivorRunes?.has(22540)&&ge()<.15)survivorStormBlast(g);
}
function survivorStormBlast(g){
 const base=g.stats.atk,ratio=(10+Math.floor(g.stats.str*10/57))*upperLevel(g)/100;
 for(const target of g.enemiesInRadius(g.player.x,g.player.y,112)){
  if(target.dead||target.removed||target.hiddenUntil>g.time)continue;
  g.damageEnemy(target,base*ratio,{src:"ro_rk_runemastery",part:"風暴衝擊",survivorSecondary:true,survivorAttackKind:"weapon",survivorWeaponRange:"melee",survivorCritical:ge()<survivorCriticalChance(g,target,{},null,"rune"),...survivorWeaponSkillComponents(g,base)});
 }
}
// Persistent choices with consumable charges use the original reuse windows.
function survivorRuneTick(g,random=ge){
 const runes=g.survivorRunes;
 if(!runes||g.player.dead)return;
 const a=g.runeState??={};
 if(runes.has(12727)&&!a.shields&&!(a.shieldReady>g.time)){
  const n=random();a.shields=n<.2?4:n<.5?3:2;a.hp=1000;a.shieldReady=g.time+60;
 }
 if(runes.has(12726)&&!(a.crushReady>g.time)&&g.stats.ext.renewalLoadout?.mainWeapon){
  a.crushFrom=g.time+1;a.crushReady=a.crushFrom+30;
 }
 if(runes.has(12732)&&!(a.stormReady>g.time)&&g.enemiesInRadius(g.player.x,g.player.y,112).some(e=>!e.dead&&!e.removed&&!(e.hiddenUntil>g.time))){
  a.stormReady=g.time+3;
  g.schedule(2,()=>{if(!g.player.dead&&g.runeState===a)survivorStormBlast(g)});
 }
}
function survivorRuneShield(g,damage){
 const state=g.runeState;
 if(!(damage>0&&state?.shields))return damage;
 state.hp-=damage;
 if(state.hp<=0){state.shields--;state.hp=1000}
 return 0;
}
function survivorRuneBasic(g,amount,random=ge){
 const a=g.runeState,weapon=g.stats.ext.renewalLoadout?.mainWeapon;
 if(a?.crushFrom<=g.time&&a.crushReady>g.time&&weapon){
  const item=survivorOriginalEquipment[weapon.itemId];
  if(item?.WeaponLevel){
   delete a.crushFrom;
   return amount*(item.WeaponLevel*((weapon.refine??0)+6)+((item.Attack??0)+(item.Weight??0)/10)/100);
  }
 }
 return g.survivorRunes.has(12731)&&random()<.3?amount*2.5:amount;
}
function survivorPoisonCloud(g,point,r,scale,random=ge){
 const {x,y}=point;
 for(let i=1;i<=4+r;i++)g.schedule(i*2,()=>{
  for(const e of g.enemiesInRadius(x,y,80*scale))
   if(!(e.hiddenUntil>g.time))survivorNewPoison(g,e,.2,random);
 });
}
