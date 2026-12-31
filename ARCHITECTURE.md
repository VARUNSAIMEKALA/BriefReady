# BriefReady Architecture Guide

BriefReady uses a single Next.js 16 App Router project with clean logical segregation between frontend, backend, and shared domain code (preserving zero-CORS single-server execution and standard `npm` scripts):

```text
src/
  app/                      # Next.js App Router entrypoints (pages + HTTP route controllers)
    layout.tsx
    page.tsx
    [...path]/page.tsx
    api/
      health/route.ts       # Backend health & configuration readiness endpoint (no secrets)
      workspace/route.ts    # Workspace command API (optimistic rev checks, demo & Supabase)
      review/route.ts       # Client review portal API (with Storage rollback on failure)
      export/route.ts       # Server-side PDF & DOCX export API
      assets/route.ts       # Signed 60 s asset URL API
      logout/route.ts       # Demo session logout API
      transcribe/route.ts   # Authenticated speech proxy API
      integrations/gmail/route.ts
      webhooks/whatsapp/route.ts
      worker/route.ts       # Timing-safe leased background job worker API
  frontend/                 # All frontend UI code, browser helpers, and stylesheets
    components/
      Brand.tsx
      ui/button.tsx
    features/
      Workspace.tsx
      Public.tsx
      Overview.tsx
      Conversation.tsx
      Planning.tsx
      Delivery.tsx
      Exports.tsx
    lib/
      client.ts             # Browser API wrapper, Supabase auth client, React Context
      files.ts              # Browser PDF, DOCX, OCR, and audio reader
    styles/
      globals.css
      landing.css
  backend/                  # All server-side backend configuration, HTTP utilities, and services
    config/env.ts           # Typed env access, provider readiness, AI limits, key check
    http/response.ts        # Failure, check(), jsonBody() (500 KB stream cap), ok(), fail()
    http/auth.ts            # hash(), secret(), safeEqual(), identity()
    services/store.ts       # Supabase admin + local demo persistence (atomic save, rev-safe)
    services/ai.ts          # Gemini / Ollama adapter with daily quota & quote checks
    services/connectors.ts  # AES-256-GCM sealing, Gmail OAuth/sync, WhatsApp Graph/media
    services/render.tsx     # Server-side PDF & DOCX renderer
    index.ts                # Backend barrel export
  shared/                   # Pure shared domain logic used by both frontend & backend
    engine.ts               # Requirement rules, pricing, readiness, snapshots, generators
    commands.ts             # Zod command & pricing schemas
    content.ts              # Rich text Zod schema & plainContent()
supabase/migrations/        # PostgreSQL migrations (001, 002)
worker/                     # Job poller (run.mjs) & faster-whisper service (transcribe.py)
tests/                      # Unit tests (Vitest) & E2E tests (Playwright)
```

## Optional cleanup of legacy re-export folders

Backward-compatible 1-line re-export shims remain in `src/components/`, `src/features/`, `src/services/`, and `src/lib/` (plus legacy copies of `src/app/globals.css` and `src/app/landing.css`) so existing external imports stay unbroken. Once verified, you can safely delete them:

```powershell
Remove-Item -Recurse -Force src\components, src\features, src\services, src\lib
Remove-Item -Force src\app\globals.css, src\app\landing.css
```

## Verification commands

```powershell
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
```
