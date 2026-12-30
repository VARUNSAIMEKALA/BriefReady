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
| WHATSAPP_WORKSPACE_ID | Yes | Optional isolated test workspace UUID | Set with both test fields below only in a sandbox and check routing. |
| WHATSAPP_PROJECT_ID | Yes | Optional test project UUID from project URL | Verify the project belongs to the test workspace. |
| WHATSAPP_TEST_SENDER | Yes | Opted-in sandbox sender digits from Meta | Verify unmatched senders are ignored. Clear the three test variables for production. |
| CRON_SECRET | Yes | Independent random value from `openssl rand -hex 32` | Configure in scheduler and app. Confirm unauthorised POST returns 403 and authorised idle run reports zero. |
| LOCAL_TRANSCRIPTION_URL | Yes | Private speech worker URL ending in /transcribe | Follow INTEGRATIONS.md. Check an authorised short recording, unsupported format and worker failure. |

## Hosted account steps

1. In a staging Supabase project apply 001, 002 and 003 in order. Set the site URL and allow the exact application URLs ending in `/auth/callback` and `/auth/callback?reset=1`. Enable email/password, verification and a mail delivery service. Open verification and recovery links in the browser that initiated PKCE.
2. For Google login create a separate Google Cloud web OAuth client. Add the callback shown in Supabase Authentication → Providers → Google, typically `https://PROJECT.supabase.co/auth/v1/callback`. Save that client ID and secret in the Supabase Google provider screen. Enable it. Check fresh and returning sign-in, cancellation, account selection, duplicate email behaviour and logout across tabs.
3. Configure optional models, Gmail, Meta and the worker using [Integrations](INTEGRATIONS.md). Check permissions with authorised test accounts only. A successful build cannot establish provider access.
