const {PGlite}=require(process.env.PGLITE_PATH||"@electric-sql/pglite");
const assert=require("node:assert/strict");
const read=name=>require("fs").readFileSync(name,"utf8");
(async()=>{
 const db=new PGlite(),a=crypto.randomUUID(),b=crypto.randomUUID();
 await db.exec(`create role anon;create role authenticated;create schema auth;create schema survivor_private;
 create table auth.users(id uuid primary key,email text);
 insert into auth.users values ('${a}','alice@players.survivor.invalid'),('${b}','bob@players.survivor.invalid');
 create function auth.uid() returns uuid language sql stable as $$select current_setting('test.player')::uuid$$;
 grant usage on schema auth,survivor_private to authenticated;`);
 for(const name of ["cloud","mail","postman","exchange","player-transfer"])await db.exec(read("scripts/survivor-"+name+".sql"));
 await db.exec(read(process.argv[2]||"../survivor-mail-catalog.sql"));
 const wallet="survivor-solo.account.v1",heroes="survivor-solo.characters.v1";
 const {transferStock,filterStock}=await import("./survivor-room.mjs");
 const shadow=require("./survivor-shadow.json"),id=+Object.keys(shadow)[0];
 const inst={id,r:10,uid:"piece",lines:["ATK +15","POW +5"],owner:"alice"};
 const standard={uid:"weapon",itemId:1102,refine:12,cards:[4001]},w={zeny:200,inventory:[standard],materials:{985:4},raidMaterials:{[id]:2,980099:3},capsuleState:{bag:{master:1},shadowStock:{[id+"-8"]:1},shadowItems:{piece:inst},shadowWorn:{alice:{other:{weapon:"piece"}}}}};
 const save=(name,data)=>({format:"survivor-solo-save",version:1,data:{[heroes]:JSON.stringify([{name,id:name,equipped:{}}]),[wallet]:JSON.stringify(data)}});
 const game={shadows:shadow,material:(s,k)=>k!=id,label:i=>i.instance?"影子 +10 POW":"item"};
 assert.equal(filterStock(transferStock(save("alice",w),game),"shadow","POW").length,0);
 for(const [uid,p] of [[a,save("alice",w)],[b,save("bob",{zeny:0,inventory:[]})]])
   await db.query("insert into survivor_saves(user_id,payload) values($1,$2)",[uid,JSON.stringify(p)]);
 const login=async uid=>db.exec("set role authenticated;set test.player='"+uid+"'");
 const load=async uid=>{await login(uid);const v=(await db.query("select * from survivor_saves")).rows[0];return {...v,w:JSON.parse(v.payload.data[wallet])}};
 const parcel=async(item,coins,rev,name="bob")=>{
   await login(a);return (await db.query("select public.survivor_send_parcel('alice',$1,$2,$3,$4) r",[name,JSON.stringify(item),coins,rev])).rows[0].r;
 };
 const gear={tradeKind:"shadow",id,r:10,instance:inst};
 await assert.rejects(parcel(gear,0,1));
 assert.ok((await parcel(null,1,1,"missing")).rejected);
 assert.equal((await load(a)).w.zeny,200);
 w.capsuleState.shadowWorn={};
 assert.equal(filterStock(transferStock(save("alice",w),game),"shadow","pow +10").length,1);
 await db.query("update survivor_saves set revision=revision+1,payload=$1",[JSON.stringify(save("alice",w))]);
 const ore={tradeKind:"material",source:"materials",key:"985",count:3};
 await assert.rejects(parcel({...ore,count:5},0,2));
 await assert.rejects(parcel({...ore,count:-1},0,2));
 await assert.rejects(parcel({...ore,source:"wallet"},0,2));
 await parcel(gear,50,2);await assert.rejects(parcel(gear,50,2));
 assert.equal((await load(a)).w.capsuleState.shadowItems.piece,undefined);
 assert.equal((await load(b)).w.zeny,0);
 const claim=async rev=>{
   await login(b);const letter=(await db.query("select id from survivor_mail")).rows[0].id;
   const take=()=>db.query("select public.survivor_claim_mail($1,$2)",[letter,rev]);
   await take();await assert.rejects(take());
 };
 await claim(1);
 const bob=(await load(b)).w;
 assert.deepEqual(bob.capsuleState.shadowItems.piece,{...inst,owner:"bob"});
 assert.equal(bob.zeny,50);
 await parcel(ore,0,3);await claim(2);
 assert.equal((await load(b)).w.materials[985],3);
 const deal=[{user:a,rev:4,character:"alice",item:{tradeKind:"shadow",id,r:8},zeny:0},{user:b,rev:3,character:"bob",item:ore,zeny:0}].sort((x,y)=>x.user.localeCompare(y.user));
 const ticket=crypto.randomUUID();
 for(const action of ["lock","confirm"])for(const uid of [a,b]){
   await login(uid);
   await db.query("select public.survivor_trade($1,$2,$3)",[action,ticket,JSON.stringify(deal)]);
 }
 assert.equal((await load(b)).w.capsuleState.shadowStock[id+"-8"],1);
 assert.equal((await load(a)).w.materials[985],4);
 await parcel(standard,0,5);await claim(4);
 assert.deepEqual((await load(b)).w.inventory,[standard]);
 await parcel({tradeKind:"shadow",id,r:0},0,6);await claim(5);
 assert.equal((await load(b)).w.raidMaterials[id],1);
 await parcel({tradeKind:"material",source:"bag",key:"master",count:1},0,7);await claim(6);
 assert.equal((await load(b)).w.capsuleState.bag.master,1);
 await parcel({tradeKind:"material",source:"raidMaterials",key:"980099",count:2},0,8);await claim(7);
 assert.equal((await load(b)).w.raidMaterials[980099],2);
 await parcel(null,10,9);await claim(8);
 assert.equal((await load(b)).w.zeny,60);
 const dup=await load(b);
 dup.payload.data[heroes]=JSON.stringify([{name:"bob",id:"bob"},{name:"bob",id:"second"}]);
 await db.query("update survivor_saves set revision=revision+1,payload=$1",[JSON.stringify(dup.payload)]);
 assert.ok((await parcel(null,1,10)).rejected);
 assert.equal((await load(a)).w.zeny,140);
 console.log("Transfer checks passed");
 await db.close();
})().catch(e=>{console.error(e.message,e.where,e.stack);process.exitCode=1})
