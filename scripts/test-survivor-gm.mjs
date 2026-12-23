// Run with @electric-sql/pglite installed, no network or production data.
import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const db=new PGlite();
const file=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const owner='10000000-0000-4000-8000-000000000001',account='20000000-0000-4000-8000-000000000002';
await db.exec(`create role anon; create role authenticated;create schema auth;create schema survivor_private;
grant usage on schema auth,survivor_private to authenticated;
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
create table auth.users(id uuid primary key,email text);
insert into auth.users values ('${account}','test'),('${owner}','gm');
create table survivor_private.game_owner(user_id uuid);
insert into survivor_private.game_owner values ('${owner}');
create table public.survivor_saves(user_id uuid,revision bigint,payload jsonb,updated_at timestamptz);`);
for(const name of ['survivor-mail.sql','survivor-postman.sql','survivor-gm.sql'])await db.exec(file(name));
const payload={data:{'survivor-solo.characters.v1':JSON.stringify([{name:'測試',id:'a',level:128,jobLevel:34,exp:789},{name:'其他',id:'b',level:11}]),'survivor-solo.account.v1':'{"inventory":[],"mvpCapsules":2}'}};
await db.query('insert into survivor_saves values ($1,1,$2,now())',[account,JSON.stringify(payload)]);
await db.exec("insert into survivor_private.mail_catalog values ('gear','123','帽子',1),('shadow','456','影子裝',0),('cards','789','卡片',0);set role authenticated");
const login=id=>db.exec(`set test.uid='${id}'`);
const query=async(sql,args)=>(await db.query(sql,args)).rows[0].result;
const gm=(op,p={})=>query('select public.survivor_gm($1,$2) as result',[op,JSON.stringify(p)]);
const letter={account,id:'a',name:'測試',title:'補發',target:200,kind:'wallet',code:'mvpCapsules',quantity:30,ticket:crypto.randomUUID()};
await login(account);
for(const op of ['search','history','catalog','send'])await assert.rejects(gm(op,letter),/privilege|permission/i);
await login(owner);
assert.equal((await gm('search',{q:'測'}))[0].base,128);
assert.equal((await gm('catalog')).length,3);
for(const patch of [{name:'錯'},{target:286},{target:128},{quantity:-1},{code:'inventory'},{kind:null,target:null}])
 await assert.rejects(gm('send',{...letter,...patch}));
const id=await gm('send',letter);
await assert.rejects(gm('send',letter));
assert.equal((await gm('history',letter))[0].claimed_at,null);
const bonus=await gm('send',{...letter,kind:null,target:180,ticket:crypto.randomUUID()});
const gear=await gm('send',{...letter,kind:'gear',code:'123',quantity:2,target:null,ticket:crypto.randomUUID()});
const claim=(i,r)=>query('select public.survivor_claim_mail($1,$2) as result',[i,r]);
await assert.rejects(claim(id,1));
await login(account);
await assert.rejects(claim(id,0));
const first=await claim(id,1);
assert.equal(first.revision,2);
await assert.rejects(claim(id,2));
const second=await claim(bonus,2);
for(const res of [first,second]){
 const data=res.payload.data;
 assert.equal(JSON.parse(data['survivor-solo.account.v1']).mvpCapsules,32);
 const original=JSON.parse(payload.data['survivor-solo.characters.v1']);original[0].level=200;
 assert.deepEqual(JSON.parse(data['survivor-solo.characters.v1']),original);
}
const items=JSON.parse((await claim(gear,3)).payload.data['survivor-solo.account.v1']).inventory;
assert.equal(items.length,2);assert.notEqual(items[0].uid,items[1].uid);
await login(owner);
for(const [kind,code,key,revision] of [['shadow','456','raidMaterials',4],['cards','789','cards',5]]){
 const dispatch=await gm('send',{...letter,target:null,kind,code,ticket:crypto.randomUUID()});
 await login(account);
 const result=await claim(dispatch,revision);
 assert.equal(JSON.parse(result.payload.data['survivor-solo.account.v1'])[key][code],30);
 await login(owner);
}
assert.ok((await gm('history',letter)).every(m=>m.claimed_at));
await db.close();
console.log('GM access, search, catalog, mail, claim and save OK');

