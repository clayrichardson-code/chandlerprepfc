-- ============================================================
-- STEP 1 — Discover your real schema (run this FIRST)
-- Paste the output back to Claude if column/table names differ
-- from what the honor-roll view assumes below.
-- ============================================================

-- 1a. Every table + column in your public schema
select table_name, column_name, data_type
from information_schema.columns
where table_schema = 'public'
order by table_name, ordinal_position;

-- 1b. What sport keys exist (find the boys-soccer one)
-- adjust 'sports'/'sport' if your dump in 1a shows different names
select distinct sport from sports order by 1;

-- 1c. What soccer stat names were actually scraped
-- (so we map the Greatness formula to the real strings, e.g. goals/assists)
select st.stat_name, count(*) as rows
from stats st
join athlete_seasons aseas on aseas.id = st.athlete_season_id
join seasons se on se.id = aseas.season_id
join sports sp on sp.id = se.sport_id
where sp.sport ilike '%soccer%'
group by st.stat_name
order by rows desc;
