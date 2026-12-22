// Runs both production migrations against a disposable database.
const {PGlite}=require("@electric-sql/pglite");
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const {createHash}=require("node:crypto");

test("Only the live owner session can issue or revoke single-use invitations",async t=>{
  const db=new PGlite();
  t.after(()=>db.close());
  await db.exec(`
    create role anon;create role service_role;
    create role authenticated;
    create schema auth;
    create table auth.users(
      id uuid primary key default gen_random_uuid(),email text unique,
      is_anonymous boolean default false,deleted_at timestamptz,banned_until timestamptz,
      raw_user_meta_data jsonb
    );
    create table auth.sessions(id uuid primary key default gen_random_uuid(),user_id uuid,not_after timestamptz);
    create function auth.uid() returns uuid language sql stable as $$select current_setting('test.player')::uuid$$;
    create function auth.jwt() returns jsonb language sql stable as $$select current_setting('test.jwt')::jsonb$$;
    insert into auth.users(email) values ('zaza147a@players.survivor.invalid'),('tester@players.survivor.invalid');
    insert into auth.sessions(user_id) select id from auth.users;
  `);
  for(const name of ["login","gate"])await db.exec(readFileSync("scripts/survivor-"+name+".sql","utf8"));
  const login=async name=>{
    await db.exec("reset role");
    await db.query(`select set_config('test.player',u.id::text,false),
      set_config('test.jwt',jsonb_build_object('session_id',s.id,'exp',9999999999)::text,false)
      from auth.users u join auth.sessions s on s.user_id=u.id where u.email=$1`,[name+"@players.survivor.invalid"]);
    await db.exec("set role authenticated");
  };
  const rpc=async(op="session",ticket=null)=>(await db.query("select public.survivor_gate($1,$2) as r",[op,ticket])).rows[0].r;
  await db.exec("set role anon");
  await assert.rejects(rpc(),/permission denied/);
  await login("tester");
  assert.equal((await rpc()).admin,false);
  for(const op of ["list","create","revoke"])await assert.rejects(rpc(op),e=>e.code==="42501");
  await login("zaza147a");
  assert.equal((await rpc()).admin,true);
  const revoked=await rpc("create");
  await rpc("revoke",revoked.items[0].id);
  const issued=await rpc("create");
  assert.match(issued.code,/^[A-F0-9]{20}$/);
  assert.equal((await rpc("list")).code,null);
  assert.equal(Date.parse(issued.items[0].expires_at)-Date.parse(issued.now)>298000,true);
  await assert.rejects(db.query("select public.survivor_registration_ticket('fake')"),/permission denied/);
  const enroll=async(name,code,direct=false)=>{
    const proof=createHash("sha256").update(code||"").digest("hex");
    const ticket=direct?null:(await db.query("select public.survivor_registration_ticket($1) t",[proof])).rows[0].t;
    return db.query(`insert into auth.users(email,raw_user_meta_data)
    values ($1,$2) returning raw_user_meta_data`,[name+"@players.survivor.invalid",JSON.stringify(
    code?{invite_proof:proof,invite_ticket:ticket}:{})]);
  };
  await db.exec("reset role");
  await assert.rejects(enroll("direct",issued.code,true),/Invalid invitation/);
  await assert.rejects(enroll("noinvite"),/Invitation required/);
  await assert.rejects(enroll("revoked",revoked.code),/Invalid invitation/);
  await assert.rejects(enroll("tester",issued.code),/duplicate key/);
  const attempts=await Promise.allSettled([enroll("first",issued.code),enroll("second",issued.code)]);
  assert.equal(attempts.filter(x=>x.status==="fulfilled").length,1);
  assert.deepEqual(attempts.find(x=>x.status==="fulfilled").value.rows[0].raw_user_meta_data,{});
  await login("zaza147a");
  const stale=await rpc("create");
  await db.exec("reset role;update survivor_private.game_invites set expires_at=now()");
  await assert.rejects(enroll("late",stale.code),/Invalid invitation/);
  await db.exec("delete from auth.sessions;set role authenticated");
  await assert.rejects(rpc("create"),e=>e.code==="42501");
});
