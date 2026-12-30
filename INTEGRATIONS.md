# Connecting services

Follow [the variable checklist](CONFIGURATION_CHECKLIST.md) first. Google identity and Gmail mailbox access have separate consent flows. Only an authorised workspace owner can connect or send. No credentials or live messages are required to use manual import.

## Gmail

Enable Gmail API and configure the Google web client with the exact callback URL. Integrations → Gmail → connect requests offline access, readonly and compose. Confirm the mailbox on Google's account selection screen. The server verifies state and active owner, encrypts the refresh grant with AES-256-GCM, and refreshes access when needed.

Search an authorised sender address. Choose one of up to 25 threads, list message metadata, then select a specific message and project. Import checks the sender again, skips sent, draft, spam, trash and sensitive content, and rejects duplicates. Only plain text is imported. Reopen search to import a subsequent reply. Sync history is recorded in activity. Status checks a fresh access grant. Disconnect requests revocation and removes the stored grant. Reconnect on expiry. HTML-only mail and attachments require manual review.

## WhatsApp Business

Set up a Meta app and authorised Cloud API number. Subscribe to messages and delivery updates at `https://YOUR_HOST/api/webhooks/whatsapp`. Set the verification token and app secret. Use one approved deployment number with multiple authorised client and project routes. A trusted operator must verify business ownership, sender consent and project ownership before inserting each mapping.

```sql
insert into public.whatsapp_routes(phone_id,sender,workspace_id,project_id)
values ('PHONE_ID','COUNTRY_CODE_AND_DIGITS','OWNER_UUID','PROJECT_UUID');
```

Use a migrated project and replace all placeholders before execution. Each combination of business number and sender has one destination. In Integrations verify provider access, inspect routes and disconnect individual senders. An installation-wide token is managed in Meta. Revoke that token there when decommissioning. Leave isolated test fallback variables unset in production.

Signed webhook events enter a deduplicated queue. Run `node --env-file=.env.local worker/run.mjs` or schedule authenticated POST requests to /api/worker each minute. One invocation claims up to three jobs. A five-minute stale lease permits recovery. Failures retry after 30 and 60 seconds. The third failure requires manual retry under Integrations. Check attempt counts and error state there. Successful payloads are cleared. Text and configured audio are processed. Other media needs manual review.

## Communication controls

Incoming replies are analysed. Reply mode can assemble unanswered questions, copy text, open an email or WhatsApp draft, or record a manual log. A provider send requires an explicit recipient confirmation, the latest imported destination and an authorised owner. WhatsApp free-form replies are restricted to the 24-hour service window. Outside it, use the approved template workflow in Meta. A submitted message awaits provider confirmation. Check ambiguous delivery at the provider before retrying. Gmail acceptance cannot prove delivery.

Automations prepares timed reminders for projects in Assisted follow-up mode. Configure delay and limit in Settings. Each incoming message updates the draft, and manual takeover clears it. No automatic external sending occurs.

## Files and speech

Text, DOCX, PDF, PNG and JPEG reading runs in the browser. The limit is 8 MiB and 30,000 extracted characters. Split PDFs longer than 50 pages. Image-only pages use local OCR with English, Telugu plus English or Hindi plus English. Review the result before import.

For optional transcription create a virtual environment, install `python -m pip install -r worker/requirements.txt` and run `python -m uvicorn worker.transcribe:app --host 127.0.0.1 --port 8000`. The first run needs model download access. Set LOCAL_TRANSCRIPTION_URL to http://127.0.0.1:8000/transcribe on the same private machine. Keep this worker inaccessible to the public. The app accepts supported audio up to 8 MiB and returns the transcript for review. When unavailable paste a transcript manually.
