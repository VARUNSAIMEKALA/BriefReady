# Persistence and migration

Apply the SQL files in `supabase/migrations` once, in numerical order. Use a staging copy and take a verified database and Storage backup before changing an existing installation. Pause writers across the cutover.

| Store | Data and constraints |
|---|---|
| auth.users | Supabase identity. Owner UUID also identifies the personal workspace. |
| workspaces | Owner primary key, revision, timestamps, migrated flag and JSON profile including pricing preferences, automation settings and daily usage. |
| workspace_members | Workspace and user composite key. The application manages viewer, member and admin access. |
| clients | Workspace and client UUID, display order, contact details and archive status. |
| projects | Workspace and project UUID, composite client reference, order and project attributes including pricing, currency, dependencies, active draft and recent assistant history. |
| project_records | Composite workspace, project, kind and ordinal. Typed records for messages, requirements, history, links, tasks, scenarios, documents and previously asked questions. Message evidence references immutable message IDs. Requirement fields hold decisions, classification, risks, dependency suggestions and effort. Links hold frozen scope, pricing, text, expiry and the review decision. |
| activity | Ordered workspace events including notifications and read state. |
| integrations | Workspace and provider primary key, encrypted Gmail refresh grant. |
| whatsapp_routes | Unique phone ID and sender mapping to one workspace and project. Managed by a trusted administrator. |
| processing_jobs | Unique workspace, provider and external event ID. Attempts, lease time, next availability, status, payload and sanitised failure. |
| br_legacy | Private pre-migration rollback copy tied to workspace deletion. |
| Storage | Private briefready bucket. Asset names start with owner and project IDs. |

Migration 001 establishes workspace ownership, membership, grants table, job queue and private bucket. Migration 002 adds owner-scoped asset access and search. Migration 003 saves legacy payloads and installs relational records, keys, full-text search, provider uniqueness, row security and service-only transaction functions.

`br_read(owner_id)` reads legacy data until the first successful `br_save(owner_id, expected, payload)`. The adapter supplies missing client references, defaults and currency. Save checks the revision, upserts changed records and prunes obsolete record tails atomically. A stale writer gets HTTP 409. The server sends changed PostgreSQL rows only after migration. Null slots preserve ordinals and omitted collections are untouched. Authenticated refreshes with matching workspace, role and revision return a small unchanged response. Initial reads and changed workspace responses still assemble a full authorised snapshot. Large histories and duplicated versions remain a scaling cost. Archive instead of deleting individual project rows.

Compare project, client, message, link and task counts before and after first save. Test a stale revision and a second identity. Keep the backup until verified. For rollback, stop writers, preserve changes made after cutover, restore the pre-upgrade database with its matching application, then reconcile new changes privately. No automatic deletion by client or project name occurs.

Local accounts use Node SQLite tables for accounts, hashed sessions and revision-checked workspace JSON. They do not migrate automatically to Supabase. Never expose the SQLite folder through a web server.

Migration 004 adds the service-only br_notify_due function and a partial index. It locks workspaces, skips contended rows and updates the reminder marker, internal activity and revision atomically. The optional projects.body.gmail entry binds saved client email and thread IDs to a digest of the encrypted grant. Only the integrations table stores the encrypted grant.
