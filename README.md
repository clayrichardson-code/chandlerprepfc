# Titans FC — Chandler Prep Boys Soccer

Static site, reads your Supabase via read-only views. No build step.

## Apply updates
1. Supabase SQL Editor: run `sql/03_more_views.sql` once (adds Hall of Fame + Seasons views).
2. Edit `assets/config.js` if needed (Supabase keys are filled; STORE_URL + YOUTUBE optional).
3. Deploy: push to the connected GitHub repo (Cloudflare auto-builds), or `npx wrangler pages deploy . --project-name=chandlerprepfc`.

## Pages
index · matches · roster · seasons (year dropdown) · greatness · hall-of-fame · watch
Store is an external link (config STORE_URL).
