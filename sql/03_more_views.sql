-- ============================================================
-- TITANS FC — extra views for Seasons + Hall of Fame
-- Run this whole file once in Supabase -> SQL Editor.
-- (Requires _boys_soccer_sport from 02_views.sql, already created.)
-- ============================================================

-- Career totals per athlete (shared base for Greatness + Hall of Fame)
create or replace view v_boys_soccer_career as
with ss as (
  select a.id as athlete_season_id, a.athlete_id, se.year
  from athlete_seasons a join seasons se on se.id=a.season_id
  join _boys_soccer_sport b on b.sport_id=se.sport_id
),
game_tot as (
  select x.athlete_season_id,
    greatest(coalesce(sum(value_numeric) filter (where c.code='field-stats-goals'),0),
             coalesce(sum(value_numeric) filter (where c.code='field-stats-g'),0)) as goals,
    coalesce(sum(value_numeric) filter (where c.code='field-stats-asst'),0) as assists
  from game_stats x join stat_categories c on c.id=x.category_id
  where x.athlete_season_id in (select athlete_season_id from ss) group by x.athlete_season_id
),
seas_tot as (
  select x.athlete_season_id,
    greatest(coalesce(sum(value_numeric) filter (where c.code='goals'),0),
             coalesce(sum(value_numeric) filter (where c.code='field-stats-goals'),0),
             coalesce(sum(value_numeric) filter (where c.code='field-stats-g'),0)) as goals,
    greatest(coalesce(sum(value_numeric) filter (where c.code='assists'),0),
             coalesce(sum(value_numeric) filter (where c.code='field-stats-asst'),0)) as assists
  from season_stats x join stat_categories c on c.id=x.category_id
  where x.athlete_season_id in (select athlete_season_id from ss) group by x.athlete_season_id
),
per_season as (
  select ss.athlete_id,
    greatest(coalesce(g.goals,0),coalesce(s.goals,0)) as goals,
    greatest(coalesce(g.assists,0),coalesce(s.assists,0)) as assists
  from ss left join game_tot g on g.athlete_season_id=ss.athlete_season_id
          left join seas_tot s on s.athlete_season_id=ss.athlete_season_id
)
select a.id as athlete_id, a.full_name as player_name, a.graduation_year as grad_year,
       count(*) as seasons_played, sum(p.goals) as goals, sum(p.assists) as assists
from per_season p join athletes a on a.id=p.athlete_id
group by a.id, a.full_name, a.graduation_year;

-- Greatness leaderboard (scored players only) — rebuilt on the shared base
create or replace view v_boys_soccer_honor_roll as
select rank() over (order by (goals*4+assists*3) desc) as rank,
  player_name, grad_year, seasons_played,
  round(goals)::int as goals, round(assists)::int as assists,
  round(100.0*(goals*4+assists*3)/nullif(max(goals*4+assists*3) over (),0))::int as greatness_score
from v_boys_soccer_career
where (goals*4+assists*3) > 0;

-- Hall of Fame — EVERY boys-soccer player, alphabetical
create or replace view v_boys_soccer_hall_of_fame as
select player_name, grad_year, seasons_played,
  round(goals)::int as goals, round(assists)::int as assists,
  round(100.0*(goals*4+assists*3)/nullif(max(goals*4+assists*3) over (),0))::int as greatness_score
from v_boys_soccer_career
order by player_name;

-- Season list + team record (for the Seasons dropdown + page)
create or replace view v_boys_soccer_seasons as
select se.year,
  coalesce(se.overall_record, se.wins::text||'-'||se.losses::text) as record,
  se.wins, se.losses, se.ties, se.coach, se.conference
from seasons se join _boys_soccer_sport b on b.sport_id=se.sport_id
order by se.year desc;

-- Per-year player stats (Seasons page)
create or replace view v_boys_soccer_player_seasons as
with ss as (
  select a.id as athlete_season_id, a.athlete_id, se.year
  from athlete_seasons a join seasons se on se.id=a.season_id
  join _boys_soccer_sport b on b.sport_id=se.sport_id
),
game_tot as (
  select x.athlete_season_id,
    greatest(coalesce(sum(value_numeric) filter (where c.code='field-stats-goals'),0),
             coalesce(sum(value_numeric) filter (where c.code='field-stats-g'),0)) as goals,
    coalesce(sum(value_numeric) filter (where c.code='field-stats-asst'),0) as assists
  from game_stats x join stat_categories c on c.id=x.category_id
  where x.athlete_season_id in (select athlete_season_id from ss) group by x.athlete_season_id
),
seas_tot as (
  select x.athlete_season_id,
    greatest(coalesce(sum(value_numeric) filter (where c.code='goals'),0),
             coalesce(sum(value_numeric) filter (where c.code='field-stats-goals'),0),
             coalesce(sum(value_numeric) filter (where c.code='field-stats-g'),0)) as goals,
    greatest(coalesce(sum(value_numeric) filter (where c.code='assists'),0),
             coalesce(sum(value_numeric) filter (where c.code='field-stats-asst'),0)) as assists
  from season_stats x join stat_categories c on c.id=x.category_id
  where x.athlete_season_id in (select athlete_season_id from ss) group by x.athlete_season_id
),
ps as (
  select ss.year, ss.athlete_id,
    greatest(coalesce(g.goals,0),coalesce(s.goals,0)) as goals,
    greatest(coalesce(g.assists,0),coalesce(s.assists,0)) as assists
  from ss left join game_tot g on g.athlete_season_id=ss.athlete_season_id
          left join seas_tot s on s.athlete_season_id=ss.athlete_season_id
)
select ps.year, a.full_name as player_name, a.graduation_year as grad_year,
  round(ps.goals)::int as goals, round(ps.assists)::int as assists
from ps join athletes a on a.id=ps.athlete_id
order by ps.year desc, goals desc, player_name;

grant select on v_boys_soccer_honor_roll        to anon;
grant select on v_boys_soccer_hall_of_fame       to anon;
grant select on v_boys_soccer_seasons            to anon;
grant select on v_boys_soccer_player_seasons     to anon;
