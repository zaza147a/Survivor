// Isolate each chest artifact with identical rolls. The attack and spell use
// the built TWRO paths before the last integer rounding and HP cap.
import assert from "node:assert/strict";

export function auditArtifacts(q,app,events){
  const c=q.survivorPreviewCharacter("swordsman");
  c.level=99;
  Object.assign(c.stats,{str:90,dex:60,int:90});
  const game=new q.Is(app,q.Oc(c),{},q.yg(c),events,"prontera");
  try{
    const target=game.spawnEnemy("poring",1,false,{x:game.player.x+32,y:game.player.y});
    function sample(){
      const s=game.stats;
      return {
        multiplier:game.damageMultiplier(),
        ordinary:q.survivorTaiwanBasicDamage(game,target,{src:game.basicAttack},{critical:false,profile:{multiplier:1}}),
        critical:q.survivorTaiwanBasicDamage(game,target,{src:game.basicAttack},{critical:true,profile:{multiplier:1}}),
        magic:q.survivorTaiwanMagicDamage(game,target,{src:"firebolt",survivorAttackKind:"magic",survivorTaiwanRatio:1,element:"Fire"}),
        critChance:s.critChance,critMult:s.critMult,area:s.areaMult,hp:s.maxHp,
        flee:s.ext.renewalDerived.flee,def:s.ext.renewalDerived.hardDef,
        zeny:s.zenyMult,exp:s.expMult,drop:(s.ext.runDrop??0)+(s.ext.artifactDrop??0),armor:s.ext.runArmor??0,cast:s.castHaste,poison:s.ext.runPoison??0
      };
    }
    game.stats.ext.renewalMaximize=true;
    const baseline=sample(),rows=[];
    const average=s=>s.ordinary*(1-s.critChance)+s.critical*s.critChance;
    const artifacts=Object.values(q.Rs).filter(item=>item.slot==="deity");
    assert.equal(artifacts.length,13);
    const offensive=new Set(["g_war","g_executioner","g_might","g_thought","g_memory","g_binding","g_torment","g_trickery"]);
    for(const count of [1,10,12,20,50]){
      for(const item of artifacts){
        const vals=Array(count).fill(15);
        game.runItems.grant({slot:item.slot,item:item.id,vals,quality:2});
        game.recomputeStats();
        game.stats.ext.renewalMaximize=true;
        const stats=sample();
        assert.ok(stats.magic>0&&stats.critical>0,item.id);
        const row={item:item.id,count,text:q.so.itemText(item,vals),stats};
        if(item.id==="g_trickery"){
          const activate=()=>game.addBuff("dodgeDmg",game.stats.ext.dodgeDmg,q.CP,item.id);
          game.time+=1;
          activate();
          row.active=sample();
          game.time+=2;
          activate();
          game.time+=q.CP-.1;
          assert.equal(sample().multiplier,row.active.multiplier);
          game.time+=.2;
          assert.equal(sample().multiplier,stats.multiplier);
        }
        const result=row.active??stats;
        row.basicGain=average(result)/average(baseline)-1;
        row.magicGain=result.magic/baseline.magic-1;
        if(offensive.has(item.id)){
          assert.ok(row.basicGain<=3.01&&row.magicGain<=3.01,item.id);
          if(count>=12){
            assert.equal(result.multiplier,item.id==="g_trickery"?2.3:item.id==="g_war"?2.1:2,item.id);
            assert.ok(row.basicGain>=1-1e-9&&row.magicGain>=1-1e-9,item.id);
            assert.ok(item.capped(count*15),item.id);
          }
        }
        rows.push(row);
      }
    }
    const at=(id,count=10)=>rows.find(r=>r.item===id&&r.count===count);
    assert.ok(at("g_executioner").stats.critical>baseline.critical);
    assert.equal(at("g_wind").stats.flee,baseline.flee+50);
    assert.equal(at("g_trickery",50).active.multiplier,2.3);
    assert.equal(at("g_binding",50).stats.multiplier,2);
    assert.equal(at("g_war",50).stats.multiplier,2.1);
    for(const points of [90,180,750]){
      const stats={ext:{},critChance:0};
      q.Rs.g_war.apply(stats,points);
      assert.equal(stats.critChance,0);
      assert.equal(stats.ext.runHitDamage,points===90 ? 10:20);
      assert.equal(stats.ext.artifactDamage,points===90 ? .55:1.1);
    }

    assert.equal(at("g_torment",20).stats.poison,2.5);
    assert.equal(at("g_trickery",20).stats.multiplier,1);
    assert.equal(at("g_trickery",10).active.multiplier,1+108.33/100);
    assert.equal(at("g_war",10).stats.multiplier,1+91.67/100);
    assert.equal(at("g_binding",10).stats.multiplier,1+83.33/100);
    assert.equal(at("g_bulwark",50).stats.armor,.4);
    const use=(id,vals)=>{
      const item=q.Rs[id];
      game.runItems.grant({slot:item.slot,item:id,vals,quality:2});
      game.recomputeStats();
    };
    const strike=game.configureWeapon(q.we.magnum.create());
    game.weapons.push(strike);
    const up=game.sharedUpgrades(strike).up,prev=up.dmg,baseDmg=game.skillMod(strike.id).dmg;
    const blocked=new Set([...strike.upgradeAspects().filter(k=>k!=="dmg"),...strike.effects.map(e=>"effect:"+e.key)]);
    const roll=quality=>strike.rollPart(quality,undefined,false,Infinity,false,blocked,game);
    up.dmg=0;
    assert.deepEqual([0,1,2,3,4,5].map(i=>roll(i).amount),[.09,.1,.12,.13,.15,.15]);
    // Count only damage picks on this weapon. Base skill and gear stay outside the curve.
    const targets=new Map([[19,1.9],[20,2],[21,2+1/12],[25,2.25],[100,2+8/17],[300,2+28/57],[400,2+38/77]]);
    for(let i=1;i<=400;i++){
      const part=roll(1);
      assert.equal(part.aspect,"dmg");
      up.dmg+=part.amount;
      if(targets.has(i))assert.ok(Math.abs(strike.mod(game).dmg-baseDmg-targets.get(i))<1e-9,"damage pick "+i);
    }
    assert.equal(roll(0).aspect,"dmg");
    up.dmg=prev;
    for(const id of ["p_cd","b_cd"]){
      game.runItems.slots.clear();
      use(id,[1.25]);
      assert.equal(q.survivorRunAspdRate(game),25);
      assert.equal(q.survivorDelayRate(game,strike),.5);
      use(id,[1.25,1.25]);
      assert.equal(q.survivorRunAspdRate(game),50);
      assert.equal(q.survivorDelayRate(game,strike),1);
      assert.equal(q.survivorAllowsPaceCard(game,strike),false);
    }
    game.weapons.pop();
    const snapshot=()=>{
      const s=game.stats;
      return {...s,...s.ext,...s.ext.renewalDerived};
    };
    game.runItems.slots.clear();
    game.recomputeStats();
    const plain=snapshot(),items=[];
    for(const item of Object.values(q.Rs)){
      game.runItems.slots.clear();
      const vals=[item.range[1]];
      use(item.id,vals);
      const diff=Object.entries(snapshot()).filter(([k,v])=>Number.isFinite(v)&&plain[k]!==v).map(([k])=>k);
      const text=q.so.itemText(item,vals);
      assert.ok(text&&!/undefined|NaN/.test(text),item.id);
      items.push({id:item.id,text,diff});
    }
    assert.deepEqual(items.filter(r=>!r.diff.length),[]);
    // Sample the five chest qualities at base discovery. Count the initial grant.
    let seed=12345;
    const draw=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const averages=[];
    assert.equal(items.length,53);
    for(const item of Object.values(q.Rs)){
      if(item.id==="p_greed")continue;
      const mixed=["g_avarice","b_plenty"].includes(item.id);
      const capped=n=>mixed?item.text(n).includes("掉寶率 +200%"):item.capped(n);
      let total=0;
      for(let run=0;run<500;run++){
        let n=0,count=0;
        while(!capped(n)&&count<80){
          const r=draw()*101.1,quality=r<55?0:r<80?1:r<93?2:r<99.6?3:4;
          const [lo,hi]=item.range,value=lo+(hi-lo)*quality/4;
          n+=item.unit?Math.round(value):value;
          count++;
        }
        total+=count;
      }
      const average=total/500;
      if(mixed||["p_discovery","e_surprise","g_wisdom"].includes(item.id)){
        assert.ok(average>=29&&average<=32,item.id+" "+average);
        console.log("SHARED_DROP_PACE",item.id,average);
      }else assert.ok(average>=14&&average<=16.5,item.id+" "+average);
      averages.push(average);
      assert.equal(item.capped(10000),!mixed,item.id);
      if(!mixed)assert.equal(item.text(10000),item.text(20000),item.id);
    }
    console.log("CHEST_PACE",averages.length,Math.min(...averages),Math.max(...averages));
    game.runItems.slots.clear();
    game.recomputeStats();
    use("e_dmg",Array(5).fill(.1));
    assert.equal(game.damageMultiplier(),1.5);
    use("g_binding",Array(20).fill(15));
    assert.equal(game.damageMultiplier(),3);
    use("e_dmg",Array(15).fill(.2));
    assert.equal(game.damageMultiplier(),4,"+100% shared damage and +100% independent artifact");
    use("p_dmg",[.4]);
    assert.equal(game.damageMultiplier(),4);
    game.runItems.slots.clear();
    use("p_dmg",[.4]);
    game.stats.ext.renewalMaximize=true;
    const withPotion=sample();
    use("g_binding",Array(20).fill(15));
    game.stats.ext.renewalMaximize=true;
    const combined=sample();
    assert.ok(Math.abs(combined.magic/withPotion.magic-2)<1e-9);
    assert.ok(Math.abs(combined.ordinary/withPotion.ordinary-2)<1e-9);
    game.runItems.slots.clear();
    game.recomputeStats();
    q.setChestUi({preferences:{chestRules:{},chestPriorities:{},skillRules:{},priorities:{}}});
    const damage=()=>["melee","ranged"].map(range=>q.survivorDamageAfterDefense(game,target,500,
      {src:"magnum",survivorAttackKind:"weapon",survivorWeaponRange:range})).concat(
      ["Fire","Water","Neutral"].map(element=>q.survivorTaiwanMagicDamage(game,target,
        {src:"firebolt",survivorAttackKind:"magic",survivorTaiwanRatio:2,element,survivorSkillMatk:500})));
    const normal=damage();
    assert.ok(normal.every(n=>n>0));
    for(const [id,field,index] of [["e_melee","chestMelee",0],["e_ranged","chestRanged",1],["e_magic","chestMagic",2]]){
      const item=q.Rs[id];
      assert.equal(item.slot,"elixir");
      assert.deepEqual([...item.range],[1/18,1/9]);
      assert.match(item.text(2),/100%/);
      game.runItems.slots.clear();
      use(id,[.1]);
      assert.equal(game.stats.ext[field],10);
      assert.ok(!game.chestOpts().banished.has(id));
      use(id,Array(15).fill(.1));
      assert.equal(game.stats.ext[field],100);
      assert.ok(game.chestOpts().banished.has(id));
      const boosted=damage();
      for(const [i,n] of normal.entries()){
        if(Math.min(i,2)===index)assert.ok(boosted[i]>n,id+" "+i+" "+boosted+" vs "+normal);
        else assert.equal(boosted[i],n,id+" leak "+i);
      }
      game.recomputeStats();
      assert.deepEqual(damage(),boosted);
      game.runItems.slots.clear();
      game.recomputeStats();
      assert.deepEqual(damage(),normal);
    }
    use("g_might",[15]);
    const panel=new Map(q.survivorRunPanelRows(game.stats,game));
    for(const key of ["str","agi","vit","int","dex","luk"]){
      const base=c.stats[key],bonus=Math.round((game.stats[key]-base)*100)/100;
      assert.equal(panel.get(key.toUpperCase()),base+" + "+bonus);
    }
    for(const key of ["POW","STA","WIS","SPL","CON","CRT","DEF","MDEF"])assert.match(panel.get(key),/^\d+ \+ \d+$/);
    game.runItems.slots.clear();
    game.recomputeStats();
    console.log("CHEST_SPECIALISTS_AND_RO_STATS_OK");
    assert.deepEqual([...q.Rs.e_critdmg.range],[2/18,2/9]);
    const checkFallback=(blocked,next)=>{
      const job=game.classDef.id;
      const prefs={autoCards:true,chestRules:{[job]:{[blocked]:{star:true}}},chestPriorities:{[job]:[blocked,next]},skillRules:{},priorities:{}};
      q.setChestUi({preferences:prefs});
      const hand=[blocked,next].map(item=>({item,slot:q.Rs[item].slot,quality:2,value:q.Rs[item].range[0]}));
      assert.equal(q.survivorChooseChestCard(game,hand),hand[1],blocked+" must yield to "+next);
      assert.ok(!game.rollChest().some(card=>card.item===blocked));
      const fresh=q.survivorChooseChestCard(game,hand.slice(0,1));
      assert.ok(fresh&&!game.chestOpts().banished.has(fresh.item),"redraw when only capped offers remain");
    };
    for(const id of ["p_dmg","e_dmg","b_dmg"])assert.deepEqual([...q.Rs[id].range],[1/18,1/9]);
    use("p_dmg",Array(4).fill(.1));
    use("e_dmg",Array(4).fill(.1));
    use("b_dmg",[.1]);
    assert.equal(game.stats.ext.chestDamage,90);
    assert.ok(!game.chestOpts().banished.has("e_dmg"));
    assert.equal(q.survivorChestText(game,q.Rs.p_dmg,Array(4).fill(.1),.11)[0],"傷害 +100%（共用上限 100%）");
    use("b_dmg",[.1,.11]);
    assert.equal(game.stats.ext.chestDamage,100);
    assert.ok(Math.abs(game.damageMultiplier()-2)<1e-8);
    for(const id of ["p_dmg","e_dmg","b_dmg"])assert.ok(game.chestOpts().banished.has(id));
    assert.ok(!game.chestOpts().banished.has("g_binding"));
    for(const id of ["p_dmg","e_dmg","b_dmg"])checkFallback(id,"g_binding");
    game.runItems.slots.clear();
    use("e_critdmg",Array(4).fill(.12));
    assert.equal(game.stats.ext.runCritical,48);
    assert.ok(!game.chestOpts().banished.has("e_critdmg"));
    use("g_executioner",Array(20).fill(15));
    use("e_critdmg",Array(15).fill(.12));
    assert.equal(game.stats.ext.runCritical,200);
    assert.ok(!game.chestOpts().banished.has("e_critdmg"));
    use("e_critdmg",Array(18).fill(.12));
    assert.equal(game.stats.ext.chestCritical,200);
    assert.equal(game.stats.ext.runCritical,220);
    assert.ok(Math.abs(game.stats.critMult-plain.critMult-2.2)<1e-8);
    assert.ok(game.chestOpts().banished.has("e_critdmg"));
    checkFallback("e_critdmg","p_hp");
    game.runItems.slots.clear();
    use("e_surprise",[.2,.2,.2]);
    use("b_plenty",[.15,.15]);
    assert.equal(game.stats.ext.runDrop,.9);
    use("b_plenty",[.15,.15,.2]);
    assert.equal(game.stats.ext.dropPoints,110);
    assert.ok(!game.chestOpts().banished.has("e_surprise"));
    use("e_surprise",Array(5).fill(.2));
    assert.equal(game.stats.ext.runDrop,1.5);
    assert.ok(!game.chestOpts().banished.has("e_surprise"));
    use("g_wisdom",Array(15).fill(12));
    assert.equal(game.stats.ext.dropPoints,200);
    assert.ok(game.chestOpts().banished.has("g_wisdom"));
    checkFallback("e_surprise","b_plenty");
    checkFallback("p_discovery","b_plenty");
    for(const [id,v] of [["g_avarice",12],["g_wisdom",12],["b_plenty",1/15],["p_discovery",1/15],["e_surprise",1/15]]){
      game.runItems.slots.clear();
      use(id,Array(29).fill(v));
      assert.equal(game.stats.ext.dropPoints,193.33);
      use(id,Array(30).fill(v));
      assert.equal(game.stats.ext.dropPoints,200);
      assert.ok(game.chestOpts().banished.has("e_surprise"));
    }
    game.runItems.slots.clear();
    use("p_discovery",Array(12).fill(.1));
    use("e_surprise",Array(7).fill(.1));
    assert.equal(game.stats.ext.dropPoints,190);
    assert.equal(q.survivorChestText(game,q.Rs.e_surprise,Array(7).fill(.1),.05)[0],"掉寶率 +195%（共用上限 200%）");
    use("g_wisdom",[18]);
    assert.equal(game.stats.ext.dropPoints,200);
    assert.ok(!game.chestOpts().banished.has("g_wisdom"));
    game.runItems.slots.clear();
    use("g_wisdom",Array(15).fill(12));
    assert.equal(game.stats.ext.dropPoints,100);
    const wisdomExp=game.stats.expMult;
    assert.ok(Math.abs(wisdomExp-plain.expMult-.8)<1e-8);
    assert.ok(!game.chestOpts().banished.has("g_wisdom"));
    assert.ok(q.survivorChestText(game,q.Rs.g_wisdom,Array(15).fill(12),12).some(line=>line.includes("掉寶率 +106.67%")));
    use("g_wisdom",Array(30).fill(12));
    assert.equal(game.stats.expMult,wisdomExp);
    assert.ok(game.chestOpts().banished.has("g_wisdom"));
    assert.equal(game.stats.ext.dropPoints,200);
    game.runItems.slots.clear();
    use("b_plenty",Array(10).fill(.1));
    for(const [points,pct] of [[10,5.56],[15,8.33],[20,11.11]]){
      use("g_avarice",[points]);
      assert.equal(Math.round(game.stats.ext.artifactDrop*10000),Math.round(pct*100));
      assert.ok(q.Rs.g_avarice.text(points).includes("掉寶率 +"+pct+"%"));
    }
    use("b_plenty",Array(14).fill(.1));
    use("g_avarice",Array(9).fill(12));
    assert.equal(game.stats.ext.dropPoints,200);
    use("b_plenty",Array(10).fill(.1));
    use("g_avarice",Array(6).fill(12));
    assert.equal(sample().drop,1.4);
    use("g_avarice",Array(15).fill(12));
    assert.equal(sample().drop,2);
    use("g_avarice",Array(20).fill(15));
    assert.equal(sample().drop,2);
    assert.equal(game.stats.ext.runDrop,1);
    const previous=game.stats.zenyMult;
    for(const id of ["p_discovery","e_surprise"])assert.ok(game.chestOpts().banished.has(id));
    for(const id of ["b_plenty","g_avarice"]){
      assert.ok(!game.chestOpts().banished.has(id));
      assert.ok(!/Infinity|NaN/.test(q.Rs[id].text(500)));
      const card=game.runItems.rollSlot(q.Rs[id].slot,game.deityLearned(),game.chestOpts());
      assert.equal(card?.item,id);
      assert.ok(card,id);
      assert.equal(q.survivorChooseChestCard(game,[card]),card);
      game.chooseChest(card);
      assert.equal(game.stats.ext.dropPoints,200);
      assert.equal(sample().drop,2);
      assert.ok(q.survivorChestText(game,q.Rs[id],game.runItems.slots.get(q.Rs[id].slot).vals,0).some(line=>line.includes("掉寶率 +200%")));
    }
    assert.ok(game.stats.zenyMult>previous);
    game.runItems.slots.clear();
    game.recomputeStats();
    const ids=["p_cast","e_cast","b_cast"];
    const rules=Object.fromEntries(Object.keys(q.Rs).map(id=>[id,ids.includes(id)?{cap:2}:{banned:true}]));
    q.setChestUi({preferences:{chestRules:{[game.classDef.id]:rules},chestPriorities:{},skillRules:{},priorities:{}}});
    assert.deepEqual(game.rollChest(),[]);
    game.loadout.survivorAttackRanks={firebolt:5};
    const first=game.rollChest();
    console.log("CAST_BEFORE_SKILL",first.map(card=>card.item));
    assert.deepEqual(first.map(card=>card.item).sort(),ids.slice().sort());
    const bolt=game.configureWeapon(q.we.firebolt.create());
    game.weapons.push(bolt);
    game.openingCost=0;
    for(const id of ids){
      const hand=game.rollChest();
      const card=hand.find(c=>c.item===id);
      assert.ok(card,id);
      assert.equal(q.survivorChooseChestCard(game,[card]),card);
      const before=bolt.finalCastTime(game);
      game.chooseChest(card);
      assert.ok(bolt.finalCastTime(game)<before,id);
      const next=game.rollChest().find(c=>c.slot===card.slot);
      assert.equal(next.item,id);
      assert.equal(next.refine,1);
      game.chooseChest(next);
      assert.ok(!game.rollChest().some(c=>c.slot===card.slot));
    }
    game.runItems.slots.clear();
    for(const id of ["p_hp","e_hp","b_dmg"])use(id,[.1]);
    assert.deepEqual(game.rollChest(),[],"occupied slots cannot switch items");
    q.setChestUi(null);
    game.runItems.slots.clear();
    game.recomputeStats();
    assert.ok(!q.Rs.b_double);
    target.hp=target.maxHp=1e6;
    game.stats.doubleChance=1;
    assert.ok(bolt.release(game,{kind:"enemy",e:target}));
    assert.ok(!bolt.echo);
    game.recomputeStats();
    function incoming(kind){
      game.hp=game.stats.maxHp;
      const before=game.hp;
      game.hurtPlayer(500,null,false,undefined,false,false,kind==="magic",kind);
      return before-game.hp;
    }
    const physical=incoming("weapon"),magic=incoming("magic");
    use("g_bulwark",Array(10).fill(15));
    use("p_armor",[5,5]);
    use("e_armor",[.05,.05,.05]);
    for(const [kind,base] of [["weapon",physical],["magic",magic]]){
      const taken=incoming(kind);
      console.log(kind,base,taken);
      assert.ok(base>0&&Math.abs(base*.6-taken)<=1,kind);
    }
    return {baseline,rows,items};
  }finally{q.setChestUi(null);game.destroy()}
}
