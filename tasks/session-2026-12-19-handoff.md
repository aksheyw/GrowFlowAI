# Session 2026-12-19 handoff: Supabase pause and keepalive

Read this as a list of claims. Provenance: *(his call)* binding · *(verified)* checked this session ·
*(my judgement)* question it.

## Snapshot

- Branch `main`. Commits this session: `5bc6023`, `88a6d7b`, `82ee3cc`, `feb96ec`, `9b32a4d`, plus this
  handoff. Tests: 22 of 22 pass (`npx vitest run`). *(verified)*
- The project is still parked *(his call, 2026-10-21)*. This session only fixed the database pause.

## What happened

- Supabase paused the free GrowFlow project on 2026-11-22. *(verified: Supabase email, dashboard)*
- He restored it on 2026-12-19. *(his call)* The keepalive probe returned 200 at 18:38 IST. *(verified)*
- Cause: the sage-bot keepalive pinged every 3 days with a zero-row read. Supabase wants "a few user
  requests to the database each day". *(verified docs; the zero-row part is my judgement)*
- Fix: keepalive daily + `limit=1` (sage-bot `60454e8d1f`), and `public.ping()` in this database
  (`supabase/migrations/20261219000000_keepalive_ping.sql`). *(his call; deployed and verified)*

Full evidence: `tasks/2026-12-19-growflow-keepalive-dns.md`.

## Open

1. Fix unproven until 2026-12-26 or later. Check Gmail for a Supabase "going to be paused" email about
   GrowFlow. None means it works.
2. Three GrowFlow n8n workflows are still marked active while the project is parked. *(verified list,
   usage unknown)*
3. Two of the three Supabase pause emails were in Gmail Trash. Cause not checked.
4. The design defects F08-F16 from 2026-08-09 remain the top priority when work resumes (see wiki `_hot.md`).
