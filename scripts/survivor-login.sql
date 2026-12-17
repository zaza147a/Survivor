begin;
create schema if not exists survivor_private;
revoke all on schema survivor_private from public, anon, authenticated;
create function survivor_private.require_game_login() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.email is null or new.email !~ '^[a-z0-9_]{4,24}@players[.]survivor[.]invalid$' then
    raise exception 'Invalid game account';
  end if;
  if tg_op = 'UPDATE' and new.email is distinct from old.email then
    raise exception 'Game account names are permanent';
  end if;
  return new;
end;
$$;
revoke execute on function survivor_private.require_game_login() from public, anon, authenticated;
create trigger survivor_game_login before insert or update of email on auth.users
  for each row execute function survivor_private.require_game_login();
commit;
