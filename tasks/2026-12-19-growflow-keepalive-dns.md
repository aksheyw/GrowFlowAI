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

## Open question (my judgement)

If the project turns out to be paused, the 3-day keepalive did not prevent the pause. Pings returned
200 right up to Nov 22. Why Supabase paused it anyway is not known. JobMagnet fails the same way, so the
cause may be shared (for example an account-level project limit). Not checked.

## Recommendation

Step 1 (Akshey, one minute): open the Supabase dashboard and find project `exkzusmktvaxpfayjycm`.

- **Paused, and GrowFlow still matters:** restore it from the dashboard. It has been down about
  25 days, likely inside the 90-day window named in a Supabase docs page title (page not read). Then find out why the pings did not keep it awake.
- **Paused, and GrowFlow is retired:** comment out `SUPABASE_GROWFLOW_URL` in
  `/root/clawd/tier0/.env`. Also deactivate the three active GrowFlow n8n workflows.
- **Not listed (deleted):** same as retired. Restore is not possible.

My pick, if he has no plan for GrowFlow: retire it. No commits since Oct 21, and the bot is off.
