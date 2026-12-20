import test from "node:test";
import assert from "node:assert/strict";
import book from "./survivor-enchants.json" with {type:"json"};
import {enchantChange,enchantOptions,enchantSlots,enchantText,enchantApply} from "./survivor-enchant.mjs";
import {capsuleProcStats,capsuleUpgrade,capsuleGearEffects,capsuleResistance,capsuleTimeProc,capsuleLifeTick} from "./survivor-capsule.mjs";

const gear={uid:"test",itemId:470441,refine:12,equipmentGrade:"A",cards:[4005],affixes:[{stat:"agi",value:5}],safe:true};
const wallet={inventory:[gear],raidMaterials:{1000397:2,6671:1},zeny:70};
const change=(w,index,id)=>enchantChange(w,"test",new Set(),index,id);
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
  assert.equal(Object.keys(book.targets).length,99);
  for(const itemId of Object.keys(book.targets)){
    const item={itemId:Number(itemId)};
    for(const [index,slot] of enchantSlots(item).entries()){
      assert.ok(enchantOptions(item,index).some(o=>o.effects.length),itemId);
      const seen=new Set();
      for(const [mat,...ids] of slot){
        assert.ok([6607,6671,6752,6423,1000397].includes(mat));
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
            for(let j=step;j<=(condition==="refine"?inst.refine:traits[condition]);j+=step)times++;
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
