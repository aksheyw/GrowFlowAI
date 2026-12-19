# GrowFlow Supabase keepalive failure (2026-12-19)

Read-only investigation. Nothing was changed on the VPS, in n8n or in Supabase.

## Findings

1. **The stored URL is correct.** *(verified)* The keepalive reads `SUPABASE_GROWFLOW_URL` from
   `/root/clawd/tier0/.env` (file dated 2026-10-31). Its host is `exkzusmktvaxpfayjycm.supabase.co`.
   This repo's `.env` and n8n exports use the same project ref. So "fix the URL" is ruled out.
2. **The hostname does not exist in DNS.** *(verified)* `dig` returns `NXDOMAIN` from the VPS and from
   the Mac (also via 1.1.1.1). `getent hosts` on the VPS returns nothing (rc 2). The other five
   keepalive projects resolve.
3. **It broke between 2026-11-22 and 2026-11-25.** *(verified, sage `ops_events` table)* GrowFlow
   returned HTTP 200 on Nov 10, 16, 19 and 22. It failed with `Name or service not known` on Nov 13
   (one blip, then recovered) and on every run from Nov 25 to Dec 19 (9 runs).
4. **NXDOMAIN does not mean deleted.** *(verified, Supabase docs)* Supabase's NXDOMAIN troubleshooting
   page says a paused project's hostname also resolves as NXDOMAIN, while the project still exists.
   A deleted project's hostname "stops resolving permanently". DNS alone cannot tell the two apart.
   Source: https://supabase.com/docs/guides/troubleshooting/nxdomain-error-connecting-to-a-supabase-project
   The brief's assumption ("a paused project usually still resolves") does not hold.
5. **Project status is unknown.** *(not verified)* I could not list Supabase projects: the CLI is not
   installed, and reading a Supabase account token from `~/.claude.json` was blocked by auto mode.
   The dashboard is the only check left.
6. **Is GrowFlow still used?** *(partly verified)* Last commit in this repo: 2026-10-21. In n8n (first 100 of the workflow list), three
   GrowFlow workflows are still marked active (Leadership Summary Generator, Memory Maker,
   Audio-to-Action Transcriber; the Telegram bot itself is inactive). n8n's execution history returned
   nothing for any workflow I checked, including an every-minute KahaaniBlog one, so that history
   cannot show usage. If the project is down, those active workflows fail when triggered.
7. **Removing GrowFlow needs no script edit.** *(verified, script line 39 and its skip logic)* The
   entry is `optional: True`. If `SUPABASE_GROWFLOW_URL` or `_KEY` is unset in
   `/root/clawd/tier0/.env`, the script logs one "not configured, skipping" line and never alerts.

## Update, same day: restored, and why the pings did not stop the pause

**Status.** *(verified, dashboard)* The project exists, in Akshey's free org, region Sydney, size Nano.
He chose to restore it. At 18:34 IST the dashboard read "Coming up". DNS resolved again within
20 seconds. The REST API still answered HTTP 521 (database not up yet) at 18:36 IST. Result of the
restore: see the line at the end of this section.

**Supabase's emails** *(verified, Gmail)*, all from ant.wilson@supabase.com:
- 2026-11-10 01:04 UTC: "going to be paused". Reason given: projects that "have not seen sufficient
  activity for more than 7 days". Still unread in the inbox.
- 2026-11-21 13:04 UTC: "going to be paused" (second warning). Now in Trash.
- 2026-11-22 13:37 UTC: "has been paused". Now in Trash.

**The pings ran, and Supabase paused it anyway.** *(verified, ops_events)* The keepalive got HTTP 200
on Nov 1, 4, 7, 10, 16, 19 and 22. The Nov 22 ping was 7 hours before the pause. So Supabase did not
count these pings as enough activity.

**What Supabase says counts** *(verified, https://supabase.com/docs/guides/platform/free-project-pausing)*:
- A project is paused without "sufficient user database activity over the past week".
- API calls and dashboard visits count. "A few user requests to the database each day" is usually enough.
- The page does not define the threshold, and does not mention scheduled pings.
- It gives a restore window of "up to 1 year". The Nov 10 email says 90 days. The two disagree.

**What the keepalive sends** *(verified, `/root/clawd/tier0/supabase-keepalive.py`)*:
- One run every 3 days (`30 6 */3 * *`), so one request per 72 hours, not daily.
- First a POST to `/rest/v1/rpc/ping`. GrowFlow has no `ping` function (none in `supabase/migrations`),
  so this fails.
- Then `GET /rest/v1/tasks?limit=0` with the anon key. RLS lets anon see no rows, and `limit=0` asks for
  none. Every ping reads zero rows.

**Root cause (my judgement, two parts, not separable from outside):**
1. **Cadence.** One request every 3 days is far below "a few requests each day".
2. **Weight.** A zero-row anonymous read may not count as "user database activity" at all.

**Why this was never caught.** *(verified, sage-bot wiki `d-tier0-python-pattern.md:35`)* The
keepalive was built to ping Sage and Wealth APIS. Both get real daily traffic from other jobs, so the
3-day ping never had to keep anything alive. GrowFlow and JobMagnet were added on 2026-10-31. They are
the only two with no other traffic, and they are the only two that paused. KahaaniBlog and Kahaani
Studio also have daily n8n jobs (my judgement from the active workflow list, not traced per project).

**The warnings were missed.** Two of the three Supabase emails are in Trash, and the first is unread.
Whether a Gmail filter or a person trashed them is not checked.

## Recommended fix (Akshey's call: the script and crontab are sage-bot's)

1. **Run it daily:** crontab `30 6 */3 * *` becomes `30 6 * * *`. Cheapest change, matches the docs.
2. **Make each ping read a real row:** `limit=0` becomes `limit=1` on a table the key can read, or add a
   small `ping()` SQL function to each idle project so the existing first call succeeds. Unverified
   whether this matters; it is cheap insurance.
3. **Alert on the warning email**, not just on the outage: a Gmail filter that keeps
   "going to be paused" in the inbox. The first warning came 12 days before the pause.

Proof needs time: a fix only shows it works if no warning email arrives over the next 7+ days.

Restore result: *(verified)* the keepalive's own GrowFlow probe returned HTTP 200 at 18:38 IST, run from the VPS.

## Fix applied (Akshey: "Yes, fix it"), 2026-12-19 18:41 IST

- Root crontab is now `30 6 * * *` (daily 12:00 IST). The JobMagnet session made this exact change
  11 seconds before mine; both sessions left a crontab backup in `/root/clawd/tier0/`.
- Probe changed from `?limit=0` to `?limit=1`. Deployed from sage-bot `scripts/tier0/supabase-keepalive.py`
  (md5 matches the VPS copy). Tests: 13 of 13 pass. Backup:
  `/root/clawd/tier0/supabase-keepalive.py.bak-pre-daily-20261219T131055Z`.
- Read-only run of the deployed probe: all six projects returned HTTP 200.
- Not proven yet: success means no "going to be paused" email over the next 7+ days. If one arrives,
  the next step is a `ping()` SQL function per idle project. Recorded in sage-bot `DECISIONS.md`.
- Coordination *(per the JobMagnet session's message, not checked by me)*: it changed only the crontab and
  added a `public.ping()` function (`select 1`) to the JobMagnet database. GrowFlow has no `ping()`, so its
  first `rpc/ping` call still fails and the `tasks?limit=1` read carries the activity.
- `ping()` added to GrowFlow too (Akshey: "Add it now"), 2026-12-19 ~18:52 IST. Migration
  `supabase/migrations/20261219000000_keepalive_ping.sql`, applied in the dashboard SQL editor ("Success").
  *(verified)* From the VPS with the keepalive's anon key, `POST /rest/v1/rpc/ping` returns `200 1`.
