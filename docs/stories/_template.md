# Story XX — [Name]

## Goal
*(One sentence: what will exist after this story that doesn't exist now)*

## Depends On
*(Which earlier stories must be done first — e.g. "Story 00 (setup), Story 01 (master data)")*

## Scope (What to Build)
*(Bullet list — be specific. Include field names if you already know them from the PRD/architecture.md.
 Vague scope = Claude fills the gaps with assumptions you didn't approve.)*

1.
2.
3.

## Business Rules / Edge Cases
*(This section is the most important one. Pull these from the PRD. Examples of the kind of thing that belongs here:)*

- What happens if [stock is insufficient / payment exceeds balance / date is in the future]?
- Is [field] required or optional?
- What's the exact effect on the ledger / stock / cash when this action happens?

## Out of Scope (Do Not Build Yet)
*(Explicitly name adjacent features from later stories, so Claude doesn't "helpfully" build them early)*

-
-

## Acceptance Criteria
- [ ]
- [ ]
- [ ]

## Questions to Ask Me Before Starting
*(Leave this even if empty — it's a prompt for Claude to actually pause and ask rather than assume)*

## My Review Checklist (for myself)
- [ ] I read every changed file, not just the diff summary
- [ ] I tested the happy path manually
- [ ] I tested at least one edge case manually
- [ ] I could explain this code to someone else
