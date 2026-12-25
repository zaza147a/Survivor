-- Apply once after gate, postman and player-transfer. Keep previous special letters intact.
begin;
alter table public.survivor_mail
 add column gm_base integer,
 add column gm_sender uuid,
 add constraint gm_letter check (gm_base is null or
   (gm_base between 2 and 285 and gm_sender is not null and base_floor is null)),
 drop constraint valid_attachments,
 add constraint valid_attachments check (jsonb_typeof(items)='array' and jsonb_typeof(rewards)='array'
   and (gm_base is not null or jsonb_array_length(items)+jsonb_array_length(rewards)>0));

-- Extend the installed claim transaction without replacing its parcel/legacy logic.
do $migration$
declare
 src text:=pg_get_functiondef('survivor_private.claim_mail(uuid,bigint)'::regprocedure);
 marker text:='if m.base_floor is not null then';
begin
 if array_length(string_to_array(src,marker),1) is distinct from 2
    or position('jsonb_array_elements(m.rewards)' in src)=0 then
   raise exception 'Check installed claim_mail version';
 end if;
 execute replace(src,marker,$body$if m.gm_base is not null then
    roster:=(v.payload->'data'->>'survivor-solo.characters.v1')::jsonb;
    if (select count(*) from jsonb_array_elements(roster) c where c->>'id'=m.character_id)<>1 then
      raise exception '角色識別異常';
    end if;
    select jsonb_agg(case when c->>'id'=m.character_id and (c->>'level')::int<m.gm_base
      then jsonb_set(c,'{level}',to_jsonb(m.gm_base)) else c end order by pos)
      into roster from jsonb_array_elements(roster) with ordinality a(c,pos);
    v.payload:=jsonb_set(v.payload,'{data,survivor-solo.characters.v1}',to_jsonb(roster::text));
  elsif m.base_floor is not null then$body$);
end $migration$;

create function survivor_private.gm(op text, p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); q text:=trim(p->>'q'); uid uuid; cid text; hero jsonb;
 target int; n int; spec survivor_private.mail_catalog%rowtype;
 loot jsonb:='[]'; gift jsonb:='[]'; lines text[]:='{}'; title text; ticket text; mid uuid;
begin
 if not exists(select 1 from survivor_private.game_owner where user_id=actor) then
   raise insufficient_privilege;
 end if;
 if op='catalog' then
   return (select jsonb_agg(jsonb_build_array(kind,code,label) order by label,kind,code)
     from survivor_private.mail_catalog where kind in ('gear','shadow','materials','cards','bag','raidMaterials'));
 end if;
 if op='search' then
   if coalesce(length(q),0) not between 1 and 64 then raise exception '請輸入角色名稱'; end if;
   return coalesce((select jsonb_agg(r) from (
     select s.user_id as account,c->>'id' as id,c->>'name' as name,
       coalesce(c->>'upperJob',c->>'job') as job,c->'level' as base,c->'jobLevel' as "jobLevel"
     from public.survivor_saves s
     cross join lateral jsonb_array_elements((s.payload->'data'->>'survivor-solo.characters.v1')::jsonb) c
     where strpos(lower(c->>'name'),lower(q))>0
     order by (c->>'name'=q) desc, c->>'name',s.user_id limit 50
   ) r),'[]');
 end if;
 uid:=(p->>'account')::uuid; cid:=p->>'id';
 if op='history' then
   return coalesce((select jsonb_agg(r) from (
     select subject,summary,sent_at,claimed_at,coalesce(gm_base,base_floor) as base
     from public.survivor_mail where recipient=uid and character_id=cid
     order by sent_at desc,id desc limit 51 offset greatest(0,(p->>'offset')::int)
   ) r),'[]');
 end if;
 if op is distinct from 'send' then raise exception '無效操作'; end if;
 ticket:='gm:'||(p->>'ticket')::uuid::text;
 if ticket is null then raise exception '缺少寄件編號'; end if;
 select c into strict hero from public.survivor_saves s
 cross join lateral jsonb_array_elements((s.payload->'data'->>'survivor-solo.characters.v1')::jsonb) c
 where s.user_id=uid and c->>'id'=cid and c->>'name'=p->>'name' for update of s;
 title:=trim(p->>'title');
 if coalesce(length(title),0) not between 1 and 100 then raise exception '請填寫主旨'; end if;
 target:=(p->>'target')::int;
 if target is not null then
   if target not between 2 and 285 or target<=coalesce((hero->>'level')::int,285) then
     raise exception '目標 Base 必須高於目前等級，最高 285'; end if;
   lines:=array_append(lines,'Base 提升至 '||target||' 等（只升不降）');
 end if;
 if p->>'kind' is not null then
   n:=(p->>'quantity')::int;
   if n is null or n not between 1 and 999999999 then raise exception '數量不正確'; end if;
   select * into strict spec from (
     select * from survivor_private.mail_catalog where kind in ('gear','shadow','cards','materials','raidMaterials','bag')
     union all values ('wallet','mvpCapsules','MVP 轉蛋',0),('wallet','zeny','Zeny',0)
   ) t where kind=p->>'kind' and code=p->>'code';
   if spec.kind='gear' then
     if n>20 then raise exception '每封最多 20 件裝備'; end if;
     select jsonb_agg(jsonb_build_object('uid',gen_random_uuid()::text,'owner',cid,'itemId',spec.code::int,
       'refine',0,'safe',true,'cards',array_fill(null::int,array[spec.sockets]))) into loot from generate_series(1,n);
   else
     gift:=jsonb_build_array(jsonb_build_array(case when spec.kind='shadow' then 'raidMaterials' else spec.kind end,spec.code,n));
   end if;
   lines:=array_append(lines,spec.label||' × '||n);
 end if;
 if cardinality(lines)=0 then raise exception '請指定附件或 Base'; end if;
 insert into public.survivor_mail(dispatch,recipient,character_id,character_name,subject,items,rewards,summary,gm_base,gm_sender)
 values(ticket,uid,cid,hero->>'name',title,loot,gift,array_to_string(lines,chr(10)),target,actor)
 on conflict(dispatch) do nothing returning id into mid;
 if mid is null then raise exception '寄件編號已使用，請核對郵件紀錄'; end if;
 return to_jsonb(mid);
exception when no_data_found or too_many_rows then raise exception '請重新確認角色與道具';
end $$;
create function public.survivor_gm(op text,p jsonb) returns jsonb
language sql security invoker set search_path='' as $$select survivor_private.gm(op,p)$$;
revoke all on function survivor_private.gm(text,jsonb), public.survivor_gm(text,jsonb) from public,anon;
grant execute on function survivor_private.gm(text,jsonb), public.survivor_gm(text,jsonb) to authenticated;
commit;

