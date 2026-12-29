# Implementation status

This is a locally runnable vertical slice of the specification. The 50 sections of PROJECT_SPECIFICATION.md remain the target. The implementation does not yet meet every production requirement.

| Phase | Implemented | Outstanding |
| --- | --- | --- |
| Foundation | Next App Router, strict TypeScript, npm lockfile, local fonts, shared tokens, SQL migrations, isolated local demo and server commands | Normalized schema, generated DB types, tenant roles and production retention |
| Experience | Native landing page, original folio, pointer and scroll motion, comparison control, local analysis, simulator preview, responsive workspace, theme, keyboard search, sidebar and focus mode | No reference images were supplied. Folder opening and individual sheet motion, detailed scroll connections, alternate workspace selection, and a full AA audit remain |
| Core | Six demo projects, profile onboarding, dashboard, project creation, evidence selection, local extraction, proposed changes and review, basic clients and activity | Full client identity management, custom roles, comprehensive decision lifecycle, robust natural-language classification |
| Communication | Resizable inbox, manual import, copy and record replies, simulated replies, basic question handling, takeover, browser file text extraction, optional signed-in connectors and queue | Gmail manual thread sync only. No mailbox polling, live outbound UI or attachment browser. WhatsApp is limited to one configured test route. Media handling is partial. No automatic external sending or validated multilingual speech |
| Intelligence | Project keyword retrieval, local patterns, validated AI adapter, source checks, changes, readiness, risk prompts, suggested graph, pricing, saved scenario comparisons, version replay | Free-form contextual AI, semantic search, complete contradiction handling, risk register, work calendars, resource optimization, and detailed scenario restoration |
| Delivery | Editable Tiptap draft, basic paragraph marks, snapshots, three export formats, review portal, private asset adapter, approvals and task board | One current document per project. Some document types share a template. Plain-text export layout, limited PDF glyph coverage, no logo or AI rewrite. No automatic parsing of portal comments. No sprint hierarchy, manual task ordering or GitHub sync |
| Operations | Demo clarification rule with per-conversation opt-in and cap, settings, data export, notifications, summary metrics and usage counters | Full rule builder, scheduled follow-ups, language and work-hour enforcement, team and role editor, advanced analytics, global limits and quota alerts |
| Validation | See TESTING.md for reproducible commands and limitations | External integration tests, worker reliability, security review, performance benchmarks, wider browser and device matrix |

## Release gates

The local demo stores files on the host and uses a persistent browser cookie. This differs from IndexedDB and permits sharing a link between browser sessions on that host. Disable the local demo on ephemeral hosting. Use only synthetic examples during evaluation. Production SaaS access requires Supabase Auth, the migrations and server-side keys. Live credentials for Supabase, Gemini, Google and Meta were unavailable. The official provider documentation hosts returned HTTP 403 in this environment. Verify the adapters against current official documentation and test accounts before enabling them.

The most important next tests are multi-account RLS and storage access, provider failure and revocation, reliable queue retries, invalid and mixed-language evidence, and large-history performance. See INTEGRATIONS.md, SECURITY.md and DEPLOYMENT.md.

Final local validation passed lint, TypeScript, production build, 62 Vitest cases and four Playwright tests. The final Chromium check also confirmed graph readability and persisted basic rich text. See TESTING.md for the tested scope.
