-- Install after survivor-postman.sql. Leave tower_best intact as the pre-season archive.
create table survivor_private.week_mvp(
 week_start date primary key, boss text not null, settled boolean not null default false
);
create table survivor_private.week_scores(
 week_start date not null references survivor_private.week_mvp,
 arena text not null check (arena in ('tower','world')),
 player uuid not null references auth.users on delete cascade,
 cid text not null, hero text not null, job text not null,
 score numeric(21,4) not null check(score>=0), achieved timestamptz not null default clock_timestamp(),
 primary key(week_start,arena,player)
);
create index week_order on survivor_private.week_scores(week_start,arena,score desc,achieved,player);
alter table survivor_private.week_scores enable row level security;
alter table survivor_private.week_mvp enable row level security;
revoke all on survivor_private.week_scores,survivor_private.week_mvp from public,anon,authenticated;

create function survivor_private.arena_week() returns date language sql stable set search_path='' as $$
 select date_trunc('week',now() at time zone 'Asia/Taipei')::date
$$;
-- One shared draw, including when a player opens the board during cron startup.
create function survivor_private.ensure_week(w date) returns void language plpgsql set search_path='' as $$
begin
 if not exists(select from survivor_private.week_mvp where week_start=w) then
   insert into survivor_private.week_mvp(week_start,boss)
   select w,b from jsonb_array_elements_text('["dr_big_eggring", "golden_thief_bug", "maya", "phreeoni", "orc_hero", "mistress", "moonlight", "orc_lord", "lady_tanee", "raid_2194", "doppelganger", "dracula", "b_novice", "b_supernovice", "bacsojin", "eddga", "baphomet", "boitata", "raid_3188", "knight_of_windstorm", "lord_of_death", "drake", "pharaoh", "amon_ra", "incantation_samurai", "rsx_0806", "osiris", "garm", "gopinich", "raid_3426", "dark_snake_lord", "leak", "dark_lord", "tao_gunka", "turtle_general", "raid_1708", "atroce", "raid_3628", "gioia", "raid_2187", "raid_2188", "raid_3427", "ep16_2_venom_kimera", "ktullanux", "pyuriel", "raid_1957", "daehyon", "raid_2475", "queen_scaraba", "kades", "b_trentini", "b_alphoccio", "kiel_", "b_flamel", "ng_baphomet", "raid_3621", "raid_3428", "raid_2476", "raid_20642", "raid_2319", "raid_2022", "n_amon_ra", "apocalips_h", "b_chen", "raid_20667", "b_shecil", "b_ygnizem", "ill_moonlight", "b_celia", "b_gertie", "raid_3429", "raid_20620", "morocc_", "b_magaleta", "b_katrinn", "gloomundernight", "b_eremes", "kraken", "raid_3450", "ep17_1_r4885_bestia", "raid_2942", "b_seyren", "randgris", "b_harword", "raid_2189", "raid_2190", "raid_20346", "beelzebub_", "fallingbishop", "detale", "i_queen_scaraba", "raid_3430", "raid_20340", "ill_dracula", "raid_3073", "b_randel", "ill_teddy_bear_s", "v_b_trentini", "v_b_alphoccio", "ifrit", "raid_2564", "raid_3124", "ill_ktullanux", "v_b_katrinn", "mechaspider", "ep17_2_pitaya_boss", "v_b_flamel", "v_b_shecil", "raid_3000", "raid_3473", "v_b_chen", "v_b_eremes", "v_b_magaleta", "ill_wootan_defender", "ill_turtle_general", "v_b_gertie", "raid_21314", "v_b_harword", "v_b_celia", "raid_3029", "ill_baphomet", "ill_tao_gunka", "raid_3151", "v_b_randel", "timeholder", "v_b_seyren", "raid_2529", "raid_3254", "raid_3150", "jungoliant", "ill_maya", "raid_3659", "raid_3190", "raid_20387", "raid_20668", "muspellskoll_h", "brinaranea_h", "dark_lord_h", "raid_20536", "raid_2996", "raid_3097", "ingrid", "reginleif", "ill_abysmal_witch", "bone_detale", "ill_kraken", "ep18_burning_fang", "ch2_antirrhinum2", "r001_bestia", "raid_20785", "raid_21533", "ep20_snow_angel", "raid_21982", "chimera_theone", "raid_20621", "raid_21531", "goblin_king", "death_witch", "ep20_boss_claner", "ch2_frost_morbang", "raid_21555", "ch2_flameanima", "ep19_limacina_boss", "raid_21317", "raid_22371", "ch2_urochs", "renire", "gaia_pol", "raid_21579", "raid_21571", "raid_21563", "raid_20573", "raid_21927", "raid_21935", "raid_22370", "raid_21943", "raid_20893", "raid_20572", "raid_20891", "ep21_b_yortus_b", "ep21_b_yortus_a", "raid_21981", "raid_20996", "raid_20892", "peska", "nightmare_piamette", "ch2_feeos", "raid_20994", "guide_of_dead"]'::jsonb) b order by random() limit 1
   on conflict do nothing;
 end if;
end $$;
create function survivor_private.week_board(arena text) returns jsonb language plpgsql security definer set search_path='' as $$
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
 return result;
end $$;
create function survivor_private.week_score(arena text,week_key date,hero_id text,hero_name text,hero_job text,points numeric)
 returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); w date:=survivor_private.arena_week(); best numeric; mailed boolean:=false; label text;
begin
 if u is null or week_key is distinct from w or arena not in ('tower','world')
   or points is null or points not between 0 and 9007199254740991
   or (arena='tower' and (trunc(points)<>points or points>2147483647))
   or coalesce(length(btrim(hero_job)),0) not between 1 and 48 or hero_job ~ '[[:cntrl:]]'
   or coalesce(length(btrim(hero_name)),0) not between 1 and 48 or hero_name ~ '[[:cntrl:]]'
   then raise exception 'invalid or expired challenge'; end if;
 if not exists(select from public.survivor_saves s cross join lateral
   jsonb_array_elements((s.payload->'data'->>'survivor-solo.characters.v1')::jsonb) c
   where s.user_id=u and c->>'id'=hero_id and c->>'name'=hero_name)
   then raise exception 'save character first'; end if;
 perform from survivor_private.week_mvp where week_start=w and not settled for share;
 if not found then raise exception 'expired week'; end if;
 insert into survivor_private.week_scores as old(week_start,arena,player,cid,hero,job,score)
 values(w,$1,u,hero_id,hero_name,hero_job,round(points,4))
 on conflict on constraint week_scores_pkey do update set cid=excluded.cid,hero=excluded.hero,
 job=excluded.job,score=excluded.score,achieved=clock_timestamp() where old.score<excluded.score;
 select score into best from survivor_private.week_scores s where week_start=w and s.arena=$1 and player=u;
 label:=case when arena='tower' then '無盡之塔' else '世界首領' end;
 insert into public.survivor_mail(dispatch,recipient,character_id,character_name,subject,items,rewards,summary)
 values('join/'||w||'/'||arena||'/'||u,u,hero_id,hero_name,label||' · '||w||' 週參加獎','[]',
 '[["wallet","mvpCapsules",10]]','MVP 轉蛋 × 10') on conflict(dispatch) do nothing;
 mailed:=found;
 return jsonb_build_object('best',best,'mailed',mailed);
end $$;

create function survivor_private.rollover() returns void language plpgsql set search_path='' as $$
declare w date:=survivor_private.arena_week(); past date; r record; prefix text; title text;
 card record; n int; pool jsonb:='{"4121": "皮里恩卡片", "4123": "虎王卡片", "4128": "黃金蟲卡片", "4131": "月夜貓卡片", "4132": "蜂后卡片", "4134": "德古拉男爵卡片", "4135": "獸人酋長卡片", "4137": "海盜之王卡片", "4142": "死靈卡片", "4143": "獸人英雄卡片", "4144": "俄塞里斯卡片", "4145": "貝雷傑卡片", "4146": "蟻后卡片", "4147": "巴風特卡片", "4148": "法老王卡片", "4168": "黑暗之王卡片", "4236": "古埃及王卡片", "4263": "元靈武士卡片", "4276": "死靈騎士卡片", "4302": "塔奧群卡卡片", "4305": "烏龜將軍卡片", "4318": "冰暴騎士卡片", "4324": "卡崙卡片", "4330": "墨蛇君卡片", "4342": "RSX-0806卡片", "4352": "闇●劍士 賽尼亞卡片", "4357": "闇●騎士領主 賽依連卡片", "4359": "闇●十字刺客 艾勒梅斯卡片", "4361": "闇●神工匠 哈沃得卡片", "4363": "闇●神官瑪嘉雷特卡片", "4365": "闇●超魔導師 凱特莉娜卡片", "4367": "闇●神射手 迪文卡片", "4372": "白素貞卡片", "4374": "貝思波卡片", "4376": "嗒妮小姐卡片", "4386": "迪塔勒泰晤勒斯卡片", "4399": "魔劍士 達納托斯的記憶卡片", "4403": "齊爾-D-01卡片", "4407": "巴基力 蘭特克力斯卡片", "4408": "幽暗夢魘卡片", "4419": "水晶龍卡片", "4425": "阿特羅斯卡片", "4430": "伊夫利特卡片", "4441": "墮落大神官卡片", "4451": "骷髏觸角魔卡片", "4456": "尼德霍格幻影卡片", "4457": "夜勝魔卡片", "4507": "女王甲蟲卡片", "4509": "黃金女王甲蟲卡片", "4520": "讓特卡片", "4525": "魔鬼大烏賊卡片", "4526": "古怪腔棘魚卡片", "4527": "黑暗腔棘魚卡片", "4528": "變種腔棘魚卡片", "4529": "暴力腔棘魚卡片", "4534": "章魚大王卡片", "4556": "潘利爾卡片", "4560": "闇●搞笑藝人 雅歐帕奇爾卡片", "4561": "闇●智者 西里亞卡片", "4562": "闇●武術宗師 陳理歐卡片", "4563": "闇●創造者 普拉梅姆卡片", "4564": "闇●神行太保 科迪卡片", "4565": "闇●聖殿十字軍 蘭達卡片", "4566": "闇●冷豔舞姬 特蘭提尼卡片", "4574": "將軍大賢卡片", "4576": "喬伊亞卡片", "4578": "淘汰者傅立葉卡片", "4580": "亡靈的守護者卡德斯卡片", "4592": "寶箱巨鱷卡片", "4601": "闇答萊屍卡片", "4602": "覺醒闇答萊屍卡片", "4603": "墮落根莖卡片", "4604": "覺醒墮落根莖卡片", "4610": "莎拉卡片", "4625": "時間支配者卡片", "4636": "畢尤卡片", "4647": "無限俄塞里斯卡片", "4648": "無限虎王卡片", "4649": "無限皮里恩卡片", "4650": "無限獸人英雄卡片", "4651": "無限塔奧群卡卡片", "4652": "滅絕古埃及王卡片", "4662": "大型蛋黃波利卡片", "4671": "闇●妖術師 西里亞卡片", "4672": "闇●修羅 陳理歐卡片", "4673": "闇●宮廷樂師 雅歐帕奇爾卡片", "4674": "闇●十字斬首者  艾勒梅斯卡片", "4675": "闇●大主教 瑪嘉雷特卡片", "4676": "闇●遊俠 迪文卡片", "4677": "闇●機械工匠 哈沃得卡片", "4678": "闇●咒術士 凱特莉娜卡片", "4679": "闇●盧恩騎士 賽依連卡片", "4680": "闇●皇家禁衛隊 蘭達卡片", "4681": "闇●基因學者 普拉梅姆卡片", "4682": "闇●魅影追蹤者 科迪卡片", "4683": "闇●浪姬舞者 特蘭提尼卡片", "4697": "查理斯頓卡片", "27020": "T W O卡片", "27025": "亡者君主卡片", "27081": "憤怒月夜貓卡片", "27104": "憤怒德古拉伯爵卡片", "27106": "覺醒貝爾卡片", "27113": "甦醒水晶龍卡片", "27119": "不祥烏龜將軍卡片", "27126": "波伊塔塔卡片", "27150": "劇毒凱美拉卡片", "27151": "邪心獵人 伊芙卡片", "27152": "小可愛卡片", "27162": "青冠龍卡片", "27164": "驚駭森靈皇后卡片", "27180": "蜘蛛戰車卡片", "27182": "船長裴陸卡片", "27265": "魔神追隨者卡片", "27287": "光芒泰迪熊卡片", "27294": "古代塔奧群卡卡片", "27298": "古代伍坦防禦者卡片", "27305": "EL-A17T卡片", "27318": "米古爾卡片", "27319": "R48-85-BESTIA卡片", "27321": "絕望之神夢羅克卡片", "27326": "夢羅克的行妖術者卡片", "27327": "死神安庫卡片", "27329": "施密特國王卡片", "27334": "混沌巴風特卡片", "27346": "堅硬穆希貝斯寇卡片", "27362": "汙染蜘蛛女王卡片", "27363": "汙染黑暗之王卡片", "27381": "希梅爾茲幻影卡片", "27383": "闇答萊屍幻影卡片", "31023": "席琳基米卡片", "31026": "歐內斯特 斯特凡˙傑克卡片", "300007": "珠寶溫古力安特卡片", "300013": "雷吉麗芙卡片", "300014": "英格麗卡片", "300021": "骷髏迪塔勒泰晤勒斯卡片", "300078": "斯威蒂卡片", "300079": "紅椒卡片", "300080": "夢魘紅椒卡片", "300099": "席瓦帕皮利亞卡片", "300100": "格蘭帕皮利亞卡片", "300107": "大王喵喵卡片", "300145": "深海魔女卡片", "300151": "深海魔鬼大烏賊卡片", "300175": "不明生物卡片", "300192": "薩克萊卡片", "300193": "提亞拉卡片", "300217": "火焰狼牙卡片", "300227": "舒朗卡片", "300228": "扭曲之神卡片", "300239": "寡言的蟻后卡片", "300248": "死亡女巫卡片", "300262": "變異救世主凱美拉卡片", "300266": "活體劍士卡片", "300280": "破壞的達納托斯的記憶卡片", "300281": "R001-Bestia卡片", "300297": "國王哥布靈卡片", "300377": "終極青翅巨鳥卡片", "300378": "仿真蓉可兒卡片", "300382": "阿奎拉卡片", "300445": "蓋亞蜥蜴卡片", "300450": "雷涅爾卡片", "300471": "墮落天使冰蛞蝓卡片", "300472": "終極拉斯甘德卡片", "300473": "暴風雪天使卡片", "300474": "聖地清潔隊長卡片", "300530": "耶爾圖斯審判官卡片", "300531": "耶爾圖斯執行官卡片", "300532": "幽靈船的船長卡片", "300533": "被侵蝕的坦卡片", "300560": "噩夢菲阿漫特卡片", "300565": "靈魂引渡者卡片", "300613": "沛斯卡卡片", "300763": "烏羅克斯卡片", "300774": "火之靈魂卡片", "300775": "霜之莫爾邦卡片", "300782": "菲奧斯卡片", "300783": "金魚草幻象卡片"}';
begin
 perform survivor_private.ensure_week(w);
 for past in select week_start from survivor_private.week_mvp where week_start<w and not settled for update loop
  for r in select * from (
   select s.*, row_number() over(partition by arena order by score desc,achieved,player) pos
   from survivor_private.week_scores s where week_start=past and score>0
  ) t where pos<=10 loop
   prefix:='place/'||past||'/'||r.arena||'/'||r.player||'/';
   title:=(case when r.arena='tower' then '無盡之塔' else '世界首領' end)||' · '||past||' 週第 '||r.pos||' 名';
   if r.pos<=3 then
    for i in 1..(4-r.pos) loop
     select * into card from jsonb_each_text(pool) order by random() limit 1;
     insert into public.survivor_mail(dispatch,recipient,character_id,character_name,subject,items,rewards,summary)
     values(prefix||i,r.player,r.cid,r.hero,title||' · 黃金卡冊 '||i||'/'||(4-r.pos),'[]',
       jsonb_build_array(jsonb_build_array('cards',card.key,1)),'黃金卡冊 × 1 · 隨機王卡「'||card.value||'」× 1')
     on conflict(dispatch) do nothing;
    end loop;
   else
    n:=70-5*r.pos;
    insert into public.survivor_mail(dispatch,recipient,character_id,character_name,subject,items,rewards,summary)
    values(prefix||0,r.player,r.cid,r.hero,title,'[]',jsonb_build_array(jsonb_build_array('wallet','mvpCapsules',n)),
      'MVP 轉蛋 × '||n) on conflict(dispatch) do nothing;
   end if;
  end loop;
  update survivor_private.week_mvp set settled=true where week_start=past;
 end loop;
end $$;
revoke all on function survivor_private.arena_week(),survivor_private.ensure_week(date),survivor_private.rollover(),
 survivor_private.week_board(text),survivor_private.week_score(text,date,text,text,text,numeric) from public,anon,authenticated;
grant usage on schema survivor_private to authenticated;
grant execute on function survivor_private.week_board(text),survivor_private.week_score(text,date,text,text,text,numeric) to authenticated;
create function public.survivor_week_board(arena text) returns jsonb language sql security invoker set search_path='' as $$
 select survivor_private.week_board($1)
$$;
create function public.survivor_week_score(arena text,week_key date,hero_id text,hero_name text,hero_job text,points numeric)
 returns jsonb language sql security invoker set search_path='' as $$
 select survivor_private.week_score($1,$2,$3,$4,$5,$6)
$$;
revoke all on function public.survivor_week_board(text),public.survivor_week_score(text,date,text,text,text,numeric) from public,anon;
grant execute on function public.survivor_week_board(text),public.survivor_week_score(text,date,text,text,text,numeric) to authenticated;
select survivor_private.rollover();
-- Supabase UTC. The daily idempotent sweep retries an interrupted Monday settlement.
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
select cron.schedule('survivor-arenas-taipei','0 16 * * *','select survivor_private.rollover()');
