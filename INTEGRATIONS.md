# Optional integrations

Use .env.local and restart Next after changes. Never put private keys in NEXT_PUBLIC_* settings. No third-party accounts are required for /demo. The demo always uses local rules and simulated messages. External services are unverified in this checkout.

## Supabase

Create a project, run both files under supabase/migrations in numeric order in the SQL editor, and enable email/password authentication. Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and server-only SUPABASE_SERVICE_ROLE_KEY. Set NEXT_PUBLIC_APP_URL to the app origin. In Auth URL configuration add the origin, /dashboard, /onboarding and /reset-password for each environment. Enable email confirmation. For Google sign-in configure the Supabase Google provider and register its Supabase callback separately in Google Cloud. Sign up, verify by email, complete onboarding and create a project. Check a second account cannot read the first. The free tier has database, egress, storage, authentication email and inactivity limits.

## Gemini and local text analysis

Create an API key in Google AI Studio only if a free quota is available. Set GEMINI_API_KEY and GEMINI_MODEL to an available generateContent model (default gemini-2.5-flash). Set AI_DAILY_REQUEST_LIMIT and AI_DAILY_TOKEN_LIMIT (defaults 30 and 100000 estimated). Test an authorised synthetic message in a signed-in project and check the source badge. Provider limits vary. Configure hard billing controls separately. For Ollama omit the Gemini key, run ollama pull llama3.2 and ollama serve, then set LOCAL_AI_URL=http://127.0.0.1:11434 and OLLAMA_MODEL=llama3.2. Loopback must be reachable by Next.

## Gmail

Enable the Gmail API in a Google Cloud project. Configure OAuth consent with a test user and Gmail readonly and compose scopes. Create a web OAuth client. Register the exact GOOGLE_REDIRECT_URI, e.g. http://localhost:3000/api/integrations/gmail. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI, NEXT_PUBLIC_APP_URL and INTEGRATION_ENCRYPTION_KEY (32 cryptographically random bytes encoded as base64, generated in your secret manager). Keep this stable. Sign in, select Integrations → Connect Gmail, grant access and manually sync a Gmail API hexadecimal thread ID to a project. Only plain-text parts are read. Repeat for replies. Use dedicated synthetic threads only. Disconnect removes the server token. Revoke access in Google as well. Testing-mode grants may expire and public use may require verification. Draft/send and attachment functions are adapter primitives only.

## WhatsApp Cloud API test sender

Use Meta for Developers → WhatsApp → API Setup. Choose the test number, add a verified test recipient and configure WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_BUSINESS_ACCOUNT_ID, META_APP_SECRET, WHATSAPP_VERIFY_TOKEN (a private random value), META_GRAPH_VERSION (the supported version including v), and WHATSAPP_TEST_SENDER (authorised international digits only). Set WHATSAPP_WORKSPACE_ID to the Supabase user UUID and WHATSAPP_PROJECT_ID to an existing project UUID in that workspace. Register your authorised HTTPS origin plus /api/webhooks/whatsapp, use the verification token, subscribe to messages, and run the queue worker. Only matching sender and phone IDs are processed. Test with incoming text. Temporary tokens expire. Templates and production conversations can incur charges. No automatic external sends are enabled.

## Workers

Set CRON_SECRET to a long random server secret and NEXT_PUBLIC_APP_URL to the trusted app origin. From the repo, run node --env-file=.env.local worker/run.mjs to poll the authenticated worker endpoint every minute. Inspect processing_jobs for failures. After correcting a failure, manually reset status to queued and attempts to zero for the affected job. Interrupted running jobs need manual recovery.

For optional local speech processing in Windows PowerShell with Python 3.11 installed:

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r worker\requirements.txt
.\.venv\Scripts\python.exe -m uvicorn worker.transcribe:app --host 127.0.0.1 --port 8000
```

Set LOCAL_TRANSCRIPTION_URL=http://127.0.0.1:8000/transcribe. The first start downloads multilingual Whisper small weights. Keep this worker private. Audio transcription requires an authenticated workspace. CPU latency, language quality and local memory vary. Review transcripts before import. Browser OCR loads Tesseract runtime and English assets on demand. Image-only PDFs require separate OCR. Do not send sensitive data without consent.
