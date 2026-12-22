-- Apply to the existing game project after survivor-login.sql, at cutover.
begin;
create table survivor_private.game_owner (
  singleton boolean primary key default true check(singleton),
  user_id uuid not null references auth.users(id)
);
insert into survivor_private.game_owner(user_id) values (
  (select id from auth.users where email='zaza147a@players.survivor.invalid'
   and not is_anonymous and deleted_at is null)
);
create table survivor_private.game_invites (
  id uuid primary key default gen_random_uuid(),
  registration_ticket uuid not null default gen_random_uuid(),
  digest bytea unique not null,
  suffix text not null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  used_at timestamptz,
  used_by uuid,
  account text
);
revoke all on survivor_private.game_owner, survivor_private.game_invites from public,anon,authenticated;
alter table survivor_private.game_owner enable row level security;
alter table survivor_private.game_invites enable row level security;

create function public.survivor_registration_ticket(proof text) returns uuid
language sql security definer set search_path='' as $$
  select registration_ticket from survivor_private.game_invites
    where digest=sha256(convert_to(proof,'UTF8')) and used_at is null
      and revoked_at is null and expires_at>clock_timestamp();
$$;
revoke all on function public.survivor_registration_ticket(text) from public,anon,authenticated;
grant execute on function public.survivor_registration_ticket(text) to service_role;

create function survivor_private.consume_invite() returns trigger
language plpgsql security definer set search_path='' as $$
declare proof text := new.raw_user_meta_data->>'invite_proof';
begin
  if proof is null or proof !~ '^[0-9a-f]{64}$' or new.is_anonymous is true then
    raise exception 'Invitation required';
  end if;
  -- Re-evaluated on the locked row. A failed Auth transaction releases the code.
  update survivor_private.game_invites set used_at=clock_timestamp(),used_by=new.id,
    account=split_part(new.email,'@',1)
    where registration_ticket::text=(new.raw_user_meta_data->>'invite_ticket')
      and digest=sha256(convert_to(proof,'UTF8')) and used_at is null
      and revoked_at is null and expires_at>clock_timestamp();
  if not found then raise exception 'Invalid invitation'; end if;
  new.raw_user_meta_data := new.raw_user_meta_data - 'invite_proof' - 'invite_ticket';
  return new;
end;
$$;
revoke all on function survivor_private.consume_invite() from public,anon,authenticated;
create trigger survivor_require_invite before insert on auth.users
  for each row execute function survivor_private.consume_invite();

create function public.survivor_gate(op text default 'session', ticket uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  owner_access boolean;
  code text;
  proof text;
  rows_json jsonb;
begin
  if not exists (
    select 1 from auth.sessions s join auth.users u on u.id=s.user_id
    where s.id=(auth.jwt()->>'session_id')::uuid and s.user_id=auth.uid()
      and (s.not_after is null or s.not_after>now())
      and not u.is_anonymous and u.deleted_at is null
      and (u.banned_until is null or u.banned_until<=now())
      and u.email ~ '^[a-z0-9_]{4,24}@players[.]survivor[.]invalid$'
  ) then raise insufficient_privilege; end if;
  select exists(select 1 from survivor_private.game_owner where user_id=auth.uid()) into owner_access;
  if op='session' then
    return jsonb_build_object('user',auth.uid(),'admin',owner_access,'expires',(auth.jwt()->>'exp')::bigint);
  end if;
  if not owner_access then raise insufficient_privilege; end if;
  if op='create' then
    code := upper(left(replace(gen_random_uuid()::text,'-',''),12)||left(replace(gen_random_uuid()::text,'-',''),8));
    proof := encode(sha256(convert_to(code,'UTF8')),'hex');
    insert into survivor_private.game_invites(digest,suffix,expires_at)
      values(sha256(convert_to(proof,'UTF8')),right(code,4),clock_timestamp()+interval '5 minutes');
  elsif op='revoke' then
    update survivor_private.game_invites set revoked_at=clock_timestamp()
      where id=ticket and used_at is null and revoked_at is null and expires_at>clock_timestamp();
  elsif op is distinct from 'list' then raise exception 'Unknown operation';
  end if;
  select jsonb_agg(t order by t.expires_at desc) into rows_json from
    (select id,suffix,expires_at,used_at,revoked_at,account from survivor_private.game_invites
     order by expires_at desc limit 50) t;
  return jsonb_build_object('now',clock_timestamp(),'code',code,'items',coalesce(rows_json,'[]'::jsonb));
end;
$$;
revoke all on function public.survivor_gate(text,uuid) from public,anon;
grant execute on function public.survivor_gate(text,uuid) to authenticated;
commit;
