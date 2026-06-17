-- ============================================================
-- STEP 2 — All-time Greatness Score, boys soccer
-- Greatness v1 (transparent):  raw = goals*4 + assists*3
--   (+ saves*1 / clean_sheets*3 if those stat_names exist — add below)
-- score = round(100 * raw / max(raw across all boys-soccer players))
--   -> the all-time best player = 100.
--
-- Run STEP 1 first. If your sport key isn't 'soccer-boys', or the
-- stat names aren't 'goals'/'assists', change the two marked lines.
-- ============================================================

with soccer_seasons as (
  select aseas.id as athlete_season_id, aseas.athlete_id, se.year
  from athlete_seasons aseas
  join seasons se on se.id = aseas.season_id
  join sports  sp on sp.id = se.sport_id
  where sp.sport = 'soccer-boys'                 -- <== CHANGE if STEP 1b differs
),
per_athlete as (
  select
    ss.athlete_id,
    count(distinct ss.year) as seasons_played,
    coalesce(sum(case when st.stat_name = 'goals'   then st.value end), 0)   as goals,   -- <== CHANGE names
    coalesce(sum(case when st.stat_name = 'assists' then st.value end), 0)   as assists  --     to match STEP 1c
  from soccer_seasons ss
  left join stats st on st.athlete_season_id = ss.athlete_season_id
  group by ss.athlete_id
),
scored as (
  select
    a.id, a.name, a.graduation_year,
    p.seasons_played, p.goals, p.assists,
    (p.goals * 4 + p.assists * 3) as raw
  from per_athlete p
  join athletes a on a.id = p.athlete_id
)
select
  rank() over (order by raw desc)                                   as rank,
  name, graduation_year, seasons_played, goals, assists,
  round( 100.0 * raw / nullif(max(raw) over (), 0) )                as greatness_score
from scored
where raw > 0
order by raw desc;
