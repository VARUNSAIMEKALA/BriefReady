# BriefReady implementation status

The [issue register](MASTER_BUG_TRACKER.md) covers 127 reports. Local regressions account for 92 VERIFIED results. Nine items are FIXED BUT TESTING PENDING and 26 are BLOCKED BY EXTERNAL CONFIGURATION. See [QA results](FINAL_QA_REPORT.md) and [configuration](CONFIGURATION_CHECKLIST.md). Production acceptance remains outstanding.

The owner must opt into AI. Gmail discovery uses metadata, project-bound threads and explicit message selection. Previous external message bodies and full local document templates are excluded from provider history. WhatsApp ingestion needs a saved client phone and an active route at processing time. Migration 004 and the scheduled worker persist internal clarification notifications. No workflow auto-sends client messages.

| Area | Implemented | Verification boundary |
|---|---|---|
| Landing and onboarding | Labelled workflow illustration, local organiser, authentication routes, protected workspaces, six-step profile | Local accounts and empty states tested. Email delivery and Google identity need staging. |
| Projects | Independent clients, archive, channel filters, activity, dashboard, analytics and project switcher | Local workflows tested. Permission matrix and large hosted deployments need live verification. |
| Requirements | Clause rules, mandatory human review, quotes, source references, unresolved questions, risks, dependency review, scope revisions and history | Local regression cases passed. Gemini and Ollama adapters need live evaluation. |
| Planning | Project currency, per-module effort, saved comparisons, calendars and configurable team capacity | Calculations and saving tested. Verify changes in assumptions before quoting. |
| Delivery | Fourteen document kinds, model-assisted or template drafts, version library, formatting, feedback-only and final reviews, approved tasks | Chromium workflow and output checks passed. Public links, native script shaping and all template combinations need further review. |
| Communications | Manual drafts, verified-recipient provider sending, Gmail selection and revocation, Meta routes, queue controls and scheduled reminders | No external messages sent. Only local and isolated handler tests have run. |
| Persistence | SQL migration and rollback snapshot, verified identities, conditional reads and sparse PostgreSQL changes | Embedded PostgreSQL and local benchmark. Hosted RLS, data migration and queue concurrency need staging. |

## Metric definitions

Active projects exclude archived projects. The optional activity period filters projects by the latest project event or revision timestamp. Client count includes all unarchived contacts. New enquiries have one incoming message and remain unread. Unread counts projects. Pending approvals must be current, pending and unexpired. The dashboard counts projects with open scope changes. Analytics splits changes by review state and counts channel messages, approved projects and completed tasks. Pipeline sums accepted deliverable estimates and groups them by saved project currency. No exchange rate conversion occurs.

Prices use minor currency units. Labour includes module and testing hours. Extras and percentage buffer are added once. Capacity divides the parallel portion across team members and adjusts for availability. Testing follows development. Working dates skip excluded weekdays and listed holidays. Unknown effort needs explicit review. Saved scenarios preserve aggregate hours and assumptions. Loading a scenario reapplies selections to the current module catalogue.

## Known boundaries

Initial reads and changed workspace responses include the full authorised snapshot. History still duplicates reviewed data. On large installations, measure memory, query plans and response sizes before increasing limits. Rule-based extraction is intentionally limited. The assistant cannot verify the meaning of every generated claim. The manual sent-message log is a user assertion. Delivery provider status and approved snapshots are separate records.

The public `/demo` route uses the Juniper Café sample in browser memory. It never creates a workspace or writes to an account. New accounts start empty.
