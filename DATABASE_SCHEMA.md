# Persistence model

The current design uses one aggregate per owner. The TypeScript contract is Workspace in src/lib/engine.ts. Supabase SQL is under supabase/migrations. It has not been applied to a live project.

| Relation | Responsibility |
| --- | --- |
| workspaces | Owner UUID referencing auth.users, revision, JSONB aggregate, timestamps and search index |
| workspace_members | Reserved membership and role assignments. Current API only supports the owner |
| integrations | Provider grants encrypted on the server, keyed by owner and provider |
| processing_jobs | WhatsApp payload, unique external ID per provider and workspace, retry count and state |
| storage.objects | Private briefready bucket. Object prefix is the owner UUID |

The aggregate contains profile, activity and projects. Each project embeds client, messages, evidence-bearing requirements, pricing, alternative scenarios, document, immutable copies of versioned drafts, approval snapshots, and tasks referencing requirement UUIDs. Each project has one thread view. Clients are project labels. History is a sequence of complete draft snapshots, not a diff. Message and task activity also appears in the workspace event stream.

The server checks revision and updates one row atomically. The demo uses a cookie-derived file name under .briefready, writes to a temporary file and renames it. This suits single-process development. Six sample projects are seeded per cookie by init(true). RLS allows owner reads of the Supabase workspace and storage objects. Application writes use server-only credentials. Search SQL uses caller privileges. The current UI uses in-memory search.

The requested 37-entity normalized schema, generated Supabase types and shared membership authorization are outstanding. Large histories increase payload and storage costs. Split immutable versions, normalized messages, links, project members and tasks into paginated tables before scaling. Preserve the optimistic revision and cross-tenant tests during that migration.
