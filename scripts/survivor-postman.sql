-- Run after survivor-mail.sql. Install the generated catalog separately.
begin;
alter table public.survivor_mail
 add column dispatch text unique,
 add column sent_at timestamptz not null default now(),
 add column summary text,
 add column rewards jsonb not null default '[]',
 drop constraint survivor_mail_items_check,
 add constraint valid_attachments check(jsonb_typeof(items)='array' and jsonb_typeof(rewards)='array'
   and jsonb_array_length(items)+jsonb_array_length(rewards)>0);
grant select(character_id,sent_at,summary) on public.survivor_mail to authenticated;

create table survivor_private.mail_catalog(
 kind text not null, code text not null, label text not null, sockets int not null,
 primary key(kind,code)
);
revoke all on survivor_private.mail_catalog from public,anon,authenticated;
create function survivor_private.send_reward(dispatch_id text,login_name text,hero text,title text,gift jsonb)
returns uuid language plpgsql security invoker set search_path='' as $$
declare
 recipient_id uuid; cid text; mid uuid; part record; x record;
 spec survivor_private.mail_catalog%rowtype;
 item jsonb; n bigint; lines text[]:='{}'; loot jsonb:='[]'; counts jsonb:='[]';
begin
 if nullif(trim(hero),'') is null or nullif(trim(dispatch_id),'') is null or length(dispatch_id)>120 or nullif(trim(title),'') is null
   or length(title)>100 or jsonb_typeof(gift) is distinct from 'object' or octet_length(gift::text)>16384
   then raise exception '請檢查發放編號、主旨和附件'; end if;
 select u.id,c->>'id' into strict recipient_id,cid from auth.users u
 join public.survivor_saves s on s.user_id=u.id
 cross join lateral jsonb_array_elements((s.payload->'data'->>'survivor-solo.characters.v1')::jsonb) c
 where u.email=lower(trim(login_name))||'@players.survivor.invalid' and c->>'name'=hero;
 if nullif(cid,'') is null then raise exception '無效角色'; end if;
 for part in select * from jsonb_each(gift) loop
  if part.key='gear' then
   for item in select * from jsonb_array_elements(part.value) loop
    select * into spec from survivor_private.mail_catalog where kind in ('gear','shadow') and code=item#>>'{}';
    if not found then raise exception '裝備 ID 不存在 %',item; end if;
    if spec.kind='shadow' then
     counts:=counts||jsonb_build_array(jsonb_build_array('raidMaterials',spec.code,1));
    else
     loot:=loot||jsonb_build_object('uid',gen_random_uuid()::text,'owner',cid,'itemId',spec.code::int,
       'refine',0,'safe',true,'cards',to_jsonb(array_fill(null::int,array[spec.sockets])));
    end if;
    lines:=array_append(lines,spec.label||' × 1');
   end loop;
  elsif part.key in ('zeny','mvpCapsules','materials','cards') then
   for x in select * from jsonb_each(case when part.key in ('zeny','mvpCapsules')
     then jsonb_build_object(part.key,part.value) else part.value end) loop
    if jsonb_typeof(x.value)<>'number' or x.value::text !~ '^[1-9][0-9]{0,15}$' or x.value::text::bigint>9007199254740991
      then raise exception '附件數量必須是安全正整數'; end if;
    n:=x.value::text::bigint;
    if part.key in ('zeny','mvpCapsules') then
     spec.kind:='wallet';spec.label:=case when part.key='zeny' then 'Zeny' else 'MVP 轉蛋券' end;
    else
     select * into spec from survivor_private.mail_catalog where code=x.key and
       ((part.key='materials' and kind in ('materials','raidMaterials','bag')) or (part.key='cards' and kind='cards'));
     if not found then raise exception '無效附件 % %',part.key,x.key; end if;
    end if;
    counts:=counts||jsonb_build_array(jsonb_build_array(spec.kind,x.key,n));
    lines:=array_append(lines,spec.label||' × '||n);
   end loop;
  else raise exception '未知附件類型 %',part.key;
  end if;
 end loop;
 insert into public.survivor_mail(dispatch,recipient,character_id,character_name,subject,items,rewards,summary)
 values(trim(dispatch_id),recipient_id,cid,hero,title,loot,counts,array_to_string(lines,chr(10))) returning id into mid;
 return mid;
exception when no_data_found or too_many_rows then raise exception '帳號和角色名稱未唯一匹配';
end;
$$;
revoke all on function survivor_private.send_reward(text,text,text,text,jsonb) from public,anon,authenticated;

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
