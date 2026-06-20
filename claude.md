# AgroTrade ERP — Engineering Context for Claude Code

> This file is read automatically by Claude Code at the start of every session in this repo.
> It exists so Claude behaves like a disciplined teammate, not a feature-generating machine.
> If anything here conflicts with a story file, the story file's specific instructions win for that task — but the conventions below always apply.

---

## 1. What This Project Is

A custom cloud ERP for a single business owner (fertilizer & pesticides distributor) to manage:
purchases, sales, returns, party ledgers (Dr/Cr), cash & bank tracking, and analytics.

Full requirements live in `docs/PRD.md`. Read it once at project start. Do not re-read it for every story — the relevant story file will already contain what's needed.

---

## 2. Tech Stack (Do Not Deviate Without Asking)

- **Frontend:** Next.js 14+ (App Router, not Pages Router)
- **Backend/DB:** Supabase (Postgres + Auth + Row Level Security)
- **Styling:** Tailwind CSS
- **Forms:** React Hook Form + Zod for validation
- **State:** Server Components + minimal client state (no Redux, no unnecessary global state libraries)
- **PDF generation:** decide together when we reach the invoice story — do not install a PDF library on your own initiative
- **Charts:** Recharts (only when we reach the dashboard story)
- **Language:** TypeScript everywhere. No `any` types unless explicitly justified in a comment.

---

## 3. Database Conventions

- All tables use `snake_case`.
- Every business table has: `id` (uuid, default gen_random_uuid()), `created_at`, `updated_at`.
- Money fields are stored as `numeric(12,2)`, never `float`.
- Soft delete pattern: use `is_active boolean default true` instead of hard deletes, unless a story says otherwise.
- Every migration goes in `supabase/migrations/` with a timestamp prefix — never edit an old migration file, always create a new one.

---

## 4. Folder Structure

```
/app
  /(dashboard)
    /purchases
    /sales
    /parties
    /products
    /companies
    /ledger
    /reports
/components
  /ui            ← shared, dumb, reusable components
  /forms         ← feature-specific forms
/lib
  /supabase      ← client setup, queries
  /validations   ← zod schemas
  /utils
/types           ← shared TypeScript types
```

---

## 5. Working Rules (Important — Read Carefully)

1. **One story at a time.** Do not implement features from a future story even if it seems "easy to add now." If you think something should be added, ask first.
2. **Always show a plan before writing code** for anything touching more than 2 files. Short bullet list is enough — I will say "go" or correct it.
3. **Never invent business logic that isn't in the story file or PRD.** If something is ambiguous (e.g., "what happens to stock on a draft sale?") — ask me, don't assume.
4. **Explain non-obvious code.** If you write a SQL trigger, a recursive function, or anything beyond basic CRUD, add a short comment explaining *why*, not just what.
5. **No silent dependency installs.** If a task needs a new npm package, tell me the name and why before running install.
6. **Keep diffs small and reviewable.** If a story naturally splits into "backend table + API route" and "frontend form," do them as two separate steps so I can review each.
7. **Don't touch files outside the current story's scope** unless it's a genuine shared utility — and flag it explicitly when you do.
8. **Ask before any destructive action** (dropping a column, deleting a migration, force-pushing, overwriting a file you didn't just create).

---

## 6. How I Will Work With You (so you understand my review process)

- I will give you one story file per session (e.g. `docs/stories/02-purchases.md`).
- You will propose a plan. I will approve or adjust it.
- You build in small steps. I review each diff before moving to the next step.
- I will ask "why did you do X" sometimes — not because it's wrong, but because I want to understand it. Answer plainly, don't just apologize and rewrite.
- If I push back on an approach, give me your reasoning once — don't just immediately cave and don't keep arguing past one round.

---

## 7. Definition of Done (per story)

A story is NOT done until:
- [ ] Code compiles / runs with no type errors
- [ ] I have manually tested the flow in the browser
- [ ] Edge cases listed in the story file are handled
- [ ] I understand every file that was changed (if not, we walk through it together)

---

## 8. Things to Never Do

- Never commit `.env` files or secrets.
- Never use `service_role` Supabase key in client-side code — only in server actions/route handlers.
- Never write raw SQL string concatenation — use parameterized queries / Supabase client methods.
- Never mark a story complete on your own — I confirm completion.