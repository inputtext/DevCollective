# PR 30 security remediation

Dependency manifests and lockfiles are not updated by this remediation.

## Changes

- Authenticate AI endpoints before body parsing; limit each user to 10 requests/minute and two concurrent requests, with 20 concurrent AI requests per process. PDF parsing has a separate 3/minute, one-concurrent/user, five-concurrent/process budget. Mentor uploads are also throttled before buffering.
- Bound AI input/history, output tokens, provider timeout and fallback attempts. Keep user/repository context in user messages rather than the system instruction. This reduces prompt-injection exposure; generated text is still untrusted and must never authorize actions.
- Parse repository URLs with an exact HTTPS GitHub host check, validate/encode path segments, disallow redirects, set a timeout, and bound downloaded responses.
- Pin Clerk issuer/JWKS, RS256, expiry and authorized parties for account deletion, comments and notifications. Never derive a JWKS location from an unverified token.
- New profiles always start as students. Remove client-written REP/level updates; self-reported task checkboxes no longer award server reputation. Existing server-verified learning progression continues to award REP.
- Verify the primary Clerk email for access checks and faculty registration. Compare college domains literally and bound email validation. Escape all mentor email HTML interpolations.
- Require message/conversation correspondence before changing or broadcasting reactions.
- Validate YouTube hosts and video IDs, including explicitly supplied embed URLs.
- Remount chat/project state by identity, initialize from the correct storage key, and ignore stale asynchronous results after switching accounts. Fix static faculty-request route ordering.

## Verification

Run `npm ci`, `npm run lint`, `node --import tsx --test tests/*.test.ts`, and `npm run build`.

The API tests exercise the actual Express routing with isolated Clerk, AI and database fixtures, including anonymous access, rate limits, protected profile fields and system-prompt separation. Unit tests exercise domain validation, HTML escaping, repository URL attacks, response bounds, and disconnect/concurrency handling.

Optional manual regression harnesses require test tools installed outside this repository (no manifest/lockfile changes):

- `JOSE_TEST_MODULE=/absolute/path/to/jose/dist/webapi/index.js node tests/edge-auth.manual.mjs`: uses real RSA signatures and a fixture JWKS transport. Tests trusted, attacker-issued, wrong-party, forged-signature, expired and malformed tokens.
- `PLAYWRIGHT_MODULE_ROOT=/absolute/path/to/node_modules node tests/account-switch.manual.cjs`: requires a Playwright Chromium headless shell. Tests stored chat/project isolation and a response arriving after an account switch.

The reported ProfileSetupPage DOM-text-to-HTML sink is absent from the reviewed head: the page renders through React and contains no raw HTML insertion. Treat it as a stale alert pending refreshed CodeQL results, not as a newly fixed sink. TypeScript and production builds pass without changing ErrorBoundary or DcSectionHeader; those review claims were not reproduced.

Local verification: TypeScript, production build, all seven automated tests, real-signature JWT tests and React-renderer account-switch tests passed. The full browser harness could not run because the browser download was unavailable.

The React-renderer fallback is `REACT_TEST_MODULE_ROOT=/absolute/path/to/test/node_modules node tests/account-switch.react.manual.cjs`; use matching React/react-test-renderer versions.

## Deployment requirements and limits

Deploy the three changed Supabase Edge Functions with the shared `_shared/clerk.ts` module. Set `CLERK_ISSUER_URL` to the exact Clerk issuer and `CLERK_AUTHORIZED_PARTIES` to the comma-separated trusted frontend origins in the Edge Function environment. `EVENTS_CLERK_AUTHORIZED_PARTIES` is accepted as a fallback. Missing configuration fails closed. A GitHub/Render application deployment alone does not deploy these Edge Functions.

The dependency-free request limiter is process-local. It does not provide a durable or cross-replica quota; add a shared gateway quota before scaling replicas, and retain provider spending limits. Historical profiles that may have self-assigned elevated roles or REP require an administrative data audit; this code change does not rewrite existing user records.

No live database mutation, real-user deletion, or production AI call is part of these tests. Repository fixes do not by themselves prove that deployed secrets, policies or historical data are secure.
