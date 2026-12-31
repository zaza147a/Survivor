import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const read=name=>readFileSync(new URL("./survivor-"+name+".js",import.meta.url),"utf8");
const rules=read("renewal-skills");
const source=["rune-data","runes","rune-defense","rune-auras","weapon-rules","loadout-tools"].map(read).join("\n")+
 "\n"+rules.slice(rules.indexOf("function survivorSupportPreferenceKey"),rules.indexOf("function survivorPersistentBuff"));
function fixture(extra={}){
 const we={fire:{name:"火箭術"},ice:{name:"冰箭術"},ward:{name:"護盾",needsShield:true},bow:{name:"射擊",weapons:["弓"]},
  ro_so_firewalk:{name:"火焰步"},ro_so_electricwalk:{name:"電流步"},blessing:{name:"天使之賜福"}};
 const v={structuredClone,we,survivorRenewal:{fire:{key:"AG_CRIMSON_ARROW"},ice:{key:"AG_CRYSTAL_IMPACT"}},
  upperNames:{arch_mage:"禁咒魔導士"},survivorEntrySupports:new Set(["blessing"]),survivorAutomaticSupport:id=>id.startsWith("ro_so_"),
  survivorAttackCard:id=>["fire","ice","bow","ward"].includes(id),kt:id=>"武器"+id,jt:id=>"卡片"+id,smithAffixEntry:()=>null,
  enchantEntry:()=>null,Rs:{hat:{name:"帽子"}},d:s=>s,survivorExportStones:()=>[],survivorRuneRows:p=>[{slot:"核心",name:p.one?.core,details:p.one?.pair}],
  ...extra};
 return runInNewContext(source+"\n;({svCopyAreas,svBuildDiff,svCaptureBuild,svCheckBuild})",v);
}
const api=fixture();
function profiles(){
 return {
  normal:{autoCards:true,skillRules:{fire:{star:true}},priorities:["fire"],aspectPriorities:["cd"],chestPriorities:["hat"],chestRules:{ring:{banned:true}},
   skills:{attackDisabled:["ice"],supportDisabled:["blessing"],supportPriorities:["ro_so_firewalk"],ancillaEnabled:true,climaxLevel:3,
    castRules:{basic:{priority:4},fire:{interval:2},ro_so_firewalk:{priority:3},blessing:{priority:1}}}},
  custom:{autoCards:false,skillRules:{},priorities:[],aspectPriorities:[],chestPriorities:["ring"],chestRules:{},
   skills:{attackDisabled:[],supportDisabled:[],supportPriorities:[],ancillaEnabled:false,climaxLevel:null,castRules:{ice:{priority:1},ro_so_electricwalk:{priority:1}}}}
 };
}
test("two-way category copies keep the source immutable and replace only selected fields",()=>{
 const p=profiles(),before=structuredClone(p);
 const copied=api.svCopyAreas(p,"normal",["attack","chest"]);
 assert.deepEqual(copied.normal,before.normal);
 assert.deepEqual(copied.custom.skills.castRules,{basic:{priority:4},fire:{interval:2},ro_so_electricwalk:{priority:1}});
 assert.deepEqual(copied.custom.skills.attackDisabled,["ice"]);
 assert.deepEqual(copied.custom.skills.supportDisabled,[]);
 assert.deepEqual(copied.custom.chestRules,p.normal.chestRules);
 assert.equal(copied.custom.autoCards,false);
 assert.deepEqual(copied.custom.skillRules,{});
 copied.custom.chestRules.ring.banned=false;
 assert.equal(copied.normal.chestRules.ring.banned,true);
 const reverse=api.svCopyAreas(p,"custom",["support","cards","auto"]);
 assert.deepEqual(reverse.normal.skills.castRules,{basic:{priority:4},fire:{interval:2},ro_so_electricwalk:{priority:1}});
 assert.equal(reverse.normal.skills.climaxLevel,null);
 assert.equal(reverse.normal.skills.ancillaEnabled,false);
 assert.deepEqual(reverse.normal.priorities,[]);
 assert.deepEqual(reverse.normal.skillRules,{});
 assert.equal(reverse.normal.autoCards,false);
 assert.deepEqual(reverse.normal.chestRules,p.normal.chestRules);
 assert.deepEqual(p,before);
});
test("all five categories include automatic basic attacks and permit explicit empty settings",()=>{
 const p=profiles();
 assert.deepEqual(api.svCopyAreas(p,"normal",["attack","support","auto","cards","chest"]).custom,p.normal);
 assert.throws(()=>api.svCopyAreas(p,"normal",[]));
 assert.throws(()=>api.svCopyAreas(p,"unknown",["chest"]));
 assert.throws(()=>api.svCopyAreas(p,"custom",["invalid"]));
});
test("comparison is read-only and reports gear, stat deltas, skills and runes independently",()=>{
 const p=profiles();
 const a={gear:{weapon:{id:1,uid:"one",cards:[10],refine:5}},cardProfiles:p,
  build:{values:{HIT:110,STR:50},custom:{attacks:{ice:2},supports:{}}},runes:{one:{core:15,pair:"短"}}};
 const b=structuredClone(a);b.gear.weapon.cards[0]=20;b.build.values.HIT=120;b.build.custom.attacks={fire:3};b.runes.one.core=16;
 b.cardProfiles.custom.skills.castRules.ice.priority=7;
 b.cardProfiles.normal.skillRules.fire.aspectCaps={dmg:0};
 b.cardProfiles.normal.chestRules.hat={star:true};
 const before=structuredClone([a,b]),report=api.svBuildDiff(a,b);
 assert.equal(report.get("能力值").length,1);
 assert.equal(report.get("能力值")[0].right,120);
 assert.match(report.get("裝備")[0].right,/卡片20/);
 assert.equal(report.get("自創技能").length,3);
 assert.match(report.get("普通選卡與寶箱")[0].right,/傷害放逐/);
 assert.match(report.get("普通選卡與寶箱")[1].label,/帽子/);
 assert.match(report.get("普通選卡與寶箱")[1].right,/星標/);
 assert.equal(report.get("符文與光環")[0].left,"15\n短");
 assert.deepEqual([a,b],before);
 assert.equal(api.svBuildDiff(a,a).size,0);
 assert.ok(!api.svBuildDiff(a,{gear:{}}).has("能力值"));
 const old=structuredClone(a);delete old.gear.weapon.refine;
 assert.ok(!api.svBuildDiff(a,old).has("裝備"));
});
test("invalid gear, unavailable casts, song conflicts, duplicate cores and invalid aura are evaluated using live rules",()=>{
 const p=profiles(),hero={id:"a",level:285,upperJob:"arch_mage",newPayonEnabled:true};
 const raw={one:{core:15,pair:""},two:{core:15,pair:""},aura:{core:"孤怒",pair:""},defense:{core:"盾",pair:"快"}};
 const overrides={yg:()=>({weapon:{wtype:"杖"},survivorAttackRanks:{fire:5},survivorSupportRanks:{ro_so_firewalk:1}}),
  survivorKnownRanks:()=>({fire:5,ice:5,ward:5,bow:5}),svCardClassId:()=>"mage",
  survivorUi:{cardProfiles:()=>p},survivorConfiguredSupportRanks:()=>({ro_so_firewalk:1,ro_so_electricwalk:1}),
  Pt:()=>({customRunes:{a:raw}}),Rs:{}};
 const check=fixture(overrides).svCheckBuild;
 const details=check(hero,true);
 assert.equal(details.filter(([label])=>label==="裝備").length,2);
 const topics=Array.from(details,x=>x[0]);
 for(const label of ["技能","增益互斥","攻擊二","防禦符文","光環"])assert.ok(topics.includes(label),label);
 assert.ok(!topics.includes("攻擊一"));
 assert.ok(!check(hero,false).some(([k])=>k==="光環"));
 assert.ok(check({...hero,level:280},true).some(([k])=>k==="符文"));
 raw.one.core=16;
 assert.ok(check(hero,true).some(([topic,text])=>topic==="攻擊一"&&text.includes("未生效")));
 raw.one.pair="咒球";
 assert.ok(check(hero,true).some(([topic,text])=>topic==="符文"&&text.includes("孔數")));
});
