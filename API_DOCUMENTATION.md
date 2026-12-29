# Server contracts

Send JSON with Content-Type application/json. Normal handlers return success, requestId and either data or error with code and message. Error statuses include 400 invalid content, 401 sign-in required, 403 forbidden, 404 missing records, 409 stale revisions or duplicate data, 410 expired link, 413 size limit, 429 throttling and 5xx configuration/provider failures. Routes use the Node runtime.

## Workspace

POST /api/workspace accepts the command schema in src/lib/commands.ts. The server derives the workspace from the Supabase access token (Authorization Bearer) or the HttpOnly demo cookie. Demo start returns a Set-Cookie header. Read the latest rev and pass it back with every write. A 409 requires a fresh read and a new decision. Do not automatically replay edits.

Examples in order, substituting actual revisions and IDs:

```json
{"op":"demo"}
{"op":"read"}
{"op":"create","rev":1,"name":"Shop","client":"Mira","text":"Home page. No ordering."}
{"op":"message","pid":"PROJECT_UUID","rev":2,"channel":"WhatsApp","text":"Add a blog"}
{"op":"review","pid":"PROJECT_UUID","rev":3,"id":"REQUIREMENT_UUID","text":"Accepted"}
```

Other operations include manual (existing message ID, exact text, name), reply (record only), price, scenario, restore, generate, document, share, revoke, tasks, task, mode, archive, seen, readAll, profile, delete and demo-only reset. A successful response generally contains the complete updated workspace. POST /api/logout clears the demo cookie.

## Client and file routes

- POST /api/review with token reads a restricted proposal. Include state Approved or Changes requested, comment and optional base64 asset to submit once. Changes require a nonempty comment. Signed-in workspaces accept one PNG or JPEG up to 300 KB. Expired, revoked or stale pending versions cannot be approved.
- POST /api/assets with id set to the link token requires the workspace owner and returns a 60-second signed download URL.
- POST /api/export renders caller-provided text, label and PDF or DOCX format to binary. This renderer does not read projects or certify status. Markdown is generated in browser.
- POST /api/transcribe accepts raw audio for signed-in users when configured.

## Connectors

See INTEGRATIONS.md. POST /api/integrations/gmail accepts connect, disconnect and sync operations. GET is the OAuth callback. GET /api/webhooks/whatsapp handles hub challenges. POST accepts signed Meta events. POST /api/worker requires a bearer worker secret and processes up to three queued jobs.
