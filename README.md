# DevCollective

**A college-focused developer learning, collaboration, and mentoring platform.**

[Production](https://devcollective-app.onrender.com/) · [Source](https://github.com/inputtext/DevCollective)

DevCollective connects student learning, mentorship, public projects, events, reputation, and AI study workspaces. The platform is actively evolving. Features described as *pilot* or *planned* are not automatically available in production.

## Current technology (verified against package.json)

| Area | Current implementation |
|---|---|
| Frontend | React 19, TypeScript, Vite 6, Tailwind CSS 4, Lucide |
| Backend | Node.js, Express 4, TypeScript |
| Accounts | Clerk (session verification and protected routes) |
| Database | Supabase PostgreSQL and Edge Functions |
| Realtime | WebSocket-based messaging |
| AI | Existing AI endpoints using configured provider integrations (Gemini/Groq), not a separate FastAPI application |
| Media and motion | GSAP, Motion, Three.js, Mermaid |
| CI | GitHub Actions — TypeScript, API security tests, builds, Windows compatibility |
| Hosting | Render (deploys from protected `main`) |

The repository is organized around root `src/`, `server/`, `supabase/`, and `tests/`. It **does not** require Prisma, a separate Python service, Redis or Docker to run the current app.

## Main workspaces

- **Learning:** Dashboard, Level 0 CSE foundations, Roadmaps, project generator, CRT preparation
- **Community:** public discussions, projects, comments, follows, messaging, notifications and events
- **Mentorship:** mentor profiles, applications, faculty invitation/approval, and student communications
- **Operations:** role-protected administrator terminal, faculty management and event controls
- **Intelligence Studio:** Study Buddy, Project Mentor Agent, Debugging Practice and Community Guide (the latter is currently a preview)
- **REP:** existing server-side Level 0 ledger. Client checkboxes are local UX only and do not award REP.

## DevCollective vNext — development branch, not yet released

**Branch:** `feat/vnext-learning-platform-foundation-20261025`

The new Learning Tracks pilot includes an initial MERN curriculum across Levels 0–7, database-enforced two-switch domain selection, sequential verified lessons, GitHub evidence submissions, mentor/faculty/admin review, idempotent server REP awards, a private verified-work transcript, an actual Dashboard Learning Desk, and a public-content report triage foundation.

**Important:** vNext schema migration files are staged in GitHub but have **not been applied to the production Supabase database**. Routes should report setup unavailable until database rollout. Additional collaboration features and fully powered moderation actions remain separate release workstreams.

For technical details and release checklist, see [docs/VNEXT_IMPLEMENTATION.md](docs/VNEXT_IMPLEMENTATION.md).

## Development setup

Requirements: Node.js 20+, npm, Git, and credentials for the existing Clerk/Supabase projects.

```bash
git clone https://github.com/inputtext/DevCollective.git
cd DevCollective
npm ci
cp .env.example .env
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp` if preferred.

Enter your own configuration into `.env`; never commit real keys. At minimum, the app requires the configured Clerk keys, Supabase URL/secret on the server, and the relevant browser publishable keys in [`.env.example`](.env.example). AI provider keys are optional for functionality that uses them.

Local Vite + Express development defaults to the port configured in `dev.ts` (commonly `http://localhost:3000`).

### Validation

```bash
npm run lint
npm run build
```

The GitHub Actions workflow also runs the `tests/*.test.ts` regression suite. See [`.github/workflows/ci.yml`](.github/workflows/ci.yml) for its exact commands.

## Database

SQL changes live in `supabase/migrations/`. **Do not apply migrations directly to production without backup, permissions review, and a test on a disposable database/branch.** For vNext, apply the learning-track migration before the report-triage migration. Existing Level 0 tables and REP functions are retained and should not be dropped.

## Contribution workflow

Develop on a feature branch, run checks, open a pull request, review changes and release to `main` only when approved. Render follows production `main`.

## Product direction

The next major milestone is a verified learning loop:

Domain enrollment → curated resources → practical GitHub evidence → authorized reviewer approval → server-written REP ledger → unlocked lesson → developer transcript.

Team Kanban boards, enhanced mentor curriculum editing, richer cohort analytics, scheduled notifications, and reversible content moderation are planned, not claimed to be complete.

---
DevCollective is a student-oriented platform under active development.
