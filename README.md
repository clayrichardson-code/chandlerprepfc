# Titans FC — Chandler Prep Boys Soccer

Static site (no build step). Reads your existing athletics Supabase through
read-only views. Deploys in minutes.

## 1) See your historical Greatness leaderboard RIGHT NOW
Supabase -> SQL Editor:
- Run `sql/00_discover.sql` -> note the real sport key + soccer stat names.
- Adjust the two marked lines in `sql/01_honor_roll.sql` if needed, then run it.
  That output IS your all-time boys-soccer Honor Roll.

## 2) Wire the website to your data
- Run `sql/02_views.sql` once (creates 3 public read-only views + grants).
- Open `assets/config.js`, paste your `SUPABASE_URL` and `anon public` key.
  (The anon key is safe in the browser — it can only read those 3 views.)
- Optional: add your YouTube handle/live URL and sponsors.

## 3) Deploy (pick one)
- Fastest: Vercel -> Add New -> Project -> drag this folder in (Framework: Other).
- Or CLI from this folder:  `npx vercel`   then  `npx vercel --prod`
- Or push to a GitHub repo and import to Vercel.
Then add your domain in Vercel -> Settings -> Domains.

## Notes
- Photo wall, player login, push alerts, alumni page = Phase 2.
- Per-game "Add to calendar" and "Download season (.ics)" work today, client-side.
