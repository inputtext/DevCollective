# DevCollective vNext — Implementation and release gates

**Branch:** `feat/vnext-learning-platform-foundation-20261025`  
**Production status:** Not released. No production schema migrations applied.  
**Current stack:** React/TypeScript/Vite, Node/Express, Clerk, Supabase PostgreSQL, Render.

## Phase matrix

| Phase | Implemented in this branch | Still required before calling phase complete |
|---|---|---|
| 0 — Product cleanup | Remove misleading local REP-earned claims on Dashboard and fixed fake Roadmap stats; replace obsolete README | Full content inventory, cross-page copy QA and existing-client data migration |
| 1 — Learning engine | Dedicated new-tab Learning Tracks, a seeded MERN 0–7 curriculum, official resources, server-enforced one-active-track and two-switch limit, ordered lessons | More vetted resources, richer interactive lessons/assessments, second domain pilot |
| 2 — Verified progress & REP | GitHub evidence submissions, authorized reviewer queue, server-atomic and idempotent REP award, sequential level unlocks | E2E tests on staging Postgres, actual code evaluation/quizzes, dispute resolution and ledger reconciliation |
| 3 — Collaboration | GitHub evidence links, mentor review, audited mentor resource editing, private Developer Transcript | Team formation, Kanban boards, GitHub webhook verification, mentors assigned to project teams, public transcript with consent |
| 4 — Trust & operations | Public post report button, protected admin triage queue, auditable dismiss/escalate decisions | Reversible hide/restore, timed user restrictions, appeals, content retention policy, notifications, cohort analytics |

This is a **large foundational implementation**, not a claim that all five phases are production-complete.

## Student flow

```mermaid
flowchart TD
  A[Clerk-authenticated student] --> B[Choose MERN pilot]
  B --> C[Track enrollment and switch counter in Postgres]
  C --> D[Read curated lesson and create GitHub evidence]
  D --> E[Submit repo or PR URL]
  E --> F[Pending authorized review]
  F -->|Rejected| D
  F -->|Approved| G[Atomic PostgreSQL review transaction]
  G --> H[Exactly-one ledger entry + server REP update]
  H --> I[Unlock next lesson]
  I --> J[Private Developer Transcript]
```

### Learning semantics

- **Level 0 is optional** in new MERN track; the existing CSE Foundation Level 0 page remains unchanged.
- Levels **1–7 are sequential** and require review of every previous nonoptional lesson.
- A single active enrolled track per student. Initial enrollment consumes no switch. Moving to another domain consumes one of two allowed switches; returning to an old domain also counts.
- Draft/onboarding `selected_domains` in the old profile is *not* the new authoritative enrollment. `dc_track_enrollments` owns the switch limit.
- Lessons have an approved-resource URL and GitHub-based practical evidence instructions.
- Completing an arbitrary UI checkbox never grants REP. A pending submission never grants REP. A reviewer can never approve their own submission.

## Security and data boundaries

- All `/api/vnext/*` routes verify the Clerk session and platform eligibility. Database access uses server-only Supabase secret credentials.
- Curriculum tables, enrollments, submissions, report triage and audit events have RLS enabled. `anon` and `authenticated` have no direct grants; service role is used only inside the server.
- Privileged RPCs are unavailable to public roles; the server supplies authenticated actor IDs. RPCs use restricted `search_path` and validate reviewer roles again.
- `learning_rep_ledger` is reused from Level 0, unique by `(user_id,source,source_id)`. The verified-review RPC inserts ledger entry and updates profile REP within one PostgreSQL transaction, under a row lock.
- The student's transcript is **private to that signed-in account**. Public sharing needs an explicit visibility switch and data minimization.
- Evidence URLs are validated as GitHub HTTPS links. Submitted evidence is **not automatically downloaded, executed or trusted**. Reviewers inspect it manually.
- The report queue currently handles only **public posts** through the UI. No private messages or bulk user data are exposed. Admin decisions are auditable; escalating does not automatically delete content.
- The ability to edit historical ledger entries, delete audit events, impersonate a student, or modify REP from a browser is deliberately not provided.

## Staged migrations (do NOT automatically run on production)

1. `supabase/migrations/20261025190000_add_vnext_learning_tracks.sql`
2. `supabase/migrations/20261025191000_add_vnext_curriculum_audits.sql`
3. `supabase/migrations/20261025193000_add_content_report_triage.sql`

Before using these migrations on real data:
1. Back up the database and review the SQL carefully with a database administrator.
2. Apply them on a disposable Supabase development project/branch or local PostgreSQL clone first, in chronological order.
3. Check `pg_policies` and `information_schema.role_table_grants`, ensuring browser-facing grants are absent.
4. Try enrollment and switch attempts at 0/1/2/3 switches. A third change must fail atomically.
5. Confirm an unauthorized student cannot call reviewer endpoints, cross-user GET, or direct RPC.
6. Submit an out-of-order lesson: should fail. Reject and resubmit: should work. Approve: should add one ledger entry and matching REP exactly once. Concurrent approval must never award twice.
7. Have a mentor try approving their own evidence; it must fail.
8. Verify a report can be filed once per reporter/target/reason; only an administrator can triage and the audit event is appended.
9. Run UI and Playwright manual checks at 375/768/1440 widths. Confirm no overflow and keyboard access.
10. Have a verified mentor update a lesson; verify its audit revision and confirm the resource editor cannot change REP or level order.
11. Run `npm run lint`, the repo's security regression suite, and `npm run build` before considering a production merge.

**Rollback:** Prefer feature-flagging or reverting the application changes; dropping tables destroys user evidence and audit records. Schema rollback requires a written data retention and backup plan.

## Rollout plan

- **Pilot:** First 20+ consenting students, one or two verified mentors, MERN track only. Hold non-MERN domains as future content.
- **Targets:** at least 60% first lesson completion, 30% week-one return rate, and five reviewed practical submissions. These are targets, **not measured metrics**.
- **Expansion:** Reviewer content editor, verified automatic checks where safely sandboxed, second domain, mentor-team collaboration, daily notifications and detailed cohort insights.
- **Production release:** explicitly approved PR + database migration plan + staging acceptance results + Render validation.

## Known limitations and future work

- Roadmap Mentor generated plans are still independent of the authoritative new Learning Tracks curriculum.
- Existing Level 0 server progression and REP remain separate; eventual consolidation needs careful historical ledger reconciliation.
- Curriculum editors can update lesson links, descriptions and assignments, but cannot alter REP, order, or verification gates. Every edit is audited.
- Study Buddy integration is optional and only includes current track context when the student explicitly checks the composer toggle.
- Reviewer evidence is manual; merely linking a GitHub repo does not prove task completion until a human reviewer approves it.
- Domain courses beyond MERN and mentor-curated YouTube playlists have not been seeded yet.
- No public shareable transcript, automatic GitHub webhook verifier or secure code-execution sandbox was added in this pass.
- Advanced moderation powers (hide/restore, restrictions, role delegation), analytics and notification delivery require separate implementation and review.
