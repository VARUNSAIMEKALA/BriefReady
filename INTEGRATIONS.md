# Connecting services

Follow [the variable checklist](CONFIGURATION_CHECKLIST.md) first. Google identity and Gmail mailbox access have separate consent flows. Only an authorised workspace owner can connect or send. No credentials or live messages are required to use manual import.

## Gmail

1. Set the project’s active client email under Clients. In Integrations choose Connect, select the intended account and approve read-only access and sending. These are mailbox-wide Google permissions. BriefReady limits their use on the server. The OAuth state expires after ten minutes and is bound to the signed-in owner. The refresh grant uses AES-256-GCM. Status requests a new access token. Use a new consent flow after upgrading from the old compose scope.
2. Choose the project before searching. The server derives the sender from its saved client, searches up to 15 recent thread IDs and requests metadata without snippets. Review the subject, sender and project before explicitly linking. One thread cannot belong to two projects. Changing the address, archiving, disconnecting or changing the grant invalidates the binding.
3. Open the linked thread. Confirm only messages you know belong to this project. If unsure, inspect them in Gmail. The server checks sender, thread, ID, message labels and headers, then retrieves only the approved item. It ignores attachments and removes common quoted history. Suspicious, oversized and unsupported messages require a reviewed excerpt. Metadata and credential patterns cannot identify every sensitive conversation.
4. Review the resulting evidence. Settings → Preferences controls provider processing, initially off. Earlier raw provider messages are omitted from general model history. The model receives limited project context, including manual decisions and estimates. The full document template and its evidence stay local to the app. Do not approve sensitive data for AI processing.
5. Detach a thread to stop new imports and replies. Disconnect to revoke the grant and remove the connection. If Google is unavailable retry or revoke at [Google Account](https://myaccount.google.com/permissions). Existing evidence is retained for the approval record. Export or delete the whole account under Settings → Security. Deleting a workspace cannot recall provider requests, exported copies or sent mail.

## WhatsApp Business

Set up a Meta app and authorised Cloud API number. Subscribe to messages and delivery updates at `https://YOUR_HOST/api/webhooks/whatsapp`. Set the verification token and app secret. Use one approved deployment number with multiple authorised client and project routes. A trusted operator must verify business ownership, sender consent and project ownership before inserting each mapping.

```sql
insert into public.whatsapp_routes(phone_id,sender,workspace_id,project_id)
values ('PHONE_ID','COUNTRY_CODE_AND_DIGITS','OWNER_UUID','PROJECT_UUID');
```

Use a migrated project and replace all placeholders before execution. Each combination of business number and sender has one destination. In Integrations verify provider access, inspect routes and disconnect individual senders. An installation-wide token is managed in Meta. Revoke that token there when decommissioning. Use the same mapping for sandbox and production. Save the sender digits on the active project client first. No environment fallback can override a disconnected route.

Signed webhook events enter a deduplicated queue. Run `node --env-file=.env.local worker/run.mjs` or schedule authenticated POST requests to /api/worker each minute. One invocation claims up to three jobs. A five-minute stale lease permits recovery. Failures retry after 30 and 60 seconds. The third failure requires manual retry under Integrations. Check attempt counts and error state there. The worker rechecks the phone, client, project and active route before processing. Revoked jobs are cancelled. Successful and cancelled payloads are cleared. After upgrading, old queued payloads missing the verified phone ID are cancelled and need manual review. Text and configured audio are processed. Other media needs manual review.

## Communication controls

Incoming replies are analysed. Reply mode can assemble unanswered questions, copy text, open an email or WhatsApp draft, or record a manual log. A provider send requires an explicit recipient confirmation, the latest imported destination and an authorised owner. WhatsApp free-form replies are restricted to the 24-hour service window. Outside it, use the approved template workflow in Meta. A submitted message awaits provider confirmation. Check ambiguous delivery at the provider before retrying. Gmail acceptance cannot prove delivery.

Automations prepares timed reminders for projects in Assisted follow-up mode. Configure delay and limit in Settings. Each incoming message updates the draft. Migration 004 and the authenticated worker add one internal notification per due draft in batches of at most 50. Manual takeover clears the draft. SQLite development shows the due time without a hosted worker. No automatic external sending occurs.

## Files and speech

Text, DOCX, PDF, PNG and JPEG reading runs in the browser. The limit is 8 MiB and 30,000 extracted characters. Split PDFs longer than 50 pages. Image-only pages use local OCR with English, Telugu plus English or Hindi plus English. Review the result before import.

For optional transcription create a virtual environment, install `python -m pip install -r worker/requirements.txt` and run `python -m uvicorn worker.transcribe:app --host 127.0.0.1 --port 8000`. Set WHISPER_MODEL to an existing CTranslate2 model directory or allow the first transcription to download weights. The worker accepts audio up to ten minutes, two simultaneous decodes and 8 MiB per clip. Run `python -m unittest worker.test_transcribe` in this environment to test decoding with a stub model. Set LOCAL_TRANSCRIPTION_URL to http://127.0.0.1:8000/transcribe on the same private machine. Keep this worker inaccessible to the public. The app accepts supported audio up to 8 MiB and returns the transcript for review. When unavailable paste a transcript manually.
