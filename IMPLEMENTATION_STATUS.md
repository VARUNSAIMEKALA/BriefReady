# BriefReady implementation status

The repaired application runs locally with opt-in SQLite accounts and has completed Windows code-level hardening and regression testing (BR-01 through BR-111: 75 VERIFIED, 10 FIXED, 26 BLOCKED BY EXTERNAL CONFIGURATION). The public organiser is independent of authentication. A production release remains gated by hosted configuration and live provider verification. See [QA results](FINAL_QA_REPORT.md), [individual issues](MASTER_BUG_TRACKER.md) and [configuration](CONFIGURATION_CHECKLIST.md).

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

Active projects exclude archived projects. The optional activity period filters projects by the latest version timestamp. Client count includes all unarchived contacts. New enquiries have one incoming message and remain unread. Unread counts projects. Pending approvals must be current, pending and unexpired. The dashboard counts projects with open scope changes. Analytics splits changes by review state and counts channel messages, approved projects and completed tasks. Pipeline sums accepted deliverable estimates and groups them by saved project currency. No exchange rate conversion occurs.

Prices use minor currency units. Labour includes module and testing hours. Extras and percentage buffer are added once. Capacity divides the parallel portion across team members and adjusts for availability. Testing follows development. Working dates skip excluded weekdays and listed holidays. Unknown effort needs explicit review. Saved scenarios preserve aggregate hours and assumptions. Loading a scenario reapplies selections to the current module catalogue.

## Known boundaries

Initial reads and changed workspace responses include the full authorised snapshot. History still duplicates reviewed data. On large installations, measure memory, query plans and response sizes before increasing limits. Rule-based extraction is intentionally limited. The assistant cannot verify the meaning of every generated claim. The manual sent-message log is a user assertion. Delivery provider status and approved snapshots are separate records.

The original PROJECT_SPECIFICATION.md describes the earlier product, including demo behaviour. The later repair request supersedes those examples. No public sample workspace or preloaded client data is provided.
