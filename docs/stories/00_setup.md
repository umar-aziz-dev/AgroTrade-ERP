# Story 00 — Project Setup & Foundations

## Goal
Get a working Next.js + Supabase skeleton running locally, with the core conventions from `CLAUDE.md` in place, before any business feature is built.

## Why This Story Exists First
Every later story assumes auth, DB connection, and folder structure already work. Getting this wrong early means redoing it 8 times later.

## Scope (What to Build)

1. Next.js 14+ app with App Router, TypeScript, Tailwind — confirm versions with me before scaffolding.
2. Supabase project connection:
   - `.env.local` with Supabase URL + anon key (I will provide these — do not invent placeholder values that look real)
   - `lib/supabase/client.ts` (browser client)
   - `lib/supabase/server.ts` (server client for Server Components / Route Handlers)
3. Basic auth: single admin login (email + password) using Supabase Auth. No sign-up flow needed — I will create the one user manually in Supabase dashboard.
4. A protected layout: anything under `/(dashboard)` requires login, redirects to `/login` if not authenticated.
5. Empty placeholder pages for: `/purchases`, `/sales`, `/parties`, `/products`, `/companies`, `/ledger`, `/reports` — just a heading on each, no functionality yet. This is so the nav structure exists before we build features.
6. A basic sidebar/nav component linking to the above.
7. Decide and document the RLS approach (see Open Decision in `architecture.md`) — discuss with me, then write it down, don't just pick one silently.

## Out of Scope (Do Not Build Yet)
- Any actual business table (companies, products, parties, etc.) beyond what's needed for auth
- Any form, any data entry
- Dashboard analytics/charts
- Styling polish — functional and clean is enough, we are not designing the final UI yet

## Acceptance Criteria
- [ ] `npm run dev` runs with no errors
- [ ] I can log in with the one admin account
- [ ] Logged-out users get redirected from dashboard routes to `/login`
- [ ] All 7 placeholder pages are reachable from the sidebar
- [ ] `architecture.md` is updated with the RLS decision and reasoning

## Questions to Ask Me Before Starting (if not already answered)
- Do I have a Supabase project created yet, or do you need to walk me through creating one first?
- Any preference on session length / "remember me" behavior for login?

## My Review Checklist (for myself, not Claude)
- [ ] I understand what `lib/supabase/client.ts` vs `server.ts` each do and when to use which
- [ ] I understand the RLS decision and could explain it to someone else
- [ ] I've actually clicked through login → dashboard → logout myself