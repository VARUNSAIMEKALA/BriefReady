# Deployment checklist

1. Follow INTEGRATIONS.md to prepare Supabase. Review all policies and verify tenant isolation, OAuth redirects, storage access and account deletion in a test project.
2. Install Node 24, run npm ci, then the checks in TESTING.md. Use npm run dev for local development or npm run start after npm run build. The single-process local demo needs a persistent writable working directory.
3. For a Vercel staging project select Next.js, repository root, Node 24, npm ci and npm run build. Set DEMO_MODE_ENABLED=false because serverless local files are not durable. Supply Supabase settings and NEXT_PUBLIC_APP_URL before building. Configure the final HTTPS URLs in Supabase, Google and Meta. Separate preview and production credentials. Never expose the service key.
4. Run worker/run.mjs on a separate trusted process if testing Meta. A hosted server cannot reach localhost on your workstation. Configure private connectivity before enabling a speech service. Monitor quotas and timeouts, especially for files and inference.
5. Test sign-up, recovery, onboarding, uploads, consent, a second account, links, revocation, export and deletion. Resolve the release blockers in IMPLEMENTATION_STATUS.md and SECURITY.md before public use. No external deployment, billing, OAuth grants or messages were authorised or performed.
