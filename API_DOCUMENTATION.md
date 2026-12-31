# HTTP interface

Commands use same-origin POST with application/json and the signed-in browser's HTTP-only session cookies. A user can select an authorised team using the x-workspace header. The server looks up membership. Owner identity never comes from a body parameter. Typical responses contain success, data and requestId, or success false, error.code, error.message and requestId. Binary exports, transcription, callbacks, scheduler denial and webhook challenges have separate response shapes.

| Path | Request and behaviour |
|---|---|
| /api/auth | op signup, login, session, google, resend, forgot-password or reset-password. Use email and password where applicable. Successful interactive flows return next or message. |
| /auth/callback | GET with provider code, optionally reset=1. Exchanges PKCE code and redirects to dashboard or reset form. |
| /api/logout | Empty object. Ends the current session. |
| /api/workspace | op read returns workspace, revision, provider configuration, base URL and role. Subsequent commands require rev. A repeat read with matching id, fields.role and rev can return unchanged true. |
| /api/review | token alone reads a time-limited proposal. Add state Approved or Changes requested, comment and optional base64 asset to submit once. Feedback requires a comment. Draft-only links cannot approve. |
| /api/assets | id is the review token. Authorised project owner or admin obtains a 60-second image download URL. |
| /api/export | Provide format PDF or DOCX and exactly one of pid for the current authenticated draft or token for a review. Returns binary data. The server resolves text and status. Markdown and clipboard are local actions. |
| /api/integrations/gmail | Owner commands connect, status and disconnect. threads requires pid. link, unlink and messages take pid and thread. sync adds message. Both link and sync require confirmed=true. Client email is resolved server-side. GET handles the OAuth callback. |
| /api/integrations/whatsapp | Owner sends an empty object to verify the business phone and read routes, or disconnect with sender digits to remove their route. |
| /api/webhooks/whatsapp | GET performs subscription verification. POST requires Meta's raw-body signature and configured phone ID. |
| /api/jobs | Empty object lists the most recent 40 owner jobs. retry is a failed job UUID. |
| /api/worker | Scheduled POST with Authorization Bearer and CRON_SECRET. Returns completed job count. |
| /api/transcribe | Authenticated POST of raw WAV, Ogg, WebM or MPEG audio. Returns worker text and language. |

## Workspace commands

Use the latest response revision for each mutation. Project operations require pid. Fields are a map of short strings. See src/lib/commands.ts for the shared schema.

| op | Inputs |
|---|---|
| profile, member, delete, readAll | Profile fields, target user id with role in text, account deletion or mark notifications read. |
| client, create | Client name, optional id and contact fields. For projects send name, client, optional linked client id, text, channel and fields.analyse. Analysis mode requires text. |
| message, reply, send, mode, seen, archive | Import text, log an outgoing message, submit to a verified destination with latest inbound id, set communication mode in text, clear unread or toggle archival. |
| manual, review, constraints, dependency | Original message id and quote in text with name, requirement id with decision in text, missing question key with human decision, or requirement id with Confirmed or Rejected. |
| ask | Project question in text. The response includes answer and citations where supported. |
| price, scenario | Pricing object. Scenarios also require a name, selected requirement UUIDs and fields for start, weekdays, holidays, target and budget. |
| generate, document, openDocument | Document type in name and optional fields.ai=yes. Save text and optional rich paragraphs with active id. Open by document id and version number in hours. |
| restore, share, revoke | History version in id, optional fields.review=draft, or review token in id. |
| tasks, task | Create approved deliverables or update task id, stage and details. |

Bad input returns 400. Unauthenticated or forbidden operations return 401 or 403. Missing records return 404. Stale writes or reviews return 409. Revocation and expiry return 410 on review. Oversized JSON returns 413. Rate limits return 429. Do not automatically replay a send after a network failure.

Provider sends use the workspace command send with the latest inbound id, pid, rev, text, channel and fields containing approved="yes" and recipient matching the saved contact. The server reserves the send before provider contact. Conflicting or uncertain sends require reconciliation. The worker returns completed and reminders counts.
