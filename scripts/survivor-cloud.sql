-- Run once in the dedicated Survivor project. Only the signed-in owner may
-- read or change a slot. A stale write cannot advance the current revision.
begin;
create table public.survivor_saves (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now(),
  payload jsonb not null check (
    jsonb_typeof(payload) = 'object' and
    payload @> '{"format":"survivor-solo-save","version":1}'::jsonb and
    (payload->'data'->'survivor-solo.characters.v1') is not null and
    jsonb_typeof(payload->'data'->'survivor-solo.characters.v1') = 'string' and
    octet_length(payload::text) <= 10485760
  )
);
alter table public.survivor_saves enable row level security;
revoke all on public.survivor_saves from public, anon, authenticated;
grant select, insert(payload), update(payload,revision) on public.survivor_saves to authenticated;
create policy read_own on public.survivor_saves for select to authenticated
  using ((select auth.uid()) = user_id);
create policy create_own on public.survivor_saves for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy update_own on public.survivor_saves for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create function public.survivor_save_version() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.revision <> old.revision + 1 then
    raise exception 'Stale save' using errcode = '40001';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function public.survivor_save_version() from public, anon, authenticated;
create trigger survivor_save_version before update on public.survivor_saves
  for each row execute function public.survivor_save_version();
commit;
