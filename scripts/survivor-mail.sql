create table public.survivor_mail (
  id uuid primary key default gen_random_uuid(),
  recipient uuid not null references auth.users(id) on delete cascade,
  character_id text not null,
  character_name text not null,
  subject text not null,
  base_floor integer check(base_floor=265),
  items jsonb not null check (jsonb_typeof(items)='array' and jsonb_array_length(items)>0),
  claimed_at timestamptz
);
alter table public.survivor_mail enable row level security;
revoke all on public.survivor_mail from public,anon,authenticated;
grant select (id,character_name,subject,claimed_at) on public.survivor_mail to authenticated;
create policy recipient_only on public.survivor_mail for select to authenticated
 using (recipient=(select auth.uid()) and claimed_at is null);
create index survivor_mail_pending on public.survivor_mail(recipient) where claimed_at is null;

create function survivor_private.claim_mail(letter uuid, expected bigint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  who uuid:=auth.uid();
  m public.survivor_mail%rowtype;
  v public.survivor_saves%rowtype;
  roster jsonb;
  wallet jsonb;
  bag jsonb;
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
  wallet:=jsonb_set(wallet,'{inventory}',bag||m.items);
  update public.survivor_saves set revision=revision+1,
    payload=jsonb_set(v.payload,'{data,survivor-solo.account.v1}',to_jsonb(wallet::text))
    where user_id=who and revision=expected returning * into strict v;
  update public.survivor_mail set claimed_at=now() where id=letter;
  return jsonb_build_object('revision',v.revision,'updated_at',v.updated_at,'payload',v.payload);
end;
$$;
revoke all on function survivor_private.claim_mail from public,anon;
grant execute on function survivor_private.claim_mail to authenticated;
create function public.survivor_claim_mail(letter uuid,expected bigint) returns jsonb
language sql security invoker set search_path='' as $$ select survivor_private.claim_mail(letter,expected) $$;
revoke all on function public.survivor_claim_mail from public,anon;
grant execute on function public.survivor_claim_mail to authenticated;

