// Isolated PostgreSQL fixture, no network or production credentials.
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {test} from "node:test";
const {PGlite}=createRequire(import.meta.url)("@electric-sql/pglite");
const sql=name=>readFileSync(new URL(name,import.meta.url),"utf8");

test("世界 B 伺服器權限、共用週首領、分榜與只記最高分",async()=>{
  const db=new PGlite();
  try{
    await db.exec(`
      create role anon;create role authenticated;
      create schema auth;create schema survivor_private;
      create table auth.users(id uuid primary key);
      insert into auth.users values(md5('hero')::uuid),(md5('second')::uuid);
      set test.player='hero';
      create function auth.uid() returns uuid language sql as $$select md5(current_setting('test.player'))::uuid$$;
      create function public.survivor_gate() returns jsonb language sql as $$
        select jsonb_build_object('admin',false,'user',md5(current_setting('test.session'))::uuid)$$;
      create table public.survivor_saves(user_id uuid,payload jsonb);
      insert into public.survivor_saves values(auth.uid(),jsonb_build_object('data',jsonb_build_object(
        'survivor-solo.characters.v1','[{"id":"c1","name":"測試"}]')));
      insert into public.survivor_saves values(md5('second')::uuid,jsonb_build_object('data',jsonb_build_object(
        'survivor-solo.characters.v1','[{"id":"c2","name":"測試"}]')));
    `);
    const weekly=sql("survivor-weekly.sql");
    await db.exec(weekly.slice(0,weekly.indexOf("create function survivor_private.week_score(")));
    await db.exec("grant usage on schema survivor_private to authenticated");
    await db.exec(sql("survivor-world-b.sql"));
    const query=async text=>(await db.query("select "+text+" as value")).rows[0].value;
    assert.equal(await query("(select count(*)::int from pg_proc where pronamespace='public'::regnamespace and proname like 'survivor_world_b_%' and not prosecdef)"),2);
    const board=()=>query("public.survivor_world_b_board()");
    const score=(week,n,id="c1")=>query("public.survivor_world_b_score('"+week+"','"+id+"','測試','劍士',"+n+")");
    const original=await query("survivor_private.week_board('world')");
    const {week}=original;
    await db.exec("set role anon;set test.session='invalid'");
    await assert.rejects(board);
    await assert.rejects(score(week,300));
    await db.exec("set role authenticated");
    await assert.rejects(board);
    await assert.rejects(score(week,300));
    await db.exec("set test.session='hero'");
    assert.deepEqual(await board(),original);
    await assert.rejects(score("1999-01-01",300));
    await assert.rejects(score(week,-1));
    await assert.rejects(score(week,100.1));
    await assert.rejects(score(week,300,"other"));
    assert.deepEqual(await score(week,400),{best:400,mailed:false});
    assert.equal((await score(week,300)).best,400);
    assert.equal((await score(week,500)).best,500);
    const result=await board();
    assert.equal(result.best,500);
    assert.deepEqual(result.leaders,[{position:1,cleared:500,hero:"測試",job:"劍士"}]);
    await db.exec("set test.player='second';set test.session='second'");
    assert.equal((await board()).best,0);
    await assert.rejects(score(week,800,"c1"));
    assert.equal((await score(week,700,"c2")).best,700);
    assert.deepEqual((await board()).leaders.map(r=>r.cleared),[700,500]);
    await db.exec("set test.player='hero';set test.session='hero'");
    assert.equal((await board()).position,2);
    await assert.rejects(db.exec("select * from survivor_private.world_b_scores"));
    await db.exec("reset role");
    assert.deepEqual(await query("survivor_private.week_board('world')"),original);
    await db.exec("update survivor_private.week_mvp set settled=true");
    await assert.rejects(score(week,600));
  }finally{await db.close()}
});
