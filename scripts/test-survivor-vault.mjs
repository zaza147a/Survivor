import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {shadowMove,shadowStock,shadowGear,shadowChange} from "./survivor-shadow.mjs";
import shadowBook from "./survivor-shadow.json" with {type:"json"};
import {switchJob,progressionJob,upperNames} from "./survivor-ro-job-progress.mjs";
const src=["rune-data","rune-defense","rune-auras","runes","vault"].map(name=>
 readFileSync(new URL("./survivor-"+name+".js",import.meta.url),"utf8")).join("\n");
let account;
const vaultGlobals={
 structuredClone,shadowMove,shadowGear,shadowStock,shadowBook,progressionJob,switchJob,
 shadowBallView:{"-3":"master"},shadowMaterialName:x=>x===-3||x===1001253,
 Ae:{1201:{}},Lo:(c,i)=>!i.owner||i.owner===c.id,upperNames,Pt:()=>structuredClone(account),Yo:w=>{account=w},gauntletMode:g=>g.mode,La:()=>"劍士",_e:x=>x,
 costumeState:(w,c)=>w.capsuleState.wardrobe[c.id].swordsman,shadowAllowed:()=>true,
 shadowRoute:c=>c.job,kt:String,jt:String,enchantCompatible:()=>true,survivorCleanEquipment:()=>false,
 Xu(c,uid,j){const i=c.inventory.find(x=>x.uid===uid),id=i.cards[j];if(id)c.cards[id]=(c.cards[id]??0)+1;i.cards[j]=null},
 vb(c,uid,j,id){c.cards[id]--;c.inventory.find(x=>x.uid===uid).cards[j]=id}
};
const {svSaveSet,svApplySet,svMoveStorage,svRefs,runeJobPlan,runeCraft,runeBindPreviousJob,runeEquip}=runInNewContext(src+";({svSaveSet,svApplySet,svMoveStorage,svRefs,runeJobPlan,runeCraft,runeBindPreviousJob,runeEquip})",{...vaultGlobals});
function fixture(){
 const c={id:"hero",job:"swordsman",level:200,look:{gender:"m"},equipped:{weapon:"a"}};
 const w={inventory:[{uid:"a",itemId:1201,safe:true,cards:[4001,null],refine:11,enchantments:[123]}],cards:{},materials:{984:5},raidMaterials:{1001253:7,24882:3},
 capsuleState:{bag:{master:2},wardrobe:{hero:{swordsman:{stones:{head_top:"x"}}}},shadowWorn:{hero:{swordsman:{[shadowBook[24882].slot]:"s"}}},shadowItems:{s:{id:24882,uid:"s",owner:"hero",r:10,lines:["A"]}}}};
 return {w,c}
}
test("sets preserve independent snapshots and exchange real cards atomically",()=>{
 const {w,c}=fixture();svSaveSet(w,c,"one",0);
 const i=w.inventory[0];i.cards[0]=4002;i.enchantments[0]=124;i.refine++;
 w.capsuleState.shadowItems.s.lines[0]="B";w.capsuleState.wardrobe.hero.swordsman.stones={};
 svSaveSet(w,c,"two",1);
 const orig=structuredClone(w);
 const partial=svApplySet(w,c,0);
 assert.equal(partial.missing[0],"4001");assert.equal(partial.w.cards[4002],1);assert.equal(partial.next.equipped.weapon,"a");assert.equal(partial.w.inventory[0].cards[0],null);
 const empty=structuredClone(w);empty.inventory=[];empty.capsuleState.shadowItems={};
 const skipped=svApplySet(empty,c,0);assert.equal(skipped.missing.length,2);assert.equal(skipped.next.equipped.weapon,undefined);assert.equal(skipped.w.capsuleState.gearSets.hero[0].gear.weapon.uid,"a");
 assert.deepEqual(structuredClone(w),orig);
 w.cards[4001]=1;
 const a=svApplySet(w,c,0).w;
 assert.equal(a.inventory[0].refine,12);assert.equal(a.inventory[0].cards[0],4001);assert.equal(a.cards[4002],1);
 assert.equal(a.inventory[0].enchantments[0],123);assert.equal(a.capsuleState.shadowItems.s.lines[0],"A");
 assert.equal(a.capsuleState.wardrobe.hero.swordsman.stones.head_top,"x");
 assert.equal(a.raidMaterials[1001253],7);assert.equal(svApplySet(a,c,1).w.inventory[0].cards[0],4002);
 for(let n=2;n<10;n++)svSaveSet(w,c,"set"+n,n);
 assert.throws(()=>svSaveSet(w,c,"11",10),/10/);
});
test("shared storage moves counts and equipment only once, protects only referenced sets",()=>{
 let {w,c}=fixture();const d={...c,id:"alt",equipped:{}};
 const move=(take,key,n=1,yes=true)=>svMoveStorage(w,take?d:c,[c,d],take,key,n,()=>yes);
 svSaveSet(w,c,"one",0);
 assert.throws(()=>move(false,"ga"));c.equipped={};
 svSaveSet(w,c,"two",1);
 assert.equal(move(false,"ga",1,false),null);
 w=move(false,"ga");assert.equal(w.inventory.length,0);assert.equal(w.capsuleState.gearSets.hero[0].name,"two");
 w=move(true,"ga");assert.deepEqual(w.inventory[0],fixture().w.inventory[0]);assert.throws(()=>move(true,"ga"));
 assert.throws(()=>move(false,"is"));w.capsuleState.shadowWorn={};
 w=move(false,"is");w=move(true,"is");assert.equal(w.capsuleState.shadowItems.s.owner,d.id);assert.equal(w.capsuleState.shadowItems.s.lines[0],"A");
 for(const k of ["s24882-0","materials:984","bag:master","raidMaterials:1001253"]){
  assert.throws(()=>move(false,k,0));assert.throws(()=>move(false,k,1.5));assert.throws(()=>move(false,k,20));
  w=move(false,k,2);w=move(true,k,2);assert.throws(()=>move(true,k));
 }
 assert.equal(w.raidMaterials[24882],3);assert.equal(w.materials[984],5);assert.equal(w.capsuleState.bag.master,2);
});
test("an unenchanted shadow keeps its uid when referenced",()=>{
 const {w,c}=fixture();delete w.capsuleState.shadowItems.s.lines;svSaveSet(w,c,"one",0);
 shadowChange(w,c,shadowBook[24882].slot,null);assert.ok(w.capsuleState.shadowItems.s);
 assert.equal(svRefs(w,new Set(["s"])).length,1);
});

test("a set returns to a saved job and never creates a locked promotion",()=>{
 const {c,w}=fixture();Object.assign(c,{jobLevel:12,jobExp:10,roSkills:{},stats:{str:15},jobProgress:{}});
 svSaveSet(w,c,"one",0);
 const mage=switchJob(c,"mage");
 const {next}=svApplySet(w,mage,0);
 assert.equal(next.job,"swordsman");assert.equal(next.jobLevel,12);assert.equal(next.equipped.weapon,"a");
 w.capsuleState.gearSets.hero[0].job="knight";
 assert.throws(()=>svApplySet(w,mage,0),/職業/);
});

test("two sets transfer one physical card, respecting other characters",()=>{
 let {w,c}=fixture();svSaveSet(w,c,"A",0);
 w.inventory[0].cards[0]=null;
 w.inventory.push({...w.inventory[0],uid:"b",cards:[4001,null]});
 c.equipped.weapon="b";svSaveSet(w,c,"B",1);
 const alt=svApplySet(w,c,0,[{id:"alt",equipped:{weapon:"b"}}]);
 assert.equal(alt.missing.length,1);assert.equal(alt.w.inventory[1].cards[0],4001);
 for(const i of [0,1,0,1]){
  const result=svApplySet(w,c,i);
  w=result.w;c=result.next;
  assert.equal(result.missing.length,0);assert.equal(w.inventory[i].cards[0],4001);
  assert.equal(w.inventory[1-i].cards[0],null);assert.equal(w.cards[4001],0);
 }
});

function runeFixture(){
 const {w,c}=fixture();
 Object.assign(c,{newPayonEnabled:true,level:285,job:"wizard",upperJob:"arch_mage",advanced:true,rebirths:2,rebirthJob:"wizard",
  jobLevel:55,roSkills:{},highProgress:{mage:{level:50}},otherRoutes:{hunter:{archer:{level:50},hunter:{level:50,upperJob:"windhawk",skills:{}}}}});
 const hunter=switchJob(c,"hunter",true,"hunter");
 assert.equal(hunter.upperJob,"windhawk");
 const holes={one:3,two:2,defense:2,aura:2};
 w.customRunes={hero:{holes,threshold:0,one:{core:15,pair:"暴咒聚"},two:{core:16,pair:"聚"},
  defense:{core:"盾",pair:"守"},aura:{core:"怒恨肉",pair:"啟",sand:true}},alt:{threshold:9}};
 w.raidMaterials[980203]=5;
 const archer={holes,threshold:7,one:{core:31,pair:"短觸",triggerIds:["a","b"]},two:{core:32,pair:"響"},
  defense:{core:"壁",pair:""},aura:{core:"雷",pair:""}};
 return {w,c,hunter,archer};
}
function remember(w,c,plan,action="save"){
 return runeCraft(w,c.id,plan,action,()=>0,1,null,c);
}
function cardSetFixture(){
 const {w,c,hunter}=runeFixture();
 const blank=()=>({autoCards:false,priorities:[],aspectPriorities:[],skillRules:{},chestPriorities:[],chestRules:{},
  skills:{attackDisabled:[],supportDisabled:[],supportPriorities:[],castRules:{},climaxLevel:null,ancillaEnabled:false}});
 const profiles={
  normal:{...blank(),autoCards:true,priorities:["shot"],aspectPriorities:["dmg"],skillRules:{shot:{star:true}},chestPriorities:["ring"]},
  custom:{...blank(),priorities:["bolt"],aspectPriorities:["cd"],chestPriorities:["hat"],chestRules:{ring:{banned:true}}}
 };
 Object.assign(profiles.normal.skills,{attackDisabled:["bolt"],supportPriorities:["focus","wind"],
  castRules:{shot:{priority:2,interval:0},focus:{priority:1,interval:.7}},climaxLevel:4});
 Object.assign(profiles.custom.skills,{supportDisabled:["wind","focus"],ancillaEnabled:true});
 const controls={},writes=[],preview=[],ds=new Map([["roster",JSON.stringify([c])]]);
 ds.getItem=ds.get;ds.setItem=ds.set;
 const Pt=()=>JSON.parse(ds.get("wallet")),Tn=()=>JSON.parse(ds.get("roster"));
 const ui={
  cardProfiles(hero,legacy){
   assert.equal(hero.upperJob,"windhawk");assert.equal(legacy,"class_hunter");
   return structuredClone(profiles);
  },
  applyCardProfiles(hero,legacy,value){
   assert.equal(Tn()[0].upperJob,"windhawk");
   writes.push([hero.upperJob,legacy,structuredClone(value)]);
  }
 };
 const env={...vaultGlobals,Pt,Tn,ds,Ir:"wallet",Cw:"roster",xa:k=>k,Qm:null,W:null,st:()=>Tn()[0],
  Oc:hero=>({id:"class_"+hero.job}),survivorUi:ui,confirm:()=>true,
  capsuleSave:data=>ds.set("wallet",JSON.stringify(data)),
  sd:rows=>ds.set("roster",JSON.stringify(rows.map(({inventory,cards,...row})=>row))),
  survivorExportStones:()=>[],survivorRuneRows:()=>[],
  windowStub:()=>({panel:{style:{},close(){}},body:{replaceChildren(){}},nav:{},say(){},
   el:(node,tag,text,cls)=>{
    if(cls==="sv-profile-skills")preview.push(text);
    return {setAttribute(){},dataset:{}};
   },act:(node,title,run)=>{controls[title]=run;return {}}})
 };
 const api=runInNewContext(src+";svWindow=windowStub;svSetNotice=()=>{};({svSetPanel,svSaveSet})",env);
 api.svSaveSet(w,hunter,"風鷹",0);
 env.capsuleSave(w);
 const open=()=>api.svSetPanel(c.id,()=>{});
 return {controls,writes,profiles,ui,env,open,blank,preview};
}
test("套組保留普通及自創的選卡、寶箱、技能攜帶及施放設定，跨職業切換後能明確覆蓋為空",()=>{
 const {controls,writes,profiles,env,open,blank}=cardSetFixture();
 const saved=structuredClone(profiles);
 profiles.normal.skillRules.shot.star=false;
 profiles.custom.chestPriorities.push("ring");
 profiles.normal.skills.castRules.shot.priority=9;
 profiles.normal.skills.supportPriorities.reverse();
 profiles.custom.skills.supportDisabled.length=0;
 const read=()=>env.Pt().capsuleState.gearSets.hero[0].cardProfiles;
 assert.deepEqual(read(),saved);
 open();controls["切換"]();
 assert.deepEqual(writes,[["windhawk","class_hunter",saved]]);
 profiles.normal=blank();profiles.custom={...blank(),autoCards:true};
 open();controls["覆蓋"]();
 assert.deepEqual(read(),profiles);
 controls["切換"]();
 assert.deepEqual(writes[1],["windhawk","class_hunter",profiles]);
});
test("套組預覽分開顯示未攜帶數、施放優先及間隔，查看時不套用設定",()=>{
 const {controls,writes,open,preview}=cardSetFixture();
 open();controls["查看配置"]();
 assert.equal(preview.length,2);
 assert.match(preview[0],/未攜帶　攻擊 1 招 · 輔助 0 招/);
 assert.match(preview[0],/施放優先 2 招 · 最短間隔 1 招/);
 assert.match(preview[0],/輔助順序　自訂/);
 assert.match(preview[0],/魔力巔峰 Lv\.4/);
 assert.doesNotMatch(preview[0],/安希拉/);
 assert.match(preview[1],/未攜帶　攻擊 0 招 · 輔助 2 招/);
 assert.match(preview[1],/施放優先與間隔　自動/);
 assert.match(preview[1],/輔助順序　預設/);
 assert.match(preview[1],/安希拉已啟用/);
 assert.doesNotMatch(preview[1],/魔力巔峰/);
 assert.deepEqual(writes,[]);
});
test("上一版套組仍套用普通與自創的選卡和寶箱，沒有技能快照時沿用職業記憶",()=>{
 const {controls,writes,env,open,preview}=cardSetFixture();
 const w=env.Pt(),profiles=w.capsuleState.gearSets.hero[0].cardProfiles;
 for(const profile of Object.values(profiles))delete profile.skills;
 env.capsuleSave(w);
 open();controls["查看配置"]();
 assert.deepEqual(preview,["技能設定沿用該職業記憶。","技能設定沿用該職業記憶。"]);
 controls["切換"]();
 assert.deepEqual(writes,[["windhawk","class_hunter",profiles]]);
});
test("舊套組沒有選卡設定時，保留職業偏好",()=>{
 const {controls,writes,env,open}=cardSetFixture();
 const w=env.Pt();delete w.capsuleState.gearSets.hero[0].cardProfiles;
 env.capsuleSave(w);
 open();controls["切換"]();
 assert.equal(env.Tn()[0].upperJob,"windhawk");
 assert.deepEqual(writes,[]);
});
test("角色儲存失敗不套用選卡，選卡寫入失敗也還原角色與帳號",()=>{
 for(const failAt of ["roster","profiles"]){
  const {controls,writes,env,ui,open}=cardSetFixture();
  const before=Array.from(env.ds);
  if(failAt==="roster")env.sd=()=>{};
  else ui.applyCardProfiles=()=>{throw Error("選卡儲存失敗")};
  open();assert.throws(controls["切換"],failAt==="roster"?/角色存檔失敗/:/選卡儲存失敗/);
  assert.deepEqual(writes,[]);
  assert.deepEqual(Array.from(env.ds),before);
 }
});
test("職業記憶保留舊攻擊核心所屬職業、切換門檻、輪放順序、防禦、光環和姿態",()=>{
 const {w,c,hunter,archer}=runeFixture();
 assert.equal(runeJobPlan(w.customRunes.hero,hunter).one,null);
 const mage=runeJobPlan(w.customRunes.hero,c);
 const edited=remember(w,hunter,archer);
 const saved=JSON.parse(JSON.stringify(edited.customRunes.hero));
 assert.deepEqual(runeJobPlan(saved,c),mage);
 assert.equal(runeJobPlan(saved,hunter).threshold,7);
 assert.deepEqual([...runeJobPlan(saved,hunter).one.triggerIds],["a","b"]);
 assert.equal(runeJobPlan(saved,{...hunter,upperJob:"ranger"}).aura,null);
 assert.equal(runeJobPlan(saved,{...hunter,upperJob:"ranger"}).defense,null);
 const back=remember(edited,c,mage);
 assert.deepEqual(runeJobPlan(back.customRunes.hero,hunter),runeJobPlan(saved,hunter));
 assert.deepEqual(Object.keys(back.customRunes.hero.byJob),["windhawk"]);
 assert.ok(!("holes" in back.customRunes.hero.byJob.windhawk));
 assert.deepEqual({...back.raidMaterials},w.raidMaterials);
 assert.deepEqual(back.customRunes.alt,w.customRunes.alt);
});
test("套組獨立儲存，跨職業套用會更新該職業記憶，不動材料、洗孔及其他角色",()=>{
 const {w,c,hunter,archer}=runeFixture();
 let v=remember(w,hunter,archer);
 svSaveSet(v,hunter,"弓",0);
 const set=v.capsuleState.gearSets.hero[0];
 assert.ok(!("holes" in set.runes)&&!("byJob" in set.runes));
 v.customRunes.hero.one.triggerIds.reverse();
 assert.deepEqual([...set.runes.one.triggerIds],["a","b"]);
 v=remember(v,c,runeJobPlan(v.customRunes.hero,c));
 svSaveSet(v,c,"法",1);
 const src=structuredClone(v);
 const result=svApplySet(v,c,0);
 assert.equal(result.next.upperJob,"windhawk");
 assert.equal(result.shortened,false);
 assert.deepEqual([...runeJobPlan(result.w.customRunes.hero,hunter).one.triggerIds],["a","b"]);
 assert.deepEqual(runeJobPlan(result.w.customRunes.hero,c),runeJobPlan(v.customRunes.hero,c));
 const restored=svApplySet(result.w,result.next,1);
 assert.equal(restored.next.upperJob,"arch_mage");
 assert.deepEqual(runeJobPlan(restored.w.customRunes.hero,c),runeJobPlan(v.customRunes.hero,c));
 assert.deepEqual(restored.w.raidMaterials,{...v.raidMaterials});
 assert.deepEqual(restored.w.customRunes.alt,v.customRunes.alt);
 assert.deepEqual(structuredClone(v),src);
});
test("套組及其他職業以現有孔數還原，少孔時解除不相容輔助與輪放，不覆蓋原套組",()=>{
 const {w,c,hunter,archer}=runeFixture();
 svSaveSet(w,c,"法",0);
 let v=remember(w,hunter,archer);
 svSaveSet(v,hunter,"弓",1);
 v=remember(v,hunter,archer,"one");
 assert.equal(v.raidMaterials[980203],4);
 assert.equal(runeJobPlan(v.customRunes.hero,c).one.pair,"");
 const mage=svApplySet(v,hunter,0);
 assert.equal(mage.shortened,true);
 assert.equal(mage.w.customRunes.hero.holes.one,1);
 assert.equal(mage.w.customRunes.hero.one.pair,"");
 const back=svApplySet(mage.w,mage.next,1);
 assert.equal(back.shortened,true);
 assert.equal(back.w.customRunes.hero.one.pair,"短");
 assert.equal(back.w.customRunes.hero.one.triggerIds,undefined);
 assert.equal(back.w.capsuleState.gearSets.hero[1].runes.one.triggerIds.length,2);
 assert.equal(back.w.raidMaterials[980203],4);
});
test("舊套組沿用職業記憶，新套組可明確卸下，覆蓋及失敗切換不影響其他設定",()=>{
 const {w,c,hunter,archer}=runeFixture();
 svSaveSet(w,c,"legacy",0);
 delete w.capsuleState.gearSets.hero[0].runes;
 const v=remember(w,hunter,archer);
 const legacy=svApplySet(v,hunter,0);
 assert.equal(runeJobPlan(legacy.w.customRunes.hero,c).aura.sand,true);
 const empty=remember(v,c,{holes:archer.holes});
 svSaveSet(empty,c,"空白",1);
 const filled=remember(empty,c,runeJobPlan(w.customRunes.hero,c));
 const cleared=svApplySet(filled,c,1);
 assert.equal(runeJobPlan(cleared.w.customRunes.hero,c).aura,null);
 assert.equal(runeJobPlan(cleared.w.customRunes.hero,c).one,null);
 assert.equal(runeJobPlan(cleared.w.customRunes.hero,hunter).aura.core,"雷");
 svSaveSet(filled,c,"覆蓋",1);
 assert.equal(filled.capsuleState.gearSets.hero[1].runes.aura.core,"怒恨肉");
 filled.capsuleState.gearSets.hero[1].upper="wrong";
 const before=structuredClone(filled);
 assert.throws(()=>svApplySet(filled,hunter,1),/職業/);
 assert.deepEqual(structuredClone(filled),before);
});
test("只有防禦和光環的舊存檔在首次切職時歸屬原職業，實戰依職業及模式套用",()=>{
 const {w,c,hunter,archer}=runeFixture();
 w.customRunes.hero={aura:{core:"肉",pair:"",sand:true},defense:{core:"盾",pair:"守"}};
 account=w;runeBindPreviousJob(c);
 assert.equal(runeJobPlan(account.customRunes.hero,hunter).aura,null);
 const saved=remember(account,hunter,{...archer,one:null,two:null,defense:null});
 const g={mode:"runeField",time:0,stats:{maxHp:100},hp:100};
 runeEquip(g,c,saved.customRunes.hero);
 assert.equal(g.runeDefense.core,"盾");assert.equal(g.runeAura.sand,true);
 runeEquip(g,hunter,saved.customRunes.hero);
 assert.equal(g.runeDefense,undefined);assert.equal(g.runeAura.ids,"雷");
 runeEquip(g,{...c,newPayonEnabled:false},saved.customRunes.hero);
 assert.equal(g.runeDefense,undefined);assert.equal(g.runeAura,undefined);
});

test("套組記錄當下城鎮能力與兩區技能，還原仍使用現有裝備與能力",()=>{
 const {w,c}=fixture();
 const tools=readFileSync(new URL("./survivor-loadout-tools.js",import.meta.url),"utf8");
 const stats={str:40,ext:{renewalLoadout:{traitValues:{POW:10}}}};
 const q=runInNewContext(src+"\n"+tools+"\n;({svSaveSet,svApplySet})",{
   ...vaultGlobals,K5:()=>stats,survivorStatusRows:()=>[["HIT",220],["ATK","50 + 100"]],
   yg:(_c,_meal,custom)=>({survivorAttackRanks:custom?{x:2}:{y:1},survivorSupportRanks:{a:1}})
 });
 q.svSaveSet(w,c,"A",0);
 const saved=w.capsuleState.gearSets.hero[0];
 stats.str=90;w.inventory[0].refine=14;
 assert.equal(saved.build.values.STR,40);
 assert.equal(saved.build.values.POW,10);
 assert.equal(saved.build.values.ATK,"50 + 100");
 assert.equal(saved.build.normal.attacks.y,1);
 assert.equal(saved.build.custom.attacks.x,2);
 assert.equal(saved.gear.weapon.refine,11);
 const after=q.svApplySet(w,c,0);
 assert.equal(after.w.inventory[0].refine,14);
 assert.equal(after.next.stats,undefined);
});
