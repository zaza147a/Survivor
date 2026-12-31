import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const read=name=>readFileSync(new URL("./survivor-"+name+".js",import.meta.url),"utf8");
const from=(name,begin,end)=>{
 const code=read(name),i=code.indexOf(begin),j=code.indexOf(end,i+1);
 assert.ok(i>=0&&j>i,begin);return code.slice(i,j);
};
const q={gauntletMode:()=>"test",we:{strike:{name:"斬擊"}}};
runInNewContext([
 read("combat-report"),read("rune-defense"),
 from("infinite-tower","function survivorTrackSecond(","function towerInit("),
 from("card-effects","function survivorCardSetHp(","function survivorCardOnHurt(")
].join("\n"),q);
function game(){
 const g={time:0,hp:100,stats:{maxHp:100},player:{dead:false},trainingDamage:{recentDamage:0,recentHits:[],peak:0},
  logDamage(id,part,damage,hp,max,critical){q.survivorReportHit(this,id,damage,critical)}};
 q.survivorTrackSecond(g,g.trainingDamage,()=>true);
 return g;
}
const hit=(g,time,id,value,crit=false)=>{
 g.time=time;g.logDamage(id,"技能",value,0,value,crit);
};
test("多目標與追擊依正傷害筆數計命中，出手、暴擊和各技能 DPS 分別統計",()=>{
 const g=game();
 q.survivorReportCast(g,"strike");q.survivorReportCast(g,"buff");
 hit(g,.2,"strike",12,true);hit(g,.2,"strike",18);
 hit(g,.2,"strike",0,true);hit(g,.2,"echo",3);
 g.time=3;
 const r=q.survivorReportSnapshot(g);
 assert.equal(r.total,33);assert.equal(r.dps,11);
 const [s,e,b]=r.rows;
 assert.equal(s.name,"斬擊");assert.equal(s.hits,2);assert.equal(s.critical,1);
 assert.equal(s.casts,1);assert.equal(s.total/s.hits,15);assert.equal(s.dps,10);
 assert.equal(e.hits,1);assert.equal(e.casts,0);assert.equal(b.hits,0);assert.equal(b.casts,1);
});
test("最高一秒保留各來源、同時命中與邊界，後續低傷不會改寫先前快照",()=>{
 const g=game();
 hit(g,0,"A",10);hit(g,.99,"B",12);hit(g,1,"C",12);hit(g,1,"B",6);
 const r=q.survivorReportSnapshot(g);
 assert.equal(r.peakAt,1);assert.equal(r.peak,30);assert.equal(g.trainingDamage.peak,30);
 assert.deepEqual(Object.fromEntries(r.rows.map(x=>[x.id,x.peak])),{A:0,B:18,C:12});
 hit(g,2,"B",4);hit(g,3,"A",1);
 assert.equal(q.survivorReportSnapshot(g).peak,30);
 assert.equal(r.rows.find(x=>x.id==="B").total,18);
});
test("連續一分鐘每秒 600 筆傷害，單秒峰值與原計分一致，滾動資料只保留一秒",()=>{
 const g=game();
 for(let i=0;i<3600;i++)for(let j=0;j<10;j++)hit(g,i/60,"s"+j,(i%113+j+1)/1e4);
 const r=q.survivorReportSnapshot(g);
 assert.equal(r.peak,g.trainingDamage.peak);
 assert.ok(Math.abs(r.rows.reduce((n,v)=>n+v.peak,0)-r.peak)<1e-8);
 assert.ok(g.survivorCombatReport.buckets.length<=60);
});
test("定時測試跟世界首領一樣到點前停止，不受補幀影響，不限時不包裝 tick",()=>{
 for(const limit of [0,10,30,60]){
  const g=game();let calls=0;
  const tick=g.tick=function(dt){calls++;hit(this,this.time+dt,"s",1)};
  q.survivorReportTimer(g,limit);
  if(!limit){assert.equal(g.tick,tick);continue}
  for(let i=0;i<limit*60+12;i++)g.tick(1/60);
  assert.equal(g.time,limit);assert.equal(g.trainingDamage.finished,true);
  assert.equal(calls,limit*60-1);assert.equal(q.survivorReportSnapshot(g).dps,calls/limit);
 }
});
test("前次對照按角色獨立，保留不同秒數的全程平均與新增、移除技能",()=>{
 const room={id:"a",original:{job:"mage",level:10},target:{},game:game(),info:{textContent:"木樁"}};
 q.survivorReportTrainingStart(room);
 hit(room.game,10,"A",100);hit(room.game,10,"B",150);
 q.survivorReportRemember(room);
 room.game=game();room.info.textContent="首領";q.survivorReportTrainingStart(room);
 hit(room.game,30,"A",330);hit(room.game,30,"C",90);
 assert.equal(room.previous.config["測試條件"],"木樁");
 assert.equal(room.reportConfig["測試條件"],"首領");
 const delta=q.survivorReportCompare(q.survivorReportSnapshot(room.game),room.previous);
 assert.deepEqual(Object.fromEntries(delta.map(x=>[x.name,x.delta])),{A:1,B:-15,C:3});
 room.id="b";room.game=game();q.survivorReportTrainingStart(room);
 assert.equal(room.previous,undefined);
});
test("承傷不計溢傷，完全吸收、實際治療、卡片回復與死亡來源可追溯",()=>{
 const g=game(),mob={def:{name:"魔物"}};
 q.survivorReportHurt(g,mob,50,0);q.survivorReportHurt(g,mob,50,30);g.hp-=30;
 q.survivorReportHeal(g,10);g.hp+=10;
 g.stats.ext={renewalLoadout:{cardSpecial:{tickHp:80}}};g.time=10;
 q.survivorCardTick(g);assert.equal(g.hp,100);
 q.survivorReportHurt(g,mob,160,150);g.hp-=150;g.player.dead=true;
 const r=q.survivorReportSnapshot(g);
 assert.equal(r.taken,130);assert.equal(r.healed,30);assert.equal(r.prevented,80);
 assert.equal(r.lastFatal.name,"魔物");assert.equal(r.lastFatal.amount,150);
 assert.equal(r.enemies[0].count,3);
});
test("延遲傷害到期會記錄實際死因，離線掉落模擬不建立戰報",()=>{
 const g=game();
 g.runeDefense={mode:"test",p:"",debt:new Map([[0,140]])};
 g.addNumber=()=>{};g.runeResolveDeath=()=>g.player.dead=true;
 q.runeDefenseTick(g);
 assert.equal(q.survivorReportSnapshot(g).lastFatal.name,"符文延遲傷害");
 const offline={offlineRandom:()=>.5,time:0,hp:100};
 q.survivorReportHit(offline,"s",5,false);q.survivorReportCast(offline,"s");
 q.survivorReportHeal(offline,10);q.survivorReportHurt(offline,null,2,2);
 assert.equal(offline.survivorCombatReport,undefined);
});
test("符文分期只計真正免除的部分，已延遲的部分依實際付款算入承傷",()=>{
 const g=game();
 g.runeDefense={mode:"test",core:"壁",p:"",debt:new Map(),triggers:0};
 g.addNumber=()=>{};
 const amount=q.runeMitigate(g,80,true,false);
 assert.equal(amount,50);
 q.survivorReportHurt(g,null,80,amount);g.hp-=amount;
 assert.equal(q.survivorReportSnapshot(g).prevented,0);
 for(let i=1;i<=6;i++){g.time=i/2;q.runeDefenseTick(g)}
 assert.equal(q.survivorReportSnapshot(g).taken,80);
});
test("戰報按鈕重用且結算只保留快照，不保留整局物件",()=>{
 const env={document:{createElement:()=>({style:{},dataset:{}})}};
 runInNewContext(read("combat-report"),env);
 const buttons=[],panel={querySelector:()=>buttons[0],append:b=>buttons.push(b)};
 const g=game();delete g.trainingDamage;hit(g,1,"s",500);
 env.survivorReportPanel(g,panel);env.survivorReportPanel(g,panel);
 env.survivorReportPanel(g,panel,true);
 assert.equal(buttons.length,1);assert.equal(buttons[0].reportGame,null);
 hit(g,3,"s",999);
 env.survivorReportOpen=(live,room,snapshot)=>{
  assert.equal(live,null);assert.equal(room,null);assert.equal(snapshot.total,500);
 };
 buttons[0].onclick();
});
test("恢復存檔後只以續局的戰鬥時間計算新攻擊",()=>{
 const g={time:100,survivorReportResumeAt:98,dmgLog:new Map([["old",new Map()]])};
 q.survivorReportHit(g,"new",300,true);
 const r=q.survivorReportSnapshot(g);
 assert.equal(r.dps,150);assert.equal(r.elapsed,2);assert.equal(r.peakAt,2);
 assert.equal(r.rows.length,1);assert.equal(r.rows[0].id,"new");
});
