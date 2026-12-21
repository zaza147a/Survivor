// Run from repo root with @electric-sql/pglite on Node's module path. No live credentials.
const {PGlite}=require(process.env.PGLITE_PATH||"@electric-sql/pglite");
const assert=require("node:assert/strict");
(async()=>{
 const db=new PGlite();
 const a="11111111-1111-1111-1111-111111111111",b="22222222-2222-2222-2222-222222222222";
 await db.exec(`create role anon; create role authenticated;create schema auth;
 create table auth.users(id uuid primary key);insert into auth.users values ('${a}'),('${b}');
 create function auth.uid() returns uuid language sql stable as $$select current_setting('test.player')::uuid$$;
 grant usage on schema auth to authenticated;`);
 await db.exec(require("fs").readFileSync("scripts/survivor-cloud.sql","utf8"));
 await db.exec("create schema survivor_private;create schema realtime;create table realtime.messages(extension text);create function realtime.topic() returns text language sql as $$select 'x'$$;");
 await db.exec(require("fs").readFileSync("scripts/survivor-party.sql","utf8"));
 await db.exec(require("fs").readFileSync("scripts/survivor-exchange.sql","utf8"));const exec=async sql=>(await db.query(sql)).rows[0];
 for(const name of ["mail","postman","player-transfer"])await db.exec(require("fs").readFileSync("scripts/survivor-"+name+".sql","utf8"));
 await db.exec("set role authenticated;set test.player='"+a+"'");
 const init=async items=>db.query('insert into public.survivor_saves(payload) values ($1)',[JSON.stringify({format:"survivor-solo-save",version:1,data:{"survivor-solo.characters.v1":"[{}]","survivor-solo.account.v1":JSON.stringify({inventory:items,zeny:100})}})]);
 await init([{uid:"x",itemId:112},{uid:'safe',safe:true}]);
 const deal=[{user:a,rev:1,item:{uid:'x',itemId:112},zeny:0},{user:b,rev:1,item:null,zeny:30}];
 let id=crypto.randomUUID();
 const trade=async (uid,action,terms=deal)=>{await db.exec("set test.player='"+uid+"'");return (await db.query("select public.survivor_trade($1,$2,$3) r",[action,id,JSON.stringify(terms)])).rows[0].r};
 await db.exec("set test.player='"+b+"'");
 await init([]);
 for(const changed of [{item:{uid:"safe",safe:true}},{rev:2},{zeny:999}]) {
   const invalid=[{...deal[0],...changed},deal[1]];
   await trade(a,"lock",invalid);await trade(b,"lock",invalid);await trade(a,"confirm",invalid);
   await assert.rejects(trade(b,"confirm",invalid));
   await trade(a,"cancel",invalid);
   id=crypto.randomUUID();
 }
 assert.equal((await trade(a,'lock')).locked,1);
 assert.equal((await trade(a,'confirm')).confirmed,0);
 await assert.rejects(trade(b,'lock',[deal[0],{...deal[1],zeny:0}]));
 assert.equal((await trade(b,'lock')).locked,2);
 assert.equal((await trade(a,'confirm')).confirmed,1);
 assert.equal((await trade(a,'confirm')).confirmed,1);
 assert.equal((await trade(b,'cancel')).state,'cancelled');
 assert.equal((await trade(b,'confirm')).state,'cancelled');
 id=crypto.randomUUID();
 await trade(a,'lock');await trade(b,'lock');await trade(b,'confirm');
 // An inventory backup wins between approvals. Neither wallet can be partially exchanged.
 await db.exec("set test.player='"+a+"'");
 const prior=(await exec('select payload from public.survivor_saves')).payload;
 const backup=structuredClone(prior);
 backup.data["survivor-solo.automation.v1"]='{"retry":true}';
 const patch=async(revision,payload)=>db.query('update public.survivor_saves set revision=revision+1,payload=$1 where revision=$2 returning revision',[JSON.stringify(payload),revision]);
 assert.equal((await patch(1,backup)).rows[0].revision,2);
 await assert.rejects(trade(a,'confirm'),/stale/);
 assert.deepEqual((await exec('select payload from public.survivor_saves')).payload,backup);
 await trade(b,'cancel');
 assert.equal((await exec('select revision::int from public.survivor_saves')).revision,1);
 id=crypto.randomUUID();deal[0].rev=2;
 await trade(a,'lock');await trade(b,'lock');await trade(b,'confirm');
 assert.equal((await trade(a,'confirm')).state,'done');
 // A delayed backup cannot put sold gear back in the seller's bag.
 assert.equal((await patch(2,backup)).rows.length,0);
 assert.equal((await exec('select payload from public.survivor_saves')).payload.data["survivor-solo.automation.v1"],'{"retry":true}');
 assert.equal((await trade(b,'confirm')).state,'done');
 await db.exec("set test.player='"+b+"'");

 const wallet=async()=>JSON.parse((await exec('select payload from public.survivor_saves')).payload.data["survivor-solo.account.v1"]);
 assert.equal((await wallet()).zeny,70);assert.equal((await wallet()).inventory[0].uid,"x");
 await db.exec("set test.player='"+a+"'");
 assert.equal((await wallet()).zeny,130);assert.equal((await wallet()).inventory.length,1);
 console.log("Transaction locks, cancellation, two approvals, atomic swap and idempotency passed");
 await db.close()
})().catch(e=>{console.error(e.message,e.where);process.exitCode=1})
