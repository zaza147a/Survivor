-- Apply separately to the Survivor project before enabling the tower client.
begin;
create schema if not exists survivor_private;
create table survivor_private.tower_best (
  player uuid primary key references auth.users(id) on delete cascade,
  hero text not null check (char_length(hero) between 1 and 48 and hero !~ '[[:cntrl:]]'),
  cleared integer not null check (cleared > 0),
  achieved timestamptz not null default now()
);
alter table survivor_private.tower_best enable row level security;
revoke all on survivor_private.tower_best from public, anon, authenticated;
create index tower_best_order on survivor_private.tower_best(cleared desc, achieved, player);

create function public.survivor_tower_board() returns jsonb
language sql stable security definer set search_path = '' as $$
  with standings as (
    select hero, cleared, player, achieved, rank() over(order by cleared desc) as position
    from survivor_private.tower_best
  ), leaders as (
    select * from standings order by cleared desc, achieved, player limit 100
  )
  select jsonb_build_object(
    'best', coalesce((select cleared from standings where player=auth.uid()),0),
    'position', (select position from standings where player=auth.uid()),
    'leaders', coalesce((select jsonb_agg(jsonb_build_object('hero',hero,'cleared',cleared,'position',position)
      order by cleared desc, achieved, player) from leaders),'[]'::jsonb))
$$;
create function public.survivor_tower_submit(hero_name text, floors integer) returns integer
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid();
begin
  if owner_id is null then raise exception 'Login required'; end if;
  insert into survivor_private.tower_best as previous(player,hero,cleared)
    values(owner_id,btrim(hero_name),floors)
    on conflict (player) do update set hero=excluded.hero, cleared=excluded.cleared, achieved=now()
    where excluded.cleared>previous.cleared;
  return (select cleared from survivor_private.tower_best where player=owner_id);
end
$$;
revoke all on function public.survivor_tower_board(),public.survivor_tower_submit(text,integer) from public,anon,authenticated;
grant execute on function public.survivor_tower_board(),public.survivor_tower_submit(text,integer) to authenticated;
commit;
