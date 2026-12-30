# Decisions

## [2026-10-20] Chinese models allowed for GrowFlow
**Context:** The shared infra rule bans Chinese models (GLM/Qwen/DeepSeek) on personal data. GrowFlow handles meeting notes. | **Decision:** Akshey allowed cheap Chinese models for GrowFlow as a deliberate exception (his call, 2026-10-20). | **Alternatives:** US/EU-only models (rejected on cost). | **Consequences:** Applies to GrowFlow only. Other projects keep the ban.

## [2026-10-20] Sign-up stays open
**Context:** The app is open-sourced so GitHub visitors can try it. | **Decision:** Keep public sign-up (his call). | **Consequences:** Every table must assume strangers are logged in. Row Level Security must stay owner-only.

## [2026-10-21] Cross-account task assignment kept
**Context:** Task extraction can assign a task to any account by name. | **Decision:** Keep it for now; the app is an open-source proof of concept with no real users (his call). | **Alternatives:** Limit assignment to self (deferred). | **Consequences:** Revisit before real users join.

## [2026-10-21] Move every n8n model to cheap Chinese models
**Context:** The project goes quiet for a while. | **Decision:** Replace OpenAI models mapped in n8n with cheap Chinese models that do the job and are not near deprecation (his call). | **Consequences:** Pick stable model ids; re-check on return.

## [2026-12-30] Demo mode with sample data, no account
**Context:** The app sits behind a login page. A visitor from the portfolio has to create an account to see anything, and a new account opens on an empty dashboard. | **Decision:** Add a demo mode (his call, 2026-12-30). `/demo` or the "Try the demo" button swaps the Supabase client for an in-memory stand-in with made-up sample data (`src/demo/`). The demo never calls Supabase, n8n or a model. It plays back saved results for the sample notes, and it says so on screen. The flag lives in sessionStorage, so the demo ends with the tab. | **Alternatives:** A shared demo account (rejected: any stranger could change what the next visitor sees, and could spend model credit). A screen recording (kept as a fallback: no interaction). | **Consequences:** The stand-in covers only the client calls the app makes today. A new kind of query needs a matching line in `src/demo/demoQuery.ts`. The demo keeps working if the database is paused.
