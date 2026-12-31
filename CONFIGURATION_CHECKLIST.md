# Configuration checklist

Set development values in the ignored `.env.local`. Use the host's secret manager for deployment. Rebuild after public setting changes. Never paste keys into tickets, source control, screenshots or browser forms. Blank optional settings leave the corresponding service unavailable.

| Variable | Server only | Purpose and source | Setup and verification |
|---|---|---|---|
| NEXT_PUBLIC_APP_URL | No | Canonical origin from your host | Use HTTPS without a path in production. Copy a review link and verify the host in a second browser. |
| NEXT_PUBLIC_SUPABASE_URL | No | Supabase project URL from Connect | Apply migrations first. Verify signup and a protected workspace read. |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | No | Supabase API Keys, publishable key | Pair with the same URL. Test login, verification and session renewal. |
| SUPABASE_SERVICE_ROLE_KEY | Yes | Supabase server API key with service role | Keep in server secrets. Verify workspace creation, role checks and cross-user denial. |
| BR_LOCAL_AUTH | Yes | Operator switch, default false | Enable only for private local use with no Supabase URL. Register and sign in again. |
| BR_LOCAL_DIR | Yes | Operator-selected writable private folder | Defaults to .briefready/accounts. Confirm persistence after a restart. |
| GEMINI_API_KEY | Yes | Google AI Studio, restricted project key | Set a free-tier quota. With consent analyse non-sensitive text and verify the source says Gemini. |
| GEMINI_MODEL | Yes | Supported JSON-capable model from AI Studio | Default gemini-2.5-flash. Check a valid answer and exact citations. |
| LOCAL_AI_URL | Yes | Private Ollama origin such as http://127.0.0.1:11434 | Start Ollama. Verify local inference with Gemini unset. |
| OLLAMA_MODEL | Yes | Installed model listed by ollama list | Default llama3.2. Pull a model supported by your machine and check the source label. |
| AI_DAILY_REQUEST_LIMIT | Yes | Workspace owner budget, default 30 | Set a positive integer and check the usage counter after analysis. |
| AI_DAILY_TOKEN_LIMIT | Yes | Conservative input and output allowance, default 100000 | Set a positive integer. Confirm fallback with a small test allowance. |
| GOOGLE_CLIENT_ID | Yes | Google Cloud web application OAuth client for Gmail | Enable Gmail API and add authorised testers. Check account selection. |
| GOOGLE_CLIENT_SECRET | Yes | Same Google Cloud client | Store privately and verify connected status after consent. |
| GOOGLE_REDIRECT_URI | Yes | Application origin plus /api/integrations/gmail | Register the exact URI in Google Cloud and verify return to Integrations. |
| INTEGRATION_ENCRYPTION_KEY | Yes | Generate with `openssl rand -base64 32` | Retain across restarts. Verify the mailbox grant still refreshes and revokes. |
| WHATSAPP_ACCESS_TOKEN | Yes | Meta Business system user with WhatsApp management and messaging permissions | Limit to the authorised business. Verify the number in Integrations. |
| WHATSAPP_PHONE_NUMBER_ID | Yes | Meta app, WhatsApp API setup | Use the numeric ID of the connected number. Match each route to this ID. |
| META_GRAPH_VERSION | Yes | Supported Graph version from the Meta app dashboard | Include the v prefix. Verify the number lookup succeeds. |
| META_APP_SECRET | Yes | Meta app settings | Signatures are checked on the raw webhook body. Confirm invalid signatures are rejected. |
| WHATSAPP_VERIFY_TOKEN | Yes | Generate a separate random string | Enter the same value in Meta webhook settings. Check subscription validation. |
| CRON_SECRET | Yes | Independent random value from `openssl rand -hex 32` | Configure in scheduler and app. Confirm unauthorised POST returns 403 and authorised idle run reports zero. |
| LOCAL_TRANSCRIPTION_URL | Yes | Private speech worker URL ending in /transcribe | Follow INTEGRATIONS.md. Check an authorised short recording, unsupported format and worker failure. |
| AI_TIMEOUT_MS | Yes | Optional integer from 5000 through 60000 | Defaults are 25000 for Gemini and 45000 for Ollama. Test a slow provider and verify a labelled fallback. |
| BR_TRUST_PROXY | Yes | Off by default | Only enable when your proxy overwrites X-Forwarded-For. Unproxied traffic shares a process limit. |
| WHISPER_MODEL | Worker | Local directory or model name, default small | Set in the Python process and check a short test recording. |

## Setup in order

Use a separate staging project. Keep billing disabled and check each dashboard's current free allowances. No live message is needed for these checks. Use generated test records only. Set the public origin to the exact scheme, hostname and port in the browser.

### 1. Supabase

In the [project dashboard](https://supabase.com/dashboard) create a Free project. In SQL Editor apply 001_workspace.sql, 002_search_and_files.sql, 003_records.sql and 004_reminders.sql in order from supabase/migrations. Existing installations should apply only missing migrations after a verified backup with writes paused. Keep RLS enabled. Confirm Storage → briefready is private. Under Connect and Settings → API Keys copy the URL and publishable key to their public variables. Put the server key with service-role access only in SUPABASE_SERVICE_ROLE_KEY. Set BR_LOCAL_AUTH=false. In Authentication → URL Configuration set Site URL and allow the exact app URLs ending in /auth/callback and /auth/callback?reset=1.

Create and verify two accounts in separate browser profiles. Check empty workspaces, add data to one, and verify the other receives 403 for the first workspace ID. Test viewer restrictions, membership removal, session renewal, logout and private image expiry. Free projects have database, object, egress and active user quotas and may pause after inactivity. The project owner needs migration and Auth configuration permissions.

### 2. Google Sign-In

In [Google Auth Platform](https://console.cloud.google.com/auth/clients) configure Branding and Audience, add test users and create a Web application client. Register the exact callback shown in Supabase Authentication → Providers → Google, normally https://PROJECT.supabase.co/auth/v1/callback. Store this client ID and secret in Supabase's Google provider settings and enable the provider. Request only openid, email and profile. Use the Supabase variables above. No Gmail variables are needed. Check account selection, denied consent, a verified session and logout. Confirm Gmail remains disconnected. Testing limits access to listed testers and public use may require verification.

### 3. Email verification and SMTP

Open [Supabase Auth](https://supabase.com/dashboard) → Authentication → Providers → Email. Enable email and Confirm email. Retain the PKCE confirmation link in signup and recovery templates. In Authentication → SMTP Settings, enter a verified sender, SMTP host, TLS port, username and password from an existing mail service with sender permission. Keep SMTP credentials in Supabase. The app uses the same public origin and Supabase variables as step 1. Built-in delivery is rate-limited and may only deliver to project team addresses. Use approved testers and stay within the mail service's free quota. Check that an unverified user cannot read the workspace, then complete confirmation and password recovery in the initiating browser. Check expired links and sign in again.

### 4. Gemini or local Ollama

Use [AI Studio](https://aistudio.google.com/apikey) to create a server key for a project eligible for the free tier. Restrict it to the Generative Language API in [Credentials](https://console.cloud.google.com/apis/credentials). Set GEMINI_API_KEY and a GEMINI_MODEL listed for generateContent in the [model catalogue](https://ai.google.dev/gemini-api/docs/models) and your account. The example model is a configurable starting point. Confirm current [quota and data terms](https://ai.google.dev/gemini-api/docs/pricing) before using any client material. Limits vary by region and model. Start with synthetic data. Set the daily limits below provider quotas.

Alternatively install [Ollama](https://ollama.com/download), run `ollama pull llama3.2` and start the service. Set LOCAL_AI_URL=http://127.0.0.1:11434 and OLLAMA_MODEL=llama3.2. Leave GEMINI_API_KEY empty to keep inference local. Local models require disk, RAM and CPU. In Settings → Preferences enable processing only with consent. Verify the source label, usage counter, exact quotes and questions. Disable consent and confirm local rules. Test quota exhaustion in staging with a small app allowance.

### 5. Gmail OAuth

Enable [Gmail API](https://console.cloud.google.com/apis/library/gmail.googleapis.com) and create a second Web application client under [Google Auth Platform](https://console.cloud.google.com/auth/clients). Register GOOGLE_REDIRECT_URI as the exact app origin plus /api/integrations/gmail. Configure the two Google client variables and an independent 32-byte base64 key. Request offline access and only https://www.googleapis.com/auth/gmail.readonly and https://www.googleapis.com/auth/gmail.send. Set the tester list. Test-mode refresh tokens can expire after seven days. Gmail quota and restricted-scope verification apply. Use [Integrations](INTEGRATIONS.md) to check metadata, one authorised import, a duplicate, detach and revoke. Verify that future imports fail. No sending is needed.

### 6. Meta WhatsApp Business Cloud API

In [Meta for Developers](https://developers.facebook.com/apps/) create a Business app, add WhatsApp and use API Setup's test number and opted-in test sender only. Set the five Meta variables above. For a system user, grant the appropriate WhatsApp account asset and whatsapp_business_management and whatsapp_business_messaging permissions in [Business Settings](https://business.facebook.com/settings/). Keep tokens private. In WhatsApp → Configuration set the HTTPS callback to /api/webhooks/whatsapp, supply the matching verify token and subscribe to messages. Configure the saved client phone and authorised route as in [Integrations](INTEGRATIONS.md). Verify the challenge, status, route and a signed test event. Check one queued job, then disconnect and confirm no further ingestion. Temporary tokens expire, the test sender list is limited and production templates or messages can incur charges. Do not enable paid traffic.

### 7. Background worker

Use [Supabase Table Editor](https://supabase.com/dashboard) to inspect processing_jobs as an administrator. Set a separate CRON_SECRET on the server and scheduler and NEXT_PUBLIC_APP_URL to the trusted app origin. Run `node --env-file=.env.local worker/run.mjs` on a trusted machine. This uses the existing server's service role and needs no hosted scheduler account. Verify a missing bearer token returns 403, an authenticated idle cycle returns zero counts, and a due reminder generates one internal event. Review failed jobs and retries in Integrations. Local polling requires an awake machine. Check hosted runtime duration, invocation and database quotas before scheduling.

### 8. Speech worker

Use the [faster-whisper project](https://github.com/SYSTRAN/faster-whisper) and [model catalogue](https://huggingface.co/Systran) with local CPU processing. No dashboard login or service key is required for public model weights. Install the requirements and run the private worker as described in [Integrations](INTEGRATIONS.md). Set LOCAL_TRANSCRIPTION_URL in the app and optionally WHISPER_MODEL in the worker environment. Check /health, then try a consented short clip and compare the transcript, followed by an invalid file. A healthy process with loaded=false has yet to load weights. Free use requires local CPU, RAM, disk and access to the model download or a compatible preloaded directory.
