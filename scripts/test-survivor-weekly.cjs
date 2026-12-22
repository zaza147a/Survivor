const {PGlite}=require("@electric-sql/pglite");
const {readFileSync}=require("node:fs");
const assert=require("node:assert/strict");
const test=require("node:test");
const sql=f=>readFileSync(__dirname+"/survivor-"+f+".sql","utf8");
test("two weekly contests, ties, rollover, reward mails and replay protection",async()=>{
 const db=new PGlite();
 try{
 await db.exec(`
 create role anon;create role authenticated;create schema auth;create schema survivor_private;
 create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
 create table auth.users(id uuid primary key,email text);
 create table public.survivor_saves(user_id uuid primary key,revision bigint,payload jsonb,updated_at timestamptz);
 insert into auth.users select md5(i::text)::uuid,'dummy' from generate_series(1,12)i;
 insert into public.survivor_saves select id,0,jsonb_build_object('data',jsonb_build_object(
 'survivor-solo.characters.v1','[{"id":"hero","name":"hero"}]','survivor-solo.account.v1','{"inventory":[]}')),now() from auth.users;
 `);
 await db.exec(sql("mail"));await db.exec(sql("postman"));
 await db.exec(sql("weekly").split("-- Supabase UTC")[0]);
 const one=async q=>(await db.query(q)).rows[0];
 const week=(await one("select survivor_private.arena_week()::text as w")).w;
 const set=async i=>db.exec("reset role;select set_config('test.uid',md5('"+i+"'),false);set role authenticated;");
 const score=(arena,n,w=week)=>one("select public.survivor_week_score('"+arena+"','"+w+"','hero','hero','天帝',"+n+") as r");
 await db.exec("set role anon");
 await assert.rejects(one("select public.survivor_week_board('tower')"));
 for(let i=1;i<=12;i++){
   await set(i);
   for(const arena of ["world","tower"]){
    assert.equal((await score(arena,0)).r.mailed,true);
    assert.equal((await score(arena,101-i)).r.mailed,false);
    assert.equal((await score(arena,1)).r.best,101-i);
   }
 }
 await assert.rejects(score("world",2,"2000-01-01"));
 await assert.rejects(score("tower",2.2));
 await assert.rejects(one("select * from survivor_private.week_scores"));
 await score("tower",100);
 assert.equal((await one("select public.survivor_week_board('tower') b")).b.position,2);
 await db.exec("reset role;alter table survivor_private.week_scores drop constraint week_scores_week_start_fkey;update survivor_private.week_scores set week_start=week_start-7;update survivor_private.week_mvp set week_start=week_start-7;select survivor_private.rollover();select survivor_private.rollover()");
 const mail=(await db.query("select * from public.survivor_mail")).rows;
 assert.equal(mail.length,24+26);
 for(const a of ["tower","world"]){
  const prizes=mail.filter(m=>m.dispatch.startsWith("place/")&&m.dispatch.includes("/"+a+"/"));
  assert.deepEqual(prizes.filter(m=>m.rewards[0][0]==="wallet").map(m=>m.rewards[0][2]).sort((a,b)=>a-b),[20,25,30,35,40,45,50]);
  for(let i=1;i<=3;i++)assert.equal(prizes.filter(m=>m.subject.includes("第 "+i+" 名")&&m.rewards[0][0]==="cards").length,4-i);
 }
 await set(1);
 assert.equal((await one("select public.survivor_week_board('world') b")).b.best,0);
 const letter=mail.find(m=>m.subject.includes("第 1 名"));
 const claim="select public.survivor_claim_mail('"+letter.id+"',0) c";
 const wallet=JSON.parse((await one(claim)).c.payload.data["survivor-solo.account.v1"]);
 assert.equal(wallet.cards[letter.rewards[0][1]],1);
 await assert.rejects(one(claim));
 }finally{await db.close()}
});
