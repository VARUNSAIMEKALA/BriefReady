# Deployment

1. Use Node 24 with npm 11 on a Node server with file access. Run `npm ci` including the postinstall asset copy. Ship the public OCR and PDF worker assets and ensure the server package contains the Noto font files under node_modules/@expo-google-fonts.
2. Create an isolated Supabase staging project. Follow DATABASE_SCHEMA.md. Back up existing installations and pause writers before applying migration 003. Keep the service role and OAuth secrets private.
3. Follow CONFIGURATION_CHECKLIST.md. Turn off BR_LOCAL_AUTH. Set the HTTPS site origin before building. Configure allowed auth and Gmail redirect URIs separately. Keep development accounts, test senders and .env.local outside the deployment.
4. Run the validation sequence in TESTING.md. Use a separate development checkout for local-account tests. Run `npm run build` with the final public settings then `npm run start`. Configure TLS, trusted proxy forwarding, log redaction, request limits, monitored backups and sufficient server timeouts for model calls, speech and document generation.
5. Start an independent worker or authenticated scheduler for Meta delivery. Verify queue progress, token refresh, email verification, recovery, Google login and private review links in staging. Restrict testing to accounts and content you control. Live outbound tests require separate authorisation.
6. Compare persisted scope and approval counts, test two identities and a viewer, then run an approved restore drill. Review external blockers in FINAL_QA_REPORT.md before release. Keep the previous build and its matching database backup available. Never run a pre-003 writer against migrated headers.

No public deployment, production data change or real message delivery is part of this repair run.
