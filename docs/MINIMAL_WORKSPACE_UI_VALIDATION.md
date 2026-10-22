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
