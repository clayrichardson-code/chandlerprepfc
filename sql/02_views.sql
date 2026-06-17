-- TITANS FC — public read-only views (real schema, goal double-count fixed)
-- Greatness v1: raw = goals*4 + assists*3, scaled so best = 100.
-- Goals can appear under two box-score codes; we take the LARGER, never the sum.

create or replace view _boys_soccer_sport as
select id as sport_id
from sports
where lower(name) like '%soccer%'
  and ( lower(coalesce(gender,'')) like 'boy%'
        or lower(coalesce(gender,'')) in ('b','m','male','men','mens')
        or lower(coalesce(code,'')) like '%boy%'
        or lower(name) like '%boys%' );

create or replace view v_boys_soccer_honor_roll as
with ss as (
  select a.id as athlete_season_id, a.athlete_id, se.year
  from athlete_seasons a
  join seasons se on se.id = a.season_id
  join _boys_soccer_sport b on b.sport_id = se.sport_id
),
game_tot as (
  select x.athlete_season_id,
    greatest(
      coalesce(sum(x.value_numeric) filter (where c.code='field-stats-goals'),0),
      coalesce(sum(x.value_numeric) filter (where c.code='field-stats-g'),0)
    ) as goals,
    coalesce(sum(x.value_numeric) filter (where c.code='field-stats-asst'),0) as assists
  from game_stats x join stat_categories c on c.id = x.category_id
  where x.athlete_season_id in (select athlete_season_id from ss)
  group by x.athlete_season_id
),
seas_tot as (
  select x.athlete_season_id,
    greatest(
      coalesce(sum(x.value_numeric) filter (where c.code='goals'),0),
      coalesce(sum(x.value_numeric) filter (where c.code='field-stats-goals'),0),
      coalesce(sum(x.value_numeric) filter (where c.code='field-stats-g'),0)
    ) as goals,
    greatest(
      coalesce(sum(x.value_numeric) filter (where c.code='assists'),0),
      coalesce(sum(x.value_numeric) filter (where c.code='field-stats-asst'),0)
    ) as assists
  from season_stats x join stat_categories c on c.id = x.category_id
  where x.athlete_season_id in (select athlete_season_id from ss)
  group by x.athlete_season_id
),
per_season as (
  select ss.athlete_id,
    greatest(coalesce(g.goals,0),   coalesce(s.goals,0))   as goals,
    greatest(coalesce(g.assists,0), coalesce(s.assists,0)) as assists
  from ss
  left join game_tot g on g.athlete_season_id = ss.athlete_season_id
  left join seas_tot s on s.athlete_season_id = ss.athlete_season_id
),
per_athlete as (
  select athlete_id, count(*) as seasons_played,
         sum(goals) as goals, sum(assists) as assists
  from per_season group by athlete_id
),
scored as (
  select a.full_name, a.graduation_year, p.seasons_played, p.goals, p.assists,
         (p.goals*4 + p.assists*3) as raw
  from per_athlete p join athletes a on a.id = p.athlete_id
)
select rank() over (order by raw desc) as rank,
       full_name as player_name, graduation_year as grad_year, seasons_played,
       round(goals)::int as goals, round(assists)::int as assists,
       round(100.0 * raw / nullif(max(raw) over (),0))::int as greatness_score
from scored where raw > 0;

create or replace view v_boys_soccer_fixtures as
select g.game_date as match_date, o.name as opponent, g.home_away,
       g.chand_score as team_score, g.opp_score,
       case when g.chand_score is null then null
            when g.chand_score > g.opp_score then 'W'
            when g.chand_score < g.opp_score then 'L' else 'D' end as result,
       se.year as season_year
from games g
join seasons se on se.id = g.season_id
join _boys_soccer_sport b on b.sport_id = se.sport_id
left join opponents o on o.id = g.opponent_id
order by g.game_date desc;

create or replace view v_boys_soccer_roster as
with latest as (
  select max(se.year) as y
  from seasons se join _boys_soccer_sport b on b.sport_id = se.sport_id
),
ss as (
  select a.id as athlete_season_id, a.athlete_id
  from athlete_seasons a
  join seasons se on se.id = a.season_id
  join _boys_soccer_sport b on b.sport_id = se.sport_id
  where se.year = (select y from latest)
),
tot as (
  select x.athlete_season_id,
    greatest(
      coalesce(sum(x.value_numeric) filter (where c.code='field-stats-goals'),0),
      coalesce(sum(x.value_numeric) filter (where c.code='field-stats-g'),0),
      coalesce(sum(x.value_numeric) filter (where c.code='goals'),0)
    ) as goals,
    greatest(
      coalesce(sum(x.value_numeric) filter (where c.code='field-stats-asst'),0),
      coalesce(sum(x.value_numeric) filter (where c.code='assists'),0)
    ) as assists
  from game_stats x join stat_categories c on c.id = x.category_id
  where x.athlete_season_id in (select athlete_season_id from ss)
  group by x.athlete_season_id
)
select a.full_name as player_name, a.graduation_year as grad_year,
       coalesce(round(t.goals)::int,0) as goals,
       coalesce(round(t.assists)::int,0) as assists
from ss
join athletes a on a.id = ss.athlete_id
left join tot t on t.athlete_season_id = ss.athlete_season_id
order by goals desc, player_name;

grant select on v_boys_soccer_honor_roll to anon;
grant select on v_boys_soccer_fixtures    to anon;
grant select on v_boys_soccer_roster      to anon;
