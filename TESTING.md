# Regression procedures

Use Node 24, npm 11 and a disposable checkout without production secrets. Close other builds and dev servers. Set CHROMIUM_PATH or use automatic Chrome, Edge or Linux Chromium detection. A Playwright browser can also be installed with `npx playwright install chromium`. Run from the repository root.

```sh
npm ci
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
npm run benchmark
```

Playwright starts a dedicated production-mode server on port 3100. It uses separate SQLite data in an ignored .briefready/e2e-* directory with cloud providers disabled. Generated addresses use example.com and passwords are random. Browser failures retain a local screenshot and error context. No test should be pointed at a live workspace. The browser and desktop are Linux-based. Resizing Chromium does not establish compatibility with another engine or a physical mobile device.

- tests/unit/engine.test.ts and repair.test.ts exercise extraction, evidence, decisions, scope preservation, calendar calculations, roles of client inputs and pricing. Fixtures live only under tests.
- provider.test.ts and gemini.test.ts isolate provider responses. They exercise the wire format, context, citations, cache, failures and fallback. No live model quality can be inferred from mocks.
- db.test.ts runs all four migrations against embedded PostgreSQL with stand-ins for Supabase auth and storage schemas. It compares legacy and migrated data, changed-row writes and RLS. Worker tests use an isolated queue adapter.
- forms.test.tsx and button.test.tsx cover React controls. render.test.ts examines PDF fonts and Word output. Install Poppler utilities and unzip for the extra text and XML checks.
- Run `npm run test:e2e -- tests/e2e/demo.spec.ts` after building to check the signed-out demo at 390 and 1280 pixels. It checks highlighted source text, both estimates, the downloaded brief, reset, accessibility, the landing page link and the absence of workspace API calls and cookies.
- tests/e2e/product.spec.ts exercises the journeys listed in FINAL_QA_REPORT.md. Inspect the rendered pages and developer console in addition to test assertions.
- scripts/benchmark.mjs uses a private temporary database and a loopback server on port 3219. Set CHROMIUM_PATH when Chromium is installed elsewhere. It times full reads and a revision check, contests one revision with six writes, and times dashboard and inbox rendering. It fails on unexpected statuses. Run after a build and compare like hardware, versions and cache conditions.

## Staging verification

Verify fresh email signup and email confirmation in one browser, duplicate signup, sign-in, logout, expiration, reset and Google account selection. With separate authorised accounts, exercise each role and revoke access while another tab is open. Test approval expiry against an isolated clock or fixture, revoked links, image access and cleanup. Never reset a production database.

Use redacted, consented multilingual input with each model. Check citations, mixed negation, reversals, latency, limits, network failure and quality with a fluent reader. Check Gmail permission refusal, selective import, duplicates and disconnect. Validate Meta webhook challenge, signature, replay and job retry in a sandbox. Only attempt actual sends with separate express authorisation. Check speech recognition and OCR against known-language recordings and scans. Test current Chrome, Edge, Firefox, WebKit, actual mobile devices, keyboard focus, zoom, screen reader navigation and dark theme contrast before launch.

Run `python -m pip install -r worker/requirements.txt` and `python -m unittest worker.test_transcribe` inside a virtual environment to exercise decoding without downloading a model. On Windows use Node 24 and npm 11, with a single build and test server at a time. The export tests require PDF.js and inspect the DOCX ZIP in JavaScript. Missing dependencies should fail the run.

The privacy, access, whatsapp and uploads suites use controlled provider or local file fixtures. No provider delivery or real mailbox is required. Include these suites when running the default npm test command.
