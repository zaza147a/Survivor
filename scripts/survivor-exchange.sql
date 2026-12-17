begin;
create table survivor_private.trades (
 id uuid primary key,
 terms jsonb not null,
 locks uuid[] not null default '{}',
 approvals uuid[] not null default '{}',
 expires timestamptz not null default now()+interval '2 minutes',
 state text not null default 'open'
);
revoke all on survivor_private.trades from public,anon,authenticated;
create index trades_expiry on survivor_private.trades(expires);

create function survivor_private.exchange(action text,ticket uuid,deal jsonb) returns jsonb
 language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid();
 t survivor_private.trades;
 ids uuid[]:=array[(deal->0->>'user')::uuid,(deal->1->>'user')::uuid];
 s public.survivor_saves;
 a jsonb;
 item jsonb;
 pos integer;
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
       item:=deal->i->'item';
       if item is distinct from 'null'::jsonb then
         select ordinality-1 into strict pos from jsonb_array_elements(a->'inventory') with ordinality where value=item;
         if item->>'uid' is null or coalesce(item->>'owner','')<>'' or coalesce(item->>'safe','false')<>'false'
          or coalesce(item->>'bound','false')<>'false' or exists(
           select from jsonb_array_elements((s.payload->'data'->>'survivor-solo.characters.v1')::jsonb) c,
           lateral jsonb_each_text(c->'equipped') eq where eq.value=item->>'uid'
          ) then raise exception 'locked gear';end if;
         a:=jsonb_set(a,'{inventory}',(a->'inventory')-pos);
       end if;
       item:=deal->(1-i)->'item';
       if item is distinct from 'null'::jsonb then
         if exists(select from jsonb_array_elements(a->'inventory') where value->>'uid'=item->>'uid')
           then raise exception 'duplicate';end if;
         a:=jsonb_set(a,'{inventory}',(a->'inventory')||jsonb_build_array(item));
       end if;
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
revoke all on function survivor_private.exchange from public,anon;
grant execute on function survivor_private.exchange to authenticated;
create function public.survivor_trade(action text,ticket uuid,deal jsonb)
 returns jsonb language sql security invoker set search_path='' as $$
 select survivor_private.exchange(action,ticket,deal);
$$;
revoke all on function public.survivor_trade from public,anon;
grant execute on function public.survivor_trade to authenticated;
commit;
