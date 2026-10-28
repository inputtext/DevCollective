# DevCollective — Admin Permissions and Content Moderation Blueprint

**Status:** Architecture proposal only. Not deployed or implemented by the faculty history-cleanup pass.

## Current vs proposed

**Already present in current repository:** authenticated, server-side administrator access; admin overview and mentor application decisions; faculty invitation/review lifecycle and audit events; admin event management; counts of community posts and user reports.

**Proposed, not yet implemented:** unified moderation cases; moderation visibility across community content; administrator removal/hiding of any public post/comment/reply; edit-redaction with edit history; user restrictions with expiry; report triage and appeals; permission-scoped audit trail; admin content search. Do not treat the proposed endpoints below as callable yet.

## Permission topology

```mermaid
flowchart TB
  CL["Clerk session / Bearer token"] --> AV["Auth middleware"]
  AV --> RB["Server RBAC + account status"]
  RB -->|deny| DENY["403 + audit denied privileged attempts"]
  RB -->|allow| PERM{"Permission check"}
  PERM --> FAC["Faculty & mentor administration\nExisting APIs"]
  PERM --> EVT["Events administration\nExisting APIs"]
  PERM --> MOD["Moderation console\nPlanned"]
  MOD --> RPT["Reports and moderation cases"]
  MOD --> CST["Public posts / comments / replies"]
  MOD --> USR["User restrictions and suspension"]
  MOD --> CNT["Content history / restoration"]
  MOD --> AUD["Admin audit and appeals"]
  RPT --> Q["Queue: open → reviewing → actioned / dismissed"]
  CST --> ACT["Hide · restore · remove · limited redaction"]
  USR --> UNTIL["Scoped restrictions with expires_at"]
  CNT --> VERS["Original content retained in protected revisions"]
  ACT --> AUD
  UNTIL --> AUD
  FAC --> AUD
  EVT --> AUD
  AUD --> DB[("Supabase Postgres / RLS / service role server-side")]
  USR --> ENF["Enforce on HTTP, uploads, AI actions and WebSockets"]
```

## Proposed RBAC permission matrix

| Capability | Member | Moderator | Admin | Super admin |
|---|---|---|---|---|
| View published community content | yes | yes | yes | yes |
| Edit/delete own content | yes (subject to policy) | yes | yes | yes |
| Read reported public content | own reports | yes | yes | yes |
| Hide or restore others' public posts/comments | no | yes | yes | yes |
| Remove others' public content (soft-delete) | no | yes, with reason | yes, with reason | yes, with reason |
| Redact an unsafe excerpt, retaining original revision | no | propose | yes | yes |
| Restrict account for fixed number of days | no | propose | yes | yes |
| Permanent user ban | no | no | propose + second approval | yes + second approval |
| Review reports and appeals | own reports/appeals | yes | yes | yes |
| Manage faculty invitations and faculty approval | no | no | yes | yes |
| Assign admin/moderator roles | no | no | no | yes |
| Purge terminal invitation records | no | no | yes | yes |
| View private messages / unpublished drafts | **no by default** | no | no by default | no by default |

**Do not provide routine blanket access to private messages, confidential credentials, or user drafts.** Exceptional access (e.g. verified abuse investigation, valid legal obligation) needs a separate, logged, time-limited break-glass procedure reviewed by an appropriate authority.

## Moderation life cycle

```mermaid
flowchart LR
  A["Member reports a public post, comment or account"] --> B["New case ID + snapshot"]
  B --> C["Moderator / Admin triage"]
  C --> D{"Evidence and policy"}
  D -->|"No violation"| E["Dismiss; notify reporter"]
  D -->|"Policy violation"| F{"Action"}
  F --> G["Hide content"]
  F --> H["Redact excerpt / revision preserved"]
  F --> I["Remove public visibility / soft-delete"]
  F --> J["Restrict user 1, 3, 7 or 30 days"]
  F --> K["Escalate to permanent ban approval"]
  G --> L["Write audit + notify author"]
  H --> L
  I --> L
  J --> L
  K --> L
  L --> M["Appeal / review"]
  M --> N["Restore or uphold"]
```

## Proposed schema changes (future migration; not applied)

- `moderation_cases`: id, reporter_id, target_kind, target_id, reason, details, status, assignee, created_at, resolved_at
- `moderation_actions`: id, case_id, actor_id, permission, target, action, reason, before/after hash, created_at; append-only and server-write only
- `content_revisions`: id, target_kind, target_id, original_author_id, original_body, redacted_body, editor_id, edited_at
- `user_restrictions`: user_id, scope (posting/commenting/chat/platform), starts_at, expires_at, reason, imposed_by, revoked_by
- `moderation_appeals`: case_id, user_id, message, status, reviewer, reviewed_at
- Soft-delete attributes on public content: `visibility`, `moderated_at`, `moderated_by`; index feed queries by visibility + created_at

Use Clerk verified identity + server-owned RBAC privileges, not self-editable user metadata. Keep service-role credentials on the server only. Ensure server writes respect authorization and account restrictions at every entry point. Avoid cascading physical deletions before a retention and restore policy is finalized.

## Proposed admin API contracts (not implemented)

- `GET /api/admin/moderation/reports?status=open`
- `GET /api/admin/moderation/content?type=post&query=...` (published/reported content)
- `POST /api/admin/moderation/cases/:id/action` (action + reason + idempotency key)
- `POST /api/admin/moderation/content/:type/:id/hide`
- `POST /api/admin/moderation/content/:type/:id/restore`
- `POST /api/admin/moderation/content/:type/:id/redact`
- `POST /api/admin/moderation/users/:id/restrict` ({ scope, durationDays, reason })
- `DELETE /api/admin/moderation/users/:id/restrictions/:restrictionId` (revoke restriction)
- `GET /api/admin/moderation/audit`
- `POST /api/admin/moderation/appeals/:id/review`

Require actor permission, target ownership and role protections, case/reason, server audit, strict data validation, pagination, rate limits, idempotency and tests for each route. Protect administrators from unilateral demotion and self-ban; block action against higher-privilege accounts without separate approval. Surface whether removal affects downstream shares, AI retrieval indexes, push notifications and WebSocket clients.

## Suggested implementation order

1. Read-only searchable content catalog, report queue, case assignments.
2. Public content hide/restore, audit log, safe reporter/user notifications.
3. Bounded account restrictions and enforcement across Express/WebSocket/AI/uploads.
4. Admin moderation revision, redaction and reversible soft deletion.
5. Appeals, admin role delegation and separation of duties.
6. Security tests for cross-user authorization, race conditions, restoration and replay, then performance tests with authenticated users.

## Implemented now: invitation-history cleanup

`DELETE /api/admin/faculty-invitations/history`, JSON `{ "scope": "revoked"|"completed", "confirmation": "DELETE REVOKED"|"DELETE COMPLETED" }`.

Only terminal invitation rows are eligible. All active pending invitations remain valid. Faculty profiles and the separate audit log are retained. Administrator JWT and server `requireAdmin` checks are required. The server writes an audit intent before deletion and a completion record afterward. If final audit recording fails, the API reports `auditRecorded: false`.

This history deletion is **irreversible** for eligible rows; use the confirmation dialog and review the impact before production release.
