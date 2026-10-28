# Minimal Workspace Redesign — validation guide

This isolated UI branch is based on open PR #30 (`updated-ingle-project`) so its CRT, Project Generator, Roadmap Study Buddy and security-remediation changes are retained. Neither `main` nor `develop` is modified.

## Files and responsibilities
- `src/pages/AIWorkspacePage.tsx`: original standalone AI studio, recovered from `feature/ai-workspaces-phase-2`.
- `src/components/AIWorkspaceLaunchers.tsx`: original four dashboard preview cards.
- `src/styles/ai-workspace.css`: original dedicated dark AI workspace styles.
- The replacement `StudyBuddyPage.tsx` is removed.
- `src/pages/DashboardPage.tsx`: personal dashboard, stats, learning tasks, weekly progress, activity, command palette.
- `src/styles/dashboard-ux.css`: pre-existing dashboard styling and component geometry.
- `src/styles/minimal-workspace.css`: new scoped visual system, layouts, responsive treatments.
- `src/components/Sidebar.tsx`: desktop navigation, active states and groups.
- `src/components/Navbar.tsx`: app header, notifications, account actions and mobile menu.
- `src/components/WorkspaceSearch.tsx`: keyboard-accessible local search across pages, loaded community posts and mentors.
- `src/pages/CommunityRefinedPage.tsx`: community feed, accepts search handoff.
- `src/App.tsx`: shared workspace shell, page routing.

## Antigravity local run (from existing clone)
```bash
git status
git fetch origin
git switch -c feat/minimal-workspace-redesign --track origin/feat/minimal-workspace-redesign
npm ci
npm run lint
node --import tsx --test tests/*.test.ts
npm run build
npm run dev
```

If the local branch already exists, use `git switch feat/minimal-workspace-redesign && git pull --ff-only origin feat/minimal-workspace-redesign`.

## Manual validation checklist
1. Check dashboard at 375, 768, 1024 and 1440px.
2. Switch dark and light theme; confirm existing cream, pastel and dark tokens.
3. Verify sticky header; mobile menu includes Level 0, CRT, Project Generator, Admin (only for admin users).
4. Test desktop sidebar collapse; no overlap, no clipped items.
5. Press Ctrl/Cmd+K in the workspace; search page names and previously loaded posts.
6. Press Ctrl/Cmd+Shift+K in Dashboard for its existing dedicated command palette.
7. Confirm community post composer, likes/comments, onboarding modal, admin/faculty gates, notifications, and messaging.
8. Check keyboard focus visibility, small text, zoom to 200%, and reduced-motion preference.

## Deliberate limits
- Search is local to already loaded posts and mentors; a server-backed search index is separate future work.
- Workspace pages use optional #/workspace/... deep links, preserving Clerk/faculty query parameters. Validate reload/back/forward in Antigravity with signed-in and signed-out sessions.
- Existing backend/Edge Functions are not changed by this UI branch.
- Deploy a preview only after typecheck, build and authenticated browser walkthrough.

## Restored original AI workspaces
The original preview cards, dark studio UI, and `/ai-workspace/study-buddy` separate-window launch were restored from `feature/ai-workspaces-phase-2` without redesign. The original backend for Study Buddy, Project Mentor, and Debugging Practice was restored with existing authentication/quotas and compatibility for both `message` and `reply` responses. The three original Project Mentor SQL migrations are committed but not applied to Supabase.

## SaaS learning workspace pass

This pass upgrades **only** the authenticated Roadmaps, Project Generator, CRT, Level 0, and the **main** workspace sidebar. The previous standalone **AI Studio / Study Buddy** is intentionally excluded from all new selectors and was not edited.

- `src/styles/saas-learning.css`: responsive surface tokens, typography hierarchy, progress cards, tabs, placement readiness, Level 0 curriculum layout, and drag-handle styling.
- `src/pages/RoadmapPage.tsx`: plan summary KPIs, structured header, segmented modes, mentor panel and roadmap timeline.
- `src/pages/ProjectGeneratorPage.tsx`: phase and XP summary, chat/board workbench layout and selected-mode styling. Existing AI generation and task controls retained.
- `src/pages/CRTPage.tsx`: placement readiness indicators, actionable four-step setup checklist, and clearly marked forthcoming practice modules. **The modules are not operational tests yet.**
- `src/pages/Level0Page.tsx`: calm curriculum/lesson panels; collapsible/resizable module rail; original verification and resources retained.
- `src/components/Sidebar.tsx`: pointer-drag resize (224–360px), collapse to 80px, keyboard Left/Right/Home/End, double-click reset to 268px. Width is saved in localStorage. No resize handle on mobile.
- `src/App.tsx`: imports the new styles only; the original AI Studio is on a separate `/ai-workspace/*` layout.

### Visual regression checks in Antigravity

At **375px, 768px, 1024px, 1440px** and in **light/dark** themes, inspect all four redesigned screens.

1. Drag the main desktop sidebar separator to 224px, 320px and 360px; collapse/reopen it and reload. Test arrow keys and double-click reset.
2. Level 0: drag the module navigation from 250px to 430px, collapse/reopen it, expand modules, switch lessons, run verification, and revisit after reload.
3. Roadmaps: switch AI/Standard; send a message, view existing custom plan and roadmap milestones. Confirm Roadmap Study Buddy still works.
4. Project Generator: empty state; create a plan; tick tasks; advance phase; switch Board/Review and run review.
5. CRT: 0/4 and partial-readiness states; each checklist entry navigates to its real destination. Coming-soon cards should **not** imply a working test.
6. AI Studio: confirm the existing four dashboard preview cards still open **separate** windows with unchanged original styling; its dark UI is not governed by the new SaaS CSS.

No production deploy or Supabase migration is performed by this branch; do not merge without an authenticated, visual regression walkthrough.


## Community + Events SaaS UI pass (23 October 2026)

Scope: **Community listing/feed** and **Events directory** only. No changes to the original separate-window AI Studio, its preview launchers, EventDetail/GaneshEventDetail, API contracts, data schemas, or production branches.

**Changes**
- `src/pages/CommunityRefinedPage.tsx`: section header, three real-data overview metrics, accessible filter group, streamlined local search, refined post actions and trending/contributor empty states. Existing posting, likes, comments, nested replies, profiles, connections and tags retain their handlers.
- `src/pages/EventsPage.tsx`: browse-all default, dynamic counts, status filter, local event search, responsive cards. Existing individual branded event pages, registration links and organizer details retain their behavior.
- `src/styles/saas-community-events.css`: all new styles scoped to `.dc-workspace-shell .dc-saas-community` or `.dc-workspace-shell .dc-saas-events`; event-detail designs and `/ai-workspace/*` excluded.
- `src/App.tsx`: stylesheet import only.

**Local visual regression checklist**
1. Test Community at 375, 768, 1024, 1440px, dark/light modes and 200% browser zoom; check posting modal, long content, expanded comments and nested replies.
2. Verify search and all six Community filter tabs; confirm Ctrl/Cmd+K handoff from workspace search still populates the Community search query.
3. Like/unlike a post; submit a comment and nested reply; open another user profile; inspect sidebar tag search and contributor data.
4. Create a post, switch categories, publish and handle validation/errors; ensure user content is never lost through CSS-only changes.
5. Events: check All (default), Upcoming, Ongoing, Past, empty states, search query, sorted date cards and the actual counts.
6. Open Ganesh and other individual event details and navigate back; check their bespoke branding, external registration links and historical event status.
7. Re-test Dashboard and original AI Studio new-window cards; verify no visual or behavioral changes to standalone Study Buddy.
8. Pull, `npm ci`, `npm run lint`, `node --import tsx --test tests/*.test.ts`, `npm run build` and `npm run dev`.

Only existing data and filters are shown. No fabricated member/activity counts or new event-creation capabilities were added. Community search filters posts already loaded by the app; Events search filters events returned by the configured endpoint or fallback data.


## Connect & Account SaaS UI pass — 23 October 2026

This pass exclusively redesigns **Leaderboard, Mentors, Student Profile, and Admin Terminal**. The source files below retain their API contracts, authorisation, messaging, form submission handlers, and protected permissions.

- `src/pages/LeaderboardPage.tsx`: new summary metrics, top-ranked members from **real leaderboard data**, all-time ranking table, branch search, and a clipboard-backed share link. Removed misleading weekly/monthly selectors, since this data source does not supply period-specific rankings. No fabricated rank.
- `src/pages/MentorDirectoryPage.tsx`: new directory layout, counts, filter/search toolbar, consistent senior and faculty cards, and retained faculty profile + message links. The existing session prompt does not persist a booking; it is explicitly labelled as a **preview** and recommends direct messaging instead.
- `src/pages/StudentProfilePage.tsx`: refined member banner/avatar, profile statistics, skills, interests, links, and activity surfaces. Existing identity editor, onboarding, social network, mentor access, and account deletion components are preserved.
- `src/pages/AdminPage.tsx`: secure administration overview, eight live-data metrics, refresh action, separate events/mentor review/faculty panels, and protected approval/resume workflows.
- `src/styles/saas-connect.css`: scoped visual treatments; imported once by `src/App.tsx`. No selectors target the standalone AI Studio or original event-detail pages.

### Verification before merge
1. At 375px/768px/1024px/1440px and light/dark modes, inspect all four pages. Test with the desktop sidebar both expanded and collapsed, including resized widths.
2. Leaderboard: empty and populated states, real rank/REP, name/college search, branch pills, copy-link action. The removed period tabs must not imply unsupported data.
3. Mentors: filters All/Senior/Faculty, faculty API loading and failure, search, faculty profile deep link, messaging, and the preview-only session dialog.
4. Profile: long name/bio, missing details, edit/save/validation, portfolio links, mentor application modal, social connections and delete-account confirmation.
5. Admin Terminal: **non-admin access denied**, still-verifying state, successful verified admin flow, counts, refresh, event management, pending/approved/rejected filters, resume links, approvals/rejections, and faculty admin panel.
6. Regression: Community and Events, Dashboard, Roadmaps, Project Generator, CRT, Level 0, and the **original separate-window AI Studio**, its preview launchers and dark appearance.
7. Commands: `npm ci`, `npm run lint`, `node --import tsx --test tests/*.test.ts`, `npm run build`, `npm run dev`.

The new visual layer changes no credentials, access policies or deployed endpoints. Production main remains untouched until separately reviewed and merged.


## Compact Profile Setup — editor layout pass

**Scope:** Profile Setup only. The older editorial 520px min-height block, 178px photo and duplicate fixed navbar were replaced with a compact editor. Existing Clerk image upload, PDF resume extraction, academic fields, GitHub/LinkedIn URLs, skill chips, bio, validation, save and skip/navigation handlers remain.

**Files:** `src/pages/ProfileSetupPage.tsx`, new scoped `src/styles/profile-setup-compact.css`, and a single stylesheet import in `src/App.tsx`. Login, Sign Up, Choose Learning Path and the original AI Studio are unchanged.

**Validation:** 
1. Check at 100% and 125% zoom on desktop; do not judge the legibility of the page at 25% browser zoom, which necessarily scales down text.
2. Verify both columns display without the empty 520px intro region and that the Save/Continue actions stay visible at the lower edge.
3. Check at 375px, 768px, 1024px, 1440px, dark/light, and 200% text zoom. On small screens the fields intentionally stack; the sticky footer must remain reachable.
4. Upload valid JPG/PNG/WebP photos and verify the 5MB and MIME checks, error messages, and Clerk image update.
5. Import a PDF resume, confirm parsing feedback, extracted fields and safe error display.
6. Add/remove multiple skills; edit every select/input/textarea field, confirm required fields and 250-char bio limit; test Save and Skip paths both for existing profiles and new onboarding.
7. Ensure the existing top-level Navbar works, with no duplicate navbar inside Profile Setup, and overlays/chat widgets do not block the footer.
8. Run `npm run lint`, `node --import tsx --test tests/*.test.ts` and `npm run build`.

The next planned pass is Choose Learning Path, then Login and Sign Up — not included here.


## Compact Learning Path / Login / Sign Up pass

Scope: `src/pages/ChoosePathPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/RegisterPage.tsx`, new `src/styles/compact-auth-onboarding.css`, and **one CSS import** in `src/App.tsx`. All authentication, OAuth, password recovery, device verification, email code verification, student-email restrictions, selected-domain saves and redirects remain unchanged. Faculty invitation registration, Profile Setup and the standalone AI Studio have **not** been touched.

**Design:** Removed oversized editorial typography and tall spacing on Login / student Sign Up; replaced them with a compact explanatory rail and clear form panel. Sign Up keeps all six fields, social methods, verification and CAPTCHA. Learning Path retains seven domain choices, chips, AI recommendation signal and journey timeline, with compact cards and a visible sticky Continue button at tablet/mobile widths. At <=990px the sidebar Continue is hidden in favor of the sticky action; at desktop the original sidebar Continue remains.

**Manual checks before any merge:**
1. 100% zoom at 1440x900 and 1366x768, also at 375px / 768px / 1024px viewport widths, 200% text zoom and light/dark themes. Check clipping, top Navbar, keyboard tabbing and touch targets. Normal phone layouts may naturally require scrolling to reach optional controls, but the Learning Path primary action should remain accessible.
2. Login: correct credentials, incorrect password, unknown email redirect to student registration, password show/hide, Google/GitHub OAuth, verification code, failed verification, forgot-password email/code/reset phases and return to sign-in.
3. Student Sign Up: required six fields, password length, permitted/disallowed campus domain, correct email-code delivery/verification/error, password toggle, OAuth sign-up, fallback to Login and faculty invitation navigation. Verify Clerk CAPTCHA remains in the page.
4. Learning Path: choose/deselect all seven domains; check chip removal, recommendation signal changes and count; with none selected, both actions should be disabled. Complete onboarding and confirm selectedDomains and completion flag persist.
5. Profile Setup existing layout should remain intact; its Save/Skip continue to Learning Path should still work.
6. Verify the **original AI Study Buddy** launches in its own window with unchanged dark styles and dashboard preview cards.
7. Run: `npm ci`, `npm run lint`, `node --import tsx --test tests/*.test.ts`, `npm run build`, and `npm run dev`.

This branch has no production deploy, database migration or code changes to Clerk/Supabase service implementations.
