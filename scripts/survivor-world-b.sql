-- Apply after survivor-weekly.sql and survivor-gate.sql. World B shares the
-- weekly draw, but never participates in prize distribution or the world board.
begin;
create table if not exists survivor_private.world_b_scores(
 week_start date not null references survivor_private.week_mvp,
 player uuid not null references auth.users on delete cascade,
 cid text not null, hero text not null, job text not null,
 score bigint not null check(score between 0 and 9007199254740991),
 achieved timestamptz not null default clock_timestamp(),
 primary key(week_start,player)
);
create index if not exists world_b_order on survivor_private.world_b_scores(week_start,score desc,achieved,player);
alter table survivor_private.world_b_scores enable row level security;
revoke all on survivor_private.world_b_scores from public,anon,authenticated;

create or replace function survivor_private.world_b_board() returns jsonb
 language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); w date:=survivor_private.arena_week(); result jsonb;
begin
 if u is null or (public.survivor_gate()->>'user') is distinct from u::text then raise insufficient_privilege; end if;
 perform survivor_private.ensure_week(w);
 with ranked as (
  select *,row_number() over(order by score desc,achieved,player) pos
  from survivor_private.world_b_scores where week_start=w and score>0
 )
 select jsonb_build_object('week',w,'boss',(select boss from survivor_private.week_mvp where week_start=w),
   'best',coalesce(max(score) filter(where player=u),0),'position',max(pos) filter(where player=u),
   'job',max(job) filter(where player=u),
   'leaders',coalesce(jsonb_agg(jsonb_build_object('hero',hero,'job',job,'position',pos,'cleared',score)
       order by pos) filter(where pos<=100),'[]')) into result from ranked;
 return result;
end $$;

create or replace function survivor_private.world_b_score(week_key date,hero_id text,hero_name text,hero_job text,points numeric)
 returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); w date:=survivor_private.arena_week(); best bigint;
begin
 if u is null or (public.survivor_gate()->>'user') is distinct from u::text then raise insufficient_privilege; end if;
 if week_key is distinct from w or points is null or points not between 0 and 9007199254740991 or trunc(points)<>points
   or coalesce(length(btrim(hero_job)),0) not between 1 and 48 or hero_job ~ '[[:cntrl:]]'
   or coalesce(length(btrim(hero_name)),0) not between 1 and 48 or hero_name ~ '[[:cntrl:]]'
   then raise exception 'invalid or expired challenge'; end if;
 if not exists(select from public.survivor_saves s cross join lateral
   jsonb_array_elements((s.payload->'data'->>'survivor-solo.characters.v1')::jsonb) c
   where s.user_id=u and c->>'id'=hero_id and c->>'name'=hero_name)
   then raise exception 'save character first'; end if;
 perform from survivor_private.week_mvp where week_start=w and not settled for share;
 if not found then raise exception 'expired week'; end if;
 insert into survivor_private.world_b_scores as old(week_start,player,cid,hero,job,score)
 values(w,u,hero_id,hero_name,hero_job,points)
 on conflict(week_start,player) do update set cid=excluded.cid,hero=excluded.hero,job=excluded.job,
   score=excluded.score,achieved=clock_timestamp() where old.score<excluded.score;
 select score into best from survivor_private.world_b_scores where week_start=w and player=u;
 return jsonb_build_object('best',best,'mailed',false);
end $$;

-- Only the invoker wrappers are exposed through the Data API. Schema USAGE
-- for authenticated is already provided by survivor-weekly.sql.
revoke all on function survivor_private.world_b_board(),survivor_private.world_b_score(date,text,text,text,numeric) from public,anon,authenticated;
grant execute on function survivor_private.world_b_board(),survivor_private.world_b_score(date,text,text,text,numeric) to authenticated;
create or replace function public.survivor_world_b_board() returns jsonb
 language sql security invoker set search_path='' as $$
 select survivor_private.world_b_board()
$$;
create or replace function public.survivor_world_b_score(week_key date,hero_id text,hero_name text,hero_job text,points numeric)
 returns jsonb language sql security invoker set search_path='' as $$
 select survivor_private.world_b_score($1,$2,$3,$4,$5)
$$;
revoke all on function public.survivor_world_b_board(),public.survivor_world_b_score(date,text,text,text,numeric) from public,anon,authenticated;
grant execute on function public.survivor_world_b_board(),public.survivor_world_b_score(date,text,text,text,numeric) to authenticated;
commit;
