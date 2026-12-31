# BriefReady

BriefReady turns a client request into reviewable scope, an estimate, editable documents and a shareable approval. Each project keeps its own messages, decisions, pricing, document versions and tasks.

## Run locally

Use Node 24 and npm 11. From the repository root run `npm ci` and `npm run dev`. Open [localhost](http://localhost:3000). The install script copies the PDF reader, local OCR worker and English, Telugu and Hindi recognition data to ignored public assets.

- [Try Demo](http://localhost:3000/demo) traces Juniper Café’s sample request to a project brief. Compare estimates with and without online ordering, download the draft or reset the demo. The demo uses local rules, needs no credentials and keeps choices in memory until you reset or leave.
- [Organise a request](http://localhost:3000/#organise) runs in the browser without an account. Paste your request, review the checklist and evidence, edit the text and download it before leaving the page.
- For persistent development accounts set `BR_LOCAL_AUTH=true` in a private `.env.local` and leave the Supabase URL empty. Restart the server. Register with an email and a new password. SQLite data is private to this installation. Google sign-in, email recovery, team access, messaging providers and review image storage need hosted configuration.
- For hosted use follow [the configuration checklist](CONFIGURATION_CHECKLIST.md) and [deployment guide](DEPLOYMENT.md). Missing settings are identified in the application. There is no seeded workspace or public bypass.

## Backend setup

Use [the eight service checklists](CONFIGURATION_CHECKLIST.md) for hosted verification. Apply SQL migrations 001–004 in order on a new staging database. Existing installations need any missing migrations before running the worker. The [QA report](FINAL_QA_REPORT.md) separates local results from outstanding provider checks.

AI processing starts disabled. The owner can opt in under Settings → Preferences after reviewing provider data terms. Use Clients to set a verified contact and Integrations to authorise individual Gmail threads and messages. WhatsApp requires an operator-approved route even in a sandbox. Review [communication controls](INTEGRATIONS.md) before connecting an account.

## First project

1. Complete onboarding. Choose a currency, rates and an IANA time zone. Review the AI preference in Settings before importing private material.
2. Open New project. Choose a client or enter a new one. Paste an authorised request or uncheck analysis to create an empty project.
3. Inspect the highlighted quotes. Accept, reject or clarify each proposal. Record missing decisions or import the client's actual answers. Check for conflicts in Scope.
4. Enter effort in Estimation. Save a scenario in Simulator to compare cost and finish dates. Check unestimated work before quoting.
5. Generate a document. Switch on AI only if a provider is configured. Edit, preview, save and export. Reopen prior versions from the library and save a reviewed copy before sharing.
6. Request draft feedback for unresolved work. Final approval requires reviewed scope. Share the link privately. Generate tasks from an approved snapshot. Subsequent messages remain separate from that snapshot.

## Project guides

[Implementation](IMPLEMENTATION_STATUS.md) · [Tracker](MASTER_BUG_TRACKER.md) · [QA results](FINAL_QA_REPORT.md) · [Test procedures](TESTING.md) · [AI](AI_ARCHITECTURE.md) · [Database](DATABASE_SCHEMA.md) · [HTTP API](API_DOCUMENTATION.md) · [Integrations](INTEGRATIONS.md) · [Security](SECURITY.md)

Hosted provider verification is outstanding. Consult the QA report before deploying.
