-- Install after exchange, postman and the matching mail catalog.
begin;
create or replace function survivor_private.move_asset(w jsonb, roster jsonb, asset jsonb, receiving boolean, hero text)
returns jsonb language plpgsql set search_path='' as $$
declare
 kind text:=asset->>'tradeKind'; asset_code text; bucket text; path text[]; parent text[];
 uid text; pos int; n bigint:=1; total bigint; inst jsonb; r int;
begin
 if asset='null'::jsonb then return w; end if;
 if jsonb_typeof(asset) is distinct from 'object' then raise exception 'invalid asset';end if;
 if kind is null then
   uid:=asset->>'uid';
   if uid is null or (asset->>'itemId')::int in (401195,520055,510205,400977,400982,400986,400988,620058,540110,570087,580087,810049,400975,400976,400978,400979,400980,400981,400983,550176,400984,400985,400989,600071,530072,590107,610085,510192,640064,560081,700119,540111,500120,530074,540115,400990,400992,640065,550178,400987,400991,650058,550177,540114,840039,540119,570090,580090,590111,590112,550195,550196,650061,630060,640067,700121,610089,560088,700127)
    or coalesce(asset->>'owner','')<>'' or coalesce(asset->>'safe','false')<>'false'
    or coalesce(asset->>'bound','false')<>'false' then raise exception 'locked gear';end if;
   if receiving then
     if exists(select from jsonb_array_elements(w->'inventory') g where g->>'uid'=uid) then raise exception 'duplicate';end if;
     return jsonb_set(w,'{inventory}',(w->'inventory')||jsonb_build_array(asset));
   end if;
   select ordinality-1 into strict pos from jsonb_array_elements(w->'inventory') with ordinality where value=asset;
   if exists(select from jsonb_array_elements(roster) c,lateral jsonb_each_text(c->'equipped') eq where eq.value=uid)
    then raise exception 'locked gear';end if;
   return jsonb_set(w,'{inventory}',(w->'inventory')-pos);
 elsif kind='shadow' then
   asset_code:=asset->>'id';r:=(asset->>'r')::int;inst:=asset->'instance';
   if r is null or r not between 0 and 10 or not exists(select from survivor_private.mail_catalog c where c.kind='shadow' and c.code=asset_code)
     then raise exception 'invalid shadow';end if;
   if inst is not null then
     uid:=inst->>'uid';
     if uid is null or inst->>'id' is distinct from asset_code or inst->>'r' is distinct from r::text
       or coalesce(inst->>'safe','false')<>'false' or coalesce(inst->>'bound','false')<>'false'
       or exists(select from jsonb_each(w#>'{capsuleState,shadowWorn}') h,lateral jsonb_each(h.value) j,
                 lateral jsonb_each_text(j.value) e where e.value=uid)
       then raise exception 'locked shadow';end if;
     path:=array['capsuleState','shadowItems',uid];
     if not receiving then
       if w#>path is distinct from inst then raise exception 'stale shadow';end if;
       return w #- path;
     end if;
     if w#>path is not null or not exists(select from jsonb_array_elements(roster) c where c->>'id'=hero)
       then raise exception 'invalid hero or duplicate';end if;
     inst:=inst||jsonb_build_object('owner',hero);
   elsif r=0 then path:=array['raidMaterials',asset_code];
   else path:=array['capsuleState','shadowStock',asset_code||'-'||r];end if;
 elsif kind='material' then
   asset_code:=asset->>'key';bucket:=asset->>'source';n:=(asset->>'count')::bigint;
   if n is null or n not between 1 and 9007199254740991 or bucket not in ('materials','raidMaterials','bag')
      or not exists(select from survivor_private.mail_catalog c where c.kind=bucket and c.code=asset_code)
      then raise exception 'invalid material';end if;
   path:=case when bucket='bag' then array['capsuleState','bag',asset_code] else array[bucket,asset_code] end;
 else raise exception 'unknown asset';end if;
 for i in 1..cardinality(path)-1 loop
   parent:=path[1:i];
   if w#>parent is null then w:=jsonb_set(w,parent,'{}');end if;
   if jsonb_typeof(w#>parent) is distinct from 'object' then raise exception 'invalid stock';end if;
 end loop;
 if inst is not null then return jsonb_set(w,path,inst);end if;
 total:=coalesce((w#>>path)::bigint,0)+case when receiving then n else -n end;
 if total not between 0 and 9007199254740991 then raise exception 'stock';end if;
 return jsonb_set(w,path,to_jsonb(total));
end $$;
revoke all on function survivor_private.move_asset from public,anon,authenticated;

create or replace function survivor_private.exchange(action text,ticket uuid,deal jsonb) returns jsonb
 language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid();
 t survivor_private.trades;
 ids uuid[]:=array[(deal->0->>'user')::uuid,(deal->1->>'user')::uuid];
 s public.survivor_saves;
 a jsonb;
 item jsonb;
 roster jsonb;
 delta bigint;
 k constant text[]:=array['data','survivor-solo.account.v1'];
begin
 if me is null or ids[1] is null or ids[2] is null or ids[1]>=ids[2] or me<>all(ids)
    or jsonb_array_length(deal)<>2 or octet_length(deal::text)>32768 then raise exception 'invalid deal';end if;
 if action='lock' then
   delete from survivor_private.trades where expires<now()-interval '10 minutes';
   insert into survivor_private.trades(id,terms) values(ticket,deal) on conflict do nothing;
 end if;
 select * into t from survivor_private.trades where id=ticket for update;
 if not found then return jsonb_build_object('state','missing');end if;
 if t.terms<>deal then raise exception 'terms changed';end if;
 if t.state='open' then
   if action='cancel' or t.expires<=clock_timestamp() then t.state:='cancelled';
   elsif action='lock' and not me=any(t.locks) then t.locks:=array_append(t.locks,me);
   elsif action='confirm' and cardinality(t.locks)=2 and not me=any(t.approvals) then
     t.approvals:=array_append(t.approvals,me);
   end if;
   if cardinality(t.approvals)=2 then
     perform 1 from public.survivor_saves where user_id=any(ids) order by user_id for update;
     for i in 0..1 loop
       select * into strict s from public.survivor_saves where user_id=ids[i+1];
       if s.revision is distinct from (deal->i->>'rev')::bigint then raise exception 'stale';end if;
       a:=(s.payload#>>k)::jsonb;
       if jsonb_typeof(a->'inventory') is distinct from 'array' or (deal->i->>'zeny')::integer is null
         or (deal->i->>'zeny')::integer not between 0 and 1000000000
         or coalesce((a->>'zeny')::bigint,0)<(deal->i->>'zeny')::integer then raise exception 'balance';end if;
       delta:=(deal->(1-i)->>'zeny')::bigint-(deal->i->>'zeny')::bigint;
       roster:=(s.payload->'data'->>'survivor-solo.characters.v1')::jsonb;
       if a->'offline'->>'start' not in ('0','') then raise exception 'offline';end if;
       a:=survivor_private.move_asset(a,roster,deal->i->'item',false,null);
       a:=survivor_private.move_asset(a,roster,deal->(1-i)->'item',true,deal->i->>'character');
       a:=a||jsonb_build_object('zeny',coalesce((a->>'zeny')::bigint,0)+delta);
       update public.survivor_saves set revision=revision+1,payload=jsonb_set(payload,k,to_jsonb(a::text))
        where user_id=s.user_id;
     end loop;
     t.state:='done';
   end if;
   update survivor_private.trades set locks=t.locks, approvals=t.approvals,state=t.state where id=ticket;
 end if;
 return jsonb_build_object('state',t.state,'locked',cardinality(t.locks),'confirmed',cardinality(t.approvals));
end;
$$;

create or replace function survivor_private.send_parcel(sender text, destination text, asset jsonb, coins bigint, expected bigint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 who uuid:=auth.uid(); v public.survivor_saves; target uuid; cid text; nickname text;
 w jsonb; roster jsonb; rewards jsonb:='[]'; label text; summary_text text:='';
begin
 if coins is null or coins not between 0 and 1000000000 or (coins=0 and coalesce(asset,'null')='null'::jsonb)
   then raise exception 'invalid parcel';end if;
 select * into strict v from public.survivor_saves where user_id=who and revision=expected for update;
 roster:=(v.payload->'data'->>'survivor-solo.characters.v1')::jsonb;
 select c->>'name' into strict nickname from jsonb_array_elements(roster) c where c->>'id'=sender;
 begin
   select s.user_id,c->>'id' into strict target,cid from public.survivor_saves s,
     lateral jsonb_array_elements((s.payload->'data'->>'survivor-solo.characters.v1')::jsonb) c
     where c->>'name'=destination;
 exception when no_data_found or too_many_rows then return '{"rejected":"找不到唯一的角色，未寄出。"}'::jsonb;end;
 if target=who then return '{"rejected":"不能寄給自己的帳號。"}'::jsonb;end if;
 w:=(v.payload->'data'->>'survivor-solo.account.v1')::jsonb;
 if jsonb_typeof(w->'inventory') is distinct from 'array' or w->'offline'->>'start' not in ('0','')
   or coalesce((w->>'zeny')::bigint,0)<coins then raise exception 'invalid wallet';end if;
 if asset is not null and asset<>'null'::jsonb then
   w:=survivor_private.move_asset(w,roster,asset,false,null);
   select c.label into strict label from survivor_private.mail_catalog c where
     c.kind=case asset->>'tradeKind' when 'shadow' then 'shadow' when 'material' then asset->>'source' else 'gear' end
     and c.code=case asset->>'tradeKind' when 'shadow' then asset->>'id' when 'material' then asset->>'key' else asset->>'itemId' end;
   summary_text:=case when asset->>'tradeKind'='material' then label||' × '||(asset->>'count')
      else '+'||coalesce(asset->>'r',asset->>'refine','0')||' '||label end;
   rewards:=jsonb_build_array(jsonb_build_array('parcel',asset));
 end if;
 if coins>0 then
   w:=jsonb_set(w,'{zeny}',to_jsonb((w->>'zeny')::bigint-coins));
   rewards:=rewards||jsonb_build_array(jsonb_build_array('wallet','zeny',coins));
   summary_text:=concat_ws(' · ',nullif(summary_text,''),coins::text||' Zeny');
 end if;
 insert into public.survivor_mail(recipient,character_id,character_name,subject,items,rewards,summary)
 values(target,cid,destination,'玩家寄件 · '||nickname,'[]',rewards,summary_text);
 update public.survivor_saves set revision=revision+1,
   payload=jsonb_set(v.payload,'{data,survivor-solo.account.v1}',to_jsonb(w::text))
   where user_id=who and revision=expected returning * into strict v;
 return jsonb_build_object('revision',v.revision,'updated_at',v.updated_at,'payload',v.payload);
end $$;
revoke all on function survivor_private.send_parcel from public,anon;
grant execute on function survivor_private.send_parcel to authenticated;
create or replace function public.survivor_send_parcel(sender text,destination text,asset jsonb,coins bigint,expected bigint)
returns jsonb language sql security invoker set search_path='' as $$
 select survivor_private.send_parcel(sender,destination,asset,coins,expected)
$$;
revoke all on function public.survivor_send_parcel from public,anon;
grant execute on function public.survivor_send_parcel to authenticated;

create or replace function survivor_private.claim_mail(letter uuid, expected bigint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  who uuid:=auth.uid();
  m public.survivor_mail%rowtype;
  v public.survivor_saves%rowtype;
  roster jsonb;
  wallet jsonb;
  bag jsonb; x jsonb; bucket text; code text; path text[]; total bigint; tokens bigint;
begin
  select * into m from public.survivor_mail where id=letter and recipient=who and claimed_at is null for update;
  if not found then raise exception '郵件已領取或不存在'; end if;
  select * into v from public.survivor_saves where user_id=who and revision=expected for update;
  if not found then raise exception '雲端版本已變更，請重新比對'; end if;
  wallet:=(v.payload->'data'->>'survivor-solo.account.v1')::jsonb;
  bag:=wallet->'inventory';
  if jsonb_typeof(bag) is distinct from 'array' or wallet->'offline'->>'start' not in ('0','')
    or not exists (select 1 from jsonb_array_elements((v.payload->'data'->>'survivor-solo.characters.v1')::jsonb) c
       where c->>'id'=m.character_id and c->>'name'=m.character_name)
    or exists(select 1 from jsonb_array_elements(m.items) i where i->>'owner' is distinct from m.character_id or i->>'uid' is null)
    or exists(select 1 from jsonb_array_elements(bag) b join jsonb_array_elements(m.items) i on b->>'uid'=i->>'uid')
    or (select count(distinct i->>'uid') from jsonb_array_elements(m.items) i)<>jsonb_array_length(m.items)
    then raise exception '請確認角色、背包與離線掛機狀態'; end if;
  if m.base_floor is not null then
    roster:=(v.payload->'data'->>'survivor-solo.characters.v1')::jsonb;
    if (select count(*) from jsonb_array_elements(roster) c where c->>'id'=m.character_id)<>1
       or not exists(select 1 from jsonb_array_elements(roster) c where c->>'id'=m.character_id and c->>'upperJob'='abyss_chaser' and (c->>'level')::int>=200)
       then raise exception '角色職業或等級已變更'; end if;
    select jsonb_agg(case when c->>'id'=m.character_id and (c->>'level')::int<m.base_floor
       then jsonb_set(c,'{level}',to_jsonb(m.base_floor)) else c end order by pos)
       into roster from jsonb_array_elements(roster) with ordinality a(c,pos);
    v.payload:=jsonb_set(v.payload,'{data,survivor-solo.characters.v1}',to_jsonb(roster::text));
  end if;
  for x in select * from jsonb_array_elements(m.rewards) loop
    bucket:=x->>0; code:=x->>1;
    if bucket='parcel' then
      roster:=(v.payload->'data'->>'survivor-solo.characters.v1')::jsonb;
      wallet:=survivor_private.move_asset(wallet,roster,x->1,true,m.character_id);
      bag:=wallet->'inventory';
      continue;
    end if;
    if bucket='wallet' then path:=array[code];
    elsif bucket='bag' then
      if not wallet?'capsuleState' then wallet:=wallet||'{"capsuleState":{}}'::jsonb; end if;
      if wallet#>'{capsuleState,bag}' is null then wallet:=jsonb_set(wallet,'{capsuleState,bag}','{}'); end if;
      path:=array['capsuleState','bag',code];
    else
      if not wallet?bucket then wallet:=jsonb_set(wallet,array[bucket],'{}'); end if;
      path:=array[bucket,code];
    end if;
    total:=coalesce((wallet#>>path)::bigint,0)+(x->>2)::bigint;
    if total not between 1 and 9007199254740991 then raise exception '超過背包數量上限'; end if;
    wallet:=jsonb_set(wallet,path,to_jsonb(total));
    if wallet#>path is distinct from to_jsonb(total) then raise exception '背包格式異常'; end if;
    if code='zeny' and total>greatest(1000000000,coalesce((wallet->>'redeemedCash')::bigint,0)) then
      tokens:=(total-900000001)/100000000;
      wallet:=(wallet-'redeemedCash')||jsonb_build_object('zeny',total-tokens*100000000);
      tokens:=tokens+coalesce((wallet->>'zenyTokens')::bigint,0);
      if tokens>9007199254740991 then raise exception '代幣超出範圍'; end if;
      wallet:=wallet||jsonb_build_object('zenyTokens',tokens);
    end if;
  end loop;
  wallet:=jsonb_set(wallet,'{inventory}',bag||m.items);
  update public.survivor_saves set revision=revision+1,
    payload=jsonb_set(v.payload,'{data,survivor-solo.account.v1}',to_jsonb(wallet::text))
    where user_id=who and revision=expected returning * into strict v;
  update public.survivor_mail set claimed_at=now() where id=letter;
  return jsonb_build_object('revision',v.revision,'updated_at',v.updated_at,'payload',v.payload);
end;
$$;
commit;
