import test from "node:test";
import assert from "node:assert/strict";
import book from "./survivor-enchants.json" with {type:"json"};
import {enchantChance,enchantChange,enchantOptions,enchantSlots,enchantText,enchantApply} from "./survivor-enchant.mjs";
import {capsuleProcStats,capsuleUpgrade,capsuleGearEffects,capsuleResistance,capsuleTimeProc,capsuleLifeTick} from "./survivor-capsule.mjs";

test("黑炎防具 A 階每 +4 與右戒每 +2，從未精煉至 +20",()=>{
  for(let i=0;i<6;i++)for(let refine=0;refine<=20;refine++){
    const gear=(offset,grade)=>capsuleGearEffects({},[{slot:offset?"acc2":"armor",
      inst:{itemId:980100+i+offset,refine,equipmentGrade:grade}}],{});
    const a=gear(0,"A"),b=gear(0,"B"),r=gear(6,"A"),n=Math.floor(refine/4);
    const delta=(group,key)=>(a[group][key]??0)-(b[group][key]??0);
    const magic=i>=4;
    assert.equal(delta("special",magic?"smatk":"patk"),n*(i===2?1:2));
    if(i<2)assert.equal(delta("rates","hitDamage"),3*n);
    if(i===2)assert.equal(delta("extra","hpRate"),3*n);
    if(i===3)for(const key of ["meleeDamage","rangedDamage"])assert.equal(delta("rates",key),3*n);
    if(magic){
      assert.equal(a.extra.cast??0,(refine>=11?10:0)+2*n);
      assert.equal(a.extra.delay??0,0);
      const elements=i===4?"dark fire ghost holy neutral undead wind":"dark earth fire neutral poison water wind";
      const total=(refine>=9?15:0)+(refine>=11?10:0)+5*Math.floor(refine/3);
      if(total)assert.deepEqual(a.affinity.magicAttackElement,Object.fromEntries(elements.split(" ").map(e=>[e,total])));
    }
    assert.equal(r.affinity[magic?"magicDamageElement":"damageElement"]?.all??0,3*Math.floor(refine/2));
    assert.equal(r.extra.cast??0,refine>=9?5:0);
  }
});
test("五組 Lv.5 胸針與珠寶只啟用同名配對，幸運胸針 P.ATK 單獨計算",()=>{
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const armor={itemId:980100,refine:12,enchantments:[4700,981000,982004+i*10]};
    const ring={itemId:980106,refine:12,enchantments:[4863,982104+j*10]};
    const x=enchantApply({},[{inst:armor},{inst:ring}],{});
    assert.equal(x.special[i<3?"patk":"smatk"],i===2?36:42);
    for(const key of ["damageClass","magicDamageClass"])
      assert.equal(x.affinity?.[key]?.all??0,i===j&&(j<3)===(key==="damageClass")?15:0);
  }
});
test("黑炎六套雙 A 階、精煉合計、附魔材料及胸針連動",()=>{
  for(let i=0;i<6;i++){
    const pair=[0,6].map(k=>({slot:k?"acc2":"armor",inst:{itemId:980100+i+k,equipmentGrade:"A",refine:12}}));
    const fx=()=>capsuleGearEffects({},pair,{});
    const key=i>=4?"magicDamageRace":"damageRace";
    assert.equal(fx().affinity[key].all,39);
    assert.equal(fx().extra[i>=4?"matk":"atk"],[288,288,55,240,276,276][i]);
    pair[0].inst.equipmentGrade="B";
    assert.equal(fx().affinity[key].all,24);
    for(const {inst} of pair){
      inst.refine=0;
      for(const slot of enchantSlots(inst))assert.ok(slot.length&&slot.every(row=>row[0]===980099));
    }
    assert.equal(fx().affinity[key]?.all??0,0);
    const [armor,ring]=pair.map(row=>row.inst);
    ring.enchantments=[4863,982104];
    armor.enchantments=[4700,981000,982004];
    assert.equal(enchantApply({},pair,{}).affinity.damageClass.all,15);
    armor.enchantments[2]=982003;
    assert.equal(enchantApply({},pair,{}).affinity?.damageClass?.all??0,0);
  }
});
test("一般附魔各級機率、失敗僅扣材料",()=>{
  for(const [max,expected] of [[1,[100]],[2,[100,50]],[4,[100,50,30,20]],[3,[100,50,30]],[5,[100,70,50,30,20]],[7,[100,100,70,70,50,30,20]],[10,[100,100,100,100,100,70,70,50,30,20]],[20,[...Array(10).fill(100),70,70,70,50,50,50,30,30,20,20]]])
    assert.deepEqual(Array.from({length:max},(_,i)=>enchantChance(i+1,max)),expected);
  const item={uid:"cloak",itemId:480312};
  const [seed,fruit]=enchantSlots(item).map(slot=>slot[0]);
  item.enchantments=[seed[5],fruit[10],null];
  const w={inventory:[item],raidMaterials:{[fruit[0]]:3}};
  const attempt=r=>enchantChange(w,"cloak",new Set(),1,fruit[11],()=>r);
  assert.equal(enchantOptions(item,1)[0].chance,70);
  assert.equal(attempt(.70).raidMaterials[fruit[0]],2);
  const miss=attempt(.70);
  assert.deepEqual(miss.inventory[0].enchantments,item.enchantments);
  assert.equal(enchantOptions(miss.inventory[0],1)[0].attempt,2);
  assert.equal(enchantChange(miss,"cloak",new Set(),1,fruit[11],()=>.99).inventory[0].enchantments[1],fruit[11]);
  assert.equal(attempt(.699).inventory[0].enchantments[1],fruit[11]);
});
test("保底跨存檔獨立依裝備、槽、目標記錄，清除後不沿用",()=>{
  const item={uid:"A",itemId:480312};
  const [seed,fruit]=enchantSlots(item).map(slot=>slot[0]);
  for(const [level,limit] of [[11,2],[14,2],[17,4],[20,5]]){
    const mat=fruit[0];
    let w={inventory:[{...item,enchantments:[seed[5],fruit[level-1],null]}],raidMaterials:{[mat]:20}};
    const attempt=(i,id)=>w=JSON.parse(JSON.stringify(enchantChange(w,"A",new Set(),i,id,()=>.999)));
    attempt(0,seed[6]);
    for(let n=1;n<=limit;n++){
      const option=enchantOptions(w.inventory[0],1)[0];
      assert.equal(option.attempt,n);
      assert.equal(option.limit,limit);
      if(n===limit){
        const cleared=enchantChange(w,"A",new Set(),1,null);
        assert.equal(cleared.inventory[0].enchantFailures[1],undefined);
        assert.equal(cleared.raidMaterials[mat],w.raidMaterials[mat]);
      }
      attempt(1,fruit[level]);
      assert.equal(w.inventory[0].enchantments[1],fruit[n===limit?level:level-1]);
      assert.equal(w.raidMaterials[mat],19-n);
      assert.equal(enchantOptions(w.inventory[0],0)[0].attempt,2);
    }
    assert.equal(w.inventory[0].enchantFailures[1],undefined);
  }
});
test("五件 LT 鎧甲各六條星團升階，宇宙創造星團合計 POW 和 CON",()=>{
  for(const itemId of [450299,450357,450358,450385,450538]){
    for(const [i,path] of enchantSlots({itemId})[2].entries()){
      assert.deepEqual(path.slice(-2),[310676+3*i,315295+i]);
      const item={itemId,enchantments:[null,null,path.at(-2)]};
      assert.equal(enchantOptions(item,2)[0].chance,20);
    }
    const inst={itemId,enchantments:[null,null,315298],equipmentGrade:"A"};
    const probe=CON=>enchantApply({traits:{POW:14,CON,CRT:15}},[{inst}],{});
    assert.equal(probe(15).rates.meleeDamage,undefined);
    assert.equal(probe(16).rates.meleeDamage,6);
    assert.equal(probe(16).rates.rangedDamage,6);
    assert.equal(probe(16).special.patk,9);
  }
});
const gear={uid:"test",itemId:470441,refine:12,equipmentGrade:"A",cards:[4005],affixes:[{stat:"agi",value:5}],safe:true};
const wallet={inventory:[gear],raidMaterials:{1000397:2,6671:1},zeny:70};
const change=(w,index,id)=>enchantChange(w,"test",new Set(),index,id,()=>0);
test("material, slot order, single step, clearing one slot and validation",()=>{
  assert.throws(()=>change(wallet,1,315289));
  assert.throws(()=>change(wallet,0,312439));
  assert.throws(()=>enchantChange(wallet,"test",new Set(["test"]),0,312438));
  assert.throws(()=>change({...wallet,inventory:[gear,gear]},0,312438));
  const first=change(wallet,0,312438),second=change(first,1,315289),third=change(second,0,312439);
  assert.deepEqual(third.inventory[0],{...gear,enchantments:[312439,315289]});
  assert.equal(third.zeny,70);
  assert.deepEqual(third.raidMaterials,{1000397:0,6671:0});
  assert.throws(()=>change(third,0,312440));
  assert.deepEqual(change(third,0,null).inventory[0].enchantments,[null,315289]);
  assert.deepEqual(change(change(third,0,null),1,null).inventory,[gear]);
  assert.equal(wallet.raidMaterials[1000397],2);
  assert.ok(!gear.enchantments);
});
test("all supported slots have viable paths with consistent material and no skipped tiers",()=>{
  assert.equal(Object.keys(book.targets).length,352);
  for(const itemId of [460113,460119]){
    assert.equal(enchantSlots({itemId}),enchantSlots({itemId:460115}));
    assert.equal(enchantSlots({itemId}).length,2);
    assert.equal(enchantOptions({itemId},1)[0].name,"星魂Lv1");
    assert.deepEqual(enchantSlots({itemId:itemId-1}),[]);
  }
  for(const itemId of Object.keys(book.targets)){
    const item={itemId:Number(itemId)};
    for(const [index,slot] of enchantSlots(item).entries()){
      assert.ok(enchantOptions(item,index).some(o=>o.effects.length),itemId);
      const seen=new Set();
      for(const [mat,...ids] of slot){
        assert.ok([6607,6671,6752,6423,1000397,980099].includes(mat));
        for(const [j,id] of ids.entries()){
          assert.ok(!seen.has(id),itemId+" duplicate "+id);seen.add(id);
          const entry=book.items[id];
          assert.ok(enchantText(entry)&&!(/NaN|undefined/.test(enchantText(entry))));
          if(!entry.effects.length)continue;
          const current={...item,enchantments:{[index]:id}};
          const options=enchantOptions(current,index);
          assert.equal(options[0]?.id,ids[j+1]);
          if(options.length)assert.equal(options[0].material,mat);
          const fx=enchantApply({traits:{POW:100,CON:100,CRT:100,WIS:100,SPL:100,STA:100}},[{inst:{...current,equipmentGrade:"A",refine:15}}],{});
          assert.ok(Object.keys(fx).length&&!JSON.stringify(fx).includes("null"),id);
        }
      }
    }
  }
});
test("actual combat uses only eligible slots, with no duplicate application",()=>{
  const apply=inst=>capsuleGearEffects({},[{inst}],{});
  const fx=apply({...gear,enchantments:[312444,315293]});
  assert.equal(fx.extra.atk-(apply(gear).extra.atk??0),300);
  assert.equal(fx.extra.matk-(apply(gear).extra.matk??0),300);
  assert.equal(fx.affinity.damageRace.all-(apply(gear).affinity.damageRace?.all??0),15);
  assert.equal(capsuleResistance({enchantPierce:fx.extra.enchantPierce},100,true),80);
  assert.deepEqual(apply({...gear,enchantments:[315293,312444]}),apply(gear));
  const crown=enchantApply({},[{inst:{...gear,itemId:400975,enchantments:[4700,312695,312728]}}],{});
  assert.equal(crown.stats.str,1);
  assert.equal(crown.extra.atk,6);
  assert.equal(crown.rates.meleeDamage,4);
  assert.equal(crown.rates.atkRate,50);
  const armor=traits=>enchantApply({traits},[{inst:{...gear,itemId:450299,enchantments:[null,null,310676]}}],{});
  assert.deepEqual(armor({POW:14}),{});
  assert.equal(armor({POW:30}).special.patk,16);
});
test("time boot procs use separate attack and defense triggers",()=>{
  const game={time:1.5,hp:5000,stats:{ext:{renewalLoadout:{capsuleProcs:{timeEnchant:4875}}}}};
  assert.equal(capsuleTimeProc(game,4875,false,true,false,()=>0),false);
  assert.equal(capsuleTimeProc(game,4875,true,true,false,()=>.02),false);
  assert.equal(capsuleTimeProc(game,4875,true,true,false,()=>0),true);
  game.time=7;
  capsuleLifeTick(game);capsuleLifeTick(game);
  assert.equal(game.hp,2500);
});
test("radiance and sky crowns share ten three-level paths and a fixed raid material per crown",()=>{
 const crowns=Object.keys(book.targets).filter(id=>book.targets[id]>=90100&&book.targets[id]<90106);
 assert.equal(crowns.length,38);
 for(const id of [401060,401220,401447,401554,401175,401340]){
  assert.equal(book.targets[id],90103);
  assert.ok(enchantSlots({itemId:id})[0].every(path=>path[0]===6752));
 }
 for(const itemId of crowns){
  const item={itemId:Number(itemId)};
  const [paths]=enchantSlots(item);
  assert.equal(enchantSlots(item).length,1);
  assert.equal(paths.length,10);
  assert.equal(new Set(paths.map(p=>p[0])).size,1);
  for(const [,a,b,c] of paths){
   assert.deepEqual([a,b,c].map(id=>book.items[id].name.slice(-3)),["Lv1","Lv2","Lv3"]);
   assert.equal(enchantOptions({...item,enchantments:[c]},0).length,0);
   assert.deepEqual([null,a,b].map(old=>enchantOptions({...item,enchantments:[old]},0)[0].chance),[100,50,30]);
  }
 }
});
test("independent thresholds on every enchant ID at every grade",()=>{
  const covered=new Set();
  for(const itemId of Object.keys(book.targets)){
    const item={itemId:Number(itemId)};
    for(const [index,slot] of enchantSlots(item).entries())for(const [, ...ids] of slot)for(const id of ids){
      if(covered.has(id))continue;
      covered.add(id);
      const effects=book.items[id].effects;
      const thresholds=new Set([0,20]);
      for(const [,,,type,step] of effects)if(type&&type!=="grade"){
        thresholds.add(step-1);thresholds.add(step);thresholds.add(step*2-1);thresholds.add(step*2);
      }
      for(const grade of ["","D","C","B","A"])for(const threshold of thresholds){
        const inst={...item,equipmentGrade:grade,refine:Math.min(threshold,20),enchantments:[]};
        inst.enchantments[index]=id;
        const traits=Object.fromEntries(["POW","STA","WIS","CRT","SPL","CON"].map(k=>[k,threshold]));
        const actual=enchantApply({traits},[{inst}],{});
        const expected={};
        const rank=grade?"DCBA".indexOf(grade)+1:0;
        for(const [key,n,minimum,condition,step] of effects){
          if(minimum>rank)continue;
          let times=1;
          if(condition==="grade")times=rank;
          else if(condition==="min")times=Number(inst.refine>=step);
          else if(condition){
            times=0;
            for(let j=step;j<=(condition==="refine"?inst.refine:condition==="POW+CON"?traits.POW+traits.CON:traits[condition]);j+=step)times++;
          }
          if(times)expected[key]=(expected[key]??0)+n*times;
        }
        const flat={};
        function visit(row,prefix=""){
          for(const [k,v] of Object.entries(row))if(typeof v==="number")flat[prefix+k]=v;
          else visit(v,prefix+k+".");
        }
        visit(actual);
        assert.deepEqual(flat,expected,id+" "+grade+" "+threshold);
      }
    }
  }
  assert.equal(covered.size,Object.keys(book.items).length);
});
test("LT upgrades keep compatible slots, enchant grade bonuses and exact skill targets",()=>{
  for(const [id,target] of [[480154,480399],[480088,480428],[480452,480453],[480149,480454],[480480,480481],[480242,480482],[480276,480526],[480175,480554],[480601,480602],[480269,480650],[480270,480651]]){
    const inst={...gear,itemId:id,enchantments:[4872,311974,310920]};
    const next=capsuleUpgrade({...wallet,inventory:[inst],capsuleState:{bag:{1001256:1}}},"test",new Set());
    assert.equal(next.inventory[0].itemId,target);
    assert.deepEqual(next.inventory[0].enchantments,inst.enchantments);
  }
  const regulated=id=>enchantApply({},[{inst:{...gear,itemId:21063,enchantments:[null,id]}}],{});
  assert.deepEqual(regulated(311044).extra,{skills:{RA_ARROWSTORM:30},cooldowns:{RA_ARROWSTORM:-1200}});
  assert.deepEqual(regulated(311033).extra.skills,{BO_ACIDIFIED_ZONE_FIRE:18,BO_ACIDIFIED_ZONE_WIND:18});
  assert.equal(regulated(311039).affinity.magicDamageSize.all,10);
  const soul=enchantApply({},[{inst:{...gear,itemId:480471,enchantments:[null,312280,312280]}}],{});
  assert.deepEqual(soul.extra.skills,{SKE_DAWN_BREAK:16});
});
test("time enchant trigger thresholds and duration",()=>{
  for(const [id,hurt,physical,rate,duration] of [[4875,true,true,.02,5],[4876,false,false,.015,10],[4877,false,true,.01,5],[4878,true,true,.02,5],[4879,false,true,.03,5],[4880,true,false,.001,5],[4880,false,true,.015,5]]){
    const game={time:3};
    assert.ok(!capsuleTimeProc(game,id,hurt,physical,!physical,()=>rate));
    assert.ok(capsuleTimeProc(game,id,hurt,physical,!physical,()=>rate-0.00001));
    assert.equal(game.capsuleUntil.timeEnchant,3+duration);
  }
});
test("all six time boot buffs apply only within their deadlines",()=>{
  const bonuses=[{str:200},{int:200},{cardAspd:100,cardFlee:100},{cardDefense:1000},{dex:200},{luk:200}];
  for(const [j,expected] of bonuses.entries()){
    const id=4875+j;
    const fx=capsuleGearEffects({},[{inst:{...gear,itemId:470183,enchantments:[null,id]}}],{});
    assert.equal(fx.extra.procs.timeEnchant,id);
    for(const time of [4,5]){
      const stats={str:0,int:0,dex:0,luk:0,ext:{renewalLoadout:{capsuleProcs:fx.extra.procs}}};
      capsuleProcStats({time,capsuleUntil:{timeEnchant:5}},stats,()=>({}));
      for(const [key,n] of Object.entries(expected))assert.equal(stats[key]??stats.ext[key]??0,time===4?n:0);
    }
  }
});

test("九職邊界及時間次元冠冕逐槽升滿，寶石全十級",()=>{
 for(const itemId of [400975,400976,400978,400979,400980,400981,400984,400985,400989,400529,400530,400532,400533,400534,400535,400538,400539,400543]){
  const inst={uid:"crown",itemId};
  const slots=enchantSlots(inst);
  assert.deepEqual(slots.map(s=>s.length),[4,10,10]);
  for(const [index,slot] of slots.entries())for(const [mat,...ids] of slot){
   assert.equal(ids.length,[5,3,10][index]);
   let w={inventory:[{...inst,enchantments:slots.slice(0,index).map(s=>s[0][1])}],raidMaterials:{[mat]:ids.length}};
   for(const id of ids)w=enchantChange(w,inst.uid,new Set(),index,id,()=>0);
   assert.equal(w.inventory[0].enchantments[index],ids.at(-1));
   assert.deepEqual(enchantOptions(w.inventory[0],index),[]);
  }
 }
});
test("邊界武器依序消耗三個零件，第三槽可重選第二槽同一能力",()=>{
 for(const itemId of [600071,530072,590107,610085,510192,640064,560081,700119,540111,570087,580087]){
  let w={inventory:[{uid:"b",itemId}],raidMaterials:{6752:3}};
  const slots=enchantSlots(w.inventory[0]);
  assert.equal(slots.length,3);assert.deepEqual(slots[1],slots[2]);
  for(const [i,s] of slots.entries())w=enchantChange(w,"b",new Set(),i,s[0][1],()=>.999);
  assert.equal(w.inventory[0].enchantments.length,3);
  assert.equal(w.raidMaterials[6752]??0,0);
 }
});
test("邊界與二次元樂器、鞭子三槽同系，清空才能換系",()=>{
 for(const itemId of [570087,580087,570090,580090]){
  const physical=enchantSlots({itemId:560081}),magic=enchantSlots({itemId:550176});
  for(const [chosen,other] of [[physical,magic],[magic,physical]]){
   let w={inventory:[{uid:"dual",itemId}],raidMaterials:{6752:5}};
   const change=(slot,id)=>enchantChange(w,"dual",new Set(),slot,id);
   for(let j=0;j<3;j++){
    if(j){
     assert.deepEqual(enchantSlots(w.inventory[0]),chosen);
     assert.throws(()=>change(j,other[j][0][1]));
    }
    w=change(j,chosen[j][0][1]);
   }
   const result=enchantApply({},[{inst:JSON.parse(JSON.stringify(w.inventory[0]))}],{});
   if(chosen===magic)assert.equal(result.affinity.magicAttackElement.neutral,65);
   else assert.equal(result.rates.rangedDamage,40);
   w=change(0,null);
   assert.throws(()=>change(0,other[0][0][1]));
   w=change(1,null);
   assert.throws(()=>change(0,other[0][0][1]));
   w=change(2,null);
   w=change(0,other[0][0][1]);
   assert.deepEqual(enchantSlots(w.inventory[0]),other);
   assert.equal(w.raidMaterials[6752],1);
  }
 }
});
test("蛇神三件與單件十級連動",()=>{
 const build=sets=>enchantApply({},sets.map(([itemId,...enchantments])=>({inst:{itemId,enchantments}})),{});
 const armor=[450270,312105,312115,312126];
 const single=build([armor]);
 assert.equal(single.affinity.damageSize.all,20);assert.equal(single.rates.meleeDamage,15);
 assert.equal(single.special,undefined);
 const full=build([armor,[470197,null,null,312188],[480283,null,null,312157]]);
 assert.deepEqual(full.special,{patk:10,smatk:10});
});

test("84 件時間裂縫、次元與黯淡冰晶逐件核對台服配方及可選池",()=>{
 const series=[
  [150,[530060,560072,640054,630049,700108,540094,28785,510165,500107,550155,550159],[5,5]],
  [133,[600054,610064,610065,630041,640049,640050,700092,700093,700094,500092,500093,510139,530054,540082,540083,560060,560061,590080,550131,550132,550134,550135,620059,510193],[5,5]],
  [164,[400529,400530,400532,400533,400534,400535,400538,400539,400543,400544,400546,400990,400992,400999,401195],[4,10,10]],
  [47,[600030,610041,630019,640034,700059,500054,510075,520021,530034,540056,550089,560037,590047,550090,510191,620057],[198,108,2]],
  [95,[450270,450271],[1,2,1]],[96,[480283,480284],[1,2,1]],[97,[470197,470198],[1,2,1]],
  [undefined,[510166,490905,490958,490959,490960,490964,490965,490974,491015,491055,490962,491056],[]]
 ];
 assert.equal(new Set(series.flatMap(([,ids])=>ids)).size,84);
 for(const [recipe,ids,sizes] of series)for(const itemId of ids){
   assert.equal(book.targets[itemId],recipe,String(itemId));
   const slots=enchantSlots({itemId});
   assert.deepEqual(slots.map(s=>s.length),sizes);
   if(recipe===150||recipe===133)assert.deepEqual(slots[1].map(path=>path.length-1),[3,3,3,3,1]);
   for(const paths of slots)for(const [, ...levels] of paths)for(const id of levels)
     assert.ok(book.items[id].effects.length>0,itemId+" / "+id);
 }
});

test("三雙 LT 鞋逐級附魔、讀檔、穿透與雙槽疊加",()=>{
  assert.deepEqual(enchantSlots({itemId:22071}),[]);
  for(const itemId of [470354,470341,470441]){
    const shoes={...gear,itemId};
    const effect=inst=>capsuleGearEffects({},[{slot:"shoes",inst}],{});
    const base=effect(shoes);
    let save={inventory:[shoes],raidMaterials:{1000397:7,6671:5}};
    for(let i=1;i<=12;i++){
      const star=Math.min(i,7),comet=i-star;
      save=JSON.parse(JSON.stringify(change(save,comet?1:0,comet?315288+comet:312437+star)));
      const item=save.inventory[0],fx=effect(item);
      assert.deepEqual(item,{...shoes,enchantments:[312437+star,comet?315288+comet:null]});
      assert.deepEqual(save.raidMaterials,{1000397:7-star,6671:5-comet});
      for(const key of ["atk","matk"])
        assert.equal(fx.extra[key]-(base.extra[key]??0),[0,10,20,30,50,60,70,100][star]+40*comet);
      for(const key of ["damageRace","magicDamageRace"])
        assert.equal((fx.affinity[key]?.all??0)-(base.affinity[key]?.all??0),[0,0,0,0,5,7,9,15][star]);
      for(const magic of [false,true])assert.equal(capsuleResistance(fx.extra,100,magic),100-4*comet);
    }
    for(const index of [0,1])assert.deepEqual(enchantOptions(save.inventory[0],index),[]);
    assert.deepEqual(change(change(save,0,null),1,null).inventory,[shoes]);
  }
});

import frontierWeapons from "./survivor-frontier.json" with {type:"json"};
test("二次元武器沿用同持武方式及傷害類型的邊界三槽配方",()=>{
  const pairs=[
    [510205,560081,"rates.rangedDamage",40],
    [500120,560081,"rates.rangedDamage",40],
    [530074,560081,"rates.rangedDamage",40],
    [540115,540111,"rates.meleeDamage",40],
    [630060,700119,"rates.rangedDamage",55],
    [640067,640064,"affinity.magicAttackElement.neutral",85],
    [700121,700119,"rates.rangedDamage",55],
    [610089,610085,"rates.meleeDamage",55],
    [560088,590107,"rates.meleeDamage",40],
    [700127,700119,"rates.rangedDamage",55]
  ];
  for(const [id,reference] of [[540114,550176],[550195,550176],[540119,540111],[590112,540111],[590111,560081],[570090,560081],[580090,560081],[550196,560081],[650061,640064],[840039,700119]]){
    const magic=[540114,550195,650061].includes(id);
    pairs.push([id,reference,magic?"affinity.magicAttackElement.neutral":reference===540111?"rates.meleeDamage":"rates.rangedDamage",magic?(reference===640064?85:65):reference===700119?55:40]);
  }
  assert.deepEqual(new Set(pairs.map(([id])=>id)),new Set(frontierWeapons.filter(t=>t.dimension).map(t=>t.id)));
  for(const [itemId,reference,path,total] of pairs){
    let w={inventory:[{uid:"weapon",itemId}],raidMaterials:{6752:3}};
    const slots=enchantSlots({itemId});
    assert.equal(slots.length,3);
    assert.deepEqual(slots,enchantSlots({itemId:itemId===570090?570087:itemId===580090?580087:reference}));
    for(const [i,slot] of slots.entries()){
      const options=enchantOptions(w.inventory[0],i);
      assert.equal(options.length,i===0?slot.length:enchantSlots({itemId:reference})[i].length);
      assert.ok(options.every(o=>o.material===6752));
      w=enchantChange(w,"weapon",new Set(),i,options[0].id,()=>.999);
    }
    assert.equal(w.raidMaterials[6752]??0,0);
    const result={};
    enchantApply({},[{inst:w.inventory[0]}],result);
    assert.equal(path.split(".").reduce((obj,key)=>obj[key],result),total,String(itemId));
  }
});

// twRO notices 219317 and 218182, checked 2026-12-22.
test("毀滅科技與機械瞄準推進翼原版和 LT 共用三槽披肩附魔",()=>{
  for(const itemId of [480341,480939,480737,480738]){
    const slots=enchantSlots({itemId});
    assert.deepEqual(slots.map(slot=>slot.length),[10,6,6]);
    assert.deepEqual(slots.map(slot=>slot.map(path=>path.length-1)),[
      [3,3,3,5,5,5,5,5,5,5],[5,5,5,5,5,5],[3,3,3,3,3,3]
    ]);
    assert.ok(slots.flat().every(path=>path[0]===6671));
    assert.deepEqual(slots,book.recipes[10037]);
  }
});

test("二次元鞋與左耳環 61 種附魔逐槽結算，檢查精煉與評級門檻",()=>{
  const seen=new Set();
  for(const start of [470484,491124])for(let itemId=start;itemId<start+5;itemId++){
    for(const [slot,choices] of enchantSlots({itemId}).entries())for(const [mat,...chain] of choices){
      assert.equal(mat,980099);
      for(const id of chain){
        seen.add(id);
        for(const [grade,equipmentGrade] of ["","D","C","B","A"].entries())for(const refine of [0,3,4,7,8,11,12,20]){
          const enchantments=[0,0,0];enchantments[slot]=id;
          const actual=enchantApply({},[{inst:{itemId,refine,equipmentGrade,enchantments}}],{});
          const expected={};
          for(const [path,value,min=0,type,step] of book.items[id].effects){
            const n=type==="refine"?Math.floor(refine/step):1;
            if(grade>=min&&n)expected[path]=(expected[path]??0)+value*n;
          }
          for(const [path,value] of Object.entries(expected))
            assert.equal(path.split(".").reduce((v,k)=>v?.[k],actual),value,[itemId,id,slot,equipmentGrade,refine,path].join(" "));
          if(!Object.keys(expected).length)assert.deepEqual(actual,{});
        }
      }
    }
  }
  assert.deepEqual([...seen].sort(),Array.from({length:61},(_,i)=>315858+i));
});

import {smithAffixOptions,smithAffixSlots,smithAffixChange,smithAffixEntry} from "./survivor-enchant.mjs";
test("自選詞綴與附魔欄獨立，原版與 LT 並用同一套材料",()=>{
 for(const [base,lt,counts] of [[450356,450358,[19,17,13]],[450355,450357,[19,17,13]],[450175,450299,[14,14,18]],[490088,490452,[6,8,13]],[480076,480312,[18,26]]]){
  const slots=smithAffixSlots({itemId:lt});
  assert.deepEqual(slots,smithAffixSlots({itemId:base}));
  assert.deepEqual(slots.map(s=>s.length),counts);
  for(const itemId of [base,lt])for(const [j,slot] of slots.entries()){
   const material=enchantSlots({itemId:lt})[j][0][0];
   const item={itemId,uid:"a",refine:12,safe:true,cards:[4005],equipmentGrade:"A",enchantments:[4700],enchantFailures:{0:{failed:2}}};
   const wallet={inventory:[item],raidMaterials:{[material]:1}};
   const change=(w,id,worn=new Set())=>smithAffixChange(w,"a",worn,j,id);
   if(j)assert.throws(()=>change(wallet,slot[0].id),/依序/);
   item.smithAffixes=slots.slice(0,j).map(s=>s[0].id);
   assert.throws(()=>change(wallet,"bad"));
   assert.throws(()=>change(wallet,slot[0].id,new Set(["a"])));
   for(const opt of slot){
    const w=change(wallet,opt.id),inst=w.inventory[0];
    assert.equal(w.raidMaterials[material],0);
    assert.deepEqual(smithAffixEntry(inst,j),opt);
    assert.deepEqual({...inst,smithAffixes:item.smithAffixes},item);
    const bare=change(w,null);
    assert.equal(smithAffixEntry(bare.inventory[0],j),undefined);
    assert.throws(()=>change(bare,opt.id),/不足/);
    const calc=x=>enchantApply({},[{inst:x}],{});
    const read=x=>opt.id.split(".").reduce((obj,k)=>obj?.[k],calc(x))??0;
    if(opt.id.startsWith("armor."))assert.equal(calc(inst).extra.armorChoice,opt.id.slice(6));
    else assert.equal(read(inst)-read(bare.inventory[0]),opt.effects[0][1]);
   }
  }
 }
 const ring={itemId:490088,uid:"r",smithAffixes:["stats.str"],cards:[27322]};
 const changed=capsuleUpgrade({inventory:[ring],capsuleState:{bag:{1001256:1}}},"r",new Set()).inventory[0];
 assert.equal(smithAffixEntry(changed,0).name,"STR +10");
 const inst={itemId:450358,smithAffixes:["extra.hp","extra.hp","special.patk"],enchantments:[enchantSlots({itemId:450358})[0][0][1]]};
 const w=enchantChange({inventory:[{...inst,uid:"e"}]},"e",new Set(),0,null);
 assert.deepEqual(w.inventory[0].smithAffixes,inst.smithAffixes);
 assert.equal(enchantApply({},[{inst:w.inventory[0]}],{}).extra.hp,10000);
});

test("台服額外能力清單的欄數、滿值、材料與實際加成",()=>{
 const cases=[
  [[490030,490404],[6,8,33],[6607,6607,6607]],[[22202,470183],[12,32,33],[6607,6607,6607]],
  [[15367,450385],[2,27,28],[6671,6671,1000397]],[[22167,470205],[2,20,16],[1000397,6671,6671]],
  [[450537,450538],[19,17,13],[6671,6671,1000397]],
  [[480153,480410],[48]],[[20748],[22]],[[480175,480554],[33]],
  [[480088,480428,480154,480399,480242,480482,480276,480526,480601,480602,480737,480738],[29]],
  [[480452,480453,480480,480481,480149,480454],[28]]
 ];
 for(const [ids,counts,mats=[6671]] of cases)for(const itemId of ids){
  const slots=smithAffixSlots({itemId});
  assert.deepEqual(slots.map(s=>s.length),counts);
  for(const [j,slot] of slots.entries()){
   assert.equal(new Set(slot.map(o=>o.id)).size,slot.length);
   for(const opt of slot){
    assert.equal(opt.material,mats[j]);
    const inst={itemId,smithAffixes:{[j]:opt.id}};
    const result=enchantApply({},[{inst}],{});
    assert.equal(opt.id.split(".").reduce((o,k)=>o[k],result),opt.effects[0][1]);
   }
  }
 }
 for(const itemId of [480737,480738])assert.equal(smithAffixEntry({itemId,smithAffixes:["extra.hpRate"]},0).effects[0][1],10);
});
test("阿斯特莉亞鎧甲的種族與屬性增傷雙向限制，清除中間欄不能繞過",()=>{
 for(const itemId of [15367,450385])for(const [x,y] of [["damage","magicDamage"],["magicDamage","damage"]]){
  const item={itemId,uid:"a",smithAffixes:["extra.hp","affinity."+x+"Race.dragon"]};
  const w={inventory:[item],raidMaterials:{6671:1,1000397:1}};
  const change=(wallet,j,id)=>smithAffixChange(wallet,"a",new Set(),j,id);
  assert.equal(smithAffixOptions(item,2).length,18);
  assert.throws(()=>change(w,2,"affinity."+y+"Element.fire"));
  const set=change(w,2,"affinity."+x+"Element.fire");
  const cleared=change(set,1,null);
  assert.throws(()=>change(cleared,1,"affinity."+y+"Race.dragon"));
  assert.equal(change(cleared,1,"extra.delay").raidMaterials[6671],0);
  assert.equal(change(w,2,"rates.meleeResistance").raidMaterials[1000397],0);
 }
});
