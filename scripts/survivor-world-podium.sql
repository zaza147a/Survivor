-- Apply after survivor-weekly.sql and survivor-world-b.sql. Replace only
-- the two private read functions, keeping the invoker RPCs and existing grants.
begin;

create or replace function survivor_private.week_board(arena text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); w date:=survivor_private.arena_week(); result jsonb;
begin
 if u is null or arena not in ('world','tower') then raise exception 'invalid arena'; end if;
 perform survivor_private.ensure_week(w);
 with ranked as (
  select *,row_number() over(order by score desc,achieved,player) pos
  from survivor_private.week_scores s where s.week_start=w and s.arena=$1 and score>0
 )
 select jsonb_build_object('week',w,'boss',(select boss from survivor_private.week_mvp where week_start=w),
   'best',coalesce(max(score) filter(where player=u),0),'position',max(pos) filter(where player=u),
   'job',max(job) filter(where player=u),
   'leaders',coalesce(jsonb_agg(jsonb_build_object('hero',hero,'job',job,'position',pos,'cleared',score)
       order by pos) filter(where pos<=100),'[]')) into result from ranked;
 if arena='world' then
   select result || jsonb_build_object('previousLeaders',coalesce(jsonb_agg(
      jsonb_build_object('hero',hero,'job',job,'position',pos,'cleared',score) order by pos
    ),'[]'::jsonb)) into result
   from (
     select hero,job,score,row_number() over(order by score desc,achieved,player) pos
     from survivor_private.week_scores s
     where s.week_start=w-7 and s.arena='world' and s.score>0
     order by score desc,achieved,player limit 3
   ) top_three;
 end if;
 return result;
end $$;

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
 select result || jsonb_build_object('previousLeaders',coalesce(jsonb_agg(
    jsonb_build_object('hero',hero,'job',job,'position',pos,'cleared',score) order by pos
  ),'[]'::jsonb)) into result
 from (
   select hero,job,score,row_number() over(order by score desc,achieved,player) pos
   from survivor_private.world_b_scores s
   where s.week_start=w-7 and s.score>0
   order by score desc,achieved,player limit 3
 ) top_three;
 return result;
end $$;

commit;
